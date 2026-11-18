/* ── cert-coach single-file app · views ───────────────────────────────
 * Second half: Path, Probe, Practice, Theory, Test, tab wiring and boot.
 * Concatenated after app.js into one <script> by build_coach.mjs, so its
 * top-level declarations share a scope with app.js. Order matters: keep this
 * file last, because it ends by calling renderPath().
 */
/* ── PATH ──────────────────────────────────────────────────────────── */
function renderPath() {
  const m = $("#main"); m.replaceChildren();
  const M = metrics();
  const probe = S.probe;
  const needProbe = !probe.done;

  if (needProbe) {
    const c = el("section", "card");
    c.append(el("h2", null, "Start with the probe"));
    c.append(el("p", "lead", "Twenty questions across all three domains, drawn from what you have not seen. It is a map, not a test: missing them is expected and useful, because it shows where your floor is."));
    const b = el("button", "primary", "Run the 20-question probe"); b.type = "button";
    b.addEventListener("click", startProbe);
    const row = el("div", "row"); row.append(b);
    c.append(row);
    if (M.totalSeen > 0) c.append(el("p", "note", M.totalSeen + " question(s) already answered from earlier practice."));
    m.append(c);
  }

  const stats = el("section", "card");
  stats.append(el("h2", null, "Where you stand"));
  const grid = el("div", "stats");
  grid.append(statBox("Readiness", pct(M.readiness, 1) + "%", "blueprint-weighted accuracy, attempted items only"));
  grid.append(statBox("Coverage", pct(M.coverage, 1) + "%", M.totalSeen + " of " + DATA.items.length + " questions seen"));
  grid.append(statBox("Probe", probe.done ? "done" : "pending", probe.done ? "20 questions answered" : "not started yet"));
  grid.append(statBox("Retention", M.retention.checks ? pct(M.retention.rate, 1) + "%" : "—",
    M.retention.checks
      ? M.retention.correct + "/" + M.retention.checks + " still right after " + M.retention.days + "+ days"
      : "no re-tests after " + M.retention.days + "+ days yet"));
  stats.append(grid);
  stats.append(progressBar(M.coverage, M.coverage >= DATA.target.coverage));
  stats.append(el("p", "note", "Target: readiness ≥ " + pct(DATA.target.readiness, 1) + "% and coverage ≥ " + pct(DATA.target.coverage, 1) + "%. Readiness under low coverage is a floor, not a forecast."));
  stats.append(el("p", "note", "Retention is the only number here about memory rather than performance: it counts only answers that came back after " + M.retention.days + " or more days, so same-session repeats do not flatter it. It stays empty until such a re-test happens."));
  m.append(stats);

  const per = el("section", "card");
  per.append(el("h2", null, "By section"));
  const t = el("table");
  const hr = el("tr"); ["Section", "Weight", "Seen", "Accuracy", "Coverage"].forEach((h) => hr.append(el("th", null, h))); t.append(hr);
  M.per.forEach((p) => {
    const tr = el("tr");
    tr.append(el("td", null, p.name), el("td", "num", pct(p.w, 1) + "%"),
      el("td", "num", p.seen + "/" + p.total),
      el("td", "num", p.accuracy == null ? "—" : pct(p.accuracy, 1) + "%"),
      el("td", "num", pct(p.coverage, 1) + "%"));
    t.append(tr);
  });
  per.append(t);
  if (M.weakNodes.length) {
    per.append(el("h3", null, "Weakest topics"));
    M.weakNodes.slice(0, 6).forEach((n) => {
      const b = el("button", "nodebtn");
      b.type = "button";
      b.append(el("span", null, n.title + " — " + pct(n.accuracy, 1) + "% of " + n.seen + " seen"), el("span", "pill bad", "drill"));
      b.addEventListener("click", () => startPractice(n.id));
      per.append(b);
    });
  } else if (M.totalSeen > 6) {
    per.append(el("p", "note", "No topic is below 70% accuracy yet."));
  }
  m.append(per);

  const go = el("section", "card");
  go.append(el("h2", null, "Next"));
  const row = el("div", "row");
  const p = el("button", "primary", "Practice"); p.type = "button"; p.addEventListener("click", () => startPractice(null));
  row.append(p);
  const locked = M.coverage < DATA.target.coverage;
  const tb = el("button", "ghost", locked ? "Test locked until " + pct(DATA.target.coverage, 1) + "% coverage" : "Timed test");
  tb.type = "button"; tb.disabled = locked;
  if (!locked) tb.addEventListener("click", testIntro);
  row.append(tb);
  go.append(row);
  if (locked) go.append(el("p", "note", "The test is a rehearsal. Until most of the bank has been seen it measures very little, so it stays shut — same rule as the desktop coach."));
  // Progress travels with the person, not the file. A new build keeps the same
  // storage key, but a file opened from a different path or a different browser
  // starts empty, so give them a way to carry it across.
  const exportBtn = el("button", "ghost", "Save my progress…"); exportBtn.type = "button";
  exportBtn.style.marginLeft = "auto";
  exportBtn.addEventListener("click", () => {
    const payload = { schema: 1, cert: DATA.cert, key: KEY, exportedAt: new Date().toISOString(), items: S.items, probe: S.probe, runs: S.runs };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = DATA.cert.replace(/[^A-Za-z0-9]/g, "") + "-progress.json";
    a.click();
  });
  const importBtn = el("button", "ghost", "Load progress…"); importBtn.type = "button";
  const fileInput = document.createElement("input");
  fileInput.type = "file"; fileInput.accept = "application/json,.json"; fileInput.style.display = "none";
  fileInput.addEventListener("change", () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const incoming = JSON.parse(String(rd.result || "{}"));
        if (!incoming || typeof incoming.items !== "object") throw new Error("not a progress file");
        let merged = 0, kept = 0;
        for (const [id, it] of Object.entries(incoming.items)) {
          if (!byId.has(id)) { kept++; continue; }          // question no longer in this build
          const cur = S.items[id];
          // Keep whichever record has more attempts; never lose a session.
          if (!cur || (it.attempts || 0) > (cur.attempts || 0)) { S.items[id] = it; merged++; }
        }
        if (!S.probe?.done && incoming.probe?.done) S.probe = incoming.probe;
        save(); renderPath();
        alert("Loaded " + merged + " question record(s)." + (kept ? " " + kept + " referred to questions that are not in this build and were skipped." : ""));
      } catch (e) {
        alert("That file could not be read as a progress export: " + (e.message || e));
      }
    };
    rd.readAsText(f);
  });
  row.append(exportBtn, importBtn, fileInput);
  const reset = el("button", "ghost", "Reset my progress"); reset.type = "button";
  reset.addEventListener("click", () => { if (confirm("Clear everything this file remembers on this browser?")) { S = { items: {}, probe: { done: false, answered: 0, at: null }, runs: [] }; save(); renderPath(); } });
  row.append(reset);
  m.append(go);
  setTabs("path");
}

/* ── PROBE ─────────────────────────────────────────────────────────── */
function startProbe() {
  const seen = new Set(Object.keys(S.items));
  let pool = DATA.items.filter((q) => !seen.has(q.id));
  if (pool.length < 20) pool = DATA.items.filter((q) => !seen.has(q.id)).concat(shuffle(DATA.items.filter((q) => seen.has(q.id))));
  const items = shuffle(pool).slice(0, 20).map(withOrder);
  run = { kind: "probe", items, idx: 0, answers: items.map((it) => initialSel(it)), checked: false, sel: [] };
  renderQuestion();
}

/* ── PRACTICE ──────────────────────────────────────────────────────── */
function dueNow(id) { const r = S.items[id]; return r?.due ? Date.parse(r.due) <= Date.now() : false; }
function pickPractice(nodeFilter) {
  let pool = DATA.items.filter((q) => !nodeFilter || q.n === nodeFilter);
  const unseen = pool.filter((q) => (S.items[q.id]?.attempts || 0) === 0);
  if (unseen.length) return unseen[Math.floor(Math.random() * unseen.length)];
  const due = pool.filter((q) => dueNow(q.id));
  if (due.length) return due[Math.floor(Math.random() * due.length)];
  return pool[Math.floor(Math.random() * pool.length)];
}
function startPractice(nodeFilter) {
  const it = withOrder(pickPractice(nodeFilter));
  run = { kind: "practice", it, sel: initialSel(it), checked: false, nodeFilter };
  renderQuestion();
}

/* ── question rendering (probe + practice) ─────────────────────────── */
let run = null;
function renderQuestion() {
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const isProbe = run.kind === "probe";
  const it = isProbe ? run.items[run.idx] : run.it;
  const head = el("div", "qhead");
  const left = el("span", null, isProbe
    ? "Probe · question " + (run.idx + 1) + " of " + run.items.length + " · " + domName(it.d)
    : domName(it.d) + " · " + (nodeOf(it.n)?.t || it.n));
  head.append(left, el("span", null, it.t === "multi" ? "select all that apply" : "one answer"));
  card.append(head);
  card.append(el("h2", "stem", it.s));

  const sel = isProbe ? run.answers[run.idx] : run.sel;
  const checked = !isProbe && run.checked;
  const verdict = checked ? { right: it.a } : null;
  renderAnswerArea(card, it, sel, (next) => {
    if (isProbe) run.answers[run.idx] = next; else run.sel = next;
    renderQuestion();
  }, checked, verdict);

  const row = el("div", "row"); row.style.marginTop = "12px";
  if (isProbe) {
    const next = el("button", "primary", run.idx === run.items.length - 1 ? "Finish probe" : "Next →");
    next.type = "button";
    next.disabled = !isComplete(it, sel);
    next.addEventListener("click", () => {
      const cur = run.items[run.idx];
      record(cur, grade(cur, run.answers[run.idx]));
      if (run.idx === run.items.length - 1) { S.probe = { done: true, answered: run.items.length, at: new Date().toISOString() }; save(); run = null; renderPath(); }
      else { run.idx++; renderQuestion(); }
    });
    const prev = el("button", "ghost", "← Previous"); prev.type = "button"; prev.disabled = run.idx === 0;
    prev.addEventListener("click", () => { run.idx--; renderQuestion(); });
    row.append(prev, next);
    card.append(row);
    card.append(el("p", "note", "The probe does not tell you whether you were right — that would turn a map into a test. Answers and explanations appear afterwards in Practice."));
  } else if (!checked) {
    const b = el("button", "primary", "Check answer"); b.type = "button"; b.disabled = !isComplete(it, sel);
    b.addEventListener("click", () => {
      run.ok = grade(it, run.sel);
      record(it, run.ok);
      run.checked = true;
      renderQuestion();
    });
    row.append(b);
    card.append(row);
  } else {
    // Self-direction: after the verdict the learner picks the next move instead of
    // being pushed down one fixed path.
    const same = el("button", "primary", "Same topic"); same.type = "button";
    same.addEventListener("click", () => startPractice(it.n));
    const anywhere = el("button", "ghost", "Anywhere"); anywhere.type = "button";
    anywhere.addEventListener("click", () => startPractice(null));
    const read = el("button", "ghost", "Read the theory"); read.type = "button";
    read.addEventListener("click", () => renderTheory(it.n));
    row.append(same, anywhere, read);
    card.append(row);
    card.append(el("p", "verdict " + (run.ok ? "good" : "bad"), run.ok ? "Correct" : "Incorrect"));
    card.append(el("p", "expl", "Answer: " + answerText(it) + (it.e ? "\n\n" + it.e : "")));
    if (it.u) { const a = el("a", "src", "Source: " + it.u); a.href = it.u; a.target = "_blank"; a.rel = "noreferrer"; card.append(a); }
    const hy = historyLine(it.id);
    if (hy) card.append(hy);
    const why2 = whyLine(it.n);
    if (why2) card.append(why2);
  }
  m.append(card);
  setTabs(run.kind);
}

/* ── THEORY ────────────────────────────────────────────────────────── */
let theoryNode = null;
function renderTheory(nodeId) {
  theoryNode = nodeId || theoryNode || DATA.nodes[0].id;
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Theory"));
  card.append(el("p", "lead", "All " + DATA.nodes.length + " concept sections, each citing the official documentation the coach verified against."));
  const list = el("div");
  DATA.nodes.forEach((n) => {
    const b = el("button", "nodebtn" + (n.id === theoryNode ? " sel" : ""));
    b.type = "button";
    b.textContent = n.t || n.id;
    b.addEventListener("click", () => renderTheory(n.id));
    list.append(b);
  });
  card.append(list);
  m.append(card);

  const sec = el("section", "card theory");
  const n = nodeOf(theoryNode);
  sec.append(el("h2", null, n?.t || theoryNode));
  if (n?.u) { const a = el("a", "src", n.u); a.href = n.u; a.target = "_blank"; a.rel = "noreferrer"; sec.append(a); }
  const why = whyLine(theoryNode);
  if (why) sec.append(why);
  const body = DATA.theory[n?.a || theoryNode] || DATA.theory[theoryNode];
  const div = el("div");
  div.innerHTML = body ? md(body) : "<p class='note'>No theory section is embedded for this topic.</p>";
  sec.append(div);
  const drill = el("button", "ghost", "Drill this topic");
  drill.type = "button";
  drill.addEventListener("click", () => startPractice(theoryNode));
  const row = el("div", "row"); row.style.marginTop = "14px"; row.append(drill);
  sec.append(row);
  m.append(sec);
  setTabs("theory");
}

/* ── TEST ──────────────────────────────────────────────────────────── */
let test = null, timer = null;
function testIntro() {
  const sizes = [...new Set([DATA.exam.size, 40, 20].filter((n) => n > 0 && n <= DATA.items.length))];
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Timed test"));
  card.append(el("p", "lead", "Drawn once, without repeats. Move back and forth and change answers until you finish; feedback comes at the end."));
  const row = el("div", "row");
  sizes.forEach((n, i) => {
    const b = el("button", i === 0 ? "primary" : "ghost", n + " questions");
    b.type = "button";
    b.addEventListener("click", () => startTest(n));
    row.append(b);
  });
  card.append(row);
  card.append(el("p", "note", "Time scales with length: a full test is " + DATA.exam.size + " questions in " + DATA.exam.minutes + " minutes."));
  m.append(card);
  setTabs("test");
}
function startTest(n) {
  const chosen = shuffle(DATA.items).slice(0, Math.min(n, DATA.items.length)).map(withOrder);
  const minutes = Math.max(5, Math.round((chosen.length / DATA.exam.size) * DATA.exam.minutes));
  test = { items: chosen, answers: chosen.map((it) => initialSel(it)), idx: 0, deadline: Date.now() + minutes * 60000, finished: false };
  if (timer) clearInterval(timer);
  timer = setInterval(() => { if (!test || test.finished) return; if (Date.now() >= test.deadline) return finishTest(true); const t = $("#timer"); if (t) t.textContent = clock(); }, 1000);
  renderTest();
}
const clock = () => { const left = Math.max(0, Math.round((test.deadline - Date.now()) / 1000)); return String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0"); };
function renderTest() {
  const it = test.items[test.idx];
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const head = el("div", "qhead");
  head.append(el("span", null, "Question " + (test.idx + 1) + " of " + test.items.length + " · " + domName(it.d)));
  const t = el("span", null, clock()); t.id = "timer"; head.append(t);
  card.append(head);
  card.append(el("h2", "stem", it.s));
  const sel = test.answers[test.idx];
  renderAnswerArea(card, it, sel, (next) => { test.answers[test.idx] = next; renderTest(); }, false, null);
  if (it.t === "multi") card.append(el("p", "note", "Select every correct option — partial credit does not exist on the real exam."));
  const row = el("div", "row"); row.style.marginTop = "14px";
  const prev = el("button", "ghost", "← Previous"); prev.type = "button"; prev.disabled = test.idx === 0;
  prev.addEventListener("click", () => { test.idx--; renderTest(); });
  const next = el("button", "ghost", test.idx === test.items.length - 1 ? "Finish & score" : "Next →"); next.type = "button";
  next.addEventListener("click", () => { if (test.idx === test.items.length - 1) finishTest(false); else { test.idx++; renderTest(); } });
  const fin = el("button", "primary", "Finish & score"); fin.type = "button"; fin.addEventListener("click", () => finishTest(false));
  row.append(prev, next, fin); card.append(row);
  const pal = el("div", "pal");
  test.items.forEach((q, i) => {
    const b = el("button", null, String(i + 1)); b.type = "button";
    if (i === test.idx) b.classList.add("cur"); else if (test.answers[i].length) b.classList.add("ans");
    b.addEventListener("click", () => { test.idx = i; renderTest(); });
    pal.append(b);
  });
  card.append(pal);
  m.append(card);
  setTabs("test");
}
function finishTest(timedOut) {
  test.finished = true;
  if (timer) clearInterval(timer);
  const rows = test.items.map((it, i) => ({ it, sel: test.answers[i].slice().sort(), key: it.a.slice().sort(), ok: grade(it, test.answers[i]) }));
  const correct = rows.filter((r) => r.ok).length;
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  card.append(el("h2", null, "Your result"));
  card.append(el("div", "big", pct(correct, rows.length) + "%"));
  card.append(el("p", "lead", correct + " of " + rows.length + " correct" + (timedOut ? " · time ran out" : "") + ". A raw percentage; the official score is scaled and cannot be reproduced exactly."));
  const t = el("table");
  const hr = el("tr"); ["Section", "Correct", "Score"].forEach((h) => hr.append(el("th", null, h))); t.append(hr);
  DATA.domains.forEach((d) => {
    const rs = rows.filter((r) => r.it.d === d.id);
    if (!rs.length) return;
    const ok = rs.filter((r) => r.ok).length;
    const tr = el("tr"); tr.append(el("td", null, d.name), el("td", "num", ok + "/" + rs.length), el("td", "num", pct(ok, rs.length) + "%"));
    t.append(tr);
  });
  card.append(t);
  const misses = rows.filter((r) => !r.ok);
  if (misses.length) {
    card.append(el("h3", null, "What you missed (" + misses.length + ")"));
    misses.forEach((r) => {
      const box = el("div", "miss");
      box.append(el("h2", "stem", r.it.s));
      r.it.o.forEach((o) => box.append(optionButton(o, r.sel.includes(o.v), null, true, { right: r.key })));
      box.append(el("p", "verdict bad", "Correct: " + answerText(r.it) + " · you: " + (r.sel.map((v) => labelFor(r.it, v)).join(", ") || "—")));
      if (r.it.e) box.append(el("p", "expl", r.it.e));
      if (r.it.u) { const a = el("a", "src", "Source: " + r.it.u); a.href = r.it.u; a.target = "_blank"; a.rel = "noreferrer"; box.append(a); }
      const dr = el("button", "ghost", "Drill this topic"); dr.type = "button"; dr.addEventListener("click", () => startPractice(r.it.n));
      box.append(dr);
      card.append(box);
    });
  }
  const again = el("button", "primary", "New test"); again.type = "button"; again.addEventListener("click", testIntro);
  const row = el("div", "row"); row.style.marginTop = "16px"; row.append(again);
  card.append(row);
  m.append(card);
  test.finished = false;
  setTabs("test");
}

/* ── tabs ──────────────────────────────────────────────────────────── */
const TABS = [["path", "Path"], ["practice", "Practice"], ["theory", "Theory"], ["test", "Test"]];
function setTabs(active) {
  const M = metrics();
  const bar = $("#tabs"); bar.replaceChildren();
  TABS.forEach(([id, label]) => {
    const b = el("button", id === active ? "on" : "", label); b.type = "button";
    if (id === "test" && M.coverage < DATA.target.coverage) { b.classList.add("off"); b.title = "Locked until " + pct(DATA.target.coverage, 1) + "% coverage"; }
    b.addEventListener("click", () => {
      if (id === "path") return renderPath();
      if (id === "practice") return startPractice(null);
      if (id === "theory") return renderTheory(theoryNode);
      if (id === "test") { if (metrics().coverage < DATA.target.coverage) { renderPath(); alert("The test unlocks at " + pct(DATA.target.coverage, 1) + "% coverage — " + metrics().totalSeen + " of " + DATA.items.length + " questions seen so far."); return; } return testIntro(); }
    });
    bar.append(b);
  });
}

/* ── boot ──────────────────────────────────────────────────────────── */
$("#metaLine").textContent = DATA.items.length + " verified questions · " + DATA.nodes.length + " theory sections · " +
  (DATA.exam.pass ? "pass mark " + DATA.exam.pass + "/" + DATA.exam.scale + " (scaled)" : "no published pass mark");
$("#foot").innerHTML =
  "Built " + DATA.built + " from a verified bank: " + DATA.items.length + " of " + DATA.bankTotal + " items are gradeable here — only answers confirmed against official documentation are included" +
  (DATA.dropped ? ", and " + DATA.dropped + " were left out because they depend on an exhibit image this file does not carry" : "") + ".<br>" +
  "<b>The answers and the theory are inside this file.</b> Anyone can read them with a text editor, so treat it as a study coach and calibration tool, not a proctored exam.<br>" +
  "Readiness is blueprint-weighted accuracy over the questions you have attempted (domains you have not touched are excluded and the rest renormalised), and coverage is attempted ÷ total. " +
  "Your progress lives in this browser's local storage — nothing leaves the machine. A newer build of this file reads the same storage " +
  "when it is opened from the same place in the same browser; if you switch browser, or the file moves to a different path, use " +
  "<b>Save my progress…</b> and <b>Load progress…</b> on the Path tab to carry it across. " + (DATA.vendor ? DATA.vendor + "'s " : "The official ") + (DATA.exam.pass ? DATA.exam.pass + "/" + DATA.exam.scale : "score") + " is a scaled score; a raw percentage cannot reproduce it.";
renderPath();
