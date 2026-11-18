#!/usr/bin/env node
/**
 * consolidate_overrides.mjs — persist "phantom" node mappings into overrides.json.
 *
 * Some items were node-mapped through apply_verification.mjs or cert_verify, which
 * sets `classification_overridden = true` directly in bank.json. That flag survives
 * normal re-ingests via the prior-bank carry-over, but would be lost on a truly
 * fresh ingest (deleted bank.json). This script copies those mappings into
 * overrides.json so they become first-class, durable overrides.
 *
 * Usage: node scripts/consolidate_overrides.mjs [CERT ...]
 *        (no args = every <CERT>/ dir with a bank.json in the cwd)
 *
 * Only touches overrides.json. Never touches progress.json.
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const args = process.argv.slice(2);

function certDirs() {
  if (args.length) return args.map((a) => a.toUpperCase());
  return fs.readdirSync(root).filter((d) => {
    const p = path.join(root, d);
    return fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, "bank.json"));
  });
}

for (const cert of certDirs()) {
  const dir = path.join(root, cert);
  const bankPath = path.join(dir, "bank.json");
  const dagPath = path.join(dir, "dag.json");
  const overPath = path.join(dir, "overrides.json");
  if (!fs.existsSync(bankPath)) { console.log(`${cert}: no bank.json, skip`); continue; }

  const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
  const dag = JSON.parse(fs.readFileSync(dagPath, "utf8").replace(/^\uFEFF/, ""));
  const overrides = fs.existsSync(overPath) ? JSON.parse(fs.readFileSync(overPath, "utf8").replace(/^\uFEFF/, "")) : {};
  const nodeById = new Map(dag.nodes.map((n) => [n.id, n]));

  const added = [];
  const skipped = [];
  for (const q of bank) {
    if (!q.classification_overridden) continue;
    if (!q.md5) { skipped.push({ id: q.id, why: "no md5" }); continue; }
    if (!q.node) { skipped.push({ id: q.id, why: "overridden but no node" }); continue; }
    const node = nodeById.get(q.node);
    if (!node) { skipped.push({ id: q.id, why: `node ${q.node} not in dag` }); continue; }
    if (node.domain !== q.domain) { skipped.push({ id: q.id, why: `domain mismatch: item=${q.domain} node=${node.domain}` }); continue; }
    const existing = overrides[q.md5];
    if (existing === undefined) {
      overrides[q.md5] = q.node;
      added.push({ id: q.id, node: q.node });
    } else if (typeof existing === "object" && existing && !existing.exclude && !existing.node) {
      existing.node = q.node;
      added.push({ id: q.id, node: q.node, merged: true });
    }
    // else: string node override, or excluded, or object already carrying a node — already durable
  }

  if (added.length) fs.writeFileSync(overPath, JSON.stringify(overrides, null, 2) + "\n", "utf8");
  console.log(`${cert}: +${added.length} overrides consolidated, ${skipped.length} skipped`);
  for (const s of skipped) console.log(`  [skip] ${s.id}: ${s.why}`);
}
