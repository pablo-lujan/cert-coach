/**
 * brain.mjs — the simulated learner's cognitive model. PURE functions, no I/O.
 *
 * The whole validity argument lives here. If the LLM chose answers we would be
 * measuring the model's Databricks knowledge, not the coach's readiness estimate
 * (see ACL 2026, "Simulated Students in Tutoring Dialogues": prompted learners look
 * good on correctness because models emit the majority class). So aptitude is an
 * explicit number per concept node and the answer follows from it.
 *
 * Response model is Bayesian-Knowledge-Tracing shaped (Corbett & Anderson 1995):
 *
 *   P(correct) = m*(1 - slip) + (1 - m)*guess
 *
 * `m` is per-node mastery in [0,1]. Learning moves m toward 1 on exposure; between
 * sessions mastery relaxes back toward the persona prior (forgetting). The
 * best-case/worst-case evaluation protocol — generate learners from known
 * parameters, then ask whether the runtime judgement is premature — follows
 * Beck & Sison / EDM 2013 on mastery learning with BKT.
 */

/** Deterministic PRNG (mulberry32) so every run is reproducible from its seed. */
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Starting mastery for a node: exact prior, else domain prior, else a floor. */
export function priorFor(persona, node, domain) {
  const exact = persona.nodePrior?.[node];
  if (Number.isFinite(exact)) return exact;
  const dom = persona.domainPrior?.[domain];
  if (Number.isFinite(dom)) return dom;
  return 0.25;
}

/** Build the latent state: mastery per node, seeded from the persona. */
export function initialMastery(persona, dag) {
  const out = {};
  for (const node of dag.nodes || []) out[node.id] = priorFor(persona, node.id, node.domain);
  return out;
}

export function pCorrect(mastery, cognitive) {
  const m = Math.min(1, Math.max(0, mastery));
  return m * (1 - cognitive.slip) + (1 - m) * cognitive.guess;
}

/**
 * Update mastery after an item. Feedback is shown either way, so an error still
 * teaches — just less than a correct response.
 */
export function learnUpdate(mastery, correct, cognitive) {
  const rate = cognitive.learn * (correct ? 1 : cognitive.learnFromError);
  return Math.min(1, mastery + rate * (1 - mastery));
}

/** Between sessions, knowledge relaxes back toward the persona prior. */
export function forget(mastery, prior, cognitive) {
  const retain = Number.isFinite(cognitive.retain) ? cognitive.retain : 0.85;
  return prior + (mastery - prior) * retain;
}

/**
 * Ground truth: the blueprint-weighted expected score of this learner on the bank.
 * This is what `readiness` claims to estimate, so comparing the two is a like-for-
 * like calibration check (no invented cut score — Databricks does not publish one).
 */
// Same weighting as trueAccuracy, but only over items this learner has been asked.
// `readiness` can only ever describe seen items, so this is the like-for-like
// truth. The gap between this and trueAccuracy is a *definition* difference
// (unseen items still sit at their prior), not coach error.
export function trueAccuracySeen(cert, mastery, cognitive, weights, askedIds) {
  let weighted = 0;
  let wsum = 0;
  for (const domain of cert.meta.domains || []) {
    const w = weights[domain.id] || 0;
    const items = cert.bank.filter((q) => q.gradeable && q.domain === domain.id && q.node && askedIds.has(q.id));
    if (!items.length) continue;
    const mean = items.reduce((a, q) => a + pCorrect(mastery[q.node] ?? 0.25, cognitive), 0) / items.length;
    weighted += w * mean;
    wsum += w;
  }
  return wsum ? weighted / wsum : 0;
}

export function trueAccuracy(cert, mastery, cognitive, weights) {
  let weighted = 0;
  let wsum = 0;
  for (const domain of cert.meta.domains || []) {
    const w = weights[domain.id] || 0;
    const items = cert.bank.filter((q) => q.gradeable && q.domain === domain.id && q.node);
    if (!items.length) continue;
    const mean = items.reduce((a, q) => a + pCorrect(mastery[q.node] ?? 0.25, cognitive), 0) / items.length;
    weighted += w * mean;
    wsum += w;
  }
  return wsum ? weighted / wsum : 0;
}
