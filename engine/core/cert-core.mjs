/**
 * cert-core.mjs — deterministic certification domain logic.
 *
 * Shared by:
 *   - cert-coach.ts (TUI tools)
 *   - the web server's StudyLoop (browser console)
 *
 * Owns question selection, grading, Leitner transitions, readiness, and the
 * study log. It deliberately imports no pi packages, so the server can run the
 * quiz even when pi or model auth is unavailable.
 */
import fs from "node:fs";

// How much a new answer moves an item's ability estimate.
const EWMA_ALPHA = 0.5;
// A re-test counts as RETENTION only when it comes back after a real delay.
// Same-session repeats measure short-term recall, not retention. The Leitner
// ladder schedules box 2 at +3 days and box 3 at +14, so 3 days is the point
// where a correct answer starts meaning "still known" rather than "still fresh".
const RETAIN_DAYS = Math.max(1, Number(process.env.CERT_COACH_RETENTION_DAYS) || 3);
// Pseudo-observations borrowed from sibling items in the same concept node.
const SHRINK_K = 1;
// One-sided z for the "ready" gate (~90% confidence).
const GATE_Z = 1.28;

import path from "node:path";
import crypto from "node:crypto";

export class CoreError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "CoreError";
    this.code = code;
  }
}

export const normCode = (s) => String(s || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
export const nowIso = () => new Date().toISOString();
const addDays = (iso, days) => new Date(Date.parse(iso) + days * 86400000).toISOString();

export function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
}

export function writeJson(p, v) {
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n", "utf8");
}

/** Write via temp + rename so a crash cannot leave a half-written progress file. */
/** Block the thread for a few ms (Node-only; used between rename retries). */
function sleepSync(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {
    /* no shared memory: skip the pause */
  }
}

/**
 * Write JSON via temp file + rename.
 *
 * On Windows `rename` over an existing file intermittently fails with EPERM/EBUSY
 * when a virus scanner or another handle is touching it; a fast harness (and a
 * timer-driven server) hits this often enough to matter. Retry briefly, then fall
 * back to a direct write so a study session never dies on a transient lock.
 */
export function writeJsonAtomic(p, v) {
  const tmp = `${p}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  const payload = JSON.stringify(v, null, 2) + "\n";
  try {
    fs.writeFileSync(tmp, payload, "utf8");
  } catch (e) {
    // The temp file sits in the target's own directory, so EACCES/EPERM here is a
    // *directory* permission problem — the target file itself can still be writable
    // (a deploy can hand the file to the writer without handing it the directory).
    // Measured on the public console 2026-12-14: a sync restored a foreign owner on
    // `.cert-coach/state`, the temp file could not be created, and the whole save died
    // — an answered question lost, not a slow write. Atomicity is the preference;
    // keeping the answer is the requirement.
    if (e && (e.code === "EACCES" || e.code === "EPERM")) {
      try {
        fs.writeFileSync(p, payload, "utf8");
        return;
      } catch {
        /* the file is unwritable too: fall through and report the directory attempt */
      }
    }
    throw e;
  }
  const retryable = new Set(["EPERM", "EBUSY", "EACCES", "ENOENT"]);
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      fs.renameSync(tmp, p);
      return;
    } catch (e) {
      if (!retryable.has(e.code)) {
        try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
        throw e;
      }
      if (attempt === 5) {
        try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
        fs.writeFileSync(p, payload, "utf8"); // last resort: non-atomic, still correct
        return;
      }
      sleepSync(12 * (attempt + 1));
    }
  }
}

export function exists(p) {
  return fs.existsSync(p);
}

/** Resolve a cert workspace. `requested` may be DP-600, DP600, or a folder name. */
export function resolveCert(cwd, requested) {
  let dir;
  let code;
  if (requested) {
    code = normCode(requested);
    dir = path.join(cwd, code);
  } else {
    const env = process.env.CERT_COACH_CERT;
    if (env) {
      code = normCode(env);
      dir = path.join(cwd, code);
    } else {
      const dirs = fs
        .readdirSync(cwd, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !d.name.startsWith(".") && exists(path.join(cwd, d.name, "cert_meta.json")))
        .map((d) => d.name);
      if (dirs.length !== 1) {
        throw new CoreError(
          "CERT_NOT_FOUND",
          dirs.length === 0
            ? "No certification workspace found (no */cert_meta.json). Run cert_setup first or pass cert."
            : `Multiple certification workspaces found: ${dirs.join(", ")}. Pass cert explicitly.`
        );
      }
      code = dirs[0];
      dir = path.join(cwd, code);
    }
  }
  if (!exists(path.join(dir, "cert_meta.json"))) throw new CoreError("CERT_INCOMPLETE", `Missing ${code}/cert_meta.json. Run cert_setup and complete the research phase.`);
  if (!exists(path.join(dir, "dag.json"))) throw new CoreError("CERT_INCOMPLETE", `Missing ${code}/dag.json.`);
  if (!exists(path.join(dir, "bank.json"))) throw new CoreError("CERT_INCOMPLETE", `Missing ${code}/bank.json. Run the ingester.`);
  const bank = readJson(path.join(dir, "bank.json"));
  // progress.json is per-learner state and is stripped on export, so a freshly
  // handed-over workspace legitimately has none. Rebuild an empty one from the
  // bank instead of refusing to start (the old error demanded 'run the ingester',
  // which a recipient cannot usefully do).
  const progressPath = path.join(dir, "progress.json");
  const progress = exists(progressPath) ? readJson(progressPath) : seedProgress(code, bank, progressPath);
  return {
    root: cwd,
    dir,
    code,
    meta: readJson(path.join(dir, "cert_meta.json")),
    dag: readJson(path.join(dir, "dag.json")),
    bank,
    progress,
  };
}

/** Create a zeroed progress ledger for a workspace that has none. */
export function seedProgress(code, bank, progressPath) {
  const questions = Array.isArray(bank) ? bank : bank.questions || [];
  const items = {};
  for (const q of questions) {
    if (!q?.id) continue;
    items[q.id] = { box: 0, attempts: 0, correct: 0, wrong: 0, streak: 0, due: null, last_seen: null, confidence: null, node: q.node, domain: q.domain };
  }
  const progress = { schema: 2, cert: code, created_at: nowIso(), updated_at: nowIso(), items, sessions: [] };
  if (progressPath) writeJsonAtomic(progressPath, progress);
  return progress;
}

/** Alias used by the web server. */
export function loadCert(root, code) {
  return resolveCert(root, code);
}

export function domainWeights(meta) {
  const w = {};
  for (const d of meta.domains || []) w[d.id] = (d.weight_min + d.weight_max) / 2;
  const sum = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  for (const k of Object.keys(w)) w[k] /= sum;
  return w;
}

/** Only doc-verified answers are graded by default. Both statuses count. */
export function isVerified(q) {
  const s = q?.verification?.status;
  return s === "confirmed" || s === "corrected";
}

export function computeReadiness(c) {
  const weights = domainWeights(c.meta);
  const by = {};
  for (const d of c.meta.domains || []) by[d.id] = { total: 0, seen: 0, p: 0, hits: 0 };

  // Per-item ability. `ewma` when present (recency-weighted), else the legacy
  // last-answer flag. Then borrow strength from sibling items in the same node:
  // one observation is weak evidence about *current* ability, and a bank is
  // walked unevenly, so a third of items are seen exactly once.
  const items = [];
  for (const q of c.bank) {
    if (!q.gradeable) continue;
    const it = c.progress.items?.[q.id];
    if (!it || !(it.attempts > 0)) continue;
    const p = Number.isFinite(it.ewma) ? it.ewma : it.lastCorrect === true ? 1 : 0;
    items.push({ q, p, node: q.node || "(none)" });
  }
  const nodeMean = {};
  for (const x of items) (nodeMean[x.node] ??= []).push(x.p);
  for (const k of Object.keys(nodeMean)) {
    const arr = nodeMean[k];
    nodeMean[k] = arr.reduce((a, b) => a + b, 0) / arr.length;
  }
  for (const x of items) {
    const shrunk = (x.p + SHRINK_K * nodeMean[x.node]) / (1 + SHRINK_K);
    const d = by[x.q.domain];
    if (!d) continue;
    d.seen++;
    d.total++;
    d.p += shrunk;
    if (x.p >= 0.5) d.hits++;
  }
  // Domains with no evidence are excluded: an unvisited domain is not 0%
  // accuracy, and its weight must not drag readiness down. `coverage` carries
  // breadth separately, and the gate requires BOTH.
  let weighted = 0;
  let wsum = 0;
  let domainsSeen = 0;
  for (const dom of c.meta.domains || []) {
    const s = by[dom.id];
    const w = weights[dom.id] || 0;
    if (!s || !s.seen) continue;
    domainsSeen++;
    weighted += w * (s.p / s.seen);
    wsum += w;
  }
  const value = wsum ? weighted / wsum : 0;
  // Coverage counts only items the learner can actually be asked. A pending item
  // is never served (`readyCandidates` filters unverified), so counting it in the
  // denominator makes 100% unreachable: merging 152 pending questions into PL-300
  // capped coverage at 65%, permanently below the 80% exam gate.
  const gradeable = c.bank.filter((q) => q.gradeable && isVerified(q)).length || 1;
  const seen = Object.values(by).reduce((a, b) => a + b.seen, 0);
  const hits = Object.values(by).reduce((a, b) => a + b.hits, 0);
  const coverage = seen / gradeable;
  const gate = c.meta.readiness || {};
  const minAccuracy = Number.isFinite(gate.minAccuracy) ? gate.minAccuracy : 0.85;
  const minCoverage = Number.isFinite(gate.minCoverage) ? gate.minCoverage : 0.8;

  // The gate fires on the LOWER confidence bound, not on the point estimate.
  // Readiness is a binomial proportion over ~80 items, so its sd is ~0.046:
  // crossing 0.85 from a true mean of 0.78 takes +1.5 sigma, which means a
  // point-estimate gate selects learners on a lucky streak. Measured before this
  // change: announced "ready" at a true accuracy of 0.801.
  const lower = wilsonLower(value, seen, GATE_Z);
  const label =
    lower >= minAccuracy && coverage >= minCoverage ? "ready" : value >= 0.65 ? "borderline" : "not_ready";
  c.progress.readiness = {
    method: "node_shrunk_recency_weighted_accuracy_over_covered_domains",
    value: Number(value.toFixed(4)),
    lower: Number(lower.toFixed(4)),
    label,
    coverage: Number(coverage.toFixed(4)),
    domains_covered: domainsSeen,
    domains_total: (c.meta.domains || []).length,
    gate: { minAccuracy, minCoverage, confidence: GATE_Z, basis: "wilson_lower_bound" },
    by_domain: Object.fromEntries(
      Object.entries(by).map(([k, v]) => [k, { total: v.total, seen: v.seen, accuracy: v.seen ? Number((v.p / v.seen).toFixed(3)) : null }])
    ),
    computed_at: nowIso(),
  };
  return c.progress.readiness;
}

// Wilson score lower bound for a binomial proportion. Chosen over the normal
// approximation because it stays sane at small n and at p near 0 or 1.
export function wilsonLower(p, n, z = 1.28) {
  if (!n || n <= 0) return 0;
  const denom = 1 + (z * z) / n;
  const centre = p + (z * z) / (2 * n);
  const spread = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return Math.max(0, (centre - spread) / denom);
}

export function saveProgress(c) {
  c.progress.updated_at = nowIso();
  writeJsonAtomic(path.join(c.dir, "progress.json"), c.progress);
}

/** Compact summary of a progress object, used to report before/after a reset. */
export function progressSummary(progress) {
  const items = Object.values(progress?.items || {});
  const attempts = items.reduce((a, i) => a + (i.attempts || 0), 0);
  const attempted = items.filter((i) => (i.attempts || 0) > 0).length;
  const r = progress?.readiness || {};
  return {
    items: items.length,
    attempted,
    attempts,
    readiness: Number.isFinite(r.value) ? r.value : null,
    coverage: Number.isFinite(r.coverage) ? r.coverage : null,
    byDomain: Object.entries(r.by_domain || {}).map(([id, v]) => ({ id, ...v })),
  };
}

/** Copy a cert's progress.json into <root>/_backups and return the backup path. */
export function backupProgress(dir, now = new Date()) {
  const dest = path.join(path.dirname(dir), "_backups");
  fs.mkdirSync(dest, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);
  const out = path.join(dest, `${path.basename(dir)}-progress-${stamp}.json`);
  fs.copyFileSync(path.join(dir, "progress.json"), out);
  return out;
}

/**
 * Zero every attempt-derived field, keeping item keys, node and domain so the
 * bank mapping survives. Sessions and the cached readiness are dropped because
 * both describe attempts that no longer exist.
 */
export function resetProgress(dir, progress = null) {
  const p = progress || readJson(path.join(dir, "progress.json"));
  for (const item of Object.values(p.items || {})) {
    item.box = 0;
    item.attempts = 0;
    item.correct = 0;
    item.wrong = 0;
    item.streak = 0;
    item.due = null;
    item.last_seen = null;
    item.confidence = null;
    delete item.lastCorrect;
  }
  p.sessions = [];
  delete p.readiness;
  p.updated_at = nowIso();
  writeJsonAtomic(path.join(dir, "progress.json"), p);
  return p;
}

function readyCandidates(c, opts) {
  const now = Date.now();
  return c.bank
    .filter((q) => {
      if (!q.gradeable) return false;
      if (!opts.includeUnverified && !isVerified(q)) return false;
      if (opts.domain && q.domain !== opts.domain) return false;
      if (opts.node && q.node !== opts.node) return false;
      return true;
    })
    .map((q) => {
      const it = c.progress.items?.[q.id] || { box: 0, due: null, attempts: 0 };
      return { q, it, due: it.due ? Date.parse(it.due) <= now : false };
    });
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickWeighted(cands, weights, preferDue, rng = Math.random) {
  if (!cands.length) return null;
  const pool = preferDue && cands.some((x) => x.due) ? cands.filter((x) => x.due) : cands;
  const total = pool.reduce((a, x) => a + (weights[x.q.domain] || 0.01), 0);
  let r = rng() * total;
  for (const x of pool) {
    r -= weights[x.q.domain] || 0.01;
    if (r <= 0) return x;
  }
  return pool[pool.length - 1];
}

/**
 * Plan a probe sheet: every domain represented (so the run reads a floor and a
 * ceiling per strand), unseen items first, then the stalest seen ones. Pure and
 * deterministic given the bank, the progress file and the shuffle — no model, no
 * network (docs/plan-2026-11-25/01 §Step 2).
 *
 * @returns {{items: Array<{qid:string,domain:string,node:string}>, quotas: Record<string,number>, phase: "unseen"|"review"|"empty"}}
 */
export function planProbe(c, size, { includeUnverified = false } = {}) {
  const total = Math.max(1, Math.floor(Number(size) || 20));
  const domains = (c.meta.domains || []).map((d) => d.id);
  const pool = readyCandidates(c, { includeUnverified });
  if (!pool.length || !domains.length) return { items: [], quotas: {}, phase: "empty" };

  // Quota per domain: an equal floor, then the remainder by blueprint weight, so
  // the small areas still get a read and the heavy ones get the extra slots.
  const weights = domainWeights(c.meta);
  const quotas = {};
  const base = Math.floor(total / domains.length);
  let rem = total - base * domains.length;
  for (const id of domains) quotas[id] = base;
  const byWeight = [...domains].sort((a, b) => (weights[b] || 0) - (weights[a] || 0) || String(a).localeCompare(String(b)));
  for (let i = 0; i < rem; i++) quotas[byWeight[i % byWeight.length]] += 1;

  const picked = [];
  const taken = new Set();
  let unseenDrawn = 0;
  const pushIfRoom = (x, id, ignoreQuota = false) => {
    if (picked.length >= total || taken.has(x.q.id)) return false;
    if (!ignoreQuota && picked.filter((p) => p.domain === id).length >= quotas[id]) return false;
    picked.push({ qid: x.q.id, domain: id, node: x.q.node });
    taken.add(x.q.id);
    if ((x.it.attempts || 0) === 0) unseenDrawn += 1;
    return true;
  };
  for (const id of domains) {
    const inDomain = pool.filter((x) => x.q.domain === id);
    const unseen = inDomain.filter((x) => (x.it.attempts || 0) === 0);
    // Unseen first; once a strand has no unseen left, the stalest seen item is
    // the most informative draw (least-recently-seen, not least-recently-right).
    const draw = unseen.length
      ? shuffle(unseen)
      : inDomain.filter((x) => (x.it.attempts || 0) > 0).sort((a, b) => Date.parse(a.it.last_seen || 0) - Date.parse(b.it.last_seen || 0));
    for (const x of draw) { if (!pushIfRoom(x, id)) break; }
  }
  if (picked.length < total) {
    // A thin bank leaves slots empty; fill from anything left, unseen first.
    const rest = pool.filter((x) => !taken.has(x.q.id)).sort((a, b) => (a.it.attempts || 0) - (b.it.attempts || 0));
    for (const x of rest) {
      if (picked.length >= total) break;
      // Quotas are honoured while they can be; a shortfall has to come from
      // somewhere, and a sheet of 19 because one area is thin would be a lie.
      pushIfRoom(x, x.q.domain, true);
    }
  }
  return { items: picked, quotas, phase: unseenDrawn ? "unseen" : "review" };
}

/**
 * Pick a question. Returns null when no question matches; callers decide
 * whether to retry without an exclude list or surface "no candidates".
 */
export function selectQuestion(c, opts = {}) {
  const weights = domainWeights(c.meta);
  const exclude = new Set(opts.excludeIds || []);
  let cands = readyCandidates(c, {
    mode: opts.mode || "practice",
    domain: opts.domain,
    node: opts.node,
    includeUnverified: opts.includeUnverified === true,
  });
  if (exclude.size) cands = cands.filter((x) => !exclude.has(x.q.id));
  if (!cands.length) return null;

  const mode = opts.mode || "practice";
  // Record a fallback instead of hiding it: "no unseen items left" and "no gaps
  // due" both mean the caller is about to serve a repeat, and a probe or drill
  // that silently repeats is worse than one that reports it finished.
  let fallback = "";
  if (mode === "probe") {
    const unseen = cands.filter((x) => x.it.attempts === 0);
    if (unseen.length) cands = unseen;
    else fallback = "no-unseen";
  } else if (mode === "drill") {
    const gap = cands.filter((x) => x.it.box === 1 || (x.it.box === 2 && x.it.due));
    if (gap.length) cands = gap;
    else fallback = "no-gaps";
  } else {
    // Practice used to be a pure weighted draw over the WHOLE bank, so an item
    // answered minutes ago could come straight back and a review due in three
    // days could appear today. Order of preference: never-seen (grows coverage),
    // then due for review, then — only when nothing else exists — anything.
    const unseen = cands.filter((x) => (x.it.attempts || 0) === 0);
    const dueNow = cands.filter((x) => x.due);
    if (unseen.length) cands = unseen;
    else if (dueNow.length) cands = dueNow;
    else fallback = "all-seen";
  }
  const picked = pickWeighted(cands, weights, mode === "drill", opts.rng || Math.random);
  return picked ? { ...picked, fallback } : null;
}

/** The exam's own shape, so a test defaults to the real thing instead of 10 questions. */
export function examDefaults(meta) {
  const exam = meta?.exam || {};
  // A pinned simulator length (sim_size) beats parsing the official question range,
  // which Microsoft only publishes as a band (35-50) that varies per delivery.
  let size = Number(exam.sim_size) || 0;
  if (!size) {
    const raw = exam.question_count;
    if (typeof raw === "number") size = raw;
    else if (typeof raw === "string") {
      const m = raw.match(/(\d+)\s*[-–]\s*(\d+)/);
      if (m) size = Math.round((Number(m[1]) + Number(m[2])) / 2);
      else {
        const one = raw.match(/(\d+)/);
        if (one) size = Number(one[1]);
      }
    }
  }
  if (!size) size = 45;
  return { size, minutes: Number(exam.minutes) || 0, passing: Number(exam.passing_score) || null, scale: Number(exam.score_scale) || null };
}

/**
 * Allocate a test by *part*. Drawing weighted per question only approximates the
 * blueprint: with a small verified pool the mix drifts, and a 45-question test can
 * come out with 3 questions on one 25-30% domain. A real exam has fixed parts, so
 * the quotas are computed once, by largest remainder, capped by each domain's pool
 * and redistributed when a part cannot be filled.
 */
export function planMock(c, size, { includeUnverified = false } = {}) {
  const weights = domainWeights(c.meta);
  const pools = {};
  for (const q of c.bank || []) {
    if (!q.gradeable) continue;
    if (!includeUnverified && !isVerified(q)) continue;
    (pools[q.domain] ||= []).push(q.id);
  }
  const domains = Object.keys(weights).filter((d) => (pools[d] || []).length);
  const quotas = {};
  for (const d of domains) quotas[d] = 0;

  // Largest-remainder allocation, then cap by the available pool.
  let left = Math.max(0, Math.floor(size));
  const ideal = {};
  for (const d of domains) ideal[d] = left * weights[d];
  for (const d of domains) {
    const want = Math.min(Math.floor(ideal[d]), pools[d].length, left);
    quotas[d] = want;
    left -= want;
  }
  const byRemainder = domains
    .map((d) => ({ d, frac: ideal[d] - Math.floor(ideal[d]) }))
    .sort((a, b) => b.frac - a.frac);
  let progressed = true;
  while (left > 0 && progressed) {
    progressed = false;
    for (const { d } of byRemainder) {
      if (left <= 0) break;
      if (quotas[d] >= pools[d].length) continue;
      quotas[d]++;
      left--;
      progressed = true;
    }
  }
  const total = Object.values(quotas).reduce((a, b) => a + b, 0);
  return {
    requested: Math.max(0, Math.floor(size)),
    total,
    quotas,
    available: Object.fromEntries(domains.map((d) => [d, pools[d].length])),
    shortfall: Math.max(0, Math.floor(size) - total),
  };
}

/** The old extension API name; keep it for the TUI and tests. */
export function pickCandidate(c, opts) {
  return selectQuestion(c, opts);
}

function normalizeSelected(q, selected) {
  // Option values can be letter keys ("A") or text ("Auto Date/Time"); the
  // selection is normalised to upper case, so the value set must be too.
  const values = new Set((q.options || []).map((o) => String(o.value).toUpperCase()));
  const out = [...new Set((Array.isArray(selected) ? selected : []).map((s) => String(s).trim().toUpperCase()).filter(Boolean))].sort();
  if (!out.length) throw new CoreError("INVALID_ANSWER", "No option selected.");
  const unknown = out.filter((s) => !values.has(s));
  if (unknown.length) throw new CoreError("INVALID_ANSWER", `Unknown option(s): ${unknown.join(", ")}.`);
  const expected = (q.answer || []).map((s) => String(s).toUpperCase()).sort();
  if (expected.length <= 1 && out.length !== 1) throw new CoreError("INVALID_ANSWER", "This question takes exactly one option.");
  return out;
}

function priorAttempt(c, q, answerId) {
  if (!answerId) return null;
  return (c.progress.sessions || []).find((s) => s.answer_id === answerId) || null;
}

/** Pure answer evaluation. Mock mode uses this so it never mutates progress. */
export function evaluateAnswer(q, selected) {
  const type = String(q.type || "");
  if (type === "hot-area") {
    // Region ids are author-chosen strings (lowercase), not A/B/C options, so
    // normalise to lowercase and compare as a SET: order does not matter, but
    // the clicked region set must equal the answer set exactly.
    const sel = [...new Set((Array.isArray(selected) ? selected : []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))].sort();
    const ans = (q.answer || []).map((s) => String(s).trim().toLowerCase()).sort();
    const correct = sel.length === ans.length && sel.every((s, i) => s === ans[i]);
    return { correct, answer: [...(q.answer || [])], selected: sel, explanation: q.explanation || "", source: q.verification?.source_url };
  }
  if (type === "active-screen") {
    // Ordered sequence of clicked controls: position matters, like build-list.
    const sel = (Array.isArray(selected) ? selected : []).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
    const ans = (q.answer || []).map((s) => String(s).trim().toLowerCase());
    const correct = sel.length === ans.length && sel.every((s, i) => s === ans[i]);
    return { correct, answer: [...(q.answer || [])], selected: sel, explanation: q.explanation || "", source: q.verification?.source_url };
  }
  if (type === "build-list" || type === "drag-drop" || type === "dropdown") {
    // Ordered formats: position matters, so do not sort or dedupe. The
    // submitted array is compared to the answer value-for-value.
    const sel = (Array.isArray(selected) ? selected : []).map((s) => String(s).trim().toUpperCase()).filter(Boolean);
    const ans = (q.answer || []).map((s) => String(s).toUpperCase());
    const correct = sel.length === ans.length && sel.every((s, i) => s === ans[i]);
    return { correct, answer: [...(q.answer || [])], selected: sel, explanation: q.explanation || "", source: q.verification?.source_url };
  }
  if (type === "yes_no_table") {
    // A matrix item ("select one answer per row"): one judgement per statement,
    // so the answer is a positional array aligned to q.rows and the row count is
    // part of the contract — an answer shorter or longer than the table is wrong,
    // not partially right. Case-insensitive, never sorted or deduped.
    const sel = (Array.isArray(selected) ? selected : []).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
    const ans = (q.answer || []).map((s) => String(s).trim().toLowerCase());
    const rows = (q.rows || []).length;
    const correct = rows > 0 && sel.length === rows && sel.length === ans.length && sel.every((s, i) => s === ans[i]);
    return { correct, answer: [...(q.answer || [])], selected: sel, explanation: q.explanation || "", source: q.verification?.source_url };
  }
  const normalized = normalizeSelected(q, selected);
  const expected = (q.answer || []).map((s) => String(s).toUpperCase()).sort();
  const correct = normalized.length === expected.length && normalized.every((s, i) => s === expected[i]);
  return {
    correct,
    answer: [...(q.answer || [])],
    selected: normalized,
    explanation: q.explanation || "",
    source: q.verification?.source_url,
  };
}

/**
 * Grade and commit one answer. The only mutation path for progress.json.
 * `answerId` makes retries idempotent (important for crash recovery).
 */
/**
 * Retention: of the answers that came back after a delay of at least
 * RETAIN_DAYS, how many were still correct. Deliberately separate from
 * readiness — readiness measures accuracy on what has been attempted, this
 * measures whether it survived. It reports null until real delayed re-tests
 * exist, because 0% and "no data" are different things.
 */
export function retention(c) {
  let checks = 0;
  let correct = 0;
  const perDomain = {};
  for (const q of c.bank || []) {
    const it = c.progress.items?.[q.id];
    if (!it || !it.delayed) continue;
    checks += it.delayed;
    correct += Number(it.delayedCorrect || 0);
    const d = (perDomain[q.domain] ??= { checks: 0, correct: 0 });
    d.checks += it.delayed;
    d.correct += Number(it.delayedCorrect || 0);
  }
  for (const d of Object.values(perDomain)) d.rate = d.checks ? Number((d.correct / d.checks).toFixed(3)) : null;
  return {
    days: RETAIN_DAYS,
    checks,
    correct,
    rate: checks ? Number((correct / checks).toFixed(3)) : null,
    perDomain,
  };
}

export function gradeAnswer(c, q, opts) {
  const answerId = opts.answerId || crypto.randomUUID();
  const prior = priorAttempt(c, q, answerId);
  if (prior) {
    if (prior.question !== q.id) throw new CoreError("INVALID_ANSWER", `Answer id ${answerId} belongs to another question.`);
    const readiness = computeReadiness(c);
    const it = c.progress.items?.[q.id] || { box: prior.box, due: null };
    return {
      correct: prior.correct === true,
      answer: [...(q.answer || [])],
      selected: [...(prior.selected || [])],
      explanation: q.explanation || "",
      source: q.verification?.source_url,
      box: prior.box,
      due: it.due,
      readiness,
      item: it,
      duplicate: true,
    };
  }

  // "I don't know" is a real answer: a miss with no guess. It is recorded with an
  // empty selection, so the log never pretends a letter was picked — a learner
  // who does not know must not be scored as if they had chosen wrongly.
  const ev = opts.dontKnow
    ? { correct: false, answer: [...(q.answer || [])], selected: [], explanation: q.explanation || "", source: q.verification?.source_url }
    : evaluateAnswer(q, opts.selected);
  const selected = ev.selected;
  const correct = ev.correct;
  const now = nowIso();
  // Retention is measured per item: was this answer a re-test after a real gap?
  const prevSeenAt = c.progress.items?.[q.id]?.last_seen;
  const gapDays = prevSeenAt ? (Date.parse(now) - Date.parse(prevSeenAt)) / 86400000 : null;
  const isDelayed = gapDays != null && gapDays >= RETAIN_DAYS;
  const confidence = Number.isFinite(opts.confidence) ? Number(opts.confidence) : null;
  const seconds = Number.isFinite(opts.seconds) ? Math.max(0, Number(opts.seconds)) : null;

  c.progress.items ??= {};
  const it = (c.progress.items[q.id] ??= {
    box: 0,
    attempts: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    due: null,
    last_seen: null,
    confidence: null,
    node: q.node,
    domain: q.domain,
    lastCorrect: null,
  });
  // `lastCorrect` is an EVENT: an item asked once, early, is frozen at the
  // ability the learner had back then and never updates (measured: readiness
  // under-reported accuracy by -0.078 vs truth-over-seen items). `ewma` is a
  // STATE estimate: each answer moves it, recent answers move it most.
  // First observation seeds the estimate with the outcome itself, not with a
  // neutral 0.5: a neutral prior biases every well-learned item low (a mastered
  // item read 0.875 instead of 1.0, which cost 1.5 pts at 80%+ coverage).
  const priorEwma = Number.isFinite(it.ewma) ? it.ewma : correct ? 1 : 0;
  it.ewma = Number((EWMA_ALPHA * (correct ? 1 : 0) + (1 - EWMA_ALPHA) * priorEwma).toFixed(4));
  it.attempts++;
  if (isDelayed) {
    it.delayed = Number(it.delayed || 0) + 1;
    if (correct) it.delayedCorrect = Number(it.delayedCorrect || 0) + 1;
    it.lastGapDays = Number(gapDays.toFixed(1));
  }
  it.last_seen = now;
  it.lastCorrect = correct;
  it.confidence = confidence;
  if (correct) {
    it.correct++;
    it.streak = (it.streak || 0) + 1;
    // A correct answer at confidence 1 is fragile, not learned: keep it in
    // review and bring it back tomorrow instead of in three days.
    if (it.box === 0 || it.box === 1) {
      it.box = 2;
      it.due = addDays(now, confidence === 1 ? 1 : 3);
    } else if (it.box === 2) {
      it.box = 3;
      it.due = addDays(now, confidence === 1 ? 3 : 14);
    } else {
      it.box = 3;
      it.due = addDays(now, confidence === 1 ? 7 : 30);
    }
  } else {
    it.wrong++;
    it.streak = 0;
    it.box = 1;
    it.due = addDays(now, 1);
  }
  it.node = q.node;
  it.domain = q.domain;

  const readiness = computeReadiness(c);
  c.progress.sessions ??= [];
  c.progress.sessions.push({
    at: now,
    answer_id: answerId,
    question: q.id,
    node: q.node,
    domain: q.domain,
    mode: opts.mode || "practice",
    selected,
    correct,
    confidence,
    seconds,
    box: it.box,
  });
  if (c.progress.sessions.length > 5000) c.progress.sessions = c.progress.sessions.slice(-5000);
  saveProgress(c);

  const conf = confidence ? `c${confidence}` : "c?";
  appendStudyLog(
    c,
    `- ${now} | ${opts.mode || "practice"} | ${q.id} | ${q.domain}/${q.node || "?"} | ${correct ? "OK" : "MISS"} | ${conf} | ${seconds ?? "?"}s | box ${it.box} | due ${String(it.due).slice(0, 10)}`
  );
  if (opts.note) appendStudyLog(c, `  - note: ${String(opts.note).replace(/\n/g, " ")}`);

  return {
    correct,
    answer: ev.answer,
    selected,
    explanation: ev.explanation,
    source: ev.source,
    box: it.box,
    due: it.due,
    readiness,
    item: it,
  };
}

export function appendStudyLog(c, line) {
  const p = path.join(c.dir, "study_log.md");
  if (!exists(p)) fs.writeFileSync(p, `# ${c.code} study log\n\n`, "utf8");
  fs.appendFileSync(p, line + "\n", "utf8");
}

/* ── prediction before teaching ───────────────────────────────────────────────
 * The theory's first move: pose one item whose answer IS the next step's claim,
 * before the step is taught, and let the teaching resolve the prediction. A
 * prediction is a MEASUREMENT of prior belief, not an attempt: it never touches
 * the Leitner boxes, the item's accuracy, its due date or readiness. It is
 * recorded in progress.predicts[] and in study_log.md, and nothing else.
 */

/** Resolve the item to predict on: the step's authored check, else a node item. */
export function predictItem(c, { node, step } = {}) {
  const n = findDagNode(c.dag.nodes, node);
  if (!n) return null;
  const steps = Array.isArray(n.steps) ? n.steps : [];
  const idx = Math.max(0, Math.min(Math.max(steps.length - 1, 0), Number(step) || 0));
  const s = steps[idx] || null;
  let q = s?.check ? c.bank.find((x) => x.id === s.check) || null : null;
  if (!q) {
    // Steps are walked in order, and a prediction is never boxed — so `attempts`
    // can never tell one step from the next. Advancing by the step's index is
    // what makes step 2 pose a different question from step 1. Items another
    // step already claims are skipped, and unseen items come first.
    const pool = c.bank.filter((x) => x.gradeable && isVerified(x) && x.node === node);
    const claimed = new Set(steps.map((st) => st.check).filter(Boolean));
    const free = pool.filter((x) => !claimed.has(x.id));
    const seen = (x) => (c.progress.items?.[x.id]?.attempts || 0) > 0;
    const ordered = [...free.filter((x) => !seen(x)), ...free.filter(seen)];
    const list = ordered.length ? ordered : pool;
    let k = 0;
    for (let i = 0; i < idx; i++) if (!steps[i]?.check) k += 1;
    q = list[k % list.length] || null;
  }
  return { node, nodeTitle: n.title || node, step: idx, stepCount: steps.length, claim: s?.claim || "", check: s?.check || null, q, theory: stepTheory(c, node, idx) };
}

/**
 * Record a prediction without grading into the study state. Returns the
 * resolution the teaching step will show the learner.
 */
export function recordPrediction(c, q, opts = {}) {
  const ev = opts.dontKnow
    ? { correct: false, answer: [...(q.answer || [])], selected: [], explanation: q.explanation || "", source: q.verification?.source_url }
    : evaluateAnswer(q, opts.selected);
  const now = nowIso();
  const confidence = Number.isFinite(opts.confidence) ? Number(opts.confidence) : null;
  const seconds = Number.isFinite(opts.seconds) ? Math.max(0, Number(opts.seconds)) : null;
  const rec = {
    at: now,
    node: q.node,
    step: Number.isFinite(opts.step) ? Number(opts.step) : null,
    question: q.id,
    selected: ev.selected,
    correct: ev.correct,
    confidence,
    seconds,
  };
  c.progress.predicts ??= [];
  c.progress.predicts.push(rec);
  if (c.progress.predicts.length > 2000) c.progress.predicts = c.progress.predicts.slice(-2000);
  saveProgress(c);
  const conf = confidence ? `c${confidence}` : "c?";
  appendStudyLog(
    c,
    `- ${now} | predict | ${q.id} | ${q.domain}/${q.node || "?"} | ${ev.correct ? "HIT" : "MISS"} | ${conf} | ${seconds ?? "?"}s | not boxed`
  );
  return {
    correct: ev.correct,
    answer: ev.answer,
    selected: ev.selected,
    explanation: ev.explanation,
    source: ev.source,
    step: rec.step,
    boxed: false,
  };
}

/** Plain-English labels for the question header: the learner does not want to see node/domain
 *  codes ("p0_2", "building_blocks"). Titles come from dag.json + cert_meta, never invented. */
function nodeTitleOf(c, id) {
  const nodes = c?.dag?.nodes || [];
  const n = nodes.find((x) => x.id === id);
  return String(n?.title || "");
}

function domainNameOf(c, id) {
  const doms = c?.meta?.domains || [];
  const d = doms.find((x) => x.id === id);
  return String(d?.name || "");
}

/** Sanitized card for the browser. Never includes answer or explanation. */
export function toCard(c, q) {
  const options = (q.options || []).map((o) => ({ value: String(o?.value ?? ""), text: String(o?.text ?? "") }));
  const targets = (q.targets || []).map((o) => ({ value: String(o?.value ?? ""), text: String(o?.text ?? "") }));
  const blanks = (q.blanks || []).map((b) => ({ options: (b?.options || []).map((o) => ({ value: String(o?.value ?? ""), text: String(o?.text ?? "") })) }));
  const type = String(q.type || (Array.isArray(q.answer) && q.answer.length > 1 ? "multi" : "mcq"));
  const interactive = type === "build-list" || type === "drag-drop" || type === "dropdown" || type === "hot-area" || type === "active-screen" || type === "yes_no_table";
  const diagram = type === "hot-area" || type === "active-screen";
  return {
    id: q.id || "",
    node: q.node || "(unmapped)",
    nodeTitle: nodeTitleOf(c, q.node),
    domain: q.domain || "",
    domainName: domainNameOf(c, q.domain),
    stem: String(q.stem || ""),
    options,
    targets,
    blanks: type === "dropdown" ? blanks : [],
    type: interactive ? type : type === "multi" ? "multi" : "mcq",
    multi: !interactive && (q.multi === true || (Array.isArray(q.answer) && q.answer.length > 1)),
    images: resolveImages(q, { cert: c.code, root: c.root }),
    verified: isVerified(q),
    index: q.index ?? null,
    // Diagram formats carry the SVG source and the clickable region/control ids.
    // Never the answer key: the browser only needs to know what is clickable.
    svg: diagram ? String(q.svg || "") : "",
    areas: type === "hot-area" ? (q.areas || []).map((a) => String(a)) : [],
    actions: type === "active-screen" ? (q.actions || []).map((a) => String(a)) : [],
    // Matrix rows: the statements to judge, one answer per row. Never the key.
    rows: type === "yes_no_table" ? (q.rows || []).map((r) => String(r)) : [],
  };
}

/** Local vision_assets first; remote fallback. Do not show sheet + individuals. */
export function resolveImages(q, { cert, root = process.cwd() } = {}) {
  const out = [];
  const id = String(q.id || "");
  if (id && cert) {
    const dir = path.join(root, cert, "vision_assets", id);
    try {
      const files = fs
        .readdirSync(dir)
        .filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f))
        .filter((f) => f.toLowerCase() !== "sheet.jpg")
        .sort();
      for (const f of files) {
        out.push({ src: `/assets/${cert}/${id}/${encodeURIComponent(f)}`, label: f.replace(/\.[^.]+$/, "") });
      }
      // Only fall back to the contact sheet when there are no individual images.
      if (!out.length && fs.existsSync(path.join(dir, "sheet.jpg"))) {
        out.push({ src: `/assets/${cert}/${id}/sheet.jpg`, label: "contact sheet" });
      }
    } catch {
      /* no local assets for this item */
    }
  }
  if (!out.length) {
    const remote = Array.isArray(q.remote) ? q.remote : Array.isArray(q.assets) ? q.assets : [];
    for (const u of remote) if (/^https?:\/\//i.test(u)) out.push({ src: u, label: "exhibit", remote: true });
  }
  return out;
}

export function findDagNode(nodes, id) {
  for (const n of nodes || []) {
    if (n.id === id) return n;
    if (n.children?.length) {
      const hit = findDagNode(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

/** Pull the theory.md section for a node's anchor, for teach cards/chat. */
export function theorySection(c, anchor) {
  try {
    const text = fs.readFileSync(path.join(c.dir, "theory.md"), "utf8");
    const lines = text.split(/\r?\n/);
    const start = lines.findIndex((l) => l.trim().startsWith(`### ${anchor}`));
    if (start === -1) return "";
    const out = [];
    for (let i = start + 1; i < lines.length; i++) {
      const l = lines[i];
      if (/^###\s/.test(l)) break;
      if (/^---\s*$/.test(l)) continue;
      if (/^Source:\s/i.test(l)) continue;
      out.push(l);
    }
    return out.join("\n").trim();
  } catch {
    return "";
  }
}

/**
 * A topic's section split into blocks: one per bullet, one per paragraph. This
 * is what a step's prose is drawn from — see stepTheory below.
 */
export function theoryBlocks(c, anchor) {
  const paras = String(theorySection(c, anchor) || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out = [];
  for (const p of paras) {
    const lines = p.split(/\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every((l) => /^[-*]\s+/.test(l))) for (const l of lines) out.push(l.replace(/^[-*]\s+/, ""));
    else out.push(p.replace(/\n/g, " "));
  }
  return out;
}

/**
 * The teaching paragraph for ONE step: the topic's own section blocks, the ones
 * the DAG assigns to that step (`steps[].covers`). Nothing new is written here —
 * the topic's text is partitioned, so a step teaches its own part instead of the
 * whole section at once (docs/plan-2026-12-28/10 §2). When a step has no
 * assignment, it falls back to the whole section and says so (`whole: true`).
 */
export function stepTheory(c, node, step) {
  const n = findDagNode(c.dag.nodes, node);
  const blocks = theoryBlocks(c, n?.anchor || node);
  const steps = Array.isArray(n?.steps) ? n.steps : [];
  const idx = Math.max(0, Math.min(Math.max(steps.length - 1, 0), Number(step) || 0));
  const covers = steps[idx]?.covers;
  if (Array.isArray(covers) && covers.length) {
    const picked = covers.map((i) => blocks[i]).filter(Boolean);
    if (picked.length) return { prose: picked.join("\n\n"), whole: false };
  }
  return { prose: blocks.join("\n\n"), whole: true };
}

export function teachingCard(c, nodeId, reason) {
  const node = findDagNode(c.dag.nodes, nodeId);
  return {
    node: nodeId,
    title: node?.title || nodeId,
    domain: node?.domain || "",
    summary: node?.summary || "",
    section: theorySection(c, node?.anchor || nodeId),
    docUrl: node?.doc_url || "",
    keywords: node?.keywords || [],
    reason,
  };
}
