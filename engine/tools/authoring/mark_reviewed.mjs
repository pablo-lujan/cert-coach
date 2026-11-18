#!/usr/bin/env node
/**
 * mark_reviewed.mjs — record a human spot-check on bank items.
 *
 * Usage:
 *   node engine/tools/authoring/mark_reviewed.mjs <CERT> --from-generated
 *   node engine/tools/authoring/mark_reviewed.mjs <CERT> <md5|q_id> [...]
 *
 * Adds `reviewed_by: "human"` and `reviewed_at` to the target items'
 * verification ledger. Ingest preserves the whole `verification` object, so
 * the marker survives re-ingest. It does not change status/confidence/note
 * (those record the docs pass); it only records that a human checked them.
 */

import fs from "node:fs";
import path from "node:path";

const cert = (process.argv[2] || "").toUpperCase();
const rest = process.argv.slice(3);
if (!cert) {
  console.error("usage: node engine/tools/authoring/mark_reviewed.mjs <CERT> --from-generated | <CERT> <md5|q_id> [...]");
  process.exit(2);
}
const dir = path.join(process.cwd(), cert);
const bankPath = path.join(dir, "bank.json");
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const bank = readJson(bankPath);

let targets = rest.filter((a) => !a.startsWith("--"));
if (rest.includes("--from-generated")) {
  const p = path.join(dir, "raw", "generated_empty_nodes.json");
  const g = readJson(p);
  const arr = Array.isArray(g) ? g : (g.questions || []);
  targets = arr.map((q) => q.md5).filter(Boolean);
}
if (!targets.length) {
  console.error("No targets. Pass md5s/ids or --from-generated.");
  process.exit(2);
}

const now = new Date().toISOString();
let n = 0;
for (const t of targets) {
  const q = bank.find((x) => x.md5 === t || x.id === t);
  if (!q) {
    console.error(`skip ${t}: not found`);
    continue;
  }
  q.verification = { ...(q.verification || {}), reviewed_by: "human", reviewed_at: now };
  n++;
}
fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log(`${cert}: marked ${n}/${targets.length} item(s) human-reviewed at ${now}`);
