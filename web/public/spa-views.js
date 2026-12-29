/**
 * The non-study views: Map (the landing — the whole certification, foundations
 * first), Priming (what to expect before you're asked), Dashboard (readiness),
 * Theory (per-node reference + Drill) and Logs (study_log.md).
 *
 * Every loader reads /api/status, /api/prime, /api/theory or /api/log and never
 * mutates progress. The console opens on the Map, never on a question
 * (docs/plan-2026-11-25/01 §Step 0).
 */
import { el } from "./spa-dom.js";
import { store } from "./spa-store.js";
import { api } from "./spa-api.js";
import { renderMarkdownInto } from "./spa-mermaid.js";
import { safeHttpUrl } from "./spa-logic.js";
import { orderNodesByDeps, nodeBadges, lastSeenLine } from "./spa-map.js";
import { renderProbeIntro, renderProbeSheet } from "./spa-probe.js";

const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`;

function stat(k, v) {
  const d = document.createElement("div");
  d.className = "stat";
  const kk = document.createElement("div");
  kk.className = "k";
  kk.textContent = k;
  const vv = document.createElement("div");
  vv.className = "v";
  vv.textContent = String(v);
  d.append(kk, vv);
  return d;
}

export function setView(name) {
  // A hidden tab must not be reachable by code either.
  if (name === "logs" && store.logsVisible === false) name = "study";
  store.activeView = name;
  for (const b of document.querySelectorAll(".nav button, .side-nav button")) b.classList.toggle("active", b.dataset.tab === name);
  el.studyView.hidden = name !== "study";
  el.pathView.hidden = name !== "path";
  el.primeView.hidden = name !== "prime";
  el.probeView.hidden = name !== "probe";
  el.dashboardView.hidden = name !== "dashboard";
  el.theoryView.hidden = name !== "theory";
  el.logsView.hidden = name !== "logs";
  el.examView.hidden = name !== "exam";
  if (name === "path") void loadMap();
  if (name === "prime") void loadPrime();
  if (name === "probe") void loadProbe();
  if (name === "dashboard") void loadDashboard();
  if (name === "theory") void loadTheory();
  if (name === "logs") void loadLogs();
}

/**
 * The Map — the landing. Every concept the certification covers, under its scored
 * area, foundations first, with the learner's own progress on each row. Clicking a
 * node opens its theory (which carries the Drill button).
 */
export async function loadMap() {
  el.pathMeta.textContent = "";
  el.pathRoute.textContent = "Loading...";
  el.pathDetail.replaceChildren();
  store.mapLoaded = true;
  try {
    const [status, dag] = await Promise.all([api("/api/status"), api("/api/dag").catch(() => ({ nodes: [] }))]);
    const p = status.plan || {};
    const ret = p.retention || {};
    const probeSize = p.probeSize || 20;
    el.pathMeta.textContent =
      (p.ready ? "target met" : `probe ${Math.min(p.seenQuestions || 0, probeSize)}/${probeSize} · target ${pct(p.target?.readiness || 0.85)} readiness / ${pct(p.target?.coverage || 0.8)} coverage`) +
      ` · ${ret.checks ? `retention ${pct(ret.rate)} (${ret.correct}/${ret.checks} re-tests after ${ret.days}+ days)` : `retention: no delayed re-tests yet (needs a question revisited after ${ret.days || 3}+ days)`}`;

    el.pathRoute.replaceChildren();
    const callout = document.createElement("div");
    callout.className = "route-callout";
    const phase = document.createElement("h3");
    phase.textContent = p.ready ? "READY" : String(p.phase || "progress").toUpperCase();
    const why = document.createElement("p");
    why.textContent = p.why || "";
    const next = document.createElement("p");
    next.textContent = "Next: " + (p.next || "");
    const actions = document.createElement("div");
    actions.className = "actions";
    const calibrate = document.createElement("button");
    calibrate.type = "button";
    calibrate.className = "primary";
    calibrate.textContent = "Calibrate — 20 questions";
    calibrate.addEventListener("click", () => window.dispatchEvent(new CustomEvent("probe:start")));
    actions.append(calibrate);
    callout.append(phase, why, next, actions);
    el.pathRoute.append(callout);

    const grid = document.createElement("div");
    grid.className = "stats";
    grid.append(
      stat("Readiness", pct(p.readiness?.value)),
      stat("Coverage", pct(p.coverage)),
      stat("Seen / servable", `${p.seenQuestions ?? 0} / ${p.pool?.servable ?? p.seenQuestions ?? 0}`),
      stat("Due now", String(p.due ?? 0))
    );
    el.pathRoute.append(grid);
    if (p.pool) {
      // The honest denominator, on the screen: coverage and the exam gate count
      // the SERVABLE pool, never the whole bank.
      const line = document.createElement("p");
      line.className = "muted";
      line.textContent = `Pool: ${p.pool.servable} servable of ${p.pool.total} questions — ${p.pool.verified} verified, ${p.pool.gradeable} gradeable, ${p.pool.pending} awaiting a documented check.`;
      el.pathRoute.append(line);
    }
    if (p.probeRuns?.length) {
      const runs = document.createElement("p");
      runs.className = "muted";
      runs.textContent = "Probe history: " + p.probeRuns.slice(-3).map((r) => `${String(r.at || "").slice(0, 10)} · ${r.correct}/${r.total}`).join("   ·   ");
      el.pathRoute.append(runs);
    }

    el.pathDetail.replaceChildren();
    const allNodes = (dag.nodes || []).map((n) => ({ id: n.id, deps: n.deps || [] }));
    for (const d of p.domains || []) {
      const section = document.createElement("section");
      section.className = "path-domain";
      const h = document.createElement("h3");
      h.textContent = d.name;
      const weight = document.createElement("span");
      weight.className = "domain-weight";
      weight.textContent = `${Math.round((d.weight_min || 0) * 100)}–${Math.round((d.weight_max || 0) * 100)}% of the exam · ${d.seen}/${d.total} seen · accuracy ${d.accuracy == null ? "—" : pct(d.accuracy)}`;
      section.append(h, weight);
      const rows = orderNodesByDeps(d.nodes || [], allNodes);
      for (const n of rows) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "nrow";
        b.dataset.node = n.id;
        const title = document.createElement("span");
        title.className = "nrow-title";
        title.textContent = n.title || n.id;
        const badges = document.createElement("span");
        badges.className = "nrow-badges";
        for (const bd of nodeBadges(n)) {
          const s = document.createElement("span");
          s.className = "badge" + (bd.kind ? " " + bd.kind : "");
          s.textContent = bd.text;
          badges.append(s);
        }
        const sub = document.createElement("span");
        sub.className = "nrow-sub";
        sub.textContent = n.summary || n.id;
        b.append(title, badges, sub);
        const echo = lastSeenLine(n);
        if (echo) {
          const e = document.createElement("span");
          e.className = "nrow-sub nrow-echo";
          e.textContent = echo;
          b.append(e);
        }
        b.addEventListener("click", () => { void showNode(n.id); });
        section.append(b);
      }
      if (!rows.length) {
        const none = document.createElement("p");
        none.className = "muted";
        none.textContent = "No concepts in this area yet.";
        section.append(none);
      }
      el.pathDetail.append(section);
    }
  } catch (e) {
    el.pathRoute.textContent = e.message;
  }
}

/** A node row: open its theory. The Drill button lives on the theory view. */
async function showNode(id) {
  store.activeTheoryNode = id;
  setView("theory");
  await selectTheory(id);
}

/**
 * Priming — the screen after the map. Shape first, then the discriminators each
 * area uses, both precomputed: intros are authored per cert, rules are compiled
 * from the bank's own explanations by the server (no model at run time).
 */
export async function loadPrime() {
  // A topic can hold far more discriminator blocks (or confusors in one block) than fit on
  // one screen. Show the first few, then an expandable "show the rest" — the count stays
  // visible, so nothing is silently dropped (docs/plan-2026-11-25/03).
  const PRIME_SHOW = { blocks: 10, confusors: 20 };
  const primeList = (parent, items, className, cap) => {
    const ul = document.createElement("ul");
    ul.className = className;
    for (const x of items.slice(0, cap)) {
      const li = document.createElement("li");
      li.textContent = x;
      ul.append(li);
    }
    parent.append(ul);
    const rest = items.slice(cap);
    if (rest.length) {
      const det = document.createElement("details");
      det.className = "prime-more";
      const sum = document.createElement("summary");
      sum.textContent = `+${rest.length} more`;
      const rl = document.createElement("ul");
      rl.className = className;
      for (const x of rest) {
        const li = document.createElement("li");
        li.textContent = x;
        rl.append(li);
      }
      det.append(sum, rl);
      parent.append(det);
    }
  };
  // A "block" is one discriminator (its rule/tell) followed by the confusors that belong to it,
  // so the lesson and its baits read together instead of as two disconnected lists.
  const primeBlocks = (parent, groups, cap) => {
    const block = (host, g) => {
      const disc = document.createElement("div");
      disc.className = "prime-disc";
      disc.textContent = g.d;
      host.append(disc);
      if (g.c && g.c.length) {
        const lab = document.createElement("div");
        lab.className = "prime-baits-label";
        lab.textContent = "Confusors — the tempting wrong answers";
        host.append(lab);
        primeList(host, g.c, "prime-baits", PRIME_SHOW.confusors);
      }
    };
    groups.slice(0, cap).forEach((g) => block(parent, g));
    const rest = groups.slice(cap);
    if (rest.length) {
      const det = document.createElement("details");
      det.className = "prime-more";
      const sum = document.createElement("summary");
      sum.textContent = `+${rest.length} more`;
      rest.forEach((g) => block(det, g));
      parent.append(det);
    }
  };
  // Accept the block payload and, for a client talking to an older server, the flat
  // { rules/tells, baits } form — a version skew must never blank the screen.
  const primeGroups = (b) => {
    if (!b) return [];
    if (Array.isArray(b.groups)) return b.groups.filter((g) => g && (g.d || (g.c && g.c.length)));
    const out = [];
    for (const d of (b.rules && b.rules.length ? b.rules : b.tells) || []) out.push({ d, c: [] });
    if (b.baits && b.baits.length) out.push({ d: "Confusors — the tempting wrong answers", c: b.baits });
    return out;
  };
  el.primeMeta.textContent = "";
  el.primeBody.textContent = "Loading...";
  try {
    const [status, prime] = await Promise.all([api("/api/status"), api("/api/prime")]);
    const p = status.plan || {};
    const intros = prime.intros || {};
    const compiled = prime.nodes || {};
    el.primeBody.replaceChildren();

    const shape = document.createElement("section");
    shape.className = "prime-block";
    const sh = document.createElement("h2");
    sh.textContent = "The shape of the exam";
    shape.append(sh);
    for (const d of p.domains || []) {
      const row = document.createElement("div");
      row.className = "prime-shape-row";
      const name = document.createElement("span");
      name.className = "prime-shape-name";
      name.textContent = `${d.name} · ${Math.round((d.weight_min || 0) * 100)}–${Math.round((d.weight_max || 0) * 100)}%`;
      const chips = document.createElement("span");
      chips.className = "prime-chips";
      for (const n of d.nodes || []) {
        const c = document.createElement("span");
        c.className = "chip";
        c.textContent = n.title || n.id;
        chips.append(c);
      }
      row.append(name, chips);
      shape.append(row);
    }
    el.primeBody.append(shape);

    for (const d of p.domains || []) {
      const section = document.createElement("section");
      section.className = "prime-block";
      const h = document.createElement("h2");
      h.textContent = `${d.name} — discriminators to expect`;
      section.append(h);
      const intro = document.createElement("p");
      intro.className = "muted";
      intro.textContent = intros[d.id] || "What this area covers follows the official skill list; the rules below are compiled from its verified questions.";
      section.append(intro);
      let any = false;
      for (const n of d.nodes || []) {
        const b = compiled[n.id];
        const groups = primeGroups(b);
        if (!groups.length) continue;
        any = true;
        const nb = document.createElement("div");
        nb.className = "prime-node";
        nb.textContent = n.title || n.id;
        section.append(nb);
        primeBlocks(section, groups, PRIME_SHOW.blocks);
      }
      if (!any) {
        const none = document.createElement("p");
        none.className = "muted";
        none.textContent = "No compiled rules yet for this area — it still gets probed.";
        section.append(none);
      }
      el.primeBody.append(section);
    }

    const note = document.createElement("p");
    note.className = "muted";
    note.textContent =
      "How this screen is built: the area intros are authored once per certification from the official skills outline; the rules and the confusors are compiled automatically from the verified questions' own explanations. Nothing is generated at run time.";
    el.primeBody.append(note);
  } catch (e) {
    el.primeBody.textContent = e.message;
  }
}

/**
 * The Probe view: the intro (with past runs) when no sheet is open, the sheet
 * itself when one is. The sheet lives in the server's page state, so this view is
 * a pure rendering of whatever the server says is open.
 */
export async function loadProbe() {
  el.probeMeta.textContent = "";
  const s = store.state || {};
  if (s.phase === "probe_sheet" && s.probeSheet?.items?.length) {
    renderProbeSheet(el.probeBody, s.probeSheet);
    return;
  }
  el.probeBody.textContent = "Loading...";
  try {
    const status = await api("/api/status");
    const p = status.plan || {};
    renderProbeIntro(el.probeBody, { history: p.probeRuns || [], size: p.probeSize || 20 });
  } catch (e) {
    el.probeBody.textContent = e.message;
  }
}

export async function loadDashboard() {
  el.dashboardBody.textContent = "Loading...";
  try {
    const data = await api("/api/status");
    const d = data.dashboard || {};
    const r = d.readiness || {};
    el.dashboardMeta.textContent = `${d.title || ""} · ${d.verified || 0}/${d.total || 0} verified`;
    el.dashboardBody.replaceChildren();
    const grid = document.createElement("div");
    grid.className = "dash-grid";
    grid.append(
      stat("Readiness", `${((r.value || 0) * 100).toFixed(1)}%`),
      stat("Coverage", `${((r.coverage || 0) * 100).toFixed(0)}%`),
      stat("Due now", d.due || 0),
      stat("Gaps / review", `${d.boxes?.[1] || 0} / ${d.boxes?.[2] || 0}`),
      stat("Mastered", d.boxes?.[3] || 0),
      stat("Sessions", d.sessions || 0)
    );
    el.dashboardBody.append(grid);

    const domains = document.createElement("div");
    for (const [id, v] of Object.entries(r.by_domain || {})) {
      const row = document.createElement("div");
      row.className = "domain-row";
      const name = document.createElement("span");
      name.textContent = id;
      const bar = document.createElement("div");
      bar.className = "bar";
      const fill = document.createElement("span");
      fill.style.width = `${Math.round((v.accuracy || 0) * 100)}%`;
      bar.append(fill);
      const num = document.createElement("span");
      num.className = "muted";
      num.textContent = `${v.seen}/${v.total}${v.accuracy == null ? "" : ` · ${Math.round(v.accuracy * 100)}%`}`;
      row.append(name, bar, num);
      domains.append(row);
    }
    el.dashboardBody.append(domains);
    if (d.weak?.length) {
      const weak = document.createElement("div");
      weak.className = "weak-list";
      weak.textContent = "Weakest domains: " + d.weak.map((x) => `${x.domain} ${Math.round((x.accuracy || 0) * 100)}%`).join(" · ");
      el.dashboardBody.append(weak);
    }
  } catch (e) {
    el.dashboardBody.textContent = e.message;
  }
}

export async function loadTheory() {
  try {
    if (!store.theoryNodes) {
      const data = await api("/api/theory");
      store.theoryNodes = data.nodes || [];
      el.theoryNodes.replaceChildren();
      for (const n of store.theoryNodes) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = n.title || n.id;
        b.dataset.node = n.id;
        b.addEventListener("click", () => selectTheory(n.id));
        el.theoryNodes.append(b);
      }
    }
    const preferred = store.activeTheoryNode || store.state?.q?.node || store.state?.teach?.node || store.theoryNodes[0]?.id;
    if (preferred) await selectTheory(preferred);
  } catch (e) {
    el.theoryBody.textContent = e.message;
  }
}

/**
 * Prediction-before-teaching, drawn as ONE card ABOVE the theory panel so the
 * learner stays in the topic they are reading (docs/plan-2026-12-28/10 §2). The
 * pick is recorded, never scored, so the card carries no verdict styling.
 */
export function renderPredictCard(state, onRecord) {
  const box = el.theoryPredict;
  if (!box) return;
  const q = state?.q || {};
  const p = state?.predict || {};
  box.hidden = false;
  box.replaceChildren();
  // While a step is being predicted, the topic below shows the STEP's paragraph,
  // not the whole section at once (docs/plan-2026-12-28/10 §2).
  if (el.theoryBody) el.theoryBody.classList.add("predicting");

  const head = document.createElement("p");
  head.className = "muted";
  head.textContent = `Predict before teaching — step ${(p.step || 0) + 1} of ${p.stepCount || 1}. Answer from what you know now; this is recorded, not scored.`;
  box.append(head);

  const stem = document.createElement("p");
  stem.className = "stem";
  stem.textContent = q.stem || "";
  box.append(stem);

  const picked = new Set();
  const multi = q.multi === true;
  const options = document.createElement("div");
  options.className = "options";
  const record = document.createElement("button");
  record.type = "button";
  record.className = "primary";
  record.textContent = "Record prediction";
  record.disabled = true;

  for (const o of q.options || []) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.dataset.value = String(o.value);
    const k = document.createElement("span");
    k.className = "key";
    k.textContent = o.value;
    const t = document.createElement("span");
    t.textContent = o.text || "(image option)";
    b.append(k, t);
    b.addEventListener("click", () => {
      if (multi) {
        if (picked.has(o.value)) picked.delete(o.value);
        else picked.add(o.value);
      } else {
        picked.clear();
        picked.add(o.value);
      }
      for (const x of options.querySelectorAll(".option")) x.classList.toggle("selected", picked.has(x.dataset.value));
      record.disabled = picked.size === 0;
    });
    options.append(b);
  }
  box.append(options);

  record.addEventListener("click", () => {
    if (picked.size) void onRecord([...picked]);
  });
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(record);
  box.append(actions);
}

/** The teaching step's own opening: resolve the prediction, then offer the next step. */
export function renderPredictResult(prediction, opts = {}) {
  const box = el.theoryPredict;
  if (!box) return;
  const p = prediction || {};
  const step = Number(opts.step) || 0;
  const stepCount = Number(opts.stepCount) || 0;
  const claim = String(opts.claim || "");
  const next = opts.next || null;
  box.hidden = false;
  box.replaceChildren();

  if (stepCount > 1) {
    const head = document.createElement("p");
    head.className = "muted";
    head.textContent = `Step ${step + 1} of ${stepCount}`;
    box.append(head);
  }
  const line = document.createElement("p");
  line.className = "predict-result";
  const you = (p.selected || []).join(", ") || "(nothing)";
  const ans = (p.answer || []).join(", ") || "?";
  line.textContent = p.correct ? `You predicted ${you} — correct.` : `You predicted ${you} — the answer is ${ans}.`;
  box.append(line);

  if (claim) {
    const c = document.createElement("p");
    c.className = "muted";
    c.textContent = `The step: ${claim}`;
    box.append(c);
  }

  // The step's OWN paragraph — the topic's own text, partitioned per step — so a
  // step teaches its part instead of the whole section at once.
  const theory = opts.theory || null;
  if (theory?.prose) {
    const wrap = document.createElement("div");
    wrap.className = "predict-step-theory";
    renderMarkdownInto(wrap, theory.prose);
    box.append(wrap);
  }

  const actions = document.createElement("div");
  actions.className = "actions";
  if (next) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "primary";
    b.textContent = next.label;
    b.addEventListener("click", () => next.run());
    actions.append(b);
  }
  // The step's paragraph replaces the full topic while the walk is on; this
  // reveals the whole section again whenever the learner wants it.
  if (el.theoryBody && theory?.prose) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    const label = () => {
      toggle.textContent = el.theoryBody.classList.contains("predicting") ? "Show the whole topic" : "Hide the whole topic";
    };
    toggle.addEventListener("click", () => {
      el.theoryBody.classList.toggle("predicting");
      label();
    });
    label();
    actions.append(toggle);
  }
  if (actions.childElementCount) box.append(actions);
}

export async function selectTheory(node) {
  store.activeTheoryNode = node;
  for (const b of el.theoryNodes.querySelectorAll("button")) b.classList.toggle("active", b.dataset.node === node);
  // A prediction belongs to the topic it was posed on; leaving that topic clears it.
  el.theoryPredict.hidden = true;
  el.theoryPredict.replaceChildren();
  el.theoryBody.classList.remove("predicting");
  el.theoryBody.textContent = "Loading...";
  try {
    const t = await api("/api/theory?node=" + encodeURIComponent(node));
    el.theoryBody.replaceChildren();
    const h = document.createElement("h2");
    h.textContent = t.title || node;
    const meta = document.createElement("p");
    meta.className = "muted";
    meta.textContent = [t.domain, t.summary].filter(Boolean).join(" · ");
    el.theoryBody.append(h, meta);

    // The map's own "what next": read the topic, then drill it. The decision
    // stays with the learner (docs/plan-2026-11-25/01 §Step 3).
    const actions = document.createElement("div");
    actions.className = "actions";
    const drill = document.createElement("button");
    drill.type = "button";
    drill.className = "primary";
    drill.textContent = "Drill this node";
    drill.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("coach:drill", { detail: { node } }));
    });
    const predict = document.createElement("button");
    predict.type = "button";
    predict.textContent = "Predict this node";
    predict.title = "Answer one question before the topic is taught — your prediction is recorded, not scored.";
    predict.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("coach:predict", { detail: { node } }));
    });
    actions.append(drill, predict);
    el.theoryBody.append(actions);

    const body = document.createElement("div");
    body.className = "theory-section";
    renderMarkdownInto(body, t.section || "No theory section yet.");
    el.theoryBody.append(body);
    const doc = safeHttpUrl(t.docUrl || "");
    if (doc) {
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = doc;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.textContent = doc;
      p.append(a);
      el.theoryBody.append(p);
    }
  } catch (e) {
    el.theoryBody.textContent = e.message;
  }
}

export async function loadLogs() {
  el.logsBody.textContent = "Loading...";
  try {
    const data = await api("/api/log");
    el.logsBody.textContent = data.text || "No study log yet.";
  } catch (e) {
    el.logsBody.textContent = e.message;
  }
}
