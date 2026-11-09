#!/usr/bin/env node
/**
 * apply_verification.mjs — apply a reviewed verification batch to bank.json.
 *
 * Usage: node scripts/apply_verification.mjs <CERT> <batch.json>
 *
 * Batch format:
 * [
 *   { "target": "q_<id>", "status": "confirmed", "source_url": "https://...", "note": "..." },
 *   { "target": "q_<id>", "status": "corrected", "corrected_answer": ["C"], "source_url": "...", "note": "..." },
 *   { "target": "node:<node_id>", "status": "confirmed", "source_url": "..." },
 *   { "target": "q_<id>", "status": "unverifiable", "source_url": "...", "note": "..." }
 * ]
 *
 * This is the bulk path for the once-per-bank docs pass. The interactive path is
 * the cert_verify tool, which does the same thing for one target at a time.
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
const batchPath = process.argv[3];
if (!cert || !batchPath) {
  console.error("usage: node scripts/apply_verification.mjs <CERT> <batch.json>");
  process.exit(2);
}
const dir = path.join(root, cert);
const bankPath = path.join(dir, "bank.json");
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const dag = JSON.parse(fs.readFileSync(path.join(dir, "dag.json"), "utf8").replace(/^\uFEFF/, ""));
const nodeById = new Map(dag.nodes.map((n) => [n.id, n]));
const batch = JSON.parse(fs.readFileSync(batchPath, "utf8").replace(/^\uFEFF/, ""));
const now = new Date().toISOString();
const summary = { confirmed: 0, corrected: 0, unverifiable: 0, missing: [] };

function targetsFor(target) {
  if (target.startsWith("node:")) {
    const node = target.slice(5);
    return bank.filter((q) => q.node === node);
  }
  return bank.filter((q) => q.id === target);
}

for (const entry of batch) {
  const targets = targetsFor(entry.target);
  if (!targets.length) {
    summary.missing.push(entry.target);
    continue;
  }
  for (const q of targets) {
    if (entry.status === "corrected") {
      const vals = new Set((q.options || []).map((o) => o.value));
      const ans = [...new Set((entry.corrected_answer || []).map((s) => String(s).toUpperCase()))].sort();
      if (!ans.length || !ans.every((a) => vals.has(a))) {
        summary.missing.push(`${entry.target} (bad corrected_answer ${ans.join(",")})`);
        continue;
      }
      q.legacy = { ...(q.legacy || {}), answer_before_verification: q.answer };
      q.answer = ans;
      q.type = ans.length > 1 ? "multi" : "mcq";
      q.gradeable = (q.options || []).length >= 2 && (q.options || []).every((o) => (o.text || "").trim());
      q.flags = [...new Set([...(q.flags || []), "answer_corrected"])];
    }
    if (entry.status === "unverifiable") q.gradeable = false;
    if (entry.node) {
      q.node = entry.node;
      q.domain = entry.domain || q.domain;
      q.classification_overridden = true;
    }
    const node = q.node ? nodeById.get(q.node) : null;
    q.verification = {
      status: entry.status,
      source_url: entry.source_url || node?.doc_url || null,
      note: entry.note || null,
      confidence: entry.confidence || "medium",
      checked_at: now,
      pass: entry.pass || "docs-first-pass",
    };
    summary[entry.status] = (summary[entry.status] || 0) + 1;
  }
}

fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ cert, ...summary }, null, 2));
