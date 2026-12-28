/**
 * Study cards: question, feedback, teach, mock summary, idle.
 *
 * Owns everything about *showing* a state snapshot, including the answer timer
 * and selection UI. It never calls the server; the wiring layer does that.
 */
import { el } from "./spa-dom.js";
import { store, toggleSelection, timerLabel, stemClass, mockSummary, phaseCard, isMultiSelect } from "./spa-store.js";
import { only, setPhase } from "./spa-ui.js";
import { renderMarkdownInto } from "./spa-mermaid.js";
import { safeHttpUrl, imageSrc } from "./spa-logic.js";
import { renderInteractive, isInteractive, isInteractiveComplete } from "./spa-interactive.js";

function renderImages(images) {
  el.images.replaceChildren();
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
    el.images.append(fig);
  }
  el.images.hidden = !el.images.children.length;
}

function renderOptions(q, readOnly) {
  el.options.replaceChildren();
  for (const opt of q.options || []) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.dataset.value = opt.value;
    b.disabled = readOnly;
    b.setAttribute("aria-pressed", store.selected.has(opt.value) ? "true" : "false");
    if (store.selected.has(opt.value)) b.classList.add("selected");
    const key = document.createElement("span");
    key.className = "key";
    key.textContent = opt.value;
    const text = document.createElement("span");
    text.textContent = opt.text || "(image option)";
    // SQL and code fragments need their own spacing and a monospace face; with the
    // proportional UI font a query reads as prose and the keywords vanish.
    if (/^\s*(SELECT\s+[\s\S]*\bFROM\b|WITH\s+\w+\s+AS\s*\(|CREATE\s+(TABLE|VIEW|INDEX|SCHEMA|ROLE|USER)\b|INSERT\s+INTO\b|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\b|ALTER\s+TABLE\b)/i.test(opt.text || "")) text.className = "is-code";
    b.append(key, text);
    b.addEventListener("click", () => toggleOption(opt.value));
    el.options.append(b);
  }
}

export function toggleOption(value) {
  // A prediction is posed with the same question UI, so a click must select in
  // the predict phase too — otherwise "Record prediction" can never enable.
  const phase = store.state?.phase;
  if (!store.state || !store.state.q || (phase !== "question" && phase !== "predict")) return;
  if (isInteractive(store.state.q.type)) return;
  store.selected = toggleSelection(store.selected, value, isMultiSelect(store.state));
  updateSelectionUI();
}

export function updateSelectionUI() {
  const phase = store.state?.phase;
  const predicting = phase === "predict";
  const active = phase === "question" || predicting;
  if (isInteractive(store.state?.q?.type)) {
    el.submit.disabled = !(active && isInteractiveComplete(el.options, store.state.q));
    el.submit.textContent = predicting ? "Record prediction" : "Submit answer";
    return;
  }
  const multi = isMultiSelect(store.state);
  for (const b of el.options.querySelectorAll(".option")) {
    const on = store.selected.has(b.dataset.value);
    b.classList.toggle("selected", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  for (const b of el.confidenceButtons.querySelectorAll("button")) {
    b.classList.toggle("active", Number(b.dataset.confidence) === store.confidence);
  }
  el.submit.disabled = !(active && store.selected.size > 0);
  el.submit.textContent = predicting ? "Record prediction" : multi ? "Submit selection" : "Submit answer";
}

function startTimer(key) {
  if (store.timerHandle) clearInterval(store.timerHandle);
  store.timerHandle = null;
  if (key !== store.questionKey) {
    store.questionKey = key;
    store.startedAt = Date.now();
    store.confidence = 2;
    store.selected = new Set();
  }
  const tick = () => {
    const phase = store.state?.phase;
    if (!store.state || (phase !== "question" && phase !== "predict")) return;
    el.timer.textContent = timerLabel({
      deadline: Number(store.state.meta?.mock?.deadline) || 0,
      startedAt: store.startedAt,
    });
  };
  tick();
  store.timerHandle = setInterval(tick, 1000);
}

function stopTimer() {
  if (store.timerHandle) clearInterval(store.timerHandle);
  store.timerHandle = null;
  if (store.state) el.timer.textContent = "";
}

function setStemSize(node, text) {
  node.classList.remove("stem-long", "stem-xlong");
  const cls = stemClass(text);
  if (cls) node.classList.add(cls);
}

const TYPE_HINT = {
  mcq: "A-H select · Enter submit",
  multi: "A-H select · Enter submit (select all that apply)",
  dropdown: "Choose a value for every blank · Enter submit",
  "build-list": "Reorder with the arrows · Enter submit",
  "drag-drop": "Match every row to a target · Enter submit",
  "yes_no_table": "Choose an answer for every statement · Enter submit",
  "hot-area": "Click the correct area on the image · Enter submit",
  "active-screen": "Click the controls in the order you would use them · Enter submit",
};

function setHint(q) {
  if (!el.qHint) return;
  el.qHint.textContent = TYPE_HINT[q?.type] || "Select then submit";
}

function renderQuestion(s, readOnly) {
  only(el.question);
  const q = s.q || {};
  setPhase(s.phase);
  const mockMeta = s.meta?.mock ? `mock ${(s.meta.mock.answered || 0) + 1}/${s.meta.mock.total || "?"}` : "";
  const probeMeta = s.meta?.probe ? `probe ${s.meta.probe.answered || 1}/${s.meta.probe.total || 20}` : "";
  el.qmeta.textContent = [q.domainName || q.domain, q.nodeTitle || q.node, q.index ? `#${q.index}` : "", mockMeta || probeMeta].filter(Boolean).join(" · ");
  const interactive = isInteractive(q.type);
  setHint(q);
  el.stem.hidden = interactive;
  el.stem.textContent = interactive ? "" : q.stem || "";
  if (!interactive) setStemSize(el.stem, q.stem || "");
  el.questionNote.hidden = !readOnly;
  el.questionNote.textContent = readOnly ? "Submitted; grading..." : "";
  renderImages(q.images);
  if (interactive) renderInteractive(el.options, q, []);
  else renderOptions(q, readOnly);
  updateSelectionUI();
  if (!readOnly) startTimer(`${q.id}:${s.rev}`);
  else stopTimer();
}

function renderFeedback(s) {
  only(el.feedback);
  setPhase(s.phase);
  stopTimer();
  const f = s.feedback || {};
  el.verdict.textContent = f.correct ? "Correct" : "Incorrect";
  el.verdict.className = "verdict " + (f.correct ? "good" : "bad");
  el.feedbackMeta.textContent = [f.box != null ? `box ${f.box}` : "", f.due ? `due ${String(f.due).slice(0, 10)}` : "", s.meta?.readiness || ""].filter(Boolean).join(" · ");
  el.feedbackTitle.textContent = s.q?.stem || "Feedback";
  setStemSize(el.feedbackTitle, s.q?.stem || "Feedback");
  el.answerLine.textContent = `Answer: ${(f.answer || []).join(", ") || "?"} · you: ${(f.selected || []).join(", ") || "?"}`;
  el.explanation.textContent = f.explanation || "";
  const src = safeHttpUrl(f.source || "");
  el.source.hidden = !src;
  el.source.href = src || "#";
  el.source.textContent = src || "";
}

function renderTeach(s) {
  only(el.teach);
  setPhase(s.phase);
  stopTimer();
  const t = s.teach || {};
  el.teachMeta.textContent = [t.domain, t.reason].filter(Boolean).join(" · ");
  el.teachTitle.textContent = t.title || t.node || "Teach";
  el.teachSummary.textContent = t.summary || "";
  el.teachTitle.classList.remove("stem-long", "stem-xlong");
  // Prediction-before-teaching: the step opens by resolving what the learner
  // just predicted, by name, before the theory is read.
  let section = t.section || "";
  if (t.prediction) {
    const p = t.prediction;
    const you = (p.selected || []).join(", ") || "(nothing)";
    const ans = (p.answer || []).join(", ") || "?";
    const verdict = p.correct ? "your prediction was right" : `the answer is ${ans}`;
    const claim = t.claim ? `**The step:** ${t.claim}\n\n` : "";
    section = `**You predicted ${you} — ${verdict}.**\n\n${claim}` + section;
  }
  el.teachSection.replaceChildren();
  renderMarkdownInto(el.teachSection, section);
  const doc = safeHttpUrl(t.docUrl || "");
  el.teachDoc.hidden = !doc;
  el.teachDoc.href = doc || "#";
  el.teachDoc.textContent = doc || "";
}

/** The predict card: the question UI, but the pick is a measurement, not a score. */
function renderPredict(s) {
  renderQuestion(s, false);
  setPhase("predict");
  if (el.qHint) el.qHint.textContent = "Predict before teaching — answer from what you know now; this is recorded, not scored.";
  el.submit.textContent = "Record prediction";
}

function renderMock(s) {
  only(el.mock);
  setPhase("mock_summary");
  stopTimer();
  const m = s.mock || {};
  const text = mockSummary(m);
  el.mockMeta.textContent = text.meta;
  el.mockTitle.textContent = text.title;
  el.mockNote.textContent = text.note;
  el.mockResults.replaceChildren();

  // Per-domain first: a total hides which domain sank the run.
  for (const d of text.domains) {
    const row = document.createElement("div");
    row.className = "mock-row";
    const mark = document.createElement("span");
    const pct = d.total ? Math.round((d.correct / d.total) * 100) : 0;
    mark.className = pct >= 70 ? "ok" : "bad";
    mark.textContent = `${pct}%`;
    const name = document.createElement("span");
    name.className = "q";
    name.textContent = `${d.domain} · ${d.correct}/${d.total}`;
    row.append(mark, name);
    el.mockResults.append(row);
  }

  // Then the misses with the answer they should have given and why.
  for (const a of text.missed) {
    const row = document.createElement("div");
    row.className = "mock-row";
    const mark = document.createElement("span");
    mark.className = "bad";
    mark.textContent = "MISS";
    const q = document.createElement("span");
    q.className = "q";
    const stem = (a.stem || a.qid || "").replace(/\s+/g, " ").slice(0, 160);
    q.textContent = `${stem} · you ${(a.selected || []).join(",") || "?"} · answer ${(a.answer || []).join(",") || "?"}`;
    row.append(mark, q);
    el.mockResults.append(row);
    if (a.explanation) {
      const why = document.createElement("div");
      why.className = "mock-row muted";
      // Structured explanations are multi-line; in this compact list show only
      // the first two blocks (Answer + The tell) rather than flattening them.
      const brief = String(a.explanation).split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 2).join(" · ");
      why.textContent = brief.length > 260 ? brief.slice(0, 257) + "…" : brief;
      el.mockResults.append(why);
    }
  }
}

function renderIdle(s) {
  only(el.idle);
  setPhase("idle");
  stopTimer();
  // The note is learner-facing: never show a bare internal reason such as
  // "stopped by client" (older state files can still carry one).
  const rawNote = String(s.meta?.note || "").trim();
  const friendly = !rawNote || /client|sig(int|term)/i.test(rawNote)
    ? "Start a practice run when you are ready."
    : rawNote;
  el.idleNote.textContent = friendly;
}

/** Render a state snapshot into the study column. */
export function renderState(s) {
  store.state = s;
  el.certLine.textContent = `${s.cert || "cert"} · ${s.mode || "practice"}`;
  el.readiness.textContent = s.meta?.readiness ? `readiness ${s.meta.readiness}` : "";
  const card = phaseCard(s.phase);
  if (card === "question") renderQuestion(s, s.phase === "submitted");
  else if (card === "predict") renderPredict(s);
  else if (card === "feedback") renderFeedback(s);
  else if (card === "teach") renderTeach(s);
  else if (card === "mock") renderMock(s);
  else renderIdle(s);
}
