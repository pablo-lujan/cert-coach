#!/usr/bin/env node
/**
 * apply_vision.mjs — apply a reviewed vision pass to bank.json.
 *
 * Input: <CERT>/vision_pass.json
 * Each entry:
 *   { id, status: "confirmed|corrected|unverifiable",
 *     summary, answer_text, node?, options?, answer?, corrected_answer? }
 *
 * - confirmed + options/answer => reconstructs a text MCQ and makes it gradeable
 * - confirmed + answer_text   => keeps type interactive, records the construction
 * - unverifiable              => gradeable=false
 * - source_url is filled from the node's doc_url unless supplied
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
if (!cert) {
  console.error("usage: node scripts/apply_vision.mjs <CERT>");
  process.exit(2);
}
const dir = path.join(root, cert);
const bankPath = path.join(dir, "bank.json");
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const dag = JSON.parse(fs.readFileSync(path.join(dir, "dag.json"), "utf8").replace(/^\uFEFF/, ""));
const entries = JSON.parse(fs.readFileSync(path.join(dir, "vision_pass.json"), "utf8").replace(/^\uFEFF/, ""));
const nodeById = new Map(dag.nodes.map((n) => [n.id, n]));
const byId = new Map(bank.map((q) => [q.id, q]));
const now = new Date().toISOString();
const summary = { confirmed: 0, corrected: 0, unverifiable: 0, reconstructed: 0, missing: [] };

for (const e of entries) {
  const q = byId.get(e.id);
  if (!q) { summary.missing.push(e.id); continue; }

  if (e.node) {
    const n = nodeById.get(e.node);
    if (!n) { summary.missing.push(`${e.id} (bad node ${e.node})`); continue; }
    q.node = n.id;
    q.domain = n.domain;
    q.classification_overridden = true;
    q.classification_score = 99;
  }

  const reconstructed = Array.isArray(e.options) && e.options.length && Array.isArray(e.answer) && e.answer.length;
  if (reconstructed) {
    q.options = e.options;
    q.answer = [...new Set(e.answer.map((s) => String(s).toUpperCase()))].sort();
    q.type = q.answer.length > 1 ? "multi" : "mcq";
    q.gradeable = true;
    q.flags = [...new Set([...(q.flags || []), "reconstructed_from_vision"])];
    summary.reconstructed++;
  }
  if (Array.isArray(e.corrected_answer) && e.corrected_answer.length) {
    q.legacy = { ...(q.legacy || {}), answer_before_vision: q.answer };
    q.answer = [...new Set(e.corrected_answer.map((s) => String(s).toUpperCase()))].sort();
    q.type = q.answer.length > 1 ? "multi" : "mcq";
    q.gradeable = true;
    q.flags = [...new Set([...(q.flags || []), "answer_corrected"])];
  }
  if (e.status === "unverifiable") q.gradeable = false;

  const node = q.node ? nodeById.get(q.node) : null;
  q.verification = {
    status: e.status,
    source_url: e.source_url || node?.doc_url || null,
    note: e.summary || e.note || null,
    confidence: e.status === "unverifiable" ? "low" : "high",
    checked_at: now,
    pass: "vision",
  };
  q.vision = {
    status: e.status,
    answer_text: e.answer_text || null,
    summary: e.summary || null,
    reconstructed_options: reconstructed || false,
    checked_at: now,
  };
  summary[e.status] = (summary[e.status] || 0) + 1;
}

fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ cert, ...summary }, null, 2));
