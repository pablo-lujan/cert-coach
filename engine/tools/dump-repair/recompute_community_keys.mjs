#!/usr/bin/env node
/**
 * recompute_community_keys.mjs — rebuild the answer key of an examprepper dump
 * from the discussions it already stores.
 *
 * The site has no answer key: the only evidence is the comments, where people
 * write "Selected Answer: A" or "Correct Answer: A". An older extractor could not
 * tally those and instead scraped a letter out of the prose, which is how a dump
 * ends up with 62 "answers" and zero votes.
 *
 * The comments are stored, so the tally can be recomputed exactly — no re-crawl.
 * The voting rules are not re-implemented here: `votesFromText` and `pickAnswer`
 * are sliced out of the browser extractor, so the offline recomputation and a
 * live crawl can never disagree about what a vote is.
 *
 * Usage: node engine/tools/dump-repair/recompute_community_keys.mjs <dump.json> [--dry]
 */
import fs from "node:fs";
import path from "node:path";

const file = process.argv[2];
const dry = process.argv.includes("--dry");
if (!file || !fs.existsSync(file)) {
  console.error("usage: node engine/tools/dump-repair/recompute_community_keys.mjs <dump.json> [--dry]");
  process.exit(2);
}

// ── borrow the live extractor's voting rules ───────────────────────────────
const extractorPath = path.join(process.cwd(), "engine", "examprepper-extractor.js");
const src = fs.readFileSync(extractorPath, "utf8");
const begin = src.indexOf("// ── PURE TEXT PARSING (BEGIN)");
const end = src.indexOf("// ── PURE TEXT PARSING (END)");
if (begin < 0 || end < begin) {
  console.error("could not find PURE TEXT PARSING in engine/examprepper-extractor.js");
  process.exit(2);
}
const { votesFromText, pickAnswer } = new Function(
  `${src.slice(begin, end)}; return { votesFromText, pickAnswer };`
)();

const dump = JSON.parse(fs.readFileSync(file, "utf8"));
const questions = dump.questions || [];
const stats = { total: questions.length, keyedBefore: 0, keyedAfter: 0, dropped: 0, cleared: 0, unchanged: 0 };

for (const q of questions) {
  const hadKey = Array.isArray(q.answer) && q.answer.length > 0;
  if (hadKey) stats.keyedBefore++;

  // Every comment body is scanned; "Selected Answer" counts 1, "Correct Answer" 2.
  const votes = {};
  for (const c of q.discussion || []) {
    const v = votesFromText(c.text || "");
    for (const [k, n] of Object.entries(v)) votes[k] = (votes[k] || 0) + n;
  }
  const valid = new Set((q.options || []).map((o) => o.value));
  const picked = pickAnswer(votes, valid);

  q.communityVotes = votes;
  q.votesTotal = picked.total;
  q.agreement = Number.isFinite(picked.agreement) ? Number(picked.agreement.toFixed(2)) : null;

  if (picked.answer.length) {
    q.answer = picked.answer;
    q.correctRaw = picked.answer.join(",");
    q.answerSource = "community-vote";
    stats.keyedAfter++;
    if (!hadKey) stats.dropped++; // gained a key the old run had missed
  } else {
    q.answer = [];
    q.correctRaw = "";
    q.answerSource = votes && Object.keys(votes).length ? "none (votes too weak)" : "none (no votes)";
    if (hadKey) stats.cleared++; // the old key was prose, not a vote
    else stats.unchanged++;
  }
}

if (!dry) fs.writeFileSync(file, JSON.stringify(dump, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ file, dry, ...stats }, null, 1));
