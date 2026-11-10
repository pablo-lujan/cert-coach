/**
 * Examprepper extractor v7 — 429 cooldown, crash-safe resume, never loses a page.
 *
 * WHAT CHANGED FROM v5
 *  v5 stopped dead on a rate-limited page ("no questions on this page"), losing
 *  the run. The site is behind a Vercel edge rate limiter, which answers
 *     429 Too Many Requests   (cdg1::c4lwq-…)
 *  v7 therefore:
 *   1. SLOWS DOWN: PAGE_DELAY_MS between pages, and a reveal settle wait.
 *   2. DETECTS 429: any page whose text says 429 / too many requests / rate limit,
 *      or that renders no questions, is treated as throttled, not as the end.
 *   3. COOLS DOWN: exponential backoff (30s, 54s, 97s, … capped at 5 min) with a
 *      live countdown in the panel, then RE-NAVIGATES the same page to retry.
 *   4. SURVIVES A RELOAD: progress is written to sessionStorage after every page,
 *      so re-pasting the script resumes instead of restarting.
 *   5. NEVER LOSES WORK: progress is written to sessionStorage after every page,
 *      the crawl is wrapped in try/finally, and window error handlers download
 *      whatever exists. Stop & save and "Download now" do the same on demand.
 *      If the tab ever dies mid-run, `engine/examprepper-recover.js` rescues the
 *      saved questions from sessionStorage.
 *
 * HOW TO RUN
 *   1. Open page 1 of the exam while signed in, e.g. /exam/34/1
 *   2. F12 -> Console, paste this file, Enter
 *   3. Leave the tab focused and alone. If it hits a 429 it waits and retries.
 *   4. To smoke-test, set MAX_PAGES = 3.
 */
(async () => {
  "use strict";

  // ── configuration ─────────────────────────────────────────────────────────
  const MAX_PAGES = null;          // null = whole exam. 3 = smoke test.
  const PAGE_DELAY_MS = 5000;      // pause between pages (the limiter bit at page 12)
  const REVEAL_WAIT_MS = 1200;     // after the last Show Answer click
  const NAV_TIMEOUT_MS = 25000;    // waiting for a page to render
  const COOLDOWN_MS = 30000;       // first 429 wait
  const COOLDOWN_FACTOR = 1.8;     // growth per retry
  const COOLDOWN_MAX_MS = 300000;  // cap: 5 minutes
  const MAX_RETRIES = 6;           // per page, after 429s
  const CERT = "";                 // "" = detect from the title

  // ── helpers ───────────────────────────────────────────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  const short = (s, n = 110) => { const t = clean(s).replace(/\n/g, " "); return t.length > n ? t.slice(0, n) + "…" : t; };

  // ── panel ─────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:99999;background:#161a24;color:#fff;border:3px solid #4c9be8;padding:16px;border-radius:10px;width:500px;font:13px/1.45 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5)";
  panel.innerHTML =
    '<h3 style="margin:0 0 8px;color:#4c9be8;font-size:15px">Examprepper extractor v7</h3>' +
    '<div id="ep-status">Starting…</div>' +
    '<div id="ep-log" style="margin-top:8px;font:11px/1.4 monospace;color:#9fb3c8;background:#0d1117;padding:8px;border-radius:4px;max-height:200px;overflow:auto;white-space:pre-wrap"></div>' +
    '<div style="margin-top:8px;display:flex;gap:8px">' +
    '<button id="ep-stop" style="background:#b4402f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Stop &amp; save</button>' +
    '<button id="ep-save" style="background:#2f6b4f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Download now</button>' +
    "</div>";
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#ep-status");
  const logEl = panel.querySelector("#ep-log");
  const setStatus = (h) => (statusEl.innerHTML = h);
  let stopped = false;
  panel.querySelector("#ep-stop").addEventListener("click", () => { stopped = true; log("stop requested — finishing current page, then saving"); });
  panel.querySelector("#ep-save").addEventListener("click", () => download());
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
  const STORE_KEY = `ep_state_${examId}`;

  // ── crash-safe state ──────────────────────────────────────────────────────
  const questions = [];
  const perPage = [];
  const debug = [];
  let pages = 0;

  const saveState = (nextPage) => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ cert, examId, questions, perPage, debug, nextPage, savedAt: new Date().toISOString() }));
    } catch (e) { log("warn: could not persist state (" + e.message + ")"); }
  };
  const clearState = () => { try { sessionStorage.removeItem(STORE_KEY); } catch {} };

  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) {
      const st = JSON.parse(raw);
      if (Array.isArray(st.questions) && st.questions.length) {
        questions.push(...st.questions);
        (st.perPage || []).forEach((p) => perPage.push(p));
        (st.debug || []).forEach((d) => debug.push(d));
        log(`resumed from previous run: ${questions.length} questions already collected (next page was ${st.nextPage})`);
      }
    }
  } catch (e) { log("warn: could not read saved state (" + e.message + ")"); }

  // ── rate-limit detection ──────────────────────────────────────────────────
  const ERROR_TEXT = /\b429\b|too many requests|rate limit|too many attempts/i;
  /**
   * Only call this when the page rendered NOTHING. Questions about throttling
   * legitimately contain "429" and "too many requests" — checking the text while
   * real content is present would send the crawler into a pointless cooldown.
   */
  function rateLimited() {
    if (itemsNow().length > 0) return false;         // real content → not an error page
    return ERROR_TEXT.test(document.body?.innerText || "");
  }

  // ── parsing: options from the DOM, answer from three places ───────────────
  const OPT_LINE = /^([A-F])[.)\]:\-]\s*([\s\S]+)$/;

  function parseQuestionText(raw) {
    const text = clean(raw);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const startIdx = lines.findIndex((l) => /^question\s+\d+/i.test(l));
    const body = startIdx >= 0 ? lines.slice(startIdx + 1) : lines.slice();
    const cutIdx = body.findIndex((l) => /^(correct\s*answers?|answer|explanation)\b/i.test(l));
    const mainPart = cutIdx >= 0 ? body.slice(0, cutIdx) : body;
    const tail = (cutIdx >= 0 ? body.slice(cutIdx) : []).join("\n");

    const stemLines = [];
    let options = [];
    for (const line of mainPart) {
      const o = line.match(OPT_LINE);
      if (o && clean(o[2]).length > 0) { options.push({ value: o[1], text: clean(o[2]) }); continue; }
      if (options.length) { options[options.length - 1].text = clean(options[options.length - 1].text + " " + line); continue; }
      stemLines.push(line);
    }
    let stem = clean(stemLines.join(" "));

    if (options.length < 2) {
      const candidates = stem.split(/\s+(?=[A-F][.)]\s)/).map((s) => s.trim()).filter((s) => /^[A-F][.)]\s/.test(s));
      if (candidates.length >= 2) {
        const firstIdx = stem.search(/\s+(?=[A-F][.)]\s)/);
        options = candidates
          .map((s) => { const mm = s.match(/^([A-F])[.)]\s*([\s\S]*)$/); return mm ? { value: mm[1], text: clean(mm[2]) } : null; })
          .filter(Boolean);
        stem = clean(firstIdx > 0 ? stem.slice(0, firstIdx) : stem);
      }
    }

    let answer = [];
    const ansMatch =
      tail.match(/correct\s*answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      tail.match(/answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      tail.match(/([A-F](?:\s*[,/&]\s*[A-F])*)\s*$/);
    if (ansMatch) answer = [...new Set(ansMatch[1].match(/[A-F]/g) || [])].sort();

    const explIdx = tail.search(/explanation/i);
    const explanation = explIdx >= 0 ? clean(tail.slice(explIdx).replace(/^explanation\s*[:\-]?\s*/i, "")).slice(0, 4000) : "";
    return { question: stem, options, answer, explanation };
  }

  function answerFromDom(el) {
    const text = clean(el.innerText || "");
    const explicit =
      text.match(/correct\s*answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      text.match(/\banswers?\s*[:\-]\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i);
    if (explicit) return [...new Set(explicit[1].match(/[A-F]/g) || [])].sort();

    const flagged = [...el.querySelectorAll('[class*="correct" i], [data-correct], [aria-label*="correct" i]')]
      .map((n) => clean(n.innerText || n.textContent || ""))
      .map((t) => (t.match(/^([A-F])[.)\]:\-]?/) || [])[1])
      .filter(Boolean);
    if (flagged.length) return [...new Set(flagged)].sort();
    return [];
  }

  function optionsFromDom(el) {
    const marked = [...el.querySelectorAll("div,p,li,span")]
      .map((n) => ({ n, t: clean(n.innerText || n.textContent || "") }))
      .filter(({ t }) => /^[A-F][.)\]:\-]\s+\S/.test(t) && t.length < 600);
    const seen = new Map();
    for (const { t } of marked) {
      const mm = t.match(/^([A-F])[.)\]:\-]\s*([\s\S]*)$/);
      if (mm && !seen.has(mm[1])) seen.set(mm[1], clean(mm[2]));
    }
    const out = [];
    for (const L of "ABCDEF") {
      if (!seen.has(L)) break;
      out.push({ value: L, text: seen.get(L) });
    }
    return out;
  }

  function itemsNow() {
    let items = [...document.querySelectorAll(".chakra-accordion__item")];
    if (!items.length) {
      items = [...document.querySelectorAll("div,section,article,li")].filter(
        (el) => /^question\s+\d+/i.test(clean(el.textContent)) && clean(el.textContent).length < 6000
      );
    }
    return items;
  }

  /**
   * Reveal every answer. Click ONE button, then RE-QUERY: each click re-renders
   * the accordion, so a pre-collected list leaves every later button detached and
   * silently dead (that bug cost v4 nine of fifteen answers).
   */
  async function revealAll() {
    let clicked = 0;
    for (let guard = 0; guard < 40; guard++) {
      const btn = [...document.querySelectorAll("button,a,[role=button]")].find(
        (b) => /^show answer$/i.test(clean(b.textContent)) && !b.dataset.epClicked
      );
      if (!btn) break;
      btn.dataset.epClicked = "1";
      try { btn.click(); clicked++; } catch {}
      await sleep(220);
    }
    if (clicked) await sleep(REVEAL_WAIT_MS);
    return clicked;
  }

  async function extractCurrentPage(pageNo) {
    const clicked = await revealAll();
    const items = itemsNow();
    const parsed = [];
    items.forEach((el, i) => {
      const raw = el.innerText || el.textContent || "";
      const tp = parseQuestionText(raw);
      const domOpts = optionsFromDom(el);
      const options = domOpts.length >= 2 ? domOpts : tp.options;
      const answer = answerFromDom(el).length ? answerFromDom(el) : tp.answer;
      const question = tp.question || clean(raw).slice(0, 500);
      if (question && options.length >= 2) {
        parsed.push({ question, options, answer, explanation: tp.explanation, type: answer.length > 1 ? "multi" : "mcq", page: pageNo });
        log(`p${pageNo} q${i + 1}: opts=${options.length} ans=${answer.join("") || "-"}`);
        if (!answer.length) debug.push({ page: pageNo, q: i + 1, why: "no answer found", text: clean(raw).slice(0, 1800) });
      } else {
        log(`p${pageNo} q${i + 1}: FAILED opts=${options.length} raw="${short(raw, 90)}"`);
        debug.push({ page: pageNo, q: i + 1, why: "no stem or fewer than 2 options", text: clean(raw).slice(0, 1800) });
      }
    });
    return { clicked, itemCount: items.length, parsed };
  }

  // ── navigation ────────────────────────────────────────────────────────────
  function findNext() {
    const cands = [...document.querySelectorAll("button,a,[role=button]")].filter((b) => /^\s*next\s*$/i.test(clean(b.textContent)));
    return cands.find((b) => !b.disabled && b.getAttribute("aria-disabled") !== "true") || null;
  }
  function pageButton(n) {
    return [...document.querySelectorAll("button,a,[role=button]")].find((b) => clean(b.textContent) === String(n)) || null;
  }
  const pageSignature = () => short(itemsNow()[0]?.innerText || "", 200);

  async function waitForChange(before, label) {
    const deadline = Date.now() + NAV_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await sleep(400);
      const sig = pageSignature();
      if (rateLimited()) return { ok: false, why: "429" };
      if (sig && sig !== before) {
        const pm = location.pathname.match(/\/exam\/\d+\/(\d+)/);
        if (pm) currentPage = Number(pm[1]);
        await sleep(500);
        return { ok: true };
      }
    }
    if (ERROR_TEXT.test(document.body?.innerText || "")) return { ok: false, why: "429" };
    return { ok: false, why: `${label} did not change (timeout)` };
  }

  async function goNext() {
    for (let attempt = 0; attempt <= 2; attempt++) {
      const btn = findNext();
      if (!btn) return { ok: false, why: "no enabled Next button" };
      const before = pageSignature();
      btn.click();
      const r = await waitForChange(before, "next page");
      if (r.ok || r.why !== "429") return r;
      const wait = Math.min(COOLDOWN_MS * Math.pow(COOLDOWN_FACTOR, attempt), COOLDOWN_MAX_MS);
      log(`rate limited while advancing — cooling down ${Math.round(wait / 1000)}s (${attempt + 1}/3)`);
      await countdown(wait, "⏳ Rate limited between pages");
      if (stopped) return r;
    }
    return { ok: false, why: "429" };
  }

  /** Re-load the same page without reloading the document (which would kill this script). */
  async function renavigate(pageNo) {
    const before = pageSignature();
    const self = pageButton(pageNo);
    if (self) { self.click(); const r = await waitForChange(before, "same page"); if (r.ok) return r; }
    const prev = pageButton(pageNo - 1);
    const next = findNext();
    if (prev && next) {
      prev.click(); await sleep(1200);
      next.click();
      return waitForChange(before, "retry navigation");
    }
    log("could not re-navigate in place — saving everything collected so far");
    return { ok: false, why: "cannot renavigate" };
  }

  function countdown(ms, label) {
    return new Promise((resolve) => {
      const end = Date.now() + ms;
      const tick = () => {
        const left = Math.max(0, end - Date.now());
        setStatus(`${label}<br><small>${Math.ceil(left / 1000)}s remaining</small>`);
        if (left <= 0) return resolve();
        setTimeout(tick, 1000);
      };
      tick();
    });
  }

  /** Extract one page, absorbing 429s with exponential backoff. */
  async function loadPage(pageNo) {
    for (let attempt = 0; ; attempt++) {
      const res = await extractCurrentPage(pageNo);
      const limited = rateLimited();
      if (res.itemCount > 0 && !limited) return res;

      if (attempt >= MAX_RETRIES) {
        log(`page ${pageNo}: giving up after ${MAX_RETRIES} retries (${limited ? "429" : "no items"})`);
        return res;
      }
      const wait = Math.min(Math.round(COOLDOWN_MS * Math.pow(COOLDOWN_FACTOR, attempt)), COOLDOWN_MAX_MS);
      log(`page ${pageNo}: ${limited ? "RATE LIMITED (429)" : "no questions rendered"} — cooling down ${Math.round(wait / 1000)}s · retry ${attempt + 1}/${MAX_RETRIES}`);
      await countdown(wait, `⏳ ${limited ? "Rate limited (429)" : "Nothing rendered"} on page ${pageNo}`);
      if (stopped) return res;
      const nav = await renavigate(pageNo);
      if (nav.ok) { log(`page ${pageNo}: reloaded, retrying`); continue; }
      if (nav.why === "429") continue;       // the retry itself was throttled: loop
      if (!nav.ok && nav.why !== "429") return res;
    }
  }

  // ── download ──────────────────────────────────────────────────────────────
  let downloaded = false;
  function download() {
    // Dedupe by stem: a resumed run can overlap the page it stopped on.
    const seen = new Set();
    const unique = questions.filter((q) => {
      const k = q.question.toLowerCase().replace(/\W+/g, " ").trim();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const census = unique.reduce((acc, q) => {
      acc[q.type] = (acc[q.type] || 0) + 1;
      if (!q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
      return acc;
    }, {});
    const keyless = unique.filter((q) => !q.answer.length).length;

    const payload = {
      schema: 1,
      cert,
      examVersion: `examprepper exam ${examId}`,
      sourceUrl: `${location.origin}/exam/${examId}`,
      extractedAt: new Date().toISOString(),
      pages: { total: null, processed: perPage.length, complete: false, full: false, stopReason: stopped ? "stopped by user" : "range complete" },
      perPage,
      census,
      warnings: keyless ? [`${keyless} item(s) parsed without an answer key.`] : [],
      debug,
      questions: unique.map((q, i) => ({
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
    downloaded = true;
    setStatus(`✅ ${unique.length} preguntas · ${JSON.stringify(census)}<br><small>${perPage.length} página(s)${keyless ? ` · ${keyless} sin respuesta` : ""}</small>`);
    log(`saved ${unique.length} unique questions (${keyless} keyless) from ${perPage.length} page(s)`);
  }

  // ── run ───────────────────────────────────────────────────────────────────
  // Whatever happens — exception, 429 that replaces the document, a bug in this
  // file — the collected questions get saved. A failed page must never cost the
  // pages already crawled.
  const emergencySave = () => { try { download(); } catch (e) { console.log("[ep] emergency save failed", e); } };
  window.addEventListener("error", emergencySave);
  window.addEventListener("unhandledrejection", emergencySave);

  log(`examId=${examId} · starting at page ${currentPage} · cert=${cert}`);
  log(`pacing: ${PAGE_DELAY_MS}ms/page · cooldown ${COOLDOWN_MS / 1000}s ×${COOLDOWN_FACTOR}, cap ${COOLDOWN_MAX_MS / 1000}s`);

  try {
  while (!stopped) {
    setStatus(`Page ${currentPage} · ${questions.length} questions`);
    const res = await loadPage(currentPage);
    perPage.push({ page: currentPage, items: res.itemCount, revealed: res.clicked, parsed: res.parsed.length });
    questions.push(...res.parsed);
    pages++;
    saveState(currentPage);
    log(`page ${currentPage}: items=${res.itemCount} revealed=${res.clicked} parsed=${res.parsed.length}`);

    if (!res.itemCount) { log("stopping: page produced no questions after retries (saved everything)"); break; }
    if (MAX_PAGES != null && pages >= MAX_PAGES) { log(`stopping after ${MAX_PAGES} page(s) (smoke test)`); break; }
    if (stopped) break;

    await sleep(PAGE_DELAY_MS);
    const nav = await goNext();
    if (!nav.ok) { log(`stopping: ${nav.why}`); break; }
    saveState(currentPage);
  }
  } catch (e) {
    log(`ERROR: ${e && e.message ? e.message : e} — saving what we have`);
    debug.push({ why: "run threw", text: String((e && e.stack) || e).slice(0, 1200) });
  } finally {
    saveState(currentPage);
    download();
  }

  if (!stopped && pages && MAX_PAGES == null) clearState();
  return "ep done";
})();
