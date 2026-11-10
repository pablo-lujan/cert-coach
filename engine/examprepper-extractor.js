/**
 * Examprepper extractor for the CERT_COACH pipeline.
 *
 * WHY A SECOND EXTRACTOR: the freecram one (engine/extractor.js) expects a
 * paginated list page with `.qa` blocks. Examprepper is shaped differently —
 * ONE QUESTION PER URL:
 *
 *     https://www.examprepper.co/exam/<examId>/<questionNo>[/<discussionPage>]
 *     https://www.examprepper.co/exam/444/41/5      exam 444, question 41
 *     https://www.examprepper.co/exam/34/106        exam 34,  question 106
 *
 * So "all pages" means "question 1 … N of one exam", not "list page 1 of M".
 *
 * HOW TO USE
 *   1. Sign in on examprepper.co and open ANY question of the exam you want.
 *   2. F12 -> Console. If Chrome blocks paste, type: allow pasting
 *   3. Paste this whole file, press Enter.
 *   4. The panel reports what it found (probe), then extracts.
 *   5. One JSON lands in Downloads: <CERT>_examprepper_questions.json
 *      Move it into <CERT>/raw/ and run ingest.
 *
 * It is deliberately DIAGNOSTIC FIRST: if the site's markup differs from what
 * this expects, the panel says exactly what it saw instead of silently writing
 * an empty bank. Paste the probe line back and the selectors get adjusted.
 *
 * Personal use only: scraping is subject to examprepper's terms, and the output
 * is third-party material — every answer still has to be verified against
 * official documentation before it can be graded.
 */
(async () => {
  "use strict";

  // ── configuration ─────────────────────────────────────────────────────────
  const EXAM_ID = null;          // null = read from the current URL (/exam/<id>/...)
  const CERT = "";               // "" = try to detect from the page title, else prompt
  const MAX_QUESTIONS = null;    // null = auto-detect; set a number to cap a run
  const START_AT = 1;            // resume a long run from here
  const DELAY_MS = 900;          // between requests: be a polite client
  const FETCH_TIMEOUT_MS = 20000;
  const REVEAL_WAIT_MS = 1200;   // when the answer is only rendered after a click
  const COLLECT_DISCUSSION = true; // include community/discussion text as extra notes

  // ── helpers ───────────────────────────────────────────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) =>
    String(s || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\s*\n\s*/g, "\n")
      .trim();

  // ── panel ─────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:99999;background:#161a24;color:#fff;border:3px solid #4c9be8;padding:16px;border-radius:10px;width:440px;font:13px/1.45 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5)";
  panel.innerHTML =
    '<h3 style="margin:0 0 8px;color:#4c9be8;font-size:15px">Examprepper extractor</h3>' +
    '<div id="ep-status">Starting…</div>' +
    '<div id="ep-log" style="margin-top:8px;font:11px/1.4 monospace;color:#9fb3c8;background:#0d1117;padding:8px;border-radius:4px;max-height:150px;overflow:auto;white-space:pre-wrap"></div>';
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#ep-status");
  const logEl = panel.querySelector("#ep-log");
  const setStatus = (html) => (statusEl.innerHTML = html);
  const log = (msg) => {
    logEl.textContent += `${msg}\n`;
    logEl.scrollTop = logEl.scrollHeight;
    console.log("[examprepper]", msg);
  };
  const bail = (msg) => {
    setStatus(`❌ ${msg}`);
    console.error("[examprepper] STOP:", msg);
    return null;
  };

  // ── exam identity ─────────────────────────────────────────────────────────
  const pathMatch = location.pathname.match(/\/exam\/(\d+)\/(\d+)/);
  if (!pathMatch) return bail("This does not look like a question page (expected /exam/<id>/<n>).");
  const examId = EXAM_ID || pathMatch[1];
  const currentQ = Number(pathMatch[2]);

  const detectCert = () => {
    if (CERT && !CERT.includes("{")) return CERT;
    if (window.CERT_CODE) return String(window.CERT_CODE).toUpperCase();
    const title = `${document.title} ${document.body?.innerText?.slice(0, 3000) || ""}`;
    const m = title.match(/\b([A-Z]{2,5}-[A-Z]?\d{2,3})\b/);
    if (m) return m[1];
    const p = window.prompt("Exam code for these questions? (e.g. SAP-C02, SAA-C03, CLF-C02)");
    return String(p || "").trim().toUpperCase() || "UNKNOWN";
  };
  const cert = detectCert();
  const certSlug = cert.replace(/[^A-Za-z0-9]/g, "");

  log(`examId=${examId} · opened at question ${currentQ} · cert=${cert}`);

  // ── probe: what does this page actually look like? ────────────────────────
  const ANSWER_MARKERS = [
    /correct answer/i, /suggested answer/i, /answer:\s*[A-E]/i, /correct option/i, /explicaci[oó]n/i,
  ];
  const REVEAL_TEXTS = ["Show Answer", "Show answer", "Reveal Solution", "Reveal solution", "Show solution", "Most Voted"];

  function probe(doc, label) {
    const text = clean(doc.body?.innerText || "");
    const answerVisible = ANSWER_MARKERS.some((re) => re.test(text));
    const buttons = [...doc.querySelectorAll("button, a")].map((b) => clean(b.textContent)).filter(Boolean);
    const reveal = buttons.filter((b) => REVEAL_TEXTS.some((t) => b.toLowerCase() === t.toLowerCase()));
    const totalMatch = text.match(/question\s+(\d+)\s+of\s+(\d+)/i) || text.match(/(\d+)\s*\/\s*(\d+)/);
    const imgs = [...doc.querySelectorAll("img")].map((i) => i.src).filter((s) => s && !/logo|avatar|icon/i.test(s));
    const optionCount = doc.querySelectorAll(
      'input[type="radio"], input[type="checkbox"], [class*="option"], li[class*="answer"]'
    ).length;
    return {
      label,
      answerVisible,
      revealButtons: [...new Set(reveal)],
      totalFromText: totalMatch ? Number(totalMatch[2]) : null,
      images: imgs.length,
      optionishNodes: optionCount,
      textLength: text.length,
    };
  }

  const hereProbe = probe(document, "current page");
  log(`probe: answerVisible=${hereProbe.answerVisible} revealButtons=${JSON.stringify(hereProbe.revealButtons)} total=${hereProbe.totalFromText} img=${hereProbe.images} optionNodes=${hereProbe.optionishNodes}`);
  if (!hereProbe.answerVisible) {
    log("note: the answer is not in the DOM yet — clicking a reveal control first");
    for (const label of hereProbe.revealButtons) {
      const btn = [...document.querySelectorAll("button, a")].find((b) => clean(b.textContent).toLowerCase() === label.toLowerCase());
      if (btn) { btn.click(); await sleep(REVEAL_WAIT_MS); }
    }
  }
  const afterReveal = probe(document, "after reveal");
  log(`probe2: answerVisible=${afterReveal.answerVisible} img=${afterReveal.images}`);

  // ── the parser, on a fetched document ─────────────────────────────────────
  function parseQuestion(doc, qNo, url) {
    const text = clean(doc.body?.innerText || "");

    // Stem: text before the first option-looking line.
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const qIdx = lines.findIndex((l) => new RegExp(`^question\\s+${qNo}\\b`, "i").test(l) || /^question\s+\d+\b/i.test(l));
    const body = qIdx >= 0 ? lines.slice(qIdx + 1) : lines;

    const optionLines = [];
    const stemLines = [];
    let inOptions = false;
    for (const line of body) {
      if (/^([A-E])[.)\]]\s+/.test(line) || /^([A-E])\s*[-–]\s+/.test(line)) { inOptions = true; optionLines.push(line); continue; }
      if (inOptions && /correct answer|suggested answer|answer:|explanation|community|discussion|show answer/i.test(line)) break;
      if (!inOptions) stemLines.push(line);
    }

    const options = optionLines
      .map((l) => {
        const m = l.match(/^([A-E])[.)\]]\s*([\s\S]*)$/) || l.match(/^([A-E])\s*[-–]\s*([\s\S]*)$/);
        return m ? { value: m[1].toUpperCase(), text: clean(m[2]) } : null;
      })
      .filter(Boolean);

    // Answer: prefer an explicit marker, else a letter next to "correct".
    let answer = [];
    const ansMatch =
      text.match(/correct answer[^A-E]{0,40}([A-E](?:\s*[,/&]\s*[A-E])*)/i) ||
      text.match(/suggested answer[^A-E]{0,40}([A-E](?:\s*[,/&]\s*[A-E])*)/i) ||
      text.match(/answer:\s*([A-E](?:\s*[,/&]\s*[A-E])*)/i);
    if (ansMatch) answer = [...new Set(ansMatch[1].match(/[A-E]/g) || [])].sort();

    const explIdx = text.search(/explanation|explicaci[oó]n/i);
    const explanation = explIdx >= 0 ? clean(text.slice(explIdx, explIdx + 4000)) : "";
    const discussion = COLLECT_DISCUSSION
      ? clean((text.match(/community|discussion/i) ? text.slice(text.search(/community|discussion/i)) : "").slice(0, 3000))
      : "";

    const images = [...doc.querySelectorAll("img")]
      .map((i) => i.src)
      .filter((s) => s && !/logo|avatar|icon|flag/i.test(s));

    return {
      question: clean(stemLines.join(" ")),
      options,
      answer,
      explanation,
      discussion,
      images,
      type: options.length >= 2 ? (answer.length > 1 ? "multi" : "mcq") : images.length ? "image" : "unknown",
      sourceUrl: url,
    };
  }

  async function fetchQuestion(qNo) {
    const url = `${location.origin}/exam/${examId}/${qNo}`;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      const res = await fetch(url, { credentials: "include", signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) return { url, status: res.status, doc: null };
      const html = await res.text();
      return { url, status: res.status, doc: new DOMParser().parseFromString(html, "text/html") };
    } catch (e) {
      return { url, status: 0, doc: null, error: String(e.message || e) };
    }
  }

  // ── run ───────────────────────────────────────────────────────────────────
  const questions = [];
  const skipped = [];
  let total = MAX_QUESTIONS || hereProbe.totalFromText || afterReveal.totalFromText || null;

  // The opened page counts immediately, using the live DOM (post-reveal).
  if (currentQ >= START_AT) {
    const first = parseQuestion(document, currentQ, location.href);
    if (first.question && first.options.length >= 2) questions.push({ id: currentQ, ...first });
    else skipped.push({ id: currentQ, why: "could not parse stem/options", status: "dom" });
  }

  setStatus(`Probing… found ${questions.length} question(s) so far`);
  await sleep(DELAY_MS);

  // If the total is unknown, learn it from a fetched page.
  if (!total) {
    const probeFetch = await fetchQuestion(currentQ === 1 ? 2 : 1);
    if (probeFetch.doc) {
      const p = probe(probeFetch.doc, `fetched ${currentQ === 1 ? 2 : 1}`);
      total = p.totalFromText;
      log(`fetched probe: answerVisible=${p.answerVisible} total=${p.totalFromText}`);
      if (!p.answerVisible) {
        log("answers are NOT in the fetched HTML — this run can only collect what the live page renders. Set MAX_QUESTIONS to walk ids, or open each question to reveal.");
      }
    }
  }
  if (!total) return bail("Could not determine how many questions this exam has. Set MAX_QUESTIONS = <n> at the top and run again.");
  log(`target: questions ${START_AT}..${total}`);

  for (let q = START_AT; q <= total; q++) {
    if (q === currentQ) continue; // already captured from the live page
    setStatus(`Fetching ${q} / ${total} · kept ${questions.length}`);
    const { url, status, doc, error } = await fetchQuestion(q);
    if (!doc) { skipped.push({ id: q, why: error || `HTTP ${status}`, status }); await sleep(DELAY_MS); continue; }
    const parsed = parseQuestion(doc, q, url);
    if (parsed.question && parsed.options.length >= 2) questions.push({ id: q, ...parsed });
    else skipped.push({ id: q, why: "could not parse stem/options", status: "parse" });
    await sleep(DELAY_MS);
  }

  // ── census + refusal to hand back nothing ─────────────────────────────────
  const census = questions.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    if (!q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
    if (q.images.length) acc.withImages = (acc.withImages || 0) + 1;
    return acc;
  }, {});
  const warnings = [];
  if (!questions.length) {
    warnings.push("No questions parsed. The site's markup differs from what this extractor expects — paste the probe line from the panel.");
  } else if (census.withoutAnswer) {
    warnings.push(`${census.withoutAnswer} item(s) came back without an answer key (answers may only render after a click). They stay study-only until verified.`);
  }
  log(`census: ${JSON.stringify(census)} · skipped ${skipped.length}`);

  if (!questions.length) {
    setStatus(`❌ 0 preguntas · ${cert}<br><small>${warnings[0]}</small>`);
    console.error("[examprepper] 0 questions. Probe:", hereProbe, afterReveal, skipped.slice(0, 5));
    return;
  }

  const payload = {
    schema: 1,
    cert,
    examVersion: `examprepper exam ${examId}`,
    sourceUrl: `${location.origin}/exam/${examId}`,
    extractedAt: new Date().toISOString(),
    pages: { total, target: total, processed: questions.length, complete: questions.length >= total, full: true, stopReason: null },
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
      explanation: [q.explanation, q.discussion].filter(Boolean).join("\n\n"),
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
    `✅ ${questions.length} de ${total} · ${JSON.stringify(census)}<br>` +
      `<small>descargado: ${certSlug}_examprepper_questions.json · ${skipped.length} omitidas</small>`
  );
})();
