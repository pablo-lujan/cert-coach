/* ── cert-coach single-file app · views ───────────────────────────────
 * Second half: ribbon, Map (the landing), Priming, the probe sheet, Practice,
 * Theory, Test, the progress kit, and boot. Concatenated after app.js into one
 * <script> by build_coach.mjs, so its top-level declarations share a scope with
 * app.js. Order matters: keep this file last, because it ends by calling boot().
 */
let theoryNode = null;
let run = null;

/* ── RIBBON ────────────────────────────────────────────────────────── */
function setRibbon(active) {
  const M = metrics();
  const rail = $("#rail");
  if (!rail) return;
  rail.replaceChildren();
  const dueCount = DATA.items.filter((q) => { const r = S.items[q.id]; return r?.due && Date.parse(r.due) <= Date.now(); }).length;
  const entries = [
    ["map", "Map"], ["prime", "Priming"], ["probe", "Probe"],
    ["practice", "Practice"], ["theory", "Theory"], ["test", "Test"],
  ];
  for (const [id, label] of entries) {
    const b = el("button", id === active ? "on" : "");
    b.type = "button";
    b.append(el("span", null, label));
    if (id === "map") b.append(el("span", "cnt", pct(M.coverage, 1) + "%"));
    if (id === "probe" && S.probe.runs.length) b.append(el("span", "cnt", String(S.probe.runs.length)));
    if (id === "practice" && dueCount) b.append(el("span", "cnt", dueCount + " due"));
    if (id === "test" && M.coverage < DATA.target.coverage) {
      b.classList.add("off");
      b.title = localize("Locked until " + pct(DATA.target.coverage, 1) + "% coverage");
    }
    b.addEventListener("click", () => {
      if (id === "map") return renderMap();
      if (id === "prime") return renderPrime();
      if (id === "probe") return probeEntry();
      if (id === "practice") return startPractice(null);
      if (id === "theory") return renderTheory(theoryNode);
      if (id === "test") {
        if (metrics().coverage < DATA.target.coverage) {
          alert(localize("The test unlocks at " + pct(DATA.target.coverage, 1) + "% coverage — " + metrics().totalSeen + " of " + DATA.items.length + " questions seen so far."));
          return;
        }
        return testIntro();
      }
    });
    rail.append(b);
  }
}

/* ── MAP — the landing ─────────────────────────────────────────────── */
function renderMap() {
  setRibbon("map");
  const m = $("#main"); m.replaceChildren();
  const M = metrics();

  if (CARRY) m.append(el("div", "carry", "Your progress carried over from build " + CARRY + " — nothing was lost. This build reads the same storage and migrates older data forward."));

  const hero = el("section", "card");
  hero.append(el("h2", null, "The map — what this exam is made of"));
  hero.append(el("p", "lead", "Every scored area with its blueprint weight and every concept the bank covers, foundations first. Grey means untouched; click any topic for its theory and a drill."));
  const grid = el("div", "stats");
  grid.append(statBox("Readiness", pct(M.readiness, 1) + "%", "blueprint-weighted accuracy, attempted items only"));
  grid.append(statBox("Coverage", pct(M.coverage, 1) + "%", M.totalSeen + " of " + DATA.items.length + " questions seen"));
  const last = S.probe.runs.length ? S.probe.runs[S.probe.runs.length - 1] : null;
  grid.append(statBox("Probe", S.probe.runs.length ? String(S.probe.runs.length) : "—", last ? "last: " + String(last.at || "").slice(0, 10) + " · " + last.correct + "/" + last.total : "calibrate any time"));
  grid.append(statBox("Retention", M.retention.checks ? pct(M.retention.rate, 1) + "%" : "—",
    M.retention.checks
      ? M.retention.correct + "/" + M.retention.checks + " still right after " + M.retention.days + "+ days"
      : "no re-tests after " + M.retention.days + "+ days yet"));
  hero.append(grid);
  hero.append(progressBar(M.coverage, M.coverage >= DATA.target.coverage));
  hero.append(el("p", "note", "Target: readiness ≥ " + pct(DATA.target.readiness, 1) + "% and coverage ≥ " + pct(DATA.target.coverage, 1) + "%. Readiness under low coverage is a floor, not a forecast."));
  const row = el("div", "row"); row.style.marginTop = "12px";
  const pr = el("button", "primary", "Practice"); pr.type = "button"; pr.addEventListener("click", () => startPractice(null));
  const cb = el("button", "ghost", "Calibrate — 20 questions"); cb.type = "button"; cb.addEventListener("click", probeEntry);
  const locked = M.coverage < DATA.target.coverage;
  const tb = el("button", "ghost", locked ? "Test locked until " + pct(DATA.target.coverage, 1) + "% coverage" : "Timed test");
  tb.type = "button"; tb.disabled = locked;
  if (!locked) tb.addEventListener("click", testIntro);
  row.append(pr, cb, tb);
  hero.append(row);
  if (S.probe.runs.length) {
    hero.append(el("p", "note", "Probe history: " + S.probe.runs.slice(-3).map((r) => String(r.at || "").slice(0, 10) + " · " + r.correct + "/" + r.total).join("   ·   ")));
  }
  m.append(hero);

  const layers = nodeLayers();
  const stats = new Map(nodeStats().map((x) => [x.id, x]));
  DATA.domains.forEach((d) => {
    const sec = el("section", "card dsec");
    const per = M.per.find((p) => p.id === d.id) || {};
    const head = el("div", "dhead");
    head.append(el("h2", null, d.name), el("span", "w", pct(d.w, 1) + "% of scored content · " + (per.seen || 0) + "/" + (per.total || 0) + " seen"));
    sec.append(head);
    const nodesHere = DATA.nodes
      .map((n, i) => ({ n, i }))
      .filter(({ n }) => n.d === d.id)
      .sort((a, b) => ((layers[a.n.id] || 0) - (layers[b.n.id] || 0)) || (a.i - b.i));
    nodesHere.forEach(({ n }) => {
      const st = stats.get(n.id) || { total: 0, seen: 0, accuracy: null, due: 0, lastSeen: 0, lastOk: null };
      const b = el("button", "nrow");
      b.type = "button";
      const top = el("div", "top");
      top.append(el("span", null, n.t));
      const badges = el("div", "b");
      if (!st.total) badges.append(el("span", "pill warn", "no questions yet"));
      else {
        badges.append(el("span", "pill", st.seen + "/" + st.total + " seen"));
        if (st.accuracy != null) badges.append(el("span", "pill " + (st.accuracy >= 0.7 ? "good" : "bad"), pct(st.accuracy, 1) + "% right"));
        if (st.due) badges.append(el("span", "pill warn", st.due + " due"));
      }
      top.append(badges);
      b.append(top);
      if (st.lastSeen) {
        const days = Math.max(0, Math.round((Date.now() - st.lastSeen) / DAY));
        const when = days === 0 ? "earlier today" : days + " day" + (days === 1 ? "" : "s") + " ago";
        b.append(el("span", "sub", "last seen " + when + " — " + (st.lastOk ? "got it right" : "missed it") + (n.s ? " · " + n.s : "")));
      } else if (n.s) {
        b.append(el("span", "sub", n.s));
      }
      b.addEventListener("click", () => renderTheory(n.id));
      sec.append(b);
    });
    m.append(sec);
  });

  const kit = el("section", "card");
  kit.append(el("h2", null, "Your progress — this file"));
  kit.append(el("p", "lead", "It lives in this browser's local storage, keyed to this certification. A newer build opened with the same filename in the same folder keeps it; if the file moves or you switch browser, carry it with Save / Load below."));
  const row2 = el("div", "row");
  const exportBtn = el("button", "ghost", "Save my progress…"); exportBtn.type = "button";
  exportBtn.addEventListener("click", exportProgress);
  const importBtn = el("button", "ghost", "Load progress…"); importBtn.type = "button";
  const fileInput = document.createElement("input");
  fileInput.type = "file"; fileInput.accept = "application/json,.json"; fileInput.style.display = "none";
  fileInput.addEventListener("change", () => { const f = fileInput.files && fileInput.files[0]; if (f) importProgress(f); });
  importBtn.addEventListener("click", () => fileInput.click());
  const reset = el("button", "ghost", "Reset my progress"); reset.type = "button";
  reset.addEventListener("click", () => {
    if (confirm(localize("Clear everything this file remembers on this browser?"))) {
      S = { schema: SCHEMA, items: {}, probe: { done: false, answered: 0, at: null, runs: [] }, runs: [] };
      save();
      renderMap();
    }
  });
  row2.append(exportBtn, importBtn, fileInput, reset);
  kit.append(row2);
  m.append(kit);
}

/* ── progress kit: one stable key, schema-versioned, merge on import ── */
function exportProgress() {
  const payload = { schema: SCHEMA, cert: DATA.cert, key: KEY, built: BUILD, exportedAt: new Date().toISOString(), items: S.items, probe: S.probe, runs: S.runs };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = DATA.cert.replace(/[^A-Za-z0-9]/g, "") + (DATA.storeSuffix || "").replace(".", "-") + "-progress.json";
  a.click();
}
function importProgress(f) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const incoming = JSON.parse(String(rd.result || "{}"));
      if (!incoming || typeof incoming.items !== "object") throw new Error("not a progress file");
      let merged = 0, kept = 0;
      for (const [id, it] of Object.entries(incoming.items)) {
        if (!byId.has(id)) { kept++; continue; }            // question no longer in this build
        const cur = S.items[id];
        // Keep whichever record has more attempts; never lose a session.
        if (!cur || (it.attempts || 0) > (cur.attempts || 0)) { S.items[id] = it; merged++; }
      }
      if (incoming.probe) {
        const runs = (S.probe.runs || []).concat(Array.isArray(incoming.probe.runs) ? incoming.probe.runs : []);
        const seen = new Set();
        S.probe.runs = runs.filter((r) => { const k = String(r && r.at); if (seen.has(k)) return false; seen.add(k); return true; })
          .sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-10);
        if (!S.probe.done && incoming.probe.done) {
          S.probe.done = true;
          S.probe.answered = incoming.probe.answered || 0;
          S.probe.at = incoming.probe.at || null;
        }
      }
      save();
      renderMap();
      alert(localize("Loaded " + merged + " question record(s)." + (kept ? " " + kept + " referred to questions that are not in this build and were skipped." : "")));
    } catch (e) {
      alert(localize("That file could not be read as a progress export: " + (e.message || e)));
    }
  };
  rd.readAsText(f);
}

/* ── PRIMING ───────────────────────────────────────────────────────── */
// A topic can hold far more discriminator blocks (or confusors in one block) than fit on
// one screen. Show the first few, then an expandable "show the rest" — the count is always
// visible, so nothing is silently dropped (docs/plan-2026-11-25/03).
const PRIME_SHOW = { blocks: 10, confusors: 20 };
function primeList(parent, items, className, cap) {
  const shown = items.slice(0, cap);
  const ul = el("ul", className);
  shown.forEach((x) => ul.append(el("li", null, x)));
  parent.append(ul);
  const rest = items.slice(cap);
  if (rest.length) {
    const d = el("details", "pmore");
    d.append(el("summary", null, localize(`+${rest.length} more`)));
    const rl = el("ul", className);
    rest.forEach((x) => rl.append(el("li", null, x)));
    d.append(rl);
    parent.append(d);
  }
}
// A "block" is one discriminator (its rule/tell) followed by the confusors that belong to it,
// so the lesson and its baits read together instead of as two disconnected lists.
function primeBlocks(parent, groups, cap) {
  const block = (host, g) => {
    host.append(el("div", "pdisc", g.d));
    if (g.c && g.c.length) {
      host.append(el("div", "pbaits-label", "Confusors — the tempting wrong answers"));
      primeList(host, g.c, "pbaits", PRIME_SHOW.confusors);
    }
  };
  groups.slice(0, cap).forEach((g) => block(parent, g));
  const rest = groups.slice(cap);
  if (rest.length) {
    const d = el("details", "pmore");
    d.append(el("summary", null, localize(`+${rest.length} more`)));
    rest.forEach((g) => block(d, g));
    parent.append(d);
  }
}
// Accept the block payload ({ groups:[{d,c}] }) and, for a client talking to an older
// server, the flat { rules/tells, baits } form — a version skew must never blank the screen.
function primeGroups(b) {
  if (!b) return [];
  if (Array.isArray(b.groups)) return b.groups.filter((g) => g && (g.d || (g.c && g.c.length)));
  const out = [];
  for (const d of (b.rules && b.rules.length ? b.rules : b.tells) || []) out.push({ d, c: [] });
  if (b.baits && b.baits.length) out.push({ d: "Confusors — the tempting wrong answers", c: b.baits });
  return out;
}
function renderPrime() {
  setRibbon("prime");
  const m = $("#main"); m.replaceChildren();

  const intro = el("section", "card");
  intro.append(el("h2", null, "Priming — what to expect before you're asked"));
  intro.append(el("p", "lead", "The shape of the exam first, then the discriminators each area uses — so the probe reads as patterns, not surprises. Read it once at the start; reopen it any time from the ribbon."));
  m.append(intro);

  const shape = el("section", "card");
  shape.append(el("h2", null, "The shape of the exam"));
  DATA.domains.forEach((d) => {
    const p = el("p", "pintro");
    const t = el("b", null, d.name + " · " + pct(d.w, 1) + "%");
    p.append(t);
    shape.append(p);
    const chips = el("div");
    DATA.nodes.filter((n) => n.d === d.id).forEach((n) => chips.append(el("span", "dchip", n.t)));
    shape.append(chips);
  });
  m.append(shape);

  DATA.domains.forEach((d) => {
    const sec = el("section", "card");
    sec.append(el("h2", null, d.name + " — discriminators to expect"));
    const text = DATA.prime && DATA.prime.intros ? DATA.prime.intros[d.id] : null;
    sec.append(el("p", "pintro", text || "What this area covers follows the official skill list; the rules below come from its verified questions."));
    let any = false;
    DATA.nodes.filter((n) => n.d === d.id).forEach((n) => {
      const b = DATA.prime && DATA.prime.nodes ? DATA.prime.nodes[n.id] : null;
      const groups = primeGroups(b);
      if (!groups.length) return;
      any = true;
      sec.append(el("div", "pnode", n.t));
      primeBlocks(sec, groups, PRIME_SHOW.blocks);
    });
    if (!any) sec.append(el("p", "note", "No compiled rules yet for this area — it still gets probed."));
    m.append(sec);
  });

  const note = el("section", "card");
  note.append(el("p", "note", "How this screen is built: the area intros are authored once per certification (from the official skills outline); the rules and the confusors are compiled automatically from the verified questions' own explanations. Nothing is generated at run time."));
  m.append(note);
}

/* ── PROBE — 20 questions, all on one page ─────────────────────────── */
let probeRun = null;
function probeEntry() {
  setRibbon("probe");
  const m = $("#main"); m.replaceChildren();
  const c = el("section", "card");
  c.append(el("h2", null, "Calibration probe — 20 questions, all on one page"));
  c.append(el("p", "lead", "Every area of the exam gets questions, so the run reads a floor and a ceiling per area. Unseen questions come first; run it whenever you want a fresh read. It takes about 20–30 minutes — starting is deliberate."));
  c.append(el("p", "note", "Each answer reveals its discriminators right there: the tell, why the other options lose, and the rule. Miss one and the topic's theory opens below it. Answers count as real attempts."));
  const row = el("div", "row"); row.style.marginTop = "12px";
  const b = el("button", "primary", "Start the probe"); b.type = "button"; b.addEventListener("click", startProbe);
  const back = el("button", "ghost", "Back to the map"); back.type = "button"; back.addEventListener("click", renderMap);
  row.append(b, back);
  c.append(row);
  m.append(c);
}
function startProbe() {
  const items = pickProbeSet(20);
  probeRun = { at: new Date().toISOString(), items, st: {} };
  items.forEach((it) => { probeRun.st[it.id] = { sel: initialSel(it), answered: false, ok: null, dk: false }; });
  renderProbeSheet();
}
function renderProbeSheet() {
  setRibbon("probe");
  const m = $("#main"); m.replaceChildren();
  const done = () => probeRun.items.filter((it) => probeRun.st[it.id].answered).length;
  const top = el("div", "sheet-top");
  const count = el("span", "note"); count.id = "probeCount"; count.style.marginTop = "0";
  count.textContent = localize("Probe · 0 of " + probeRun.items.length + " answered");
  top.append(count);
  const row = el("div", "row");
  const fin = el("button", "primary", "Finish & calibrate"); fin.type = "button";
  fin.addEventListener("click", () => {
    const d = done();
    if (d < probeRun.items.length && !confirm(localize("You answered " + d + " of " + probeRun.items.length + " — finish anyway?"))) return;
    finishProbe();
  });
  const back = el("button", "ghost", "Back to the map"); back.type = "button";
  back.addEventListener("click", () => { if (confirm(localize("Leave the probe? Answered questions are already saved as attempts."))) renderMap(); });
  row.append(fin, back);
  top.append(row);
  m.append(top);
  const upd = () => { count.textContent = localize("Probe · " + done() + " of " + probeRun.items.length + " answered"); };
  probeRun.items.forEach((it, i) => {
    const card = el("section", "qcard");
    card.tabIndex = -1; // focusable: the repaint hands focus back here, never to <body>
    m.append(card);
    paintProbeCard(card, it, i, upd);
  });
}

/** The control the learner just used. Without it, the repaint destroys the clicked button and
 *  focus falls to <body> — reported by the owner as "it puts the focus on start of page". */
let probeFocus = null;

function takeProbeFocus(card, it, st) {
  if (!probeFocus || probeFocus.qid !== it.id) return;
  const want = probeFocus;
  probeFocus = null;
  let target = card;
  if (want.value != null && !st.answered) {
    const o = card.querySelector('[data-value="' + String(want.value).replace(/["\\]/g, "") + '"]');
    if (o) target = o;
  }
  try { target.focus({ preventScroll: true }); } catch { try { target.focus(); } catch { /* ignore */ } }
}
function paintProbeCard(card, it, idx, upd) {
  card.replaceChildren();
  const st = probeRun.st[it.id];
  card.classList.toggle("done", st.answered);
  const qtop = el("div", "qtop");
  qtop.append(el("span", null, "Question " + (idx + 1) + " of " + probeRun.items.length + " · " + domName(it.d)));
  qtop.append(el("span", null, st.answered ? (st.ok ? "✓" : "✗") : (it.t === "multi" ? "select all that apply" : "one answer")));
  card.append(qtop);
  card.append(el("h2", "stem", it.s));
  renderAnswerArea(card, it, st.sel, (next) => {
    if (st.answered) return;
    const added = (next || []).find((v) => !(st.sel || []).includes(v));
    probeFocus = { qid: it.id, value: added != null ? added : null };
    st.sel = next;
    if (!isInteractive(it) && it.t !== "multi") { answerProbe(card, it, idx, upd); return; }
    paintProbeCard(card, it, idx, upd);
  }, st.answered, st.answered ? { right: it.a } : null);
  if (!st.answered) {
    const row = el("div", "row");
    if (isInteractive(it) || it.t === "multi") {
      const ck = el("button", "primary", "Check answer"); ck.type = "button"; ck.disabled = !isComplete(it, st.sel);
      ck.addEventListener("click", () => answerProbe(card, it, idx, upd));
      row.append(ck);
    }
    const dk = el("button", "ghost dk", "I don't know"); dk.type = "button";
    dk.addEventListener("click", () => { st.dk = true; st.sel = []; answerProbe(card, it, idx, upd); });
    row.append(dk);
    card.append(row);
  } else {
    const ok = st.ok;
    card.append(el("p", "verdict " + (ok ? "good" : "bad"), ok ? "Correct" : (st.dk ? "Marked as \u201cI don't know\u201d" : "Incorrect")));
    card.append(el("p", "expl", "Answer: " + answerText(it) + (it.e ? "\n\n" + it.e : "")));
    if (it.u) { const a = el("a", "src", "Source: " + it.u); a.href = it.u; a.target = "_blank"; a.rel = "noreferrer"; card.append(a); }
    if (!ok) {
      const det = document.createElement("details");
      det.className = "theory";
      det.open = true;
      det.append(el("summary", null, "Theory — " + (nodeOf(it.n)?.t || it.n)));
      const body = DATA.theory[nodeOf(it.n)?.a || it.n] || DATA.theory[it.n];
      const div = el("div", "body");
      div.innerHTML = body ? md(body) : "<p class='note'>No theory section is embedded for this topic.</p>";
      det.append(div);
      card.append(det);
    } else {
      const row = el("div", "row");
      const th = el("button", "ghost", "Read the theory"); th.type = "button"; th.addEventListener("click", () => renderTheory(it.n));
      const dr = el("button", "ghost", "Drill this topic"); dr.type = "button"; dr.addEventListener("click", () => startPractice(it.n));
      row.append(th, dr);
      card.append(row);
    }
  }
  takeProbeFocus(card, it, st); // the repaint hands focus back to the card the learner used
}
function answerProbe(card, it, idx, upd) {
  const st = probeRun.st[it.id];
  if (st.answered) return;
  st.ok = grade(it, st.sel);
  st.answered = true;
  record(it, st.ok);            // committed as you answer — the same graded path as practice
  paintProbeCard(card, it, idx, upd);
  upd();
}
function finishProbe() {
  const rows = probeRun.items.map((it) => ({ it, st: probeRun.st[it.id], ok: !!probeRun.st[it.id].ok }));
  const answered = rows.filter((r) => r.st.answered);
  const correct = answered.filter((r) => r.ok).length;
  const byArea = {};
  for (const r of answered) { const a = byArea[r.it.d] || (byArea[r.it.d] = { ok: 0, total: 0 }); a.total++; if (r.ok) a.ok++; }
  pushProbeRun({ at: probeRun.at, total: answered.length, correct, byArea });
  probeRun = null;
  renderProbeSummary(rows, correct);
}
function renderProbeSummary(rows, correct) {
  setRibbon("probe");
  const m = $("#main"); m.replaceChildren();
  const n = rows.filter((r) => r.st.answered).length;
  const c = el("section", "card");
  c.append(el("h2", null, "Calibration result"));
  c.append(el("div", "big", pct(correct, n) + "%"));
  c.append(el("p", "lead", correct + " of " + n + " correct. This is a map of where you are — the misses are the useful part."));
  const t = el("table");
  const hr = el("tr"); ["Section", "Correct", "Score"].forEach((h) => hr.append(el("th", null, h))); t.append(hr);
  DATA.domains.forEach((d) => {
    const rs = rows.filter((r) => r.it.d === d.id && r.st.answered);
    if (!rs.length) return;
    const ok = rs.filter((r) => r.ok).length;
    const tr = el("tr"); tr.append(el("td", null, d.name), el("td", "num", ok + "/" + rs.length), el("td", "num", pct(ok, rs.length) + "%"));
    t.append(tr);
  });
  c.append(t);
  const misses = rows.filter((r) => r.st.answered && !r.ok);
  if (misses.length) {
    c.append(el("h3", null, "What missed (" + misses.length + ")"));
    misses.forEach((r) => {
      const box = el("div", "miss");
      box.append(el("h2", "stem", r.it.s));
      box.append(el("p", "verdict bad", "Correct: " + answerText(r.it) + (r.st.dk ? " · you: didn't know" : " · you: " + (r.st.sel.map((v) => labelFor(r.it, v)).join(", ") || "—"))));
      // The learner read the explanation when they answered — do not print it twice.
      // The summary carries the receipt; the why is one click away, and it carries
      // only this item's own explanation, not the whole topic's theory.
      if (r.it.e) {
        const det = document.createElement("details");
        det.className = "why";
        det.append(el("summary", null, "See why"));
        det.append(el("p", "expl", localize("Answer: ") + answerText(r.it) + "\n\n" + r.it.e));
        box.append(det);
      }
      const row = el("div", "row");
      const dr = el("button", "ghost", "Drill this topic"); dr.type = "button"; dr.addEventListener("click", () => startPractice(r.it.n));
      const th = el("button", "ghost", "Read the theory"); th.type = "button"; th.addEventListener("click", () => renderTheory(r.it.n));
      row.append(dr, th);
      box.append(row);
      c.append(box);
    });
  }
  const row = el("div", "row"); row.style.marginTop = "16px";
  const again = el("button", "primary", "Calibrate again"); again.type = "button"; again.addEventListener("click", startProbe);
  const back = el("button", "ghost", "Back to the map"); back.type = "button"; back.addEventListener("click", renderMap);
  row.append(again, back);
  c.append(row);
  m.append(c);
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
function renderQuestion() {
  const m = $("#main"); m.replaceChildren();
  const card = el("section", "card");
  const it = run.it;
  const head = el("div", "qhead");
  head.append(el("span", null, domName(it.d) + " · " + (nodeOf(it.n)?.t || it.n)), el("span", null, it.t === "multi" ? "select all that apply" : "one answer"));
  card.append(head);
  card.append(el("h2", "stem", it.s));
  renderAnswerArea(card, it, run.sel, (next) => { run.sel = next; renderQuestion(); }, run.checked, run.checked ? { right: it.a } : null);
  const row = el("div", "row"); row.style.marginTop = "12px";
  if (!run.checked) {
    const b = el("button", "primary", "Check answer"); b.type = "button"; b.disabled = !isComplete(it, run.sel);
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
  setRibbon("practice");
}

/* ── THEORY ────────────────────────────────────────────────────────── */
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
  setRibbon("theory");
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
  setRibbon("test");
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
  setRibbon("test");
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
  setRibbon("test");
}

/* ── boot ──────────────────────────────────────────────────────────── */
$("#metaLine").textContent = localize(DATA.items.length + " verified questions · " + DATA.nodes.length + " theory sections · " +
  (DATA.exam.pass ? "pass mark " + DATA.exam.pass + "/" + DATA.exam.scale + " (scaled)" : "no published pass mark"));
$("#foot").innerHTML = localizeHtml("foot") || (
  "Built " + DATA.built + " from a verified bank: " + DATA.items.length + " of " + DATA.bankTotal + " items are gradeable here — only answers confirmed against official documentation are included" +
  (DATA.dropped ? ", and " + DATA.dropped + " were left out because they depend on an exhibit image this file does not carry" : "") + ".<br>" +
  "<b>The answers and the theory are inside this file.</b> Anyone can read them with a text editor, so treat it as a study coach and calibration tool, not a proctored exam.<br>" +
  "Your progress lives in this browser's local storage under one stable key per certification; newer builds read it and migrate older data forward — open a new build with the <b>same filename in the same folder</b> and nothing is lost. " +
  "If the file moves or you switch browser, use <b>Save my progress…</b> / <b>Load progress…</b> on the Map. " +
  "Readiness is blueprint-weighted accuracy over the questions you have attempted (domains you have not touched are excluded and the rest renormalised), and coverage is attempted ÷ total. " +
  (DATA.vendor ? DATA.vendor + "'s " : "The official ") + (DATA.exam.pass ? DATA.exam.pass + "/" + DATA.exam.scale : "score") + " is a scaled score; a raw percentage cannot reproduce it.");
// A bank that needs exhibit images ships as two files: the daily page and a companion
// carrying the picture questions with their pictures inside. Say which one this is and
// where the other went, in the page's own language.
if (DATA.companion || DATA.companionOf) {
  const p = document.createElement("p");
  p.className = "note";
  p.textContent = DATA.companion
    ? localize(DATA.companion.count + " questions need an exhibit image and travel in " + DATA.companion.file + ".")
    : localize("This is the companion file: it carries the questions that need an exhibit image.");
  $("#foot").append(p);
}
// The page is a file someone was handed; the one link back to whatever is current
// lives here, as a button — not buried in the prose above.
if (DATA.portal) {
  const row = document.createElement("p");
  row.className = "portal-row";
  const a = document.createElement("a");
  a.className = "portal";
  a.href = DATA.portal;
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = localize("Get the newest builds — the downloads page →");
  row.append(a);
  $("#foot").append(row);
}
renderMap();
