/**
 * Exam view: the full-fidelity simulated exam.
 *
 * Renders the exam intro, a random-access question screen (palette, flag,
 * Previous/Next, global countdown), the end-of-section review list, and the
 * score report. It only *shows* state and manages the local selection; the
 * server calls live in app.js, which is the only module that talks to the API.
 */
import { el } from "./spa-dom.js";
import { store, toggleSelection, isMultiSelect, formatTimer, stemClass, mockSummary, parseCaseStudy } from "./spa-store.js";
import { imageSrc } from "./spa-logic.js";
import { renderInteractive, isInteractive, collectInteractive, isInteractiveComplete } from "./spa-interactive.js";

let examQuestionKey = "";
let caseParsed = null;
let caseActiveTab = "";
let caseImages = [];

function showSection(name) {
  el.examIntro.hidden = name !== "intro";
  el.examQuestion.hidden = name !== "question";
  el.examReview.hidden = name !== "review";
  el.examResults.hidden = name !== "results";
}

function stopExamTimer() {
  if (store.timerHandle) clearInterval(store.timerHandle);
  store.timerHandle = null;
  el.examTimer.textContent = "";
}

function startExamTimer(meta) {
  stopExamTimer();
  const deadline = Number(meta?.deadline) || 0;
  const tick = () => {
    if (!store.state || store.state.mode !== "exam") return;
    if (deadline) el.examTimer.textContent = `${formatTimer((deadline - Date.now()) / 1000)} left`;
  };
  tick();
  store.timerHandle = setInterval(tick, 1000);
}

function setExamStemSize(node, text) {
  node.classList.remove("stem-long", "stem-xlong");
  const cls = stemClass(text);
  if (cls) node.classList.add(cls);
}

function renderExamImages(images) {
  el.examImages.replaceChildren();
  for (const im of images || []) {
    const src = imageSrc(im);
    if (!src) continue;
    const fig = document.createElement("figure");
    fig.className = "exhibit";
    const img = document.createElement("img");
    img.src = src;
    img.alt = im.label || "exhibit";
    img.loading = "lazy";
    img.addEventListener("click", () => window.open(img.src, "_blank", "noopener"));
    const cap = document.createElement("figcaption");
    cap.textContent = im.label || "exhibit";
    fig.append(img, cap);
    el.examImages.append(fig);
  }
  el.examImages.hidden = !el.examImages.children.length;
}

function renderExamOptions(q) {
  el.examOptions.replaceChildren();
  for (const opt of q.options || []) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.dataset.value = opt.value;
    b.setAttribute("aria-pressed", store.selected.has(opt.value) ? "true" : "false");
    if (store.selected.has(opt.value)) b.classList.add("selected");
    const key = document.createElement("span");
    key.className = "key";
    key.textContent = opt.value;
    const text = document.createElement("span");
    text.textContent = opt.text || "(image option)";
    b.append(key, text);
    b.addEventListener("click", () => examToggleOption(opt.value));
    el.examOptions.append(b);
  }
}

export function examToggleOption(value) {
  if (!store.state || store.state.mode !== "exam" || store.state.phase !== "question") return;
  if (isInteractive(store.state.q?.type)) return;
  store.selected = toggleSelection(store.selected, value, isMultiSelect(store.state));
  updateExamSelectionUI();
}

export function updateExamSelectionUI() {
  for (const b of el.examOptions.querySelectorAll(".option")) {
    const on = store.selected.has(b.dataset.value);
    b.classList.toggle("selected", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

function renderExamPalette(ex) {
  el.examPalette.replaceChildren();
  for (const p of ex.palette || []) {
    const b = document.createElement("button");
    b.type = "button";
    // The server marks the question you are on as "current"; a flag on the
    // current question must still be visible, so add the flagged class too.
    const isFlagged = p.flagged === true || p.state === "flagged" || (p.i === ex.index && ex.flagged === true);
    const isAnswered = p.answered === true || p.state === "answered";
    b.className = "exam-palette-cell " + (p.series ? "series" : p.caseStudy ? "case" : p.state || "unanswered")
      + (isAnswered ? " answered" : "") + (isFlagged ? " flagged" : "");
    b.textContent = String(p.i + 1);
    b.dataset.index = String(p.i);
    if (isFlagged) b.title = `Question ${p.i + 1} (flagged for review)`;
    if (p.series) {
      b.disabled = true;
      b.title = "Question series — cannot return to it";
    } else if (p.caseStudy) {
      b.title = `Case study — question ${p.i + 1}`;
    } else {
      b.title = `Question ${p.i + 1} (${p.state})`;
    }
    el.examPalette.append(b);
  }
}

function renderCaseTabBody(tab) {
  el.examCaseBody.replaceChildren();
  const segments = tab.segments?.length ? tab.segments : [{ kind: "text", text: tab.body }];
  for (const seg of segments) {
    if (seg.kind === "exhibit") {
      const im = caseImages[seg.exhibit];
      if (im) {
        const fig = document.createElement("figure");
        fig.className = "exhibit inline";
        const img = document.createElement("img");
        img.src = imageSrc(im);
        img.alt = `Exhibit ${seg.exhibit + 1}`;
        img.loading = "lazy";
        img.addEventListener("click", () => window.open(img.src, "_blank", "noopener"));
        const cap = document.createElement("figcaption");
        cap.textContent = `Exhibit ${seg.exhibit + 1}`;
        fig.append(img, cap);
        el.examCaseBody.append(fig);
      } else {
        const note = document.createElement("span");
        note.className = "muted";
        note.textContent = " [exhibit not available] ";
        el.examCaseBody.append(note);
      }
    } else {
      el.examCaseBody.append(document.createTextNode(seg.text + "\n"));
    }
  }
}

function renderCaseStudy(parsed, images) {
  caseParsed = parsed;
  caseImages = images || [];
  el.examCaseTitle.textContent = parsed.title || "";
  el.examCaseTabs.replaceChildren();
  for (const t of parsed.tabs) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "exam-case-tab";
    b.textContent = t.label;
    b.dataset.tab = t.id;
    b.addEventListener("click", () => selectCaseTab(t.id));
    el.examCaseTabs.append(b);
  }
  const active = parsed.tabs.find((t) => t.id === caseActiveTab) || parsed.tabs[0];
  caseActiveTab = active.id;
  for (const b of el.examCaseTabs.querySelectorAll(".exam-case-tab")) b.classList.toggle("active", b.dataset.tab === caseActiveTab);
  renderCaseTabBody(active);
}

function selectCaseTab(id) {
  if (!caseParsed) return;
  const t = caseParsed.tabs.find((x) => x.id === id);
  if (!t) return;
  caseActiveTab = id;
  for (const b of el.examCaseTabs.querySelectorAll(".exam-case-tab")) b.classList.toggle("active", b.dataset.tab === id);
  renderCaseTabBody(t);
}

function renderExamQuestion(s) {
  const ex = s.meta?.exam || {};
  const q = s.q || {};
  const key = `${q.id}:${ex.index}`;
  if (key !== examQuestionKey) {
    examQuestionKey = key;
    store.startedAt = Date.now();
    caseActiveTab = "";
    caseImages = [];
  }
  store.selected = new Set(ex.selected || []);
  showSection("question");
  const label = ex.series ? " · question series" : ex.caseStudy ? ` · case study: ${ex.caseName || ""}` : "";
  el.examQmeta.textContent = `Question ${ex.index + 1} of ${ex.total} · ${q.domain || "?"} · ${q.node || "?"}${label}${q.multi ? " · select all that apply" : ""}`;
  const parsed = ex.caseStudy ? parseCaseStudy(q.stem || "") : null;
  const isCase = !!(parsed && parsed.tabs.length);
  if (isCase) {
    // Case-study exhibits are the scenario's data tables/diagrams, so they
    // belong inside the tabs (at each "following table/columns" reference),
    // not in the standalone image strip.
    el.examImages.hidden = true;
    el.examImages.replaceChildren();
  } else {
    renderExamImages(q.images);
  }
  const interactive = isInteractive(q.type);
  if (interactive) {
    el.examStem.hidden = true;
    el.examStem.textContent = "";
    el.examCase.hidden = true;
    renderInteractive(el.examOptions, q, ex.selected || []);
  } else {
    el.examStem.hidden = false;
    renderExamOptions(q);
    if (isCase) {
      el.examCase.hidden = false;
      renderCaseStudy(parsed, q.images || []);
      el.examStem.textContent = parsed.question || "";
      setExamStemSize(el.examStem, parsed.question || "");
    } else {
      el.examCase.hidden = true;
      el.examStem.textContent = q.stem || "";
      setExamStemSize(el.examStem, q.stem || "");
    }
  }
  renderExamPalette(ex);
  el.examLockedNote.hidden = !ex.locked;
  el.examLockedNote.textContent = ex.series
    ? "After you answer a question in this section, you will NOT be able to return to it. These questions will not appear in the review screen."
    : ex.caseStudy
      ? "Case study — read the scenario tabs above. You can move between this case's questions, but once you leave the case study you cannot return to it."
      : "";
  // A series question is not reviewable (you cannot return to it), so the flag
  // is pointless there; every other question — including case-study items — can
  // be marked. Hiding the button made it look broken.
  el.examFlag.hidden = false;
  el.examFlag.disabled = !!ex.series;
  el.examFlag.title = ex.series ? "Question series — cannot be flagged or reviewed" : "Flag this question for review";
  el.examFlag.classList.toggle("active", !!ex.flagged);
  el.examFlag.textContent = ex.flagged ? "✓ Marked for review" : "Mark for review";
  const lockedEnd = (ex.seriesCount || 0) + (ex.caseCount || 0);
  el.examPrev.disabled = ex.series || (ex.caseStudy && ex.index <= ex.seriesCount) || (!ex.locked && ex.index <= lockedEnd);
  el.examNext.disabled = ex.index >= ex.total - 1;
  startExamTimer(ex);
}

function renderExamIntro(s) {
  const ex = s.exam || {};
  showSection("intro");
  stopExamTimer();
  el.examIntroMeta.textContent = `${ex.size} questions · ${ex.minutes} min · ${ex.passing}/${ex.scale} to pass`;
  const body = el.examIntroBody;
  body.replaceChildren();
  const rules = document.createElement("div");
  rules.className = "exam-intro-rules";
  for (const t of [
    `${ex.size} questions, ${ex.minutes} minutes (${ex.seatMinutes} min seat time with instructions and comments).`,
    `Score is reported 0–${ex.scale}; ${ex.passing} is the passing mark — a scaled score, not a raw percentage.`,
    "No penalty for guessing. Unanswered and wrong answers both score zero, so answer every question.",
    "Move Previous/Next, flag a question for review, or jump straight to it from the palette.",
    "Feedback is withheld until the end, exactly like the real exam.",
    ex.seriesCount ? `The first ${ex.seriesCount} question(s) form a question series: once you answer one and move on, you cannot return to it, and it will not appear in the review screen.` : null,
    ex.caseCount ? `Then ${ex.caseCount} case-study question(s): a business scenario with several questions — you can move between them, but once you leave the case study you cannot return.` : null,
  ].filter(Boolean)) {
    const p = document.createElement("p");
    p.textContent = t;
    rules.append(p);
  }
  body.append(rules);
  if (ex.formats?.length) {
    const f = document.createElement("p");
    f.className = "muted";
    f.textContent = "Question types on the real exam: " + ex.formats.join(", ") + ". This simulator draws multiple-choice, multiple-select, build-list, drag-drop, dropdown, hot-area and active-screen items; its hot-area/active-screen diagrams are simplified Power BI UI mockups, not pixel-perfect screenshots.";
    body.append(f);
  }
  if (ex.notes) {
    const n = document.createElement("p");
    n.className = "muted small";
    n.textContent = ex.notes;
    body.append(n);
  }
}

function renderExamReview(s) {
  const r = s.exam?.review || {};
  showSection("review");
  stopExamTimer();
  el.examReviewMeta.textContent = `${r.answered ?? 0}/${r.total ?? 0} answered · ${(r.unanswered || []).length} unanswered · ${(r.flagged || []).length} flagged`;
  if (r.seriesCount) el.examReviewMeta.textContent += ` · ${r.seriesCount} series question(s) already locked`;
  if (r.caseCount) el.examReviewMeta.textContent += ` · ${r.caseCount} case-study question(s) already locked`;
  const list = el.examReviewList;
  list.replaceChildren();
  const makeRow = (i, tags) => {
    const row = document.createElement("div");
    row.className = "exam-review-row";
    const label = document.createElement("span");
    label.className = "q";
    label.textContent = `Question ${i + 1}`;
    const go = document.createElement("button");
    go.type = "button";
    go.className = "ghost";
    go.dataset.index = String(i);
    go.textContent = "Review →";
    row.append(label);
    // A question can be both unanswered and flagged; show every tag it has so
    // "mark for review" is visible here too.
    for (const why of tags) {
      const tag = document.createElement("span");
      tag.className = "pill " + (why === "unanswered" ? "bad" : "warn");
      tag.textContent = why;
      row.insertBefore(tag, label);
    }
    row.append(go);
    list.append(row);
  };
  const unansweredSet = new Set(r.unanswered || []);
  const flaggedSet = new Set(r.flagged || []);
  const rows = [...new Set([...unansweredSet, ...flaggedSet])].sort((a, b) => a - b);
  for (const i of rows) {
    const tags = [];
    if (unansweredSet.has(i)) tags.push("unanswered");
    if (flaggedSet.has(i)) tags.push("flagged");
    makeRow(i, tags);
  }
  if (!list.children.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Every question is answered and nothing is flagged. Ready to finish.";
    list.append(p);
  }
}

function renderExamResults(s) {
  const m = s.mock || {};
  showSection("results");
  stopExamTimer();
  const text = mockSummary(m);
  el.examResultsMeta.textContent = text.meta;
  el.examResultsTitle.textContent = text.title.replace("Test score", "Exam score");
  const caveat = m.pass
    ? `Raw score ${m.pass.score}/${m.pass.scale} (${Math.round(m.score * 100)}% correct). The real exam reports a SCALED score, so treat this as an estimate, not your actual exam score.`
    : "Pass mark not published for this certification.";
  el.examResultsNote.textContent = [
    text.note,
    m.flagged ? `${m.flagged} flagged` : "",
    m.unanswered != null ? `${m.unanswered} unanswered` : "",
    caveat,
  ].filter(Boolean).join(" · ");
  const body = el.examResultsBody;
  body.replaceChildren();

  // Per-domain bars first — the real score report is per-skill-area.
  for (const d of text.domains) {
    const pct = d.total ? Math.round((d.correct / d.total) * 100) : 0;
    const row = document.createElement("div");
    row.className = "domain-row";
    const name = document.createElement("span");
    name.textContent = d.domain;
    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("span");
    fill.style.width = `${pct}%`;
    bar.append(fill);
    const num = document.createElement("b");
    num.textContent = `${pct}%`;
    row.append(name, bar, num);
    body.append(row);
  }

  for (const a of text.missed) {
    const row = document.createElement("div");
    row.className = "mock-row";
    const mark = document.createElement("span");
    mark.className = "bad";
    mark.textContent = "MISS";
    const q = document.createElement("span");
    q.className = "q";
    q.textContent = `${(a.stem || a.qid || "").replace(/\s+/g, " ").slice(0, 160)} · you ${(a.selected || []).join(",") || "?"} · answer ${(a.answer || []).join(",") || "?"}`;
    row.append(mark, q);
    body.append(row);
    if (a.explanation) {
      const why = document.createElement("div");
      why.className = "mock-row muted";
      // Structured explanations are multi-line; in this compact list show only
      // the first two blocks (Answer + The tell) rather than flattening them.
      const brief = String(a.explanation).split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 2).join(" · ");
      why.textContent = brief.length > 260 ? brief.slice(0, 257) + "…" : brief;
      body.append(why);
    }
  }
}

/** Render a state snapshot into the exam view (only for exam-mode states). */
/** The phase pill must describe the exam phase, not the last study phase. */
function setExamPhase(phase) {
  const label = {
    exam_intro: "exam intro",
    exam_review: "exam review",
    mock_summary: "exam results",
    question: "exam",
  }[phase] || phase || "exam";
  const pill = document.getElementById("phase-pill") || document.getElementById("phase");
  if (pill) pill.textContent = label;
}

export function renderExamState(s) {
  // The exam view owns the current state too: the flag button, the countdown
  // timer, Previous/Next and option toggling all read `store.state`. Without
  // this assignment they silently act on a stale (or null) study state.
  if (s) store.state = s;
  const phase = s?.phase;
  setExamPhase(phase);
  if (phase === "exam_intro") renderExamIntro(s);
  else if (phase === "question" && s.mode === "exam") renderExamQuestion(s);
  else if (phase === "exam_review") renderExamReview(s);
  else if (phase === "mock_summary" && s.mode === "exam") renderExamResults(s);
  else stopExamTimer();
}
