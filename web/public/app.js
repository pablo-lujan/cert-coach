/**
 * Study console wiring: boot, fetch, submit/next, event stream, and input
 * binding. Presentation lives in the sibling spa-*.js modules; this file is the
 * only place that talks to the server and the only place that wires listeners.
 */
import { el } from "./spa-dom.js";
import { store } from "./spa-store.js";
import { api } from "./spa-api.js";
import { only, setConnection, showNotice, appendStatus } from "./spa-ui.js";
import { renderState as renderStudyState, toggleOption, updateSelectionUI } from "./spa-question.js";
import { renderExamState, examToggleOption } from "./spa-exam.js";
import { isInteractive, collectInteractive, isInteractiveComplete } from "./spa-interactive.js";
import { setView, loadProbe, renderPredictCard, renderPredictResult } from "./spa-views.js";
import { handleChatEvent, renderChatHistory, sendChat, abortChat, syncChatControls } from "./spa-chat.js";

/**
 * True when the server state belongs to a live simulated exam.
 *
 * `mode` alone is not enough: after a stop or a finish the loop keeps
 * `mode: "exam"` while the phase goes back to `idle`, and treating that as an
 * exam left the Study view hidden with nothing rendered in it.
 */
function isExamState(s) {
  const phase = String(s?.phase || "");
  if (phase === "exam_intro" || phase === "exam_review") return true;
  if (s?.mode !== "exam") return false;
  return phase === "question" || phase === "feedback" || phase === "mock_summary";
}

/** Route a state snapshot: exam states go to the exam view, the rest to study. */
function renderState(s) {
  if (isExamState(s)) renderExamState(s);
  else renderStudyState(s);
}

async function refresh() {
  renderState(await api("/api/state"));
}

/**
 * The Test view is a rehearsal: hide its tab until 80% of the bank has been
 * seen, otherwise the score means nothing. The server owns the rule
 * (`/api/status` → plan.examUnlocked) so the console and the CLI agree.
 */
function applyExamGate(plan) {
  const unlocked = plan?.examUnlocked !== false;
  const gate = plan?.examGate || {};
  const seen = Number(gate.seen ?? 0);
  const of = Number(gate.of ?? 0);
  const pct = Math.round((gate.coverage ?? plan?.coverage ?? 0) * 100);
  store.examUnlocked = unlocked;
  store.examGate = gate;
  for (const b of document.querySelectorAll('button[data-tab="exam"]')) {
    b.hidden = !unlocked;
    // The honest label: the gate counts the pool the console can actually serve
    // — gradeable AND verified — and says how much of it you have seen.
    b.title = unlocked
      ? "Timed rehearsal test"
      : of
        ? `Locked until 80% of the ${of} servable questions are seen — ${seen} of ${of} so far (${pct}%)`
        : "Locked until 80% of the servable pool is seen";
  }
  return pct;
}

/**
 * The teaching chat rail and the Logs tab are opt-in (server: --with-chat /
 * --with-logs). Hiding them here keeps one source of truth: bootstrap.ui.
 */
function applyUiPrefs(ui) {
  const app = document.getElementById("app");
  if (!app) return;
  const chatOn = ui?.chat !== false;
  const logsOn = ui?.logs !== false;
  app.dataset.uiChat = chatOn ? "on" : "off";
  app.dataset.uiLogs = logsOn ? "on" : "off";
  store.chat.visible = chatOn;
  store.logsVisible = logsOn;
  if (!logsOn && store.activeView === "logs") setView("study");
}

async function refreshExamGate() {
  try {
    const s = await api("/api/status");
    return applyExamGate(s.plan);
  } catch {
    return 0;
  }
}

/**
 * Enter a study mode: practice (optionally drilled onto one node), probe, or
 * timed mock. The Map and the Theory view reach this through `coach:drill`.
 */
async function startPractice(mode = "practice", opts = {}) {
  el.start.disabled = true;
  try {
    // A drill targets one node, but /api/start only sets mode/node while the loop
    // is stopped — so a drill over an open question stops it first instead of
    // silently serving the question that was already on screen.
    if (opts.node && store.state && String(store.state.phase || "") !== "idle") {
      try { await api("/api/stop", {}); } catch { /* the loop may already be idle */ }
    }
    // An empty choice means "use the exam's own shape": the server reads
    // cert_meta.exam (PL-300/DP-600 = 50 questions, 100 minutes) instead of a
    // number this UI invented. Sending 0 would mean untimed, which is different.
    const size = el.mockSize.value === "" ? null : Number(el.mockSize.value);
    const minutes = el.mockMinutes.value === "" ? null : Number(el.mockMinutes.value);
    const body = mode === "mock"
      ? { mode: "mock", ...(size != null ? { mock_size: size } : {}), ...(minutes != null ? { mock_minutes: minutes } : {}) }
      : mode === "probe"
        ? { mode: "probe", probe_size: 20 }
        : { mode: "practice", ...(opts.node ? { node: opts.node } : {}) };
    const data = await api("/api/start", body);
    setView("study");
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
    try { await refresh(); } catch { /* keep notice */ }
  } finally {
    el.start.disabled = false;
  }
}

async function submitAnswer() {
  const q = store.state?.q;
  if (!store.state || !q) return;
  if (store.state.phase === "predict") return submitPrediction();
  if (store.state.phase !== "question") return;
  const interactive = isInteractive(q.type);
  if (!interactive && !store.selected.size) return;
  if (interactive && !isInteractiveComplete(el.options, q)) return;
  el.submit.disabled = true;
  try {
    const seconds = Math.max(1, Math.round((Date.now() - store.startedAt) / 1000));
    const data = await api("/api/answer", {
      runId: store.state.runId,
      rev: store.state.rev,
      qid: q.id,
      selected: interactive ? collectInteractive(el.options, q) : [...store.selected],
      confidence: store.confidence,
      seconds,
    });
    renderState(data.state || await api("/api/state"));
    // Coverage moves as answers land; the test gate follows it.
    void refreshExamGate();
  } catch (e) {
    showNotice(e.message);
    try { await refresh(); } catch { /* keep notice */ }
  }
}

async function nextQuestion() {
  if (!store.state || !["feedback", "teach"].includes(store.state.phase)) return;
  try {
    const data = await api("/api/next", { runId: store.state.runId, rev: store.state.rev });
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
    try { await refresh(); } catch { /* keep notice */ }
  }
}

// Prediction-before-teaching. The prediction is recorded, not scored, so this is
// a separate call from submitAnswer — it never touches the Leitner state.
async function submitPrediction() {
  const q = store.state?.q;
  if (!q) return;
  const interactive = isInteractive(q.type);
  if (!interactive && !store.selected.size) return;
  if (interactive && !isInteractiveComplete(el.options, q)) return;
  el.submit.disabled = true;
  try {
    const seconds = Math.max(1, Math.round((Date.now() - store.startedAt) / 1000));
    const data = await api("/api/predict/answer", {
      selected: interactive ? collectInteractive(el.options, q) : [...store.selected],
      confidence: store.confidence,
      seconds,
    });
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
    try { await refresh(); } catch { /* keep notice */ }
  }
}

/**
 * Prediction-before-teaching: pose one item for this node's step and draw it
 * ABOVE the theory panel, so the learner stays in the topic they are reading
 * (docs/plan-2026-12-28/10 §2). It walks the steps one at a time and never
 * navigates away.
 */
async function startPredict(node, step = 0) {
  if (!node) return;
  try {
    const data = await api("/api/predict", { node, step });
    if (data.phase === "predict") renderPredictCard(data.state, (selected) => recordPrediction(node, step, selected));
    else showNotice(data.state?.meta?.note || "There is nothing to predict on for this topic yet.");
  } catch (e) {
    showNotice(e.message);
  }
}

/**
 * Record one step's prediction, then offer the next step. A node with three
 * steps poses three predictions; the last step hands off to a drill.
 */
async function recordPrediction(node, step, selected) {
  try {
    const data = await api("/api/predict/answer", { selected, seconds: 0 });
    const t = data.state?.teach || {};
    const idx = Number(step) || 0;
    const count = Number(t.stepCount) || 0;
    const last = idx + 1 >= (count || 1);
    const next = last
      ? { label: "Drill this node", run: () => window.dispatchEvent(new CustomEvent("coach:drill", { detail: { node } })) }
      : { label: `Next step (${idx + 2} of ${count})`, run: () => startPredict(node, idx + 1) };
    renderPredictResult(t.prediction, { step: idx, stepCount: count, claim: t.claim || "", theory: t.theory || null, next });
  } catch (e) {
    showNotice(e.message);
  }
}

// ── Exam (simulated exam) ────────────────────────────────────────────────────

async function examBegin() {
  el.examBegin.disabled = true;
  try {
    const data = await api("/api/exam/begin", {});
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
  } finally {
    el.examBegin.disabled = false;
  }
}

async function examStart() {
  try {
    const data = await api("/api/exam/start", {});
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
  }
}

async function examNavigate(index, { flagged } = {}) {
  try {
    const seconds = store.startedAt ? Math.max(1, Math.round((Date.now() - store.startedAt) / 1000)) : null;
    const q = store.state?.q;
    const interactive = q && isInteractive(q.type);
    const data = await api("/api/exam/nav", {
      index,
      selected: interactive ? collectInteractive(el.examOptions, q) : [...store.selected],
      seconds,
      flagged: flagged === undefined ? undefined : flagged,
    });
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
    try { await refresh(); } catch { /* keep notice */ }
  }
}

async function examNext() {
  const idx = store.state?.meta?.exam?.index ?? 0;
  await examNavigate(idx + 1);
}

async function examPrev() {
  const idx = store.state?.meta?.exam?.index ?? 0;
  await examNavigate(idx - 1);
}

async function examFlag() {
  const ex = store.state?.meta?.exam;
  if (!ex) return;
  await examNavigate(ex.index, { flagged: !ex.flagged });
}

async function examReview() {
  try {
    const data = await api("/api/exam/review", {});
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
  }
}

async function examFinish() {
  try {
    const data = await api("/api/exam/finish", {});
    renderState(data.state || await api("/api/state"));
  } catch (e) {
    showNotice(e.message);
  }
}

async function loadCertPicker(current) {
  try {
    const data = await api("/api/certs");
    el.certSelect.replaceChildren();
    for (const c of data.certs || []) {
      const opt = document.createElement("option");
      opt.value = c.code;
      opt.textContent = c.title ? `${c.code} — ${c.title}` : c.code;
      if (c.code === current) opt.selected = true;
      el.certSelect.append(opt);
    }
    el.certSelect.disabled = (data.certs || []).length < 2;
  } catch {
    el.certSelect.hidden = true;
  }
}

function connectEvents() {
  if (store.eventSource) store.eventSource.close();
  store.eventSource = new EventSource("/api/events");
  store.eventSource.onopen = () => setConnection("live");
  store.eventSource.onerror = () => setConnection("down");
  store.eventSource.addEventListener("state", (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.state) {
        // Do not re-render the question the learner is answering when the push
        // carries the same revision: a re-render rebuilds the controls and wipes
        // selections made since the state was read (reproduced as a flaky
        // drag-drop: choices vanished while the SSE connection settled).
        const cur = store.state;
        const next = data.state;
        const sameOpenQuestion =
          cur && next &&
          cur.phase === "question" && next.phase === "question" &&
          String(cur.rev) === String(next.rev) &&
          cur.q?.id && cur.q.id === next.q?.id;
        if (!sameOpenQuestion) renderState(next);
      }
      if (data.status?.length) appendStatus(data.status);
      setConnection("live");
    } catch {
      /* ignore malformed event */
    }
  });
  store.eventSource.addEventListener("chat", (event) => {
    try { handleChatEvent(JSON.parse(event.data)); } catch { /* ignore malformed event */ }
  });
}

async function bootstrap() {
  try {
    // Strip the token from the address bar; the server exchanged it for a cookie.
    const u = new URL(location.href);
    if (u.searchParams.has("token")) {
      u.searchParams.delete("token");
      history.replaceState({}, "", u.pathname + u.search + u.hash);
    }
    const data = await api("/api/bootstrap");
    applyUiPrefs(data.ui);
    el.certLine.textContent = `${data.cert || "cert"} · ${data.title || ""}`;
    store.chat.enabled = Boolean(data.chat?.enabled);
    store.chat.reason = data.chat?.status?.error || "";
    syncChatControls();
    renderChatHistory(data.chat?.messages || []);
    await loadCertPicker(data.cert);
    renderState(data.state);
    // The console opens on the Map — the whole certification, then Priming, then
    // the probe (docs/plan-2026-11-25/01 §Step 0). Work already in flight still
    // owns the screen: an exam goes to its view, an open question to Practice.
    const inExam = isExamState(data.state);
    const phase = String(data.state?.phase || "");
    if (inExam) setView("exam");
    else if (phase === "idle") setView("path");
    else setView("study");
    await refreshExamGate();
    connectEvents();
  } catch (e) {
    only(el.loading);
    el.loading.textContent = e.message;
    setConnection("down");
  }
}

// ── the probe sheet ──────────────────────────────────────────────────────────
// A server-owned run (loop.probeSheet*): the sheet view dispatches, this file
// owns the fetch calls, exactly like the rest of the console.

async function openProbeSheet() {
  try {
    const data = await api("/api/probe/start", { size: 20 });
    store.state = data.state || await api("/api/state");
    setView("probe");
    void loadProbe();
  } catch (e) {
    showNotice(e.message);
  }
}

async function answerProbe({ qid, selected, dontKnow } = {}) {
  try {
    const data = await api("/api/probe/answer", { runId: store.state?.runId, qid, selected, dontKnow });
    store.state = data.state || await api("/api/state");
    void loadProbe();
    void refreshExamGate();
  } catch (e) {
    showNotice(e.message);
    try { await refresh(); } catch { /* keep notice */ }
  }
}

async function finishProbe({ answered, total } = {}) {
  if (answered < total && !window.confirm(`You answered ${answered} of ${total} — finish anyway?`)) return;
  try {
    const data = await api("/api/probe/finish", {});
    store.state = data.state || await api("/api/state");
    void loadProbe();
    void refreshExamGate();
  } catch (e) {
    showNotice(e.message);
  }
}

window.addEventListener("probe:start", () => { void openProbeSheet(); });
window.addEventListener("probe:answer", (e) => { void answerProbe(e.detail || {}); });
window.addEventListener("probe:finish", (e) => { void finishProbe(e.detail || {}); });

// ── listeners ────────────────────────────────────────────────────────────────
el.submit.addEventListener("click", submitAnswer);
el.next.addEventListener("click", nextQuestion);
el.teachNext.addEventListener("click", nextQuestion);

// The Map's node rows and the Theory view's Drill button ask for a practice run
// on one node; the view code dispatches, this file owns the fetch calls.
window.addEventListener("coach:drill", (e) => {
  void startPractice("practice", { node: e.detail?.node });
});

// Prediction-before-teaching: the Theory view poses one item for a step before
// the step is taught, so the learner's prior belief is on record when it lands.
window.addEventListener("coach:predict", (e) => {
  void startPredict(e.detail?.node);
});

el.certSelect.addEventListener("change", async () => {
  const code = el.certSelect.value;
  try {
    el.certSelect.disabled = true;
    await api("/api/switch", { cert: code });
    location.reload();
  } catch (e) {
    showNotice(e.message);
    el.certSelect.disabled = false;
  }
});

el.certNew.addEventListener("click", async () => {
  const raw = window.prompt("New certification code (e.g. AZ-104, DP-600, AWS-SAA):");
  if (!raw) return;
  try {
    const r = await api("/api/certs", { cert: raw });
    showNotice(`${r.code} workspace created — put a question dump in ${r.code}/raw and ask the agent to research it.`);
  } catch (e) {
    showNotice(e.message);
  }
});

el.start.addEventListener("click", () => startPractice("practice"));
el.startProbe.addEventListener("click", () => void openProbeSheet());
el.startMock.addEventListener("click", () => startPractice("mock"));
el.mockNew.addEventListener("click", () => startPractice("mock"));
el.mockPractice.addEventListener("click", () => startPractice("practice"));

el.examBegin.addEventListener("click", examStart);
el.examNext.addEventListener("click", examNext);
el.examPrev.addEventListener("click", examPrev);
el.examFlag.addEventListener("click", examFlag);
el.examReviewBtn.addEventListener("click", examReview);
// Leaving a 50-question exam must be possible without finishing it.
el.examQuit?.addEventListener("click", async () => {
  try {
    await api("/api/stop", {});
  } catch { /* the loop may already be idle */ }
  setView("study");
  try { await refresh(); } catch { /* keep whatever is on screen */ }
  showNotice("Exam abandoned — progress.json was not modified.");
});
el.examFinish.addEventListener("click", examFinish);
el.examAgain.addEventListener("click", examBegin);
el.examToStudy.addEventListener("click", () => setView("study"));
el.examReviewBack.addEventListener("click", () => {
  const idx = store.state?.meta?.exam?.index ?? 0;
  void examNavigate(idx);
});
el.examPalette.addEventListener("click", (e) => {
  const b = e.target.closest("[data-index]");
  if (b) void examNavigate(Number(b.dataset.index));
});
el.examReviewList.addEventListener("click", (e) => {
  const b = e.target.closest("[data-index]");
  if (b) void examNavigate(Number(b.dataset.index));
});

for (const nav of [el.nav, el.sideNav]) {
  nav?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tab]");
    if (!b) return;
    // While an exam runs, the exam view owns the session; sending the learner to
    // Practice would show nothing (the study loop is not the active state).
    if (b.dataset.tab === "study" && isExamState(store.state)) {
      setView("exam");
      renderExamState(store.state);
      showNotice("An exam is in progress — finish or abandon it before studying.");
      return;
    }
    if (b.dataset.tab === "exam" && store.examUnlocked === false) {
      showNotice(`The test unlocks at 80% of the servable pool — ${store.examGate?.seen ?? 0} of ${store.examGate?.of ?? 0} so far. The Map shows the pool and what is still pending.`);
      return;
    }
    setView(b.dataset.tab);
    if (b.dataset.tab === "exam") {
      if (!isExamState(store.state)) void examBegin();
      else renderExamState(store.state);
    }
  });
}

el.chatForm.addEventListener("submit", (e) => { e.preventDefault(); sendChat(); });
el.chatStop.addEventListener("click", abortChat);
el.chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendChat();
  }
});

for (const b of el.confidenceButtons.querySelectorAll("button")) {
  b.addEventListener("click", () => {
    store.confidence = Number(b.dataset.confidence);
    updateSelectionUI();
  });
}

// Interactive controls (build-list / drag-drop / dropdown / hot-area /
// active-screen) don't go through toggleOption, so re-derive the submit gate
// whenever anything changes inside the options container.
for (const evt of ["click", "change"]) {
  el.options.addEventListener(evt, () => {
    if (isInteractive(store.state?.q?.type)) updateSelectionUI();
  });
}

// Keyboard: letter/number picks an option, Enter submits or advances.
document.addEventListener("keydown", (e) => {
  if (!store.state) return;
  const tag = (e.target?.tagName || "").toLowerCase();
  if (["input", "textarea", "select"].includes(tag)) return;
  if (store.state.mode === "exam" && store.state.phase === "question" && store.state.q) {
    const key = e.key.toUpperCase();
    if (/^[A-H]$/.test(key) || /^[1-8]$/.test(key)) {
      const idx = /^[1-8]$/.test(key) ? Number(key) - 1 : key.charCodeAt(0) - 65;
      const opt = store.state.q.options?.[idx];
      if (opt) {
        e.preventDefault();
        examToggleOption(opt.value);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      examNext();
    }
    return;
  }
  if (store.state.phase === "question" && store.state.q) {
    const key = e.key.toUpperCase();
    if (/^[A-H]$/.test(key) || /^[1-8]$/.test(key)) {
      const idx = /^[1-8]$/.test(key) ? Number(key) - 1 : key.charCodeAt(0) - 65;
      const opt = store.state.q.options?.[idx];
      if (opt) {
        e.preventDefault();
        toggleOption(opt.value);
      }
    } else if (e.key === "Enter" && store.selected.size) {
      e.preventDefault();
      submitAnswer();
    }
  } else if (["feedback", "teach"].includes(store.state.phase) && e.key === "Enter") {
    e.preventDefault();
    nextQuestion();
  }
});

bootstrap();
