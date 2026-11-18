#!/usr/bin/env node
/**
 * salvage_examprepper.mjs — repair a dump made by the pre-v10 extractor.
 *
 * The first full crawl (107 pages / 530 questions) was made before the parser
 * knew the site had no answer key, so it has three defects:
 *
 *   1. 162 of 530 stems (31%) have the whole discussion appended to them —
 *      usernames, "N points", "X ago" and comment bodies, because the stem was
 *      only cut at a "Correct Answer"/"Explanation" line and the thread has none.
 *   2. Answers were taken from the FIRST comment containing "Selected Answer: X",
 *      i.e. one stranger's pick. No vote tally, no confidence.
 *   3. Discussions were never stored — except where they leaked into those stems.
 *
 * This script cannot invent the missing vote tallies (that needs a re-run with
 * the v10 extractor). It does everything else:
 *
 *   · cuts the stem at the first "[-]"
 *   · turns the tail into structured discussion entries
 *   · marks every answer with its real provenance and LOW confidence
 *
 * The thread parser is not re-implemented here: it is the exact code the browser
 * extractor uses, sliced out of the marked PURE TEXT PARSING block, so the
 * salvage and the live extractor can never drift apart.
 *
 * Usage: node engine/tools/dump-repair/salvage_examprepper.mjs <input.json> [output.json]
 */
import fs from "node:fs";
import path from "node:path";

const input = process.argv[2];
if (!input || !fs.existsSync(input)) {
  console.error("usage: node engine/tools/dump-repair/salvage_examprepper.mjs <input.json> [output.json]");
  process.exit(2);
}
const output = process.argv[3] || input.replace(/\.json$/i, "") + ".salvaged.json";

// ── borrow the browser extractor's pure text parsing ────────────────────────
const extractorPath = path.join(process.cwd(), "engine", "examprepper-extractor.js");
const src = fs.readFileSync(extractorPath, "utf8");
const begin = src.indexOf("// ── PURE TEXT PARSING (BEGIN)");
const end = src.indexOf("// ── PURE TEXT PARSING (END)");
if (begin < 0 || end < begin) {
  console.error("could not find the PURE TEXT PARSING block in engine/examprepper-extractor.js");
  process.exit(2);
}
const block = src.slice(begin, end);
const { threadFromText, bestComment, votesFromText, pickAnswer } = new Function(
  `${block}; return { threadFromText, bestComment, votesFromText, pickAnswer };`
)();

// ── salvage ────────────────────────────────────────────────────────────────
const dump = JSON.parse(fs.readFileSync(input, "utf8"));
const questions = dump.questions || [];
const stats = { total: questions.length, stemsCut: 0, threadsRecovered: 0, comments: 0, answersKept: 0, answersDropped: 0 };

for (const q of questions) {
  const stem = String(q.question || "");
  const marker = stem.indexOf("[-]");
  if (marker >= 0) {
    const tail = stem.slice(marker);
    q.question = stem.slice(0, marker).replace(/\s+/g, " ").replace(/\s*(?:Hide|Show)\s+Answer\s*$/i, "").trim();
    stats.stemsCut++;
    const discussion = threadFromText(tail);
    if (discussion.length) {
      q.discussion = discussion;
      q.discussionCount = discussion.length;
      stats.threadsRecovered++;
      stats.comments += discussion.length;
    }
  }
  if (!Array.isArray(q.discussion)) { q.discussion = []; q.discussionCount = 0; }

  // Provenance: these keys came from one comment, not from a tally.
  q.answerSource = "first-comment-heuristic";
  q.agreement = null;
  q.communityVotes = q.communityVotes || {};
  q.keyConfidence = q.answer && q.answer.length ? "low" : "none";
  if (q.answer && q.answer.length) {
    // the letter must still exist among the options
    const valid = new Set((q.options || []).map((o) => o.value));
    const kept = q.answer.filter((L) => valid.has(L));
    if (kept.length !== q.answer.length) q.answer = kept;
    if (q.answer.length) stats.answersKept++; else stats.answersDropped++;
  } else {
    stats.answersDropped++;
  }
  if (!q.explanation) q.explanation = bestComment((q.discussion || []).map((d) => `[-]\n${d.user}\n${d.points ?? 0} points\n${d.ago}\n${d.text}`).join("\n"));
}

dump.salvage = {
  at: new Date().toISOString(),
  source: path.basename(input),
  note: "states repaired after the crawl; answer provenance is LOW (first-comment heuristic) until a v10 re-run records vote tallies",
  ...stats,
};
fs.writeFileSync(output, JSON.stringify(dump, null, 2) + "\n", "utf8");

console.log(JSON.stringify({ output, ...stats }, null, 2));
