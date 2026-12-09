#!/usr/bin/env node
/**
 * apply_explanations.mjs — merge a rewrite draft into bank.json.
 *
 * Reads <CERT>/explanations/draft-explanations-*.json (the newest by default) and sets the
 * `explanation` field of each item that has a valid rewrite. It touches nothing else: the
 * stem, options, answer, node and verification are left exactly as they are. Idempotent —
 * re-running with the same draft writes the same bytes.
 *
 * The draft is a model's work; only entries the rewrite tool already structure-checked
 * (Answer matches the key, wrong options covered, no markdown) carry an `explanation`.
 * Entries with an `error` and no `explanation` are skipped.
 *
 * Usage:
 *   node engine/tools/authoring/apply_explanations.mjs SAPC03                 # newest draft, apply
 *   node engine/tools/authoring/apply_explanations.mjs SAPC03 --dry-run       # report only
 *   node engine/tools/authoring/apply_explanations.mjs DP700 --file explanations/x.json
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const has = (name) => args.includes(`--${name}`);
const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const cert = String(positional[0] || "").toUpperCase();
if (!cert) {
  console.error("usage: node engine/tools/authoring/apply_explanations.mjs <CERT> [--file FILE] [--dry-run]");
  process.exit(1);
}

const dir = path.join(process.cwd(), cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));

let file = flag("file", null);
if (!file) {
  const exDir = path.join(dir, "explanations");
  const drafts = fs.existsSync(exDir)
    ? fs.readdirSync(exDir).filter((f) => /^draft-explanations-.*\.json$/.test(f)).sort()
    : [];
  if (!drafts.length) {
    console.error(`no draft found under ${cert}/explanations/ — run rewrite_explanations.mjs first`);
    process.exit(1);
  }
  file = path.join("explanations", drafts[drafts.length - 1]);
  console.log(`using newest draft: ${path.join(cert, file)}`);
}
const draftPath = path.isAbsolute(file) ? file : path.join(dir, file);
const draft = readJson(draftPath);

const bankPath = path.join(dir, "bank.json");
const bank = readJson(bankPath);
if (!Array.isArray(bank)) {
  console.error(`${cert}/bank.json is not an array — refusing to write`);
  process.exit(1);
}
const idx = new Map(bank.map((q, i) => [q.id, i]));

let applied = 0;
let unchanged = 0;
let skipped = 0;
for (const rec of draft.items || []) {
  if (!rec.explanation) { skipped += 1; continue; }
  const i = idx.get(rec.id);
  if (i === undefined) { skipped += 1; continue; }
  if (bank[i].explanation === rec.explanation) { unchanged += 1; continue; }
  bank[i].explanation = rec.explanation;
  applied += 1;
}

console.log(`${cert}: ${applied} explanation(s) applied, ${unchanged} already identical, ${skipped} skipped (no valid rewrite)`);
if (has("dry-run")) {
  console.log("dry-run — bank.json not written.");
  process.exit(0);
}
fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log(`wrote ${path.relative(process.cwd(), bankPath)}`);
