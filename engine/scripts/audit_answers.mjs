#!/usr/bin/env node
/**
 * audit_answers.mjs — compare each stored answer key with the answer the
 * explanation claims. This is a triage tool, not a verifier: it surfaces
 * contradictions for human/agent review before a docs pass.
 *
 * Usage: node scripts/audit_answers.mjs <CERT> [--json]
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
const asJson = process.argv.includes("--json");
if (!cert) {
  console.error("usage: node scripts/audit_answers.mjs <CERT> [--json]");
  process.exit(2);
}
const dir = path.join(root, cert);
const bank = JSON.parse(fs.readFileSync(path.join(dir, "bank.json"), "utf8").replace(/^\uFEFF/, ""));

const patterns = [
  /correct\s+answer\s*(?:is|:)\s*(?:option\s*)?([A-H](?:\s*[,;/&]\s*[A-H])*)/gi,
  /(?:the\s+)?answer\s*(?:is|:)\s*(?:option\s*)?([A-H](?:\s*[,;/&]\s*[A-H])*)/gi,
  /option\s+([A-H])\s+is\s+(?:the\s+)?correct/gi,
  /([A-H])\s+is\s+the\s+correct\s+(?:answer|option|choice)/gi,
  /correct\s+(?:answer|option|choice)\s*(?:is|:)\s*([A-H])/gi,
  /(?:so|therefore)[, ]+(?:the\s+)?(?:correct\s+)?(?:answer|option|choice)\s*(?:is|:)\s*([A-H])/gi,
];

function claimed(text) {
  const found = new Set();
  for (const re of patterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      for (const letter of m[1].toUpperCase().match(/[A-H]/g) || []) found.add(letter);
    }
  }
  return [...found].sort();
}

const rows = [];
for (const q of bank) {
  if (!q.gradeable) continue;
  const text = String(q.explanation || "");
  const said = text ? claimed(text) : [];
  const key = [...q.answer].sort();
  const mismatch = said.length > 0 && (said.length !== key.length || said.some((s, i) => s !== key[i]));
  rows.push({
    id: q.id,
    domain: q.domain,
    node: q.node,
    key,
    said,
    mismatch,
    empty: text.trim().length < 20,
    verified: q.verification?.status,
    snippet: text.replace(/\s+/g, " ").slice(0, 260),
  });
}

const mismatches = rows.filter((r) => r.mismatch);
const empties = rows.filter((r) => r.empty);
const silent = rows.filter((r) => !r.mismatch && !r.empty && !r.said.length);

if (asJson) {
  console.log(JSON.stringify({ total: rows.length, mismatches, empties, silent }, null, 2));
} else {
  console.log(`# Answer audit — ${cert}`);
  console.log(`\n${rows.length} gradeable items · ${mismatches.length} key/explanation mismatches · ${empties.length} empty explanations · ${silent.length} with no explicit claim\n`);
  console.log("## Mismatches");
  for (const r of mismatches) console.log(`- \`${r.id}\` key=${r.key.join(",")} said=${r.said.join(",")} [${r.node}] — ${r.snippet}`);
  console.log("\n## Empty explanations");
  for (const r of empties) console.log(`- \`${r.id}\` key=${r.key.join(",")} [${r.node}]`);
}
