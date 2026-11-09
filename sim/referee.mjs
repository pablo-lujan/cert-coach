/**
 * referee.mjs — the only component allowed to read the answer key.
 *
 * The brain decides WHAT KIND of response happens (confident / unsure / mistake).
 * The referee turns that intent into an option value. Splitting them is the
 * "decoupled agent" idea from BEAGLE (NeurIPS 2026): if the same component both
 * knows the key and decides how knowledgeable the learner is, it silently repairs
 * its own injected errors and the simulation becomes a fiction.
 *
 * Wrong answers are not uniform random: a real learner is drawn to a distractor
 * that reuses the stem's vocabulary (option confusability, cf. FAR-BKT 2026),
 * which keeps error patterns plausible without another model in the loop.
 */

const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are",
  "which", "what", "that", "it", "as", "by", "be", "this", "from", "at", "you",
  "your", "will", "can", "should", "following", "statement", "statements",
]);

function tokens(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

/** Overlap between an option and the stem: a proxy for "looks right". */
export function confusability(stem, optionText) {
  const stemTokens = new Set(tokens(stem));
  const optionTokens = tokens(optionText);
  if (!optionTokens.length || !stemTokens.size) return 0;
  const hit = optionTokens.filter((t) => stemTokens.has(t)).length;
  return hit / optionTokens.length;
}

/**
 * Resolve an intent into the option(s) to submit.
 *   intent "know"  -> the correct answer
 *   intent "error" -> the most confusable wrong option (seeded tie-break)
 */
export function resolveSelection(q, intent, next = Math.random) {
  const options = (q.options || []).map((o) => String(o.value));
  const key = (q.answer || []).map((a) => String(a).toUpperCase()).sort();
  if (!options.length) throw new Error("question has no options");
  if (intent === "know") return { selected: key, why: "know" };

  const wrong = options.filter((v) => !key.includes(v));
  if (!wrong.length) return { selected: key, why: "no-distractor-available" };
  const scored = wrong
    .map((v) => {
      const text = (q.options || []).find((o) => String(o.value) === v)?.text || "";
      return { v, score: confusability(q.stem, text) };
    })
    .sort((a, b) => b.score - a.score || a.v.localeCompare(b.v));
  const top = scored[0].score;
  const tied = scored.filter((s) => s.score === top);
  const pick = tied[Math.floor(next() * tied.length)] || scored[0];
  return { selected: [pick.v], why: `distractor(confusability=${top.toFixed(2)})` };
}

/** Does this submission match the key? Used only for bookkeeping, never to grade. */
export function matchesKey(q, selected) {
  const key = (q.answer || []).map((a) => String(a).toUpperCase()).sort();
  const got = (selected || []).map((a) => String(a).toUpperCase()).sort();
  return key.length === got.length && key.every((v, i) => v === got[i]);
}
