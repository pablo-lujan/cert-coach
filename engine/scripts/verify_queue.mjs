#!/usr/bin/env node
/**
 * verify_queue.mjs — list gradeable items whose answer is not yet verified
 * against official documentation, grouped by concept node.
 *
 * Usage:
 *   node scripts/verify_queue.mjs <CERT>            # markdown queue
 *   node scripts/verify_queue.mjs <CERT> --node X   # one node only
 *   node scripts/verify_queue.mjs <CERT> --json     # machine-readable
 *
 * The queue is a work list, not a source of truth. For each group:
 *   1. fetch the node's doc_url
 *   2. read every stem/answer
 *   3. cert_verify({target:"<node>", status:"confirmed|corrected|unverifiable", ...})
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
const nodeArg = process.argv.includes("--node") ? process.argv[process.argv.indexOf("--node") + 1] : null;
const asJson = process.argv.includes("--json");
if (!cert) {
  console.error("usage: node scripts/verify_queue.mjs <CERT> [--node id] [--json]");
  process.exit(2);
}
const dir = path.join(root, cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const dag = readJson(path.join(dir, "dag.json"));
const bank = readJson(path.join(dir, "bank.json"));
const nodes = new Map(dag.nodes.map((n) => [n.id, n]));

const queue = new Map();
for (const q of bank) {
  if (!q.gradeable) continue;
  if (q.verification?.status === "confirmed" || q.verification?.status === "corrected" || q.verification?.status === "unverifiable") continue;
  if (nodeArg && q.node !== nodeArg) continue;
  const key = q.node || "unmapped";
  if (!queue.has(key)) queue.set(key, []);
  queue.get(key).push(q);
}

if (asJson) {
  const out = [...queue.entries()].map(([node, items]) => ({
    node,
    doc_url: nodes.get(node)?.doc_url || null,
    title: nodes.get(node)?.title || null,
    items: items.map((q) => ({ id: q.id, stem: q.stem, options: q.options, answer: q.answer })),
  }));
  console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}

const total = [...queue.values()].reduce((a, b) => a + b.length, 0);
console.log(`# Verification queue — ${cert}`);
console.log(`\n${total} gradeable items pending across ${queue.size} nodes. Verify by node; one doc page usually settles a group.\n`);

const ordered = [...queue.entries()].sort((a, b) => b[1].length - a[1].length);
for (const [node, items] of ordered) {
  const n = nodes.get(node);
  console.log(`## ${node} — ${n?.title || "unmapped"} (${items.length})`);
  console.log(`Source: ${n?.doc_url || "**MISSING DOC URL**"}`);
  console.log("");
  for (const q of items) {
    const opts = q.options.map((o) => `${o.value}) ${o.text || "[image]"}`).join(" | ");
    console.log(`- \`${q.id}\` **${q.answer.join(",") || "?"}** — ${q.stem.replace(/\s+/g, " ").slice(0, 260)}`);
    console.log(`  - ${opts}`);
  }
  console.log("");
}
