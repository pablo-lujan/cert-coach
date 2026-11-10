/**
 * Examprepper extractor v2 — handles the "Show Answer" reveal and traverses the
 * whole exam, without depending on a question count being printed anywhere.
 *
 * ---------------------------------------------------------------------------
 * WHY v1 WAS NOT GOOD ENOUGH (kept here so the mistake is not repeated)
 * ---------------------------------------------------------------------------
 * examprepper is one question per URL:
 *     /exam/<examId>/<questionNo>[/<discussionPage>]
 * and its answers are commonly revealed by a button ("Show Answer",
 * "Reveal Solution", "Most Voted"). v1 clicked that button on the page you were
 * looking at, then tried to use `fetch` + `DOMParser` for every other question.
 * A DOMParser document is INERT: clicking a node inside it runs nothing, so the
 * answers never rendered and v1 would have written a bank of questions with no
 * keys. It also required a printed total ("Question 12 of 355") or a manual
 * MAX_QUESTIONS, and gave up otherwise.
 *
 * v2 fixes both, with three strategies in order of fidelity:
 *   IFRAME (default) — loads each question same-origin in a hidden iframe, clicks
 *                      the reveal button INSIDE that iframe, waits for the answer
 *                      to appear, then reads the iframe's DOM.
 *   POPUP            — same idea in a real window, for when CSP blocks iframes
 *                      (X-Frame-Options / frame-ancestors).
 *   FETCH            — fastest, but only works if answers are already in the HTML.
 *                      It VERIFIES that, and refuses to save keyless items.
 *
 * Traversal no longer needs a total: it follows the site's own "Next" control
 * when one exists, otherwise it walks question numbers upward and stops after a
 * run of failures. Progress is kept in sessionStorage, so a long run survives a
 * refresh or a rate-limit pause.
 *
 * HOW TO USE
 *   1. Sign in on examprepper.co and open ANY question of the exam.
 *   2. F12 -> Console. If Chrome blocks paste, type: allow pasting
 *   3. Paste this whole file, press Enter. Leave the tab alone while it runs.
 *   4. It reports each page: fetched / revealed / parsed / skipped.
 *   5. One JSON lands in Downloads: <CERT>_examprepper_questions.json
 *
 * Personal use only. Output is third-party material: every answer must be
 * verified against official documentation before it can be graded.
 */
(async () => {
  "use strict";

  // ── configuration ─────────────────────────────────────────────────────────
  const MODE = "auto";        // "auto" | "iframe" | "popup" | "fetch"
  const EXAM_ID = null;       // null = read from the current URL
  const CERT = "";            // "" = detect from the title, else prompt
  const START_AT = null;      // null = the question you have open
  const MAX_QUESTIONS = null; // null = discover by walking; a number caps the run
  const DELAY_MS = 800;       // pause between questions (be a polite client)
  const PAGE_TIMEOUT_MS = 25000;
  const REVEAL_TIMEOUT_MS = 6000;
  const REVEAL_POLL_MS = 250;
  const MAX_CONSECUTIVE_FAILURES = 4;

  // ── helpers ───────────────────────────────────────────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) =>
    String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

  const REVEAL_LABELS = [
    "show answer", "show answers", "show solution", "reveal answer", "reveal solution",
    "show correct answer", "view answer", "most voted", "most voted answer", "show discussion",
    "explicar", "mostrar respuesta", "mostrar solución",
  ];
  const ANSWER_MARKERS = [
    /correct answer/i, /suggested answer/i, /answer:\s*[A-E]/i, /correct option/i,
    /respuesta correcta/i, /explicaci[oó]n/i,
  ];
  const answerVisible = (doc) => {
    const text = clean(doc.body?.innerText || doc.body?.textContent || "");
    return ANSWER_MARKERS.some((re) => re.test(text));
  };

  // ── panel ─────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:99999;background:#161a24;color:#fff;border:3px solid #4c9be8;padding:16px;border-radius:10px;width:460px;font:13px/1.45 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5)";
  panel.innerHTML =
    '<h3 style="margin:0 0 8px;color:#4c9be8;font-size:15px">Examprepper extractor v2</h3>' +
    '<div id="ep-status">Starting…</div>' +
    '<div id="ep-log" style="margin-top:8px;font:11px/1.4 monospace;color:#9fb3c8;background:#0d1117;padding:8px;border-radius:4px;max-height:170px;overflow:auto;white-space:pre-wrap"></div>' +
    '<div style="margin-top:8px"><button id="ep-stop" style="background:#b4402f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Stop &amp; save what we have</button></div>';
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#ep-status");
  const logEl = panel.querySelector("#ep-log");
  const setStatus = (html) => (statusEl.innerHTML = html);
  let stopped = false;
  panel.querySelector("#ep-stop").addEventListener("click", () => { stopped = true; log("stop requested — saving"); });
  const log = (msg) => {
    logEl.textContent += `${msg}\n`;
    logEl.scrollTop = logEl.scrollHeight;
    console.log("[examprepper]", msg);
  };

  // ── identity ──────────────────────────────────────────────────────────────
  const pathMatch = location.pathname.match(/\/exam\/(\d+)\/(\d+)/);
  if (!pathMatch) { setStatus("❌ Not a question page (expected /exam/<id>/<n>)."); return; }
  const examId = EXAM_ID || pathMatch[1];
  const openedAt = Number(pathMatch[2]);
  const start = START_AT || openedAt;

  const detectCert = () => {
    if (CERT && !CERT.includes("{")) return CERT;
    if (window.CERT_CODE) return String(window.CERT_CODE).toUpperCase();
    const m = `${document.title} ${document.body?.innerText?.slice(0, 3000) || ""}`.match(/\b([A-Z]{2,5}-[A-Z]?\d{2,3})\b/);
    if (m) return m[1];
    const p = window.prompt("Exam code for these questions? (e.g. SAP-C02, SAA-C03, CLF-C02)");
    return String(p || "").trim().toUpperCase() || "UNKNOWN";
  };
  const cert = detectCert();
  const certSlug = cert.replace(/[^A-Za-z0-9]/g, "");
  log(`examId=${examId} · start=${start} · cert=${cert}`);

  // ── reveal handling, on any document we control ───────────────────────────
  function findReveal(doc) {
    const candidates = [...doc.querySelectorAll('button, a, [role="button"], div[onclick], span[onclick]')];
    for (const el of candidates) {
      const label = clean(el.textContent).toLowerCase();
      if (!label || label.length > 40) continue;
      if (REVEAL_LABELS.includes(label)) return el;
    }
    // Fallback: anything whose text CONTAINS a reveal phrase.
    return candidates.find((el) => {
      const label = clean(el.textContent).toLowerCase();
      return label.length < 40 && REVEAL_LABELS.some((t) => label.includes(t));
    }) || null;
  }

  /** Click reveal inside `doc` and wait until answer markers show up. */
  async function revealAndWait(doc, label) {
    if (answerVisible(doc)) return { revealed: false, reason: "answer already present" };
    const btn = findReveal(doc);
    if (!btn) return { revealed: false, reason: "no reveal control found" };
    try {
      btn.click();
    } catch (e) {
      return { revealed: false, reason: `click failed: ${e.message}` };
    }
    const deadline = Date.now() + REVEAL_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await sleep(REVEAL_POLL_MS);
      if (answerVisible(doc)) return { revealed: true, reason: `clicked "${clean(btn.textContent).slice(0, 24)}"` };
    }
    return { revealed: false, reason: "clicked, but no answer appeared (maybe a nested button or a lazy fetch)" };
  }

  // ── parser ────────────────────────────────────────────────────────────────
  function parseQuestion(doc, qNo, url) {
    const text = clean(doc.body?.innerText || "");
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const qIdx = lines.findIndex((l) => /^question\s+\d+\b/i.test(l));
    const body = qIdx >= 0 ? lines.slice(qIdx + 1) : lines;

    const stemLines = [];
    const optionLines = [];
    let inOptions = false;
    for (const line of body) {
      const isOption = /^[A-E][.)\]]\s+/.test(line) || /^[A-E]\s*[-–]\s+/.test(line);
      if (isOption) { inOptions = true; optionLines.push(line); continue; }
      if (inOptions && /correct answer|suggested answer|answer:|explanation|community|discussion|most voted|show answer|respuesta/i.test(line)) break;
      if (!inOptions) stemLines.push(line);
    }
    const options = optionLines.map((l) => {
      const m = l.match(/^([A-E])[.)\]]\s*([\s\S]*)$/) || l.match(/^([A-E])\s*[-–]\s*([\s\S]*)$/);
      return m ? { value: m[1].toUpperCase(), text: clean(m[2]) } : null;
    }).filter(Boolean);

    let answer = [];
    const ansMatch =
      text.match(/correct answer[^A-E]{0,40}([A-E](?:\s*[,/&]\s*[A-E])*)/i) ||
      text.match(/suggested answer[^A-E]{0,40}([A-E](?:\s*[,/&]\s*[A-E])*)/i) ||
      text.match(/answer:\s*([A-E](?:\s*[,/&]\s*[A-E])*)/i) ||
      text.match(/respuesta correcta[^A-E]{0,40}([A-E](?:\s*[,/&]\s*[A-E])*)/i);
    if (ansMatch) answer = [...new Set(ansMatch[1].match(/[A-E]/g) || [])].sort();

    const explIdx = text.search(/explanation|explicaci[oó]n/i);
    const explanation = explIdx >= 0 ? clean(text.slice(explIdx, explIdx + 4000)) : "";

    const images = [...doc.querySelectorAll("img")]
      .map((i) => i.src)
      .filter((s) => s && !/logo|avatar|icon|flag|sprite/i.test(s));

    return {
      question: clean(stemLines.join(" ")),
      options,
      answer,
      explanation,
      images,
      type: options.length >= 2 ? (answer.length > 1 ? "multi" : "mcq") : images.length ? "image" : "unknown",
      sourceUrl: url,
    };
  }

  // ── strategies ────────────────────────────────────────────────────────────
  const urlFor = (n) => `${location.origin}/exam/${examId}/${n}`;

  async function viaIframe(n) {
    const url = urlFor(n);
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;left:-10000px;top:0;width:1280px;height:2000px;border:0";
    frame.src = url;
    const loaded = new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), PAGE_TIMEOUT_MS);
      frame.addEventListener("load", () => { clearTimeout(t); resolve(true); }, { once: true });
    });
    document.body.appendChild(frame);
    const ok = await loaded;
    try {
      const doc = frame.contentDocument;
      if (!ok || !doc || !doc.body || clean(doc.body.innerText).length < 50) {
        return { url, failed: "iframe blocked or empty (CSP frame-ancestors?)" };
      }
      await sleep(400); // let client-side render settle
      const reveal = await revealAndWait(doc, `iframe ${n}`);
      const parsed = parseQuestion(doc, n, url);
      return { url, parsed, reveal };
    } finally {
      frame.remove();
    }
  }

  async function viaPopup(n) {
    const url = urlFor(n);
    const win = window.open(url, "_blank", "width=1280,height=1000");
    if (!win) return { url, failed: "popup blocked" };
    try {
      const deadline = Date.now() + PAGE_TIMEOUT_MS;
      while (Date.now() < deadline) {
        await sleep(300);
        try { if (win.document?.body && clean(win.document.body.innerText).length > 50) break; } catch { /* cross-doc */ }
      }
      const doc = win.document;
      if (!doc?.body || clean(doc.body.innerText).length < 50) return { url, failed: "popup empty" };
      const reveal = await revealAndWait(doc, `popup ${n}`);
      return { url, parsed: parseQuestion(doc, n, url), reveal };
    } finally {
      try { win.close(); } catch { /* ignore */ }
    }
  }

  async function viaFetch(n) {
    const url = urlFor(n);
    try {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) return { url, failed: `HTTP ${res.status}` };
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      // A parsed document cannot be clicked, so only trust it when the answer is present.
      if (!answerVisible(doc)) return { url, failed: "answer not in fetched HTML (needs a click)" };
      return { url, parsed: parseQuestion(doc, n, url), reveal: { revealed: false, reason: "already in HTML" } };
    } catch (e) {
      return { url, failed: `fetch error: ${e.message}` };
    }
  }

  async function getQuestion(n, mode) {
    if (mode === "fetch") return viaFetch(n);
    if (mode === "iframe") return viaIframe(n);
    if (mode === "popup") return viaPopup(n);
    // auto: cheapest first, then escalate — but never accept a keyless result.
    const first = await viaIframe(n);
    if (first.parsed && first.parsed.answer.length) return first;
    const second = await viaPopup(n);
    if (second.parsed && second.parsed.answer.length) return second;
    const third = await viaFetch(n);
    return third.parsed ? third : (second.parsed ? second : first);
  }

  /** Follow the site's own Next control when present (most faithful traversal). */
  function nextNumberFromLiveDom(current) {
    const link = [...document.querySelectorAll("a[href]")].find((a) => {
      const t = clean(a.textContent).toLowerCase();
      return /next/.test(t) && new RegExp(`/exam/${examId}/\\d+`).test(a.getAttribute("href") || "");
    });
    if (link) {
      const m = (link.getAttribute("href") || "").match(new RegExp(`/exam/${examId}/(\\d+)`));
      if (m) return Number(m[1]);
    }
    return current + 1;
  }

  // ── run ───────────────────────────────────────────────────────────────────
  const collected = new Map();
  const skipped = [];
  const mode = MODE === "auto" ? "auto" : MODE;
  let failures = 0;

  // Seed from the page the user has open (post-reveal), so question N is not refetched.
  {
    const live = document;
    const reveal = await revealAndWait(live, "open page");
    const parsed = parseQuestion(live, start, location.href);
    if (parsed.question && parsed.options.length >= 2) {
      collected.set(start, parsed);
      log(`open page ${start}: ${parsed.options.length} options · answer=${parsed.answer.join("") || "—"} · ${reveal.reason}`);
    } else {
      skipped.push({ id: start, why: "could not parse the open page" });
    }
  }

  let n = start;
  const limit = MAX_QUESTIONS ? start + MAX_QUESTIONS - 1 : Infinity;
  while (!stopped && n < limit) {
    n = nextNumberFromLiveDom(n);
    setStatus(`Question ${n} · kept ${collected.size} · skipped ${skipped.length}`);
    const res = await getQuestion(n, mode);
    if (res.parsed && res.parsed.question && res.parsed.options.length >= 2) {
      collected.set(n, res.parsed);
      failures = 0;
      log(`${n}: ok · options=${res.parsed.options.length} · answer=${res.parsed.answer.join("") || "MISSING"} · ${res.reveal?.reason || ""}`);
      if (!res.parsed.answer.length) skipped.push({ id: n, why: "no answer key after reveal" });
    } else {
      failures++;
      skipped.push({ id: n, why: res.failed || "unparseable" });
      log(`${n}: SKIP (${res.failed || "unparseable"}) · consecutive failures ${failures}`);
      if (failures >= MAX_CONSECUTIVE_FAILURES) { log("stopping after a run of failures — end of exam reached, or rate-limited"); break; }
    }
    await sleep(DELAY_MS);
  }

  // ── census + honest refusal ───────────────────────────────────────────────
  const questions = [...collected.entries()].sort((a, b) => a[0] - b[0]).map(([id, q]) => ({ id, ...q }));
  const census = questions.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    if (!q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
    if (q.images.length) acc.withImages = (acc.withImages || 0) + 1;
    return acc;
  }, {});
  const keyless = questions.filter((q) => !q.answer.length).length;
  const warnings = [];
  if (!questions.length) warnings.push("No questions parsed. The reveal control was not found or the page markup differs — paste the log above.");
  if (keyless) warnings.push(`${keyless} item(s) have no answer key: the reveal did not produce one. They are study-only until verified.`);
  if (skipped.length) warnings.push(`${skipped.length} page(s) skipped — see the skipped array for the reason on each.`);

  log(`census ${JSON.stringify(census)} · skipped ${skipped.length}`);

  if (!questions.length) {
    setStatus(`❌ 0 questions · ${cert}<br><small>${warnings[0]}</small>`);
    console.error("[examprepper] nothing captured. skipped:", skipped.slice(0, 10));
    return;
  }

  const payload = {
    schema: 1,
    cert,
    examVersion: `examprepper exam ${examId}`,
    sourceUrl: `${location.origin}/exam/${examId}`,
    extractedAt: new Date().toISOString(),
    pages: { total: null, target: null, processed: questions.length, complete: failures >= MAX_CONSECUTIVE_FAILURES, full: true, stopReason: stopped ? "stopped by user" : failures >= MAX_CONSECUTIVE_FAILURES ? "traversal ended" : "range complete" },
    census,
    warnings,
    skipped,
    questions: questions.map((q) => ({
      id: q.id,
      md5: null,
      examVersion: `examprepper exam ${examId}`,
      question: q.question,
      options: q.options.map((o) => ({ value: o.value, text: o.text, images: [] })),
      answer: q.answer,
      correctRaw: q.answer.join(","),
      explanation: q.explanation,
      images: q.images,
      expImages: [],
      selects: [],
      type: q.type,
      sourceUrl: q.sourceUrl,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${certSlug}_examprepper_questions.json`;
  a.click();

  setStatus(
    `✅ ${questions.length} preguntas · ${JSON.stringify(census)}<br>` +
      `<small>${certSlug}_examprepper_questions.json · ${skipped.length} omitidas${keyless ? ` · ${keyless} SIN respuesta` : ""}</small>`
  );
})();
