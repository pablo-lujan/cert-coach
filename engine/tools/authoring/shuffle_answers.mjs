#!/usr/bin/env node
/**
 * shuffle_answers.mjs — spread correct answers across option positions.
 *
 * WHY: authored question banks tend to be written with the key first, so every
 * correct answer lands on "A". A learner who notices can score without reading,
 * and the readiness number becomes meaningless. This repositions options so the
 * key is spread evenly, WITHOUT changing what is correct.
 *
 * Identity is preserved: item ids and md5s derive from node|stem, never from
 * option order, so Leitner boxes, due dates and the verification ledger all
 * survive. What does NOT survive intact is the *letter* recorded in older
 * study_log lines — the text they referred to may now sit under another letter.
 *
 * Ordering is deterministic (seeded by the stem), so running this twice is a
 * no-op and running it over both bank.json and the authoring sources of the
 * same items produces identical results.
 *
 * Usage:
 *   node engine/tools/authoring/shuffle_answers.mjs AWSCORE            # report only
 *   node engine/tools/authoring/shuffle_answers.mjs AWSCORE --apply    # rewrite bank.json
 *   node engine/tools/authoring/shuffle_answers.mjs SAPC03 --apply --sources "SAPC03/research/*.questions.json"
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const cert = String(process.argv[2] || "").toUpperCase();
const apply = process.argv.includes("--apply");
const srcArg = process.argv.find((a) => a.startsWith("--sources="));
if (!cert) {
  console.error("usage: shuffle_answers.mjs <CERT> [--apply] [--sources=glob1,glob2]");
  process.exit(2);
}

const SHUFFLEABLE = new Set(["mcq", "multi"]);
const LETTERS = "ABCDEFGH";

const seedOf = (s) => crypto.createHash("sha256").update(String(s)).digest();
function shuffled(arr, seed) {
  const out = [...arr];
  let i = 0;
  for (let k = out.length - 1; k > 0; k--) {
    const j = seed[i++ % seed.length] % (k + 1);
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
}

/** Reposition one item's options. Returns null when it must be skipped. */
function reposition(item) {
  const opts = Array.isArray(item.options) ? item.options : [];
  const answers = (item.answer || []).map((v) => String(v).toUpperCase());
  const type = String(item.type || ((item.answer || []).length > 1 ? "multi" : "mcq"));
  if (!SHUFFLEABLE.has(type) || opts.length < 3 || !answers.length) return null;
  // Identity of the correct answers is their TEXT; letters are only positions.
  const correctTexts = new Set(answers.map((v) => String(opts.find((o) => String(o.value).toUpperCase() === v)?.text ?? "")));
  if ([...correctTexts].some((t) => !t)) return null;

  // Seed on the STEM only: the same question has different surrounding fields
  // in bank.json (node) and in authoring sources (prereq), and both must land
  // on the same option order or a rebuild would reshuffle silently.
  const seed = seedOf(String(item.stem || ""));
  const pool = shuffled(opts.map((o) => ({ text: String(o.text), value: String(o.value) })), seed);

  // Decorate with "is this text correct", then place the correct ones at a
  // stem-derived offset so positions cycle instead of clustering.
  const marked = pool.map((o) => ({ ...o, correct: correctTexts.has(o.text) }));
  const n = marked.length;
  const correct = marked.filter((o) => o.correct);
  const wrong = marked.filter((o) => !o.correct);

  const targetStart = seed[0] % n;
  const targetPositions = [];
  for (let i = 0; i < correct.length; i++) targetPositions.push((targetStart + i) % n);
  targetPositions.sort((a, b) => a - b);

  const arranged = new Array(n);
  targetPositions.forEach((pos, i) => { arranged[pos] = correct[i]; });
  let w = 0;
  for (let i = 0; i < n; i++) if (!arranged[i]) arranged[i] = wrong[w++];

  item.options = arranged.map((o, i) => ({ ...o, value: LETTERS[i], correct: undefined }));
  item.options.forEach((o) => delete o.correct);
  item.answer = targetPositions.map((p) => LETTERS[p]);
  return item;
}

function distribution(items) {
  const d = {};
  for (const q of items) if (q.gradeable) d[q.answer.join("")] = (d[q.answer.join("")] || 0) + 1;
  return d;
}

// ── bank.json ───────────────────────────────────────────────────────────────
const bankPath = path.join(process.cwd(), cert, "bank.json");
const raw = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const bank = Array.isArray(raw) ? raw : Object.values(raw);
const before = distribution(bank);
let changed = 0;
for (const q of bank) {
  const was = JSON.stringify(q.answer || []);
  reposition(q);
  if (JSON.stringify(q.answer || []) !== was) changed++;
}
const after = distribution(bank);

const pct = (d, k, n) => (((d[k] || 0) / n) * 100).toFixed(0) + "%";
const n = bank.filter((q) => q.gradeable).length;
console.log(`${cert}: ${n} gradeable`);
console.log(`  before  A ${pct(before, "A", n)}  B ${pct(before, "B", n)}  C ${pct(before, "C", n)}  D ${pct(before, "D", n)}`);
console.log(`  after   A ${pct(after, "A", n)}  B ${pct(after, "B", n)}  C ${pct(after, "C", n)}  D ${pct(after, "D", n)}`);
console.log(`  positioned items: ${changed}`);

if (!apply) {
  console.log("  dry run — pass --apply to write");
  process.exit(0);
}

fs.writeFileSync(bankPath, JSON.stringify(Array.isArray(raw) ? bank : raw, null, 2) + "\n", "utf8");

// ── optional: the authoring sources, so a rebuild keeps the spread ──────────
if (srcArg) {
  const globs = srcArg.slice("--sources=".length).split(",").map((s) => s.trim()).filter(Boolean);
  for (const g of globs) {
    const dir = path.dirname(g);
    const pattern = path.basename(g).replace(/\./g, "\\.").replace(/\*/g, ".*");
    const re = new RegExp(`^${pattern}$`);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter((f) => re.test(f))) {
      const p = path.join(dir, file);
      const data = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
      if (!Array.isArray(data)) continue;
      for (const q of data) {
        // source items use stem/options/answer and may carry a node
        reposition(q);
      }
      fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");
      console.log(`  rewrote source: ${p}`);
    }
  }
}
console.log("done");
