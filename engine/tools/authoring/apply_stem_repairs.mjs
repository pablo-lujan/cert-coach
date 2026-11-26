#!/usr/bin/env node
/**
 * apply_stem_repairs.mjs — write reviewed stem repairs into bank.json.
 *
 * This is the ONE step of the repair path that touches verified material, so it is
 * deliberately strict:
 *   - it only replaces `stem`; `id`, `md5`, `options`, `answer` and `explanation` are
 *     never touched (the answer was verified; the text around it was damaged);
 *   - it refuses a record the proposer flagged as a big delta unless --allow-suspicious;
 *   - it refuses to apply when the item's CURRENT stem is not the proposal's `before`,
 *     so a stale proposal cannot clobber a newer edit;
 *   - it records what it did inside the item's own `verification` ledger, where
 *     ingest preserves it, so the dataset says "this stem was edited after review".
 *
 * Usage:
 *   node engine/tools/authoring/apply_stem_repairs.mjs PL300 PL300/repair/stem-repairs-2026-11-26.json
 *   node engine/tools/authoring/apply_stem_repairs.mjs PL300 <file> --dry-run
 */
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const dry = argv.includes("--dry-run");
const allow = argv.includes("--allow-suspicious");
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
const cert = String(positional[0] || "").toUpperCase();
const file = positional[1];
if (!cert || !file) { console.error("usage: apply_stem_repairs.mjs <CERT> <proposal.json> [--dry-run] [--allow-suspicious]"); process.exit(1); }

const bankPath = path.join(process.cwd(), cert, "bank.json");
const raw = fs.readFileSync(bankPath, "utf8");
const parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
const isArray = Array.isArray(parsed);
const bank = isArray ? parsed : Object.values(parsed);
const proposal = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
const byId = new Map(bank.map((q) => [q.id, q]));

const now = new Date().toISOString();
let applied = 0, skipped = 0;
const log = [];
for (const rec of proposal.items || []) {
  if (rec.before === rec.after) continue;
  const q = byId.get(rec.id);
  if (!q) { skipped++; log.push(`skip ${rec.id}: not in ${cert}/bank.json`); continue; }
  if (rec.suspicious && !allow) { skipped++; log.push(`skip ${rec.id}: flagged as a big delta (review it, then --allow-suspicious)`); continue; }
  if (String(q.stem) !== String(rec.before)) { skipped++; log.push(`skip ${rec.id}: stem on disk does not match the proposal's 'before' (stale proposal)`); continue; }
  q.stem = String(rec.after);
  q.verification = Object.assign({}, q.verification, {
    stem_repaired: {
      at: now,
      by: "engine/tools/authoring/apply_stem_repairs.mjs",
      source: path.relative(process.cwd(), path.resolve(file)),
      changes: (rec.changes || []).length,
      note: "OCR damage in the stem was repaired after review. The answer and the options were not touched.",
    },
  });
  applied++;
  log.push(`  ${rec.id}: ${(rec.changes || []).length} change(s)`);
}
log.forEach((l) => console.log(l));

if (!applied) { console.log("\nnothing to apply."); process.exit(0); }
if (dry) { console.log(`\n--dry-run: ${applied} item(s) would change, ${skipped} skipped. bank.json untouched.`); process.exit(0); }
fs.writeFileSync(bankPath, JSON.stringify(isArray ? bank : parsed, null, 2) + (raw.endsWith("\n") ? "\n" : ""), "utf8");
console.log(`\napplied ${applied} stem repair(s) to ${cert}/bank.json, ${skipped} skipped.`);
console.log("Next: node engine/scripts/validate.mjs " + cert + " && node engine/scripts/build_coach.mjs " + cert);
