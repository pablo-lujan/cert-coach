/**
 * Examprepper extractor v3 — built from the site's REAL DOM, not an inference.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE SITE ACTUALLY IS (probe result, 2026-11-10, page /exam/34/1)
 * ---------------------------------------------------------------------------
 *   URL            /exam/<examId>/<pageNo>          page 106, NOT question 106
 *   Title          "… SAP-C02 - Page 1"
 *   Layout         ONE PAGE HOLDS FIVE QUESTIONS, paginated by buttons
 *                  ("1 2 3 4 5", "Next", "Last" — not <a href> links)
 *   Each question  div.chakra-accordion__item (Chakra UI accordion)
 *   Answer         NOT in the DOM until its own "Show Answer" button is clicked
 *   Options        plain text lines (no radio inputs, no option classes)
 *   Images         0 on the sample page
 *
 * So the traversal is PAGES, and the reveal is PER QUESTION INSIDE THE PAGE.
 * v2 assumed one question per URL and one reveal per page; both were wrong.
 *
 * HOW TO RUN
 *   1. Open any page of the exam while signed in, e.g. /exam/34/1
 *   2. F12 -> Console. If paste is blocked, type: allow pasting
 *   3. Paste this file, Enter. Point PAGE_TO at a small number first (see below)
 *      to smoke-test the parsing, then set it to null for the full crawl.
 *   4. One JSON lands in Downloads; move it into <CERT>/raw/ and ingest.
 *
 * Personal use only. Everything in the output arrives `pending` and must be
 * verified against official documentation before it can be graded.
 */
(async () => {
  "use strict";

  // ── configuration ─────────────────────────────────────────────────────────
  const PAGE_FROM = 1;
  const PAGE_TO = 2;            // ← SMOKE TEST FIRST. null = walk until a page yields nothing.
  const MAX_PAGES = 400;        // hard safety cap for a null PAGE_TO run
  const DELAY_MS = 700;         // between pages
  const REVEAL_WAIT_MS = 1500;  // after clicking Show Answer
  const PAGE_TIMEOUT_MS = 30000;
  const CERT = "";              // "" = detect from the page title

  // ── helpers ───────────────────────────────────────────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

  // ── panel ─────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:99999;background:#161a24;color:#fff;border:3px solid #4c9be8;padding:16px;border-radius:10px;width:470px;font:13px/1.45 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5)";
  panel.innerHTML =
    '<h3 style="margin:0 0 8px;color:#4c9be8;font-size:15px">Examprepper extractor v3</h3>' +
    '<div id="ep-status">Starting…</div>' +
    '<div id="ep-log" style="margin-top:8px;font:11px/1.4 monospace;color:#9fb3c8;background:#0d1117;padding:8px;border-radius:4px;max-height:180px;overflow:auto;white-space:pre-wrap"></div>' +
    '<div style="margin-top:8px"><button id="ep-stop" style="background:#b4402f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Stop &amp; save</button></div>';
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#ep-status");
  const logEl = panel.querySelector("#ep-log");
  const setStatus = (h) => (statusEl.innerHTML = h);
  let stopped = false;
  panel.querySelector("#ep-stop").addEventListener("click", () => { stopped = true; log("stop requested — saving"); });
  const log = (m) => { logEl.textContent += `${m}\n`; logEl.scrollTop = logEl.scrollHeight; console.log("[ep]", m); };

  // ── identity ──────────────────────────────────────────────────────────────
  const m = location.pathname.match(/\/exam\/(\d+)(?:\/(\d+))?/);
  if (!m) { setStatus("❌ Not an exam page (expected /exam/<id>/<page>)."); return; }
  const examId = m[1];

  const detectCert = () => {
    if (CERT && !CERT.includes("{")) return CERT;
    if (window.CERT_CODE) return String(window.CERT_CODE).toUpperCase();
    const hit = document.title.match(/\b([A-Z]{2,5}-[A-Z]?\d{2,3})\b/);
    return hit ? hit[1] : "UNKNOWN";
  };
  const cert = detectCert();
  const certSlug = cert.replace(/[^A-Za-z0-9]/g, "");
  log(`examId=${examId} · pages ${PAGE_FROM}..${PAGE_TO ?? "until empty"} · cert=${cert}`);

  // ── parse one accordion item's text ───────────────────────────────────────
  // Options are plain text: "A. …", "A) …", "A - …" or "A …" on their own line.
  const OPT_RE = /^([A-F])[.)\]:\-]\s+([\s\S]*)$/;
  function parseItemText(raw) {
    const text = clean(raw);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

    // Drop the "Question N" header line if present.
    const startIdx = lines.findIndex((l) => /^question\s+\d+\b/i.test(l));
    const body = startIdx >= 0 ? lines.slice(startIdx + 1) : lines;

    const stem = [];
    const options = [];
    let answer = [];
    let explanation = "";
    let phase = "stem";

    for (let i = 0; i < body.length; i++) {
      const line = body[i];
      if (/^(correct answer|answer)\s*[:\-]/i.test(line) || /^correct answer/i.test(line)) {
        const a = line.match(/([A-F](?:\s*[,/&]\s*[A-F])*)\s*$/);
        if (a) answer = [...new Set(a[1].match(/[A-F]/g))].sort();
        phase = "afterAnswer";
        continue;
      }
      if (/^explanation/i.test(line)) { phase = "explanation"; explanation = line.replace(/^explanation\s*[:\-]?\s*/i, ""); continue; }
      if (phase === "explanation") { explanation += "\n" + line; continue; }
      if (phase === "afterAnswer") {
        // Sometimes the answer letter appears alone on the next line.
        if (!answer.length && /^[A-F]$/.test(line)) { answer = [line]; continue; }
        // Or "Correct Answer: B" was split; pick up stray letters only once.
        continue;
      }
      const o = line.match(OPT_RE);
      if (o && o[2].length > 1) { options.push({ value: o[1], text: clean(o[2]) }); phase = "options"; continue; }
      if (phase === "options") { // continuation of the previous option
        if (options.length) options[options.length - 1].text = clean(options[options.length - 1].text + " " + line);
        continue;
      }
      stem.push(line);
    }

    return {
      question: clean(stem.join(" ")),
      options,
      answer,
      explanation: clean(explanation).slice(0, 4000),
      type: options.length >= 2 ? (answer.length > 1 ? "multi" : "mcq") : "unknown",
    };
  }

  // ── one page, in an iframe (clicking needs a live document) ───────────────
  async function extractPage(pageNo) {
    const url = `${location.origin}/exam/${examId}/${pageNo}`;
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;left:-10000px;top:0;width:1400px;height:3000px;border:0";
    frame.src = url;
    const loaded = new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), PAGE_TIMEOUT_MS);
      frame.addEventListener("load", () => { clearTimeout(t); resolve(true); }, { once: true });
    });
    document.body.appendChild(frame);
    try {
      if (!(await loaded)) return { url, error: "iframe did not load" };
      const doc = frame.contentDocument;
      if (!doc || clean(doc.body?.innerText).length < 300) return { url, error: "iframe empty/blocked" };
      await sleep(500);

      // Reveal every question on this page.
      const revealButtons = [...doc.querySelectorAll('button, a, [role="button"]')].filter(
        (b) => /^show answer$/i.test(clean(b.textContent))
      );
      for (const b of revealButtons) {
        try { b.click(); } catch { /* ignore one failure */ }
        await sleep(120);
      }
      if (revealButtons.length) await sleep(REVEAL_WAIT_MS);

      // Questions = accordion items, else anything starting with "Question N".
      let items = [...doc.querySelectorAll(".chakra-accordion__item")];
      if (!items.length) {
        items = [...doc.querySelectorAll("div,section,article,li")].filter(
          (el) => /^question\s+\d+/i.test(clean(el.textContent)) && clean(el.textContent).length < 6000
        );
      }
      const parsed = items
        .map((el) => parseItemText(el.innerText || el.textContent || ""))
        .filter((q) => q.question && q.options.length >= 2);

      return { url, parsed, revealed: revealButtons.length, itemCount: items.length, answerInDom: /correct answer|explanation/i.test(clean(doc.body.innerText)) };
    } finally {
      frame.remove();
    }
  }

  // ── run ───────────────────────────────────────────────────────────────────
  const questions = [];
  const perPage = [];
  const skipped = [];
  let pageNo = PAGE_FROM;
  let emptyRun = 0;
  const last = PAGE_TO == null ? Math.min(PAGE_FROM + MAX_PAGES, Infinity) : PAGE_TO;

  while (!stopped && pageNo <= last) {
    setStatus(`Page ${pageNo} · ${questions.length} questions so far`);
    const res = await extractPage(pageNo);
    if (res.error) {
      skipped.push({ page: pageNo, why: res.error });
      log(`p${pageNo}: SKIP (${res.error})`);
      emptyRun++;
      if (res.error === "iframe empty/blocked") { log("iframes are being blocked — tell the maintainer; do not continue"); break; }
    } else {
      const got = res.parsed.length;
      perPage.push({ page: pageNo, items: res.itemCount, parsed: got, revealed: res.revealed });
      log(`p${pageNo}: items=${res.itemCount} revealed=${res.revealed} parsed=${got}${got ? " · first answer=" + (res.parsed[0].answer.join("") || "MISSING") : ""}`);
      questions.push(...res.parsed.map((q) => ({ ...q, page: pageNo })));
      if (!got) emptyRun++; else emptyRun = 0;
      if (emptyRun >= 2) { log("two empty pages in a row — end of the exam reached"); break; }
    }
    pageNo++;
    await sleep(DELAY_MS);
  }

  // ── census + honest refusal ───────────────────────────────────────────────
  const census = questions.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    if (!q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
    return acc;
  }, {});
  const keyless = questions.filter((q) => !q.answer.length).length;
  const warnings = [];
  if (!questions.length) warnings.push("No questions parsed — the reveal or the item selector did not match. Paste the log lines from the panel.");
  if (keyless) warnings.push(`${keyless} item(s) have no answer key after clicking Show Answer — check whether the answer text is inside the accordion item.`);

  log(`census ${JSON.stringify(census)} · pages ${perPage.length} · skipped ${skipped.length}`);
  if (!questions.length) { setStatus(`❌ 0 questions<br><small>${warnings[0]}</small>`); return; }

  const payload = {
    schema: 1,
    cert,
    examVersion: `examprepper exam ${examId}`,
    sourceUrl: `${location.origin}/exam/${examId}`,
    extractedAt: new Date().toISOString(),
    pages: {
      total: PAGE_TO ?? null,
      target: PAGE_TO ?? null,
      processed: perPage.length,
      complete: PAGE_TO != null && perPage.length >= (PAGE_TO - PAGE_FROM + 1),
      full: false,
      stopReason: stopped ? "stopped by user" : emptyRun >= 2 ? "walked to the end" : "range complete",
    },
    perPage,
    census,
    warnings,
    skipped,
    questions: questions.map((q, i) => ({
      id: i + 1,
      md5: null,
      examVersion: `examprepper exam ${examId}`,
      question: q.question,
      options: q.options.map((o) => ({ value: o.value, text: o.text, images: [] })),
      answer: q.answer,
      correctRaw: q.answer.join(","),
      explanation: q.explanation,
      images: [],
      expImages: [],
      selects: [],
      type: q.type,
      sourceUrl: `${location.origin}/exam/${examId}/${q.page}`,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${certSlug}_examprepper_questions.json`;
  a.click();

  setStatus(
    `✅ ${questions.length} questions · ${JSON.stringify(census)}<br>` +
      `<small>${certSlug}_examprepper_questions.json · pages ${perPage.length}${keyless ? ` · ${keyless} SIN respuesta` : ""}</small>`
  );
})();
