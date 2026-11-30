/**
 * Examprepper extractor v8 — crawls in a POPUP, not in your tab.
 *
 * WHY v7 FAILED (from the real console log):
 *     currentPage 2 -> "redirecting exam/[[id]]/[[page]] to login page..."
 *     /login -> signed in! -> currentPage 2 -> currentPage 1
 * The site's auth guard bounces EVERY client-side page change through /login, and
 * after the bounce it lands on the wrong page. So driving pagination inside one
 * document is impossible — it is the same guard that killed the iframes in v3.
 *
 * WHAT v8 DOES INSTEAD
 *   It opens ONE popup and simply points it at /exam/34/1, then /exam/34/2, … Each
 *   navigation is a FULL document load, exactly like you opening the page
 *   yourself: the auth guard runs from scratch, resolves ("signed in!"), and the
 *   right page renders. Your own tab is never navigated, so this script survives
 *   the whole crawl.
 *
 *   Same-origin, so the popup's DOM is readable and its buttons are clickable.
 *
 * KEPT FROM v7 (all earned): reveal one-at-a-time with re-query after each click
 * (stale nodes cost v4 nine of fifteen answers), options parsed from the DOM,
 * the answer looked up in three places, 429 detection that ignores "429" inside
 * a question stem, exponential cooldown, per-page sessionStorage persistence,
 * try/finally + error handlers so nothing is ever lost, and resume-on-repaste.
 *
 * HOW TO RUN
 *   1. Open any page of the exam while signed in, e.g. /exam/34/1
 *   2. F12 -> Console -> (type "allow pasting" + Enter the first time)
 *   3. Paste this file, press Enter
 *   4. CLICK "Start crawl" in the panel. The click matters: browsers only allow a
 *      popup from a real user gesture. Allow popups for this site if asked.
 *   5. Leave it alone. The popup walks the pages; this tab does the parsing.
 */
(async () => {
  "use strict";

  // ── configuration ─────────────────────────────────────────────────────────
  const MAX_PAGES = null;          // null = whole exam. 3 = smoke test.
  const PAGE_DELAY_MS = 4000;      // pause between pages (grows after a 429, decays on success)
  const PAGE_DELAY_MAX_MS = 20000;
  const PACING_GROWTH = 1.6;       // applied after every 429
  const PACING_DECAY = 0.85;       // applied after 3 clean pages in a row
  const REVEAL_WAIT_MS = 1200;     // after the last Show Answer click
  const LOAD_TIMEOUT_MS = 35000;   // waiting for a page to render questions
  const COOLDOWN_MS = 45000;       // first 429 wait (30s was not enough: page 16 needed two)
  const COOLDOWN_FACTOR = 1.8;
  const COOLDOWN_MAX_MS = 300000;
  const MAX_RETRIES = 6;
  const CERT = "";                 // "" = detect from the title

  // ── helpers ───────────────────────────────────────────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  const short = (s, n = 110) => { const t = clean(s).replace(/\n/g, " "); return t.length > n ? t.slice(0, n) + "…" : t; };

  // ── panel ─────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:99999;background:#161a24;color:#fff;border:3px solid #4c9be8;padding:16px;border-radius:10px;width:510px;font:13px/1.45 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5)";
  panel.innerHTML =
    '<h3 style="margin:0 0 8px;color:#4c9be8;font-size:15px">Examprepper extractor v8</h3>' +
    '<div id="ep-status">Ready.</div>' +
    '<div id="ep-log" style="margin-top:8px;font:11px/1.4 monospace;color:#9fb3c8;background:#0d1117;padding:8px;border-radius:4px;max-height:200px;overflow:auto;white-space:pre-wrap"></div>' +
    '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="ep-start" style="background:#2f6b9c;border:0;color:#fff;padding:8px 14px;border-radius:6px;cursor:pointer;font-weight:bold">Start crawl</button>' +
    '<button id="ep-stop" style="background:#b4402f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Stop &amp; save</button>' +
    '<button id="ep-save" style="background:#2f6b4f;border:0;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer">Download now</button>' +
    "</div>";
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#ep-status");
  const logEl = panel.querySelector("#ep-log");
  const setStatus = (h) => (statusEl.innerHTML = h);
  const log = (m) => { logEl.textContent += `${m}\n`; logEl.scrollTop = logEl.scrollHeight; console.log("[ep]", m); };
  let stopped = false;
  panel.querySelector("#ep-stop").addEventListener("click", () => { stopped = true; log("stop requested — saving what we have"); });

  // ── identity ──────────────────────────────────────────────────────────────
  const m = location.pathname.match(/\/exam\/(\d+)(?:\/(\d+))?/);
  if (!m) { setStatus("❌ Open an exam page first, e.g. /exam/34/1"); return; }
  const examId = m[1];
  const startPage = Number(m[2] || 1);
  /**
   * Map the page onto a workspace folder. Exam codes appear in the title for AWS
   * and Microsoft exams ("... SAP-C02"), but Databricks pages only say
   * "Databricks Certified Data Analyst Associate" — that produced cert=UNKNOWN and
   * the download was named UNKNOWN_examprepper_questions.json. Databricks titles
   * are matched explicitly; the folder name (not the exam code) is what the rest of
   * this repo keys on.
   */
  const CERT_PATTERNS = [
    [/solutions architect[^]*professional[^]*sap-c03/i, "SAPC03"],
    [/solutions architect[^]*professional[^]*sap-c02/i, "SAPC02"],
    [/solutions architect[^]*associate[^]*saa-c03/i, "SAAC03"],
    [/cloud practitioner[^]*clf-c02/i, "CLFC02"],
    [/data analyst[^]*associate/i, "DATABRICKSDA"],
    [/data engineer[^]*associate/i, "DATABRICKSDE"],
    [/databricks/i, "DATABRICKSDA"],
  ];
  const detectCert = () => {
    if (CERT && !CERT.includes("{")) return CERT;
    if (window.CERT_CODE) return String(window.CERT_CODE).toUpperCase();
    const hay = `${document.title} ${document.body?.innerText?.slice(0, 400) || ""}`;
    for (const [re, code] of CERT_PATTERNS) if (re.test(hay)) return code;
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
  let consecutiveEmpty = 0;
  let pageDelay = PAGE_DELAY_MS;   // grows after a 429, decays after clean pages
  let cleanStreak = 0;
  let expectedPerPage = 0;         // the fullest page seen so far
  let partialRetries = 0;

  const saveState = (nextPage) => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ cert, examId, questions, perPage, debug, nextPage, savedAt: new Date().toISOString() })); }
    catch (e) { log("warn: could not persist (" + e.message + ")"); }
  };
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) {
      const st = JSON.parse(raw);
      if (Array.isArray(st.questions) && st.questions.length) {
        questions.push(...st.questions);
        (st.perPage || []).forEach((p) => perPage.push(p));
        (st.debug || []).forEach((d) => debug.push(d));
        log(`resumed: ${questions.length} questions already collected (last saved page ${st.nextPage})`);
      }
    }
  } catch (e) { log("warn: could not read saved state (" + e.message + ")"); }

  // ── parsing (identical rules to v7, now doc-scoped) ───────────────────────
  const OPT_LINE = /^([A-F])[.)\]:\-]\s*([\s\S]+)$/;

  // ── PURE TEXT PARSING (BEGIN) — extracted verbatim by tests/examprepper-parse.test.mjs ──
  /**
   * The site has NO answer key. "Show Answer" opens a comments thread, and the
   * only answers in it are community ones:
   *     Selected Answer: A     (that commenter's choice)
   *     Correct Answer: A      (a commenter asserting the key)
   * So the key has to be DERIVED and its confidence RECORDED — never assumed.
   * "Selected Answer" counts 1, "Correct Answer" counts 2 (an explicit claim of
   * the key outranks a personal pick), and an item whose community never agrees
   * is left keyless instead of being graded on one stranger's guess.
   */
  function votesFromText(text) {
    const votes = {};
    const add = (letters, weight) => { for (const L of letters) votes[L] = (votes[L] || 0) + weight; };
    for (const m of text.matchAll(/Selected\s+Answers?\s*:\s*([A-F](?:\s*,\s*[A-F])*)/gi)) add(m[1].match(/[A-F]/g), 1);
    for (const m of text.matchAll(/(?<!Selected\s)Correct\s+Answers?\s*:\s*([A-F](?:\s*,\s*[A-F])*)/gi)) add(m[1].match(/[A-F]/g), 2);
    return votes;
  }

  /**
   * Turn a vote tally into an answer + a confidence, restricted to letters that
   * actually exist among the parsed options.
   */
  function pickAnswer(votes, validLetters, minAgreement = 0.5, minVotes = 2) {
    const entries = Object.entries(votes).filter(([L]) => validLetters.has(L));
    const total = entries.reduce((a, [, v]) => a + v, 0);
    if (!entries.length || total < minVotes) return { answer: [], agreement: 0, total, votes };
    const max = Math.max(...entries.map(([, v]) => v));
    // Letters tied with the leader (within 30%) survive, so "Choose two" items work.
    const answer = entries.filter(([, v]) => v >= Math.max(2, max * 0.7)).map(([L]) => L).sort();
    const chosen = entries.filter(([L]) => answer.includes(L)).reduce((a, [, v]) => a + v, 0);
    return { answer, agreement: total ? chosen / total : 0, total, votes };
  }

  /**
   * Parse the discussion thread.
   *
   * The thread is separated by "[-]" markers; each block is
   *     [-], username, "N points", "X ago", then the comment body.
   * The FIRST block is the question itself and is dropped.
   *
   * Comments are stored verbatim (bounded) because they are the only reasoning
   * this site offers — and because a stem that swallows them is unusable.
   */
  function threadFromText(text) {
    const blocks = String(text).split(/\[-\]/).slice(1);
    const out = [];
    for (const block of blocks) {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (!lines.length) continue;
      let user = /^[\w .\-]{2,40}$/.test(lines[0]) && !/^(Selected|Correct)\s/.test(lines[0]) ? lines[0] : "";
      let i = user ? 1 : 0;
      let points = null, ago = "";
      if (i < lines.length && /^\d+\s+points?$/i.test(lines[i])) { points = Number(lines[i].replace(/\D+/g, "")); i++; }
      if (i < lines.length && /^((about|almost|over|more than|less than)\s+)?\d+\s+(year|month|week|day|hour)s?\s+ago$/i.test(lines[i])) { ago = lines[i]; i++; }
      let body = lines.slice(i).join(" ").trim();
      if (!body) continue;
      // Single-line blocks (the whole comment on one line) still carry the
      // username / "N points" / "X ago" prefix — peel it off here.
      if (!points && !ago) {
        const m = body.match(/^(\S.{0,39}?)\s+(\d+)\s+points?\s+((?:about|almost|over|more than|less than)?\s*\d+\s+(?:year|month|week|day|hour)s?\s+ago)\s+([\s\S]+)$/i);
        if (m) { user = m[1]; points = Number(m[2]); ago = m[3]; body = m[4]; }
      }
      body = body.replace(/\s*(?:Hide|Show)\s+Answer\s*$/i, "").trim();
      // The commenter's own vote line is metadata, not reasoning: drop it so the
      // stored body (which becomes the item's explanation) starts at the argument.
      body = body.replace(/^(?:Selected|Correct)\s+Answers?\s*:\s*[A-F](?:\s*,\s*[A-F])*\s*/i, "").trim();
      out.push({ user: String(user || "").slice(0, 40), points, ago: String(ago || "").slice(0, 40), text: body.slice(0, 1200) });
      if (out.length >= 40) break;
    }
    return out;
  }

  /**
   * PL-300 (and any exam with lab-style questions) mixes in HOTSPOT, DRAG DROP
   * and BUILD LIST items, which have NO A/B/C/D options — 34 of its first 80
   * items. Treating "fewer than 2 options" as a parse failure discarded them and,
   * worse, a page of five such items produced parsed=0 and stopped the crawl.
   */
  // The label never sits at the very start of an item: the text is
  // "Question 41 HOTSPOT - …". Anchoring without that prefix silently matched
  // nothing, so 34 of PL-300's first 80 items were still logged as FAILED.
  const INTERACTIVE_PREFIX = /^(?:Question\s+\d+\s*)?(HOTSPOT|DRAG DROP|DRAG AND DROP|BUILD LIST|HOT AREA|CASE STUDY|SIMULATION|LIVE)\b\s*[-–:]?\s*/i;
  function interactiveType(text) {
    const m = String(text).match(INTERACTIVE_PREFIX);
    if (!m) return null;
    return m[1].toUpperCase().replace(/\s+AND\s+/g, " ").replace(/\s+/g, " ");
  }

  /** Strip the "HOTSPOT - " style label so the stem reads as a question. */
  function stripInteractiveLabel(text) {
    return String(text).replace(INTERACTIVE_PREFIX, "").trim();
  }

  /** The longest comment body is the closest thing to an explanation on this site. */
  function bestComment(text) {
    const parts = text.split(/\[-\]/).slice(1); // first chunk is stem + options
    const bodies = parts.map((p) => p
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !/^\d+\s+points?$/i.test(l) && !/^(about|almost|over|more than|less than)?\s*\d+\s+(year|month|week|day|hour)s?\s+ago$/i.test(l) && !/^(?:Selected|Correct)\s+Answers?\s*:/i.test(l))
      .slice(1)                       // drop the username line
      .join(" ")
      .trim()
    ).filter(Boolean);
    if (!bodies.length) return "";
    return bodies.sort((a, b) => b.length - a.length)[0].slice(0, 3000);
  }

  const ERROR_TEXT = /\b429\b|too many requests|rate limit|too many attempts/i;

  function parseQuestionText(raw) {
    // Cut the discussion off FIRST: 152 of 530 items in the first full crawl had
    // usernames, "N points", "ago" and whole comments appended to the stem.
    const text = clean(String(raw).split(/\[-\]/)[0]);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const startIdx = lines.findIndex((l) => /^question\s+\d+/i.test(l));
    const body = startIdx >= 0 ? lines.slice(startIdx + 1) : lines.slice();
    const cutIdx = body.findIndex((l) => /^(correct\s*answers?|answer|explanation)\b/i.test(l));
    const mainPart = cutIdx >= 0 ? body.slice(0, cutIdx) : body;
    const tail = (cutIdx >= 0 ? body.slice(cutIdx) : []).join("\n");

    const stemLines = [];
    let options = [];
    // Some pages split a choice across two nodes, so the letter arrives on its own
    // line ("A.") and the text on the next one — the DP-700 page prints options as
    // a two-column table, which flattens to exactly that. Remember the bare letter
    // and bind it to the following line instead of dropping both.
    const BARE_OPT = /^([A-F])[.)\]:\-]?$/;
    let pendingLetter = null;
    for (const line of mainPart) {
      const bare = line.match(BARE_OPT);
      if (bare) { pendingLetter = bare[1]; continue; }
      const o = line.match(OPT_LINE);
      if (o && clean(o[2]).length > 0) { options.push({ value: o[1], text: clean(o[2]) }); pendingLetter = null; continue; }
      if (pendingLetter) { options.push({ value: pendingLetter, text: clean(line) }); pendingLetter = null; continue; }
      if (options.length) { options[options.length - 1].text = clean(options[options.length - 1].text + " " + line); continue; }
      stemLines.push(line);
    }
    // "Show Answer" / "Hide Answer" sits right after the last choice, so it lands in
    // that option's text. Strip it, exactly as the stem is stripped below.
    for (const o of options) o.text = o.text.replace(/\s*(?:Hide|Show)\s+Answer\s*$/i, "").trim();
    let stem = clean(stemLines.join(" ")).replace(/\s*(?:Hide|Show)\s+Answer\s*$/i, "").trim();
    if (options.length < 2) {
      const candidates = stem.split(/\s+(?=[A-F][.)]\s)/).map((s) => s.trim()).filter((s) => /^[A-F][.)]\s/.test(s));
      if (candidates.length >= 2) {
        const firstIdx = stem.search(/\s+(?=[A-F][.)]\s)/);
        options = candidates.map((s) => { const mm = s.match(/^([A-F])[.)]\s*([\s\S]*)$/); return mm ? { value: mm[1], text: clean(mm[2]) } : null; }).filter(Boolean);
        stem = clean(firstIdx > 0 ? stem.slice(0, firstIdx) : stem);
      }
    }
    let answer = [];
    const ansMatch = tail.match(/correct\s*answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      tail.match(/answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
      tail.match(/([A-F](?:\s*[,/&]\s*[A-F])*)\s*$/);
    if (ansMatch) answer = [...new Set(ansMatch[1].match(/[A-F]/g) || [])].sort();
    const explIdx = tail.search(/explanation/i);
    const explanation = explIdx >= 0 ? clean(tail.slice(explIdx).replace(/^explanation\s*[:\-]?\s*/i, "")).slice(0, 4000) : "";
    return { question: stem, options, answer, explanation };
  }
  // ── PURE TEXT PARSING (END) ──

  function answerFromDom(el) {
    const text = clean(el.innerText || "");
    const explicit = text.match(/correct\s*answers?\s*[:\-]?\s*([A-F](?:\s*[,/&]\s*[A-F])*)/i) ||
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
      .map((n) => ({ t: clean(n.innerText || n.textContent || "") }))
      .filter(({ t }) => /^[A-F][.)\]:\-]\s+\S/.test(t) && t.length < 600);
    const seen = new Map();
    for (const { t } of marked) {
      // One element may carry several choices: "A. Excel Workbook\nB. Text/CSV\nC. Folder".
      // That produced an option A whose text was the whole list.
      if ((t.match(/[A-F][.)]/g) || []).length > 1 && /\n/.test(t)) {
        for (const part of t.split(/\n+/)) {
          const mm = part.match(/^([A-F])[.)\]:\-]\s*([\s\S]*)$/);
          if (mm && clean(mm[2]) && !seen.has(mm[1])) seen.set(mm[1], clean(mm[2]));
        }
        continue;
      }
      const mm = t.match(/^([A-F])[.)\]:\-]\s*([\s\S]*)$/);
      if (mm && !seen.has(mm[1])) seen.set(mm[1], clean(mm[2]));
    }
    const out = [];
    for (const L of "ABCDEF") { if (!seen.has(L)) break; out.push({ value: L, text: seen.get(L) }); }
    return out;
  }

  function imagesIn(el) {
    return [...el.querySelectorAll("img")]
      .map((i) => i.currentSrc || i.src || "")
      .filter((u) => /^https?:/i.test(u))
      .slice(0, 12);
  }

  function itemsIn(doc) {
    let items = [...doc.querySelectorAll(".chakra-accordion__item")];
    if (!items.length) {
      items = [...doc.querySelectorAll("div,section,article,li")].filter(
        (el) => /^question\s+\d+/i.test(clean(el.textContent)) && clean(el.textContent).length < 6000
      );
    }
    return items;
  }

  /** Click ONE Show Answer, then RE-QUERY — the accordion re-renders on each click. */
  async function revealAllIn(win) {
    let clicked = 0;
    for (let guard = 0; guard < 40; guard++) {
      let btn = null;
      try {
        btn = [...win.document.querySelectorAll("button,a,[role=button]")].find(
          (b) => /^show answer$/i.test(clean(b.textContent)) && !b.dataset.epClicked
        );
      } catch { return clicked; } // document replaced mid-click
      if (!btn) break;
      btn.dataset.epClicked = "1";
      try { btn.click(); clicked++; } catch {}
      await sleep(220);
    }
    if (clicked) await sleep(REVEAL_WAIT_MS);
    return clicked;
  }

  /**
   * Comments arrive after the reveal (the thread is fetched, not server-rendered).
   * Poll until the page shows "N points" markers or until the budget runs out, so a
   * slow thread is captured instead of stored as an empty discussion.
   */
  async function waitForThreads(win, budgetMs = 6000) {
    const deadline = Date.now() + budgetMs;
    let saw = 0;
    while (Date.now() < deadline) {
      let text = "";
      try { text = win.document.body?.innerText || ""; } catch { return saw; }
      const markers = (text.match(/\b\d+\s+points?\b/g) || []).length;
      if (markers > 0) {
        // give the thread one more beat to finish rendering, then stop
        await sleep(400);
        return markers;
      }
      saw = markers;
      await sleep(300);
    }
    return saw;
  }

  function parsePage(win, pageNo) {
    const doc = win.document;
    const items = itemsIn(doc);
    const parsed = [];
    items.forEach((el, i) => {
      const raw = el.innerText || el.textContent || "";
      const tp = parseQuestionText(raw);
      const domOpts = optionsFromDom(el);
      const options = domOpts.length >= 2 ? domOpts : tp.options;
      const valid = new Set(options.map((o) => o.value));
      const picked = pickAnswer(votesFromText(clean(raw)), valid);
      // If the thread HAS votes but they do not agree, that is the answer: "no key".
      // Falling back to prose in that case is what produced `ans=X [0% of 1]` —
      // a letter scraped out of a sentence, presented as if a person had chosen it.
      // Prose parsing is only allowed when nobody voted at all.
      const hasVotes = picked.total > 0;
      const rawAnswer = picked.answer.length
        ? picked.answer
        : hasVotes
          ? []
          : (answerFromDom(el).length ? answerFromDom(el) : tp.answer);
      const question = tp.question || clean(raw).slice(0, 500);
      const images = imagesIn(el);
      const bodyText = clean(String(raw).split(/\[-\]/)[0]);
      const itype = interactiveType(bodyText);
      // Sanity: an answer letter that is not among the parsed options is a parse
      // artefact (e.g. "ans=F" with only A–D, taken from an "F." in the prose).
      // Dropping it is safe: the item becomes study-only instead of wrongly graded.
      const validLetters = new Set(options.map((o) => o.value));
      const answer = rawAnswer.filter((L) => validLetters.has(L));
      const dropped = rawAnswer.filter((L) => !validLetters.has(L));
      if (question && options.length >= 2) {
        const explanation = tp.explanation || bestComment(clean(raw));
        const discussion = threadFromText(raw);
        parsed.push({ question, options, answer, explanation, discussion, images, type: answer.length > 1 ? "multi" : "mcq", page: pageNo,
          communityVotes: picked.votes, agreement: Number(picked.agreement.toFixed(2)), votesTotal: picked.total });
        const conf = picked.total ? `${Math.round(picked.agreement * 100)}% of ${picked.total}` : "no votes";
        log(`p${pageNo} q${i + 1}: opts=${options.length} ans=${answer.join("") || "-"} [${conf}]${dropped.length ? ` (dropped ${dropped.join("")})` : ""}`);
        if (dropped.length) debug.push({ page: pageNo, q: i + 1, why: `answer letter(s) ${dropped.join("")} not among options ${[...validLetters].join("")}`, text: clean(raw).slice(0, 1800) });
        if (!answer.length) debug.push({ page: pageNo, q: i + 1, why: hasVotes ? `votes too weak (${JSON.stringify(picked.votes)})` : "no votes and no key in prose", text: clean(raw).slice(0, 1800) });
      } else if (itype) {
        // HOTSPOT / DRAG DROP / BUILD LIST: genuine questions with no A–D options.
        // They cannot be graded here, but they are study material — and they must
        // not count as a failed page (that is what stopped the PL-300 crawl at 16).
        const discussion = threadFromText(raw);
        parsed.push({
          question: stripInteractiveLabel(bodyText).slice(0, 4000), options: [], answer: [],
          explanation: bestComment(clean(raw)), discussion, images,
          type: "interactive", interactiveType: itype,
          communityVotes: votesFromText(clean(raw)), agreement: null, votesTotal: 0, page: pageNo,
        });
        log(`p${pageNo} q${i + 1}: ${itype} · interactive · comments=${discussion.length}${images.length ? ` · imgs=${images.length}` : ""}`);
        debug.push({ page: pageNo, q: i + 1, why: `${itype} captured as interactive/study-only`, text: clean(raw).slice(0, 1800) });
      } else {
        log(`p${pageNo} q${i + 1}: FAILED opts=${options.length} raw="${short(raw, 90)}"`);
        debug.push({ page: pageNo, q: i + 1, why: "no stem or <2 options", text: clean(raw).slice(0, 1800) });
      }
    });
    return parsed;
  }

  // ── popup driving ─────────────────────────────────────────────────────────
  let workerWin = null;
  const pageUrl = (n) => `${location.origin}/exam/${examId}/${n}`;

  /** Point the popup at a page and wait until the questions are rendered. */
  async function loadInPopup(pageNo) {
    if (!workerWin || workerWin.closed) throw new Error("popup is closed");
    const want = `/exam/${examId}/${pageNo}`;
    try { workerWin.location.href = pageUrl(pageNo); } catch (e) { throw new Error("cannot navigate popup: " + e.message); }

    const deadline = Date.now() + LOAD_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await sleep(500);
      let doc, path;
      try { doc = workerWin.document; path = workerWin.location.pathname; } catch { continue; } // mid-navigation
      if (!doc || doc.readyState === "loading") continue;
      if (path.startsWith("/login")) continue;                      // the auth guard's detour; it returns by itself
      const items = itemsIn(doc);
      if (items.length && path === want) return { ok: true, doc };
      const text = doc.body ? doc.body.innerText : "";
      if (!items.length && ERROR_TEXT.test(text)) return { ok: false, why: "429" };
    }
    // Timed out: decide what it was
    try {
      const text = workerWin.document.body ? workerWin.document.body.innerText : "";
      if (ERROR_TEXT.test(text)) return { ok: false, why: "429" };
      if (workerWin.location.pathname.startsWith("/login")) return { ok: false, why: "login" };
    } catch {}
    return { ok: false, why: "timeout" };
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

  // ── download ──────────────────────────────────────────────────────────────
  function download() {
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
      schema: 1, cert,
      examVersion: `examprepper exam ${examId}`,
      sourceUrl: `${location.origin}/exam/${examId}`,
      extractedAt: new Date().toISOString(),
      pages: { total: null, processed: perPage.length, complete: false, full: false, stopReason: stopped ? "stopped by user" : "range complete" },
      perPage, census,
      warnings: keyless ? [`${keyless} item(s) parsed without an answer key.`] : [],
      debug,
      questions: unique.map((q, i) => ({
        id: i + 1, md5: null,
        examVersion: `examprepper exam ${examId}`,
        question: q.question,
        options: q.options.map((o) => ({ value: o.value, text: o.text, images: [] })),
        answer: q.answer, correctRaw: q.answer.join(","),
        interactiveType: q.interactiveType || null,
        images: q.images || [],
        explanation: q.explanation,
        discussion: q.discussion || [],
        discussionCount: (q.discussion || []).length,
        communityVotes: q.communityVotes || {},
        agreement: q.agreement ?? null,
        answerSource: q.type === "interactive" ? "none (interactive)" : "community-vote",
        images: [], expImages: [], selects: [],
        type: q.type,
        sourceUrl: `${location.origin}/exam/${examId}/${q.page}`,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${certSlug}_examprepper_questions.json`;
    a.click();
    setStatus(`✅ ${unique.length} preguntas · ${JSON.stringify(census)}<br><small>${perPage.length} página(s)${keyless ? ` · ${keyless} sin respuesta` : ""}</small>`);
    log(`saved ${unique.length} unique questions (${keyless} keyless) from ${perPage.length} page(s)`);
  }
  panel.querySelector("#ep-save").addEventListener("click", () => download());

  // ── the crawl, started by a real click so the popup is allowed ────────────
  async function crawl() {
    const emergency = () => { try { download(); } catch (e) { console.log("[ep] emergency save failed", e); } };
    window.addEventListener("error", emergency);
    window.addEventListener("unhandledrejection", emergency);

    log(`examId=${examId} · cert=${cert} · starting at page ${startPage} · pacing ${PAGE_DELAY_MS}ms`);
    try {
      for (let page = startPage; !stopped; page++) {
        setStatus(`Page ${page} · ${questions.length} questions`);
        let res = { ok: false, why: "not attempted" };

        for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
          res = await loadInPopup(page);
          if (res.ok) break;
          if (res.why === "login") { log(`page ${page}: login detour, retrying in 10s`); await countdown(10000, "⏳ Login detour"); continue; }
          if (stopped) break;
          const wait = Math.min(Math.round(COOLDOWN_MS * Math.pow(COOLDOWN_FACTOR, attempt)), COOLDOWN_MAX_MS);
          // Waiting is only half the fix: the limiter counts requests per window,
          // so the next pages must also be spaced further apart or the same wall
          // reappears five pages later (which is exactly what happened at pages 6,
          // 11 and 16 of this run).
          pageDelay = Math.min(PAGE_DELAY_MAX_MS, Math.round(pageDelay * PACING_GROWTH));
          cleanStreak = 0;
          log(`page ${page}: ${res.why === "429" ? "RATE LIMITED (429)" : res.why} — cooling down ${Math.round(wait / 1000)}s (${attempt + 1}/${MAX_RETRIES}) · pacing now ${pageDelay}ms`);
          await countdown(wait, `⏳ ${res.why === "429" ? "Rate limited (429)" : res.why} on page ${page}`);
          if (stopped) break;
        }

        if (!res.ok) { log(`page ${page}: giving up after retries (${res.why}) — saving everything`); break; }

        const revealed = await revealAllIn(workerWin);
    // The discussion is fetched after the reveal, so a fixed short wait captures
    // an empty thread. Page 16 of the Databricks exam stored a question with ZERO
    // comments for exactly this reason.
    await waitForThreads(workerWin);
        const parsed = parsePage(workerWin, page);
        const pageItems = itemsIn(workerWin.document).length;
        perPage.push({ page, items: pageItems, revealed, parsed: parsed.length });
        expectedPerPage = Math.max(expectedPerPage, pageItems);
        cleanStreak++;
        if (cleanStreak >= 3 && pageDelay > PAGE_DELAY_MS) {
          pageDelay = Math.max(PAGE_DELAY_MS, Math.round(pageDelay * PACING_DECAY));
          cleanStreak = 0;
          log(`pacing eased to ${pageDelay}ms`);
        }
        // A page that renders 1 item where every previous page rendered 5 was cut
        // short by the limiter, not finished. Accepting it silently loses questions
        // (page 16 of the Databricks run yielded 1 of 5 and the crawl moved on).
        if (parsed.length && expectedPerPage >= 3 && parsed.length < expectedPerPage && partialRetries < 2 && !stopped) {
          partialRetries++;
          pageDelay = Math.min(PAGE_DELAY_MAX_MS, Math.round(pageDelay * PACING_GROWTH));
          log(`page ${page}: only ${parsed.length} of ~${expectedPerPage} items rendered — treating as throttled, retrying (${partialRetries}/2) · pacing now ${pageDelay}ms`);
          // undo what this page contributed, then wait and redo it
          perPage.pop();
          consecutiveEmpty = 0;
          await countdown(COOLDOWN_MS, `⏳ Partial page ${page}`);
          continue;
        }
        partialRetries = 0;
        questions.push(...parsed);
        pages++;
        saveState(page);
        const assetCount = parsed.reduce((a, q) => a + (q.images || []).length, 0);
        log(`page ${page}: items=${perPage[perPage.length - 1].items} revealed=${revealed} parsed=${parsed.length} · assets=${assetCount} · total ${questions.length}`);

        // An empty page means the site did not render (login bounce / end of exam).
        // A page of interactive items parses plenty — it just has no options.
        consecutiveEmpty = parsed.length ? 0 : consecutiveEmpty + 1;
        if (consecutiveEmpty >= 2) { log("stopping: two consecutive pages produced nothing"); break; }
        if (MAX_PAGES != null && pages >= MAX_PAGES) { log(`stopping after ${MAX_PAGES} page(s) (smoke test)`); break; }
        await sleep(pageDelay);
      }
    } catch (e) {
      log(`ERROR: ${e && e.message ? e.message : e} — saving`);
      debug.push({ why: "run threw", text: String((e && e.stack) || e).slice(0, 1200) });
    } finally {
      saveState(startPage + pages);
      download();
      try { if (workerWin && !workerWin.closed) workerWin.close(); } catch {}
    }
    if (!stopped && pages && MAX_PAGES == null) { try { sessionStorage.removeItem(STORE_KEY); } catch {} }
  }

  panel.querySelector("#ep-start").addEventListener("click", () => {
    // Open the popup INSIDE the click handler: browsers only permit that here.
    workerWin = window.open(pageUrl(startPage), "ep_worker", "width=1100,height=900");
    if (!workerWin) { setStatus("❌ Popup blocked — allow popups for this site, then click Start again."); return; }
    crawl();
  });

  setStatus(`Ready · ${questions.length ? questions.length + " questions resumed · " : ""}click <b>Start crawl</b>`);
  return "click Start crawl in the panel";
})();
