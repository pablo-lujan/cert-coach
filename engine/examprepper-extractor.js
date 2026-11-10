/**
 * Examprepper extractor v4 — NO iframes, NO second probe. It drives the page you
 * are already on and reports, per question, exactly what it parsed.
 *
 * WHY v3 FAILED (from the real run):
 *   p1: items=5 revealed=5 parsed=3 · first answer=A
 *   p2: SKIP (iframe empty/blocked)   ← site log: "redirecting … to login page"
 * So: the site's auth guard bounces every iframe, and my line-based option
 * parser missed 2 of 5 items.
 *
 * HOW v4 FIXES BOTH
 * 1. No iframes. It clicks the site's own **Next** button, which is a client-side
 *    route change — the script keeps running, the session stays valid.
 * 2. The parser is tolerant: options on separate lines OR inline in one
 *    paragraph; "Correct Answer: A" / "Answer - A" / "Correct Answers: A, C";
 *    explanation after "Explanation".
 * 3. Every question logs one line with ITS OWN numbers:
 *       p1 q3: opts=4 ans=B
 *       p1 q5: opts=0 ans=- raw="Question 5 …"
 *    If something still fails to parse, that raw snippet is the diagnosis —
 *    no separate probe run needed.
 *
 * HOW TO RUN
 *   1. Open page 1 of the exam while signed in, e.g. /exam/34/1
 *   2. F12 -> Console, paste this file, Enter
 *   3. Leave the tab alone. It walks pages, clicking Next, and downloads one JSON.
 *   4. Smoke default is 3 pages. Set MAX_PAGES = null for the whole exam.
 */
(async () => {
  "use strict";

  // ── configuration ─────────────────────────────────────────────────────────
  const MAX_PAGES = 3;          // ← smoke test. null = walk until Next stops advancing.
  const DELAY_MS = 600;         // between pages
  const REVEAL_WAIT_MS = 1200;  // after clicking Show Answer
  const NAV_TIMEOUT_MS = 20000; // waiting for the next page to render
  const CERT = "";              // "" = detect from the title

  // ── helpers ───────────────────────────────────────────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  const short = (s, n = 110) => { const t = clean(s).replace(/\n/g, " "); return t.length > n ? t.slice(0, n) + "…" : t; };

  // ── panel ─────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:99999;background:#161a24;color:#fff;border:3px solid #4c9be8;padding:16px;border-radius:10px;width:480px;font:13px/1.45 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5)";
  panel.innerHTML =
    '<h3 style="margin:0 0 8px;color:#4c9be8;font-size:15px">Examprepper extractor v4</h3>' +
    '<div id="ep-status">Starting…</div>' +
    '<div id="ep-log" style="margin-top:8px;font:11px/1.4 monospace;color:#9fb3c8;background:#0d1117;padding:8px;border-radius:4px;max-height:190px;overflow:auto;white-space:pre-wrap"></div>' +
    '<div style="margin-top:8px"><button id="ep-stop" style="background:#b4402f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Stop &amp; save</button></div>';
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#ep-status");
  const logEl = panel.querySelector("#ep-log");
  const setStatus = (h) => (statusEl.innerHTML = h);
  let stopped = false;
  panel.querySelector("#ep-stop").addEventListener("click", () => { stopped = true; log("stop requested — saving what we have"); });
  const log = (m) => { logEl.textContent += `${m}\n`; logEl.scrollTop = logEl.scrollHeight; console.log("[ep]", m); };

  // ── identity ──────────────────────────────────────────────────────────────
  const m = location.pathname.match(/\/exam\/(\d+)(?:\/(\d+))?/);
  if (!m) { setStatus("❌ Not an exam page."); return; }
  const examId = m[1];
  let currentPage = Number(m[2] || 1);
  const detectCert = () => {
    if (CERT && !CERT.includes("{")) return CERT;
    if (window.CERT_CODE) return String(window.CERT_CODE).toUpperCase();
    const hit = document.title.match(/\b([A-Z]{2,5}-[A-Z]?\d{2,3})\b/);
    return hit ? hit[1] : "UNKNOWN";
  };
  const cert = detectCert();
  const certSlug = cert.replace(/[^A-Za-z0-9]/g, "");
  log(`examId=${examId} · starting at page ${currentPage} · cert=${cert}`);

  // ── parsing (tolerant of both shapes) ─────────────────────────────────────
  const OPT_LINE = /^([A-F])[.)\]:\-]\s*([\s\S]+)$/;
  function parseQuestionText(raw) {
    const text = clean(raw);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const startIdx = lines.findIndex((l) => /^question\s+\d+/i.test(l));
    let body = startIdx >= 0 ? lines.slice(startIdx + 1) : lines.slice();

    // Cut the body at the answer/explanation block; keep the stem+options part.
    const cutIdx = body.findIndex((l) => /^(correct\s*answers?|answer|explanation)\b/i.test(l));
    const mainPart = cutIdx >= 0 ? body.slice(0, cutIdx) : body;
    const tailPart = cutIdx >= 0 ? body.slice(cutIdx) : [];
    const tail = tailPart.join("\n");

    const stemLines = [];
    let options = [];
    for (const line of mainPart) {
      const o = line.match(OPT_LINE);
      if (o && clean(o[2]).length > 0) { options.push({ value: o[1], text: clean(o[2]) }); continue; }
      if (options.length) {
        // Continuation of the last option (wrapped text).
        options[options.length - 1].text = clean(options[options.length - 1].text + " " + line);
        continue;
      }
      stemLines.push(line);
    }
    let stem = clean(stemLines.join(" "));

    // Shape B: every option on ONE line, e.g. "A. one B. two C. three".
    if (options.length < 2) {
      const inline = stem.match(/(?:^|\s)([A-F][.)])\s+[\s\S]*?(?=\s[A-F][.)]\s|$)/g);
      const split = stem.split(/\s+(?=[A-F][.)]\s)/).map((s) => s.trim()).filter(Boolean);
      const candidates = split.filter((s) => /^[A-F][.)]\s/.test(s));
      if (candidates.length >= 2) {
        const firstIdx = stem.search(/\s+(?=[A-F][.)]\s)/);
        const stemOnly = firstIdx > 0 ? stem.slice(0, firstIdx) : stem;
        options = candidates
          .map((s) => { const mm = s.match(/^([A-F])[.)]\s*([\s\S]*)$/); return mm ? { value: mm[1], text: clean(mm[2]) } : null; })
          .filter(Boolean);
        stem = clean(stemOnly);
      }
    }

    // Answer: "Correct Answer: A" / "Answer - A" / "Correct Answers: A, C" /
    // sometimes the letter alone on the next line.
    let answer = [];
    const ansMatch =
      tail.match(/correct\s*answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      tail.match(/answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      tail.match(/([A-F](?:\s*[,/&]\s*[A-F])*)\s*$/);
    if (ansMatch) answer = [...new Set(ansMatch[1].match(/[A-F]/g) || [])].sort();

    const explIdx = tail.search(/explanation/i);
    const explanation = explIdx >= 0 ? clean(tail.slice(explIdx).replace(/^explanation\s*[:\-]?\s*/i, "")).slice(0, 4000) : "";

    return {
      question: stem,
      options,
      answer,
      explanation,
      type: options.length >= 2 ? (answer.length > 1 ? "multi" : "mcq") : "unknown",
    };
  }

  // ── one page: reveal, then parse every accordion item ─────────────────────
  function itemsNow() {
    let items = [...document.querySelectorAll(".chakra-accordion__item")];
    if (!items.length) {
      items = [...document.querySelectorAll("div,section,article,li")].filter(
        (el) => /^question\s+\d+/i.test(clean(el.textContent)) && clean(el.textContent).length < 6000
      );
    }
    return items;
  }

  async function revealAll() {
    const btns = [...document.querySelectorAll("button,a,[role=button]")].filter((b) => /^show answer$/i.test(clean(b.textContent)));
    let clicked = 0;
    for (const b of btns) { try { b.click(); clicked++; } catch { /* one failure is fine */ } await sleep(90); }
    if (clicked) await sleep(REVEAL_WAIT_MS);
    return clicked;
  }

  async function extractCurrentPage(pageNo) {
    const clicked = await revealAll();
    const items = itemsNow();
    const parsed = [];
    items.forEach((el, i) => {
      const raw = el.innerText || el.textContent || "";
      const q = parseQuestionText(raw);
      const ok = q.question && q.options.length >= 2;
      if (ok) {
        parsed.push({ ...q, page: pageNo });
        log(`p${pageNo} q${i + 1}: opts=${q.options.length} ans=${q.answer.join("") || "-"}${q.answer.length ? "" : ' raw="' + short(raw, 90) + '"'}`);
      } else {
        log(`p${pageNo} q${i + 1}: FAILED opts=${q.options.length} raw="${short(raw, 90)}"`);
      }
    });
    return { clicked, itemCount: items.length, parsed };
  }

  // ── pagination: click the site's own Next, wait for the page to change ────
  function findNext() {
    const cands = [...document.querySelectorAll("button,a,[role=button]")].filter((b) => /^\s*next\s*$/i.test(clean(b.textContent)));
    return cands.find((b) => !b.disabled && b.getAttribute("aria-disabled") !== "true") || null;
  }
  const pageSignature = () => short(itemsNow()[0]?.innerText || "", 200);

  async function goNext() {
    const btn = findNext();
    if (!btn) return { ok: false, why: "no enabled Next button" };
    const before = pageSignature();
    btn.click();
    const deadline = Date.now() + NAV_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await sleep(400);
      const sig = pageSignature();
      if (sig && sig !== before) {
        const pm = location.pathname.match(/\/exam\/\d+\/(\d+)/);
        if (pm) currentPage = Number(pm[1]);
        await sleep(400); // let the accordion settle
        return { ok: true };
      }
    }
    return { ok: false, why: "page did not change (end of exam?)" };
  }

  // ── run ───────────────────────────────────────────────────────────────────
  const questions = [];
  const perPage = [];
  let pages = 0;

  while (!stopped) {
    setStatus(`Page ${currentPage} · ${questions.length} questions`);
    const res = await extractCurrentPage(currentPage);
    perPage.push({ page: currentPage, items: res.itemCount, revealed: res.clicked, parsed: res.parsed.length });
    questions.push(...res.parsed);
    pages++;

    if (MAX_PAGES != null && pages >= MAX_PAGES) { log(`stopping after ${MAX_PAGES} page(s) (smoke test)`); break; }
    if (stopped) break;

    const nav = await goNext();
    if (!nav.ok) { log(`stopping: ${nav.why}`); break; }
    await sleep(DELAY_MS);
  }

  // ── census + download ─────────────────────────────────────────────────────
  const census = questions.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    if (!q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
    return acc;
  }, {});
  const keyless = questions.filter((q) => !q.answer.length).length;
  const failed = perPage.reduce((a, p) => a + (p.items - p.parsed), 0);
  const warnings = [];
  if (!questions.length) warnings.push("Nothing parsed. The per-question lines above each carry a raw snippet — that is the diagnosis.");
  if (keyless) warnings.push(`${keyless} item(s) parsed without an answer key.`);
  if (failed) warnings.push(`${failed} item(s) failed to parse (no stem, or fewer than 2 options).`);
  log(`census ${JSON.stringify(census)} · pages ${perPage.length} · failed ${failed}`);

  if (!questions.length) { setStatus(`❌ 0 questions<br><small>${warnings[0]}</small>`); return; }

  const payload = {
    schema: 1,
    cert,
    examVersion: `examprepper exam ${examId}`,
    sourceUrl: `${location.origin}/exam/${examId}`,
    extractedAt: new Date().toISOString(),
    pages: { total: null, target: null, processed: perPage.length, complete: false, full: false, stopReason: stopped ? "stopped by user" : "range complete" },
    perPage,
    census,
    warnings,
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
    `✅ ${questions.length} preguntas · ${JSON.stringify(census)}<br>` +
      `<small>${certSlug}_examprepper_questions.json · ${perPage.length} página(s)${keyless ? ` · ${keyless} sin respuesta` : ""}${failed ? ` · ${failed} no parseadas` : ""}</small>`
  );
})();
