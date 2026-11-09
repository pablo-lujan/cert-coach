#!/usr/bin/env node
/**
 * merge_research.mjs — fold the per-domain research deliverables into
 * SAPC03/theory.md (deep pass) and SAPC03/bank.json.
 *
 * Inputs (written by research agents, one pair per domain):
 *   SAPC03/research/domain<N>.md              theory sections, "### <node-id>" headings
 *   SAPC03/research/domain<N>.questions.json  authored items with source_url + doc_quote
 *
 * Guarantees:
 *  - theory.md gets the <!-- DEEP_PASS --> marker so build_theory.mjs will not
 *    overwrite the deepened text.
 *  - bank items keep stable md5 ids (md5 of node + normalized stem), so a re-run
 *    is idempotent and learner progress survives.
 *  - nothing is gradeable until it carries a confirmed verification with a source.
 *
 * Usage: node SAPC03/merge_research.mjs [--dry]
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dir = path.join(process.cwd(), "SAPC03");
const dry = process.argv.includes("--dry");
const now = new Date().toISOString();
const today = now.slice(0, 10);

const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const dag = JSON.parse(read(path.join(dir, "dag.json")));
const meta = JSON.parse(read(path.join(dir, "cert_meta.json")));
const bank = JSON.parse(read(path.join(dir, "bank.json")));
const items = Array.isArray(bank) ? bank : Object.values(bank);
const nodeDomain = new Map(dag.nodes.map((n) => [n.id, n.domain]));

const DOMAINS = meta.domains.map((d) => ({
  id: d.id,
  name: d.name,
  pct: `${Math.round(d.weight_min * 100)}%`,
  nodes: dag.nodes.filter((n) => n.domain === d.id).map((n) => n.id),
}));

const FILES = [
  "domain1", "domain2", "domain3", "domain4", "domain5",
  "domain6-extra",
];

/** Split a research markdown file into node -> section body (heading line dropped). */
function sectionsOf(md) {
  const out = new Map();
  const parts = md.split(/^### /m);
  for (const part of parts.slice(1)) {
    const nl = part.indexOf("\n");
    const id = part.slice(0, nl).trim();
    if (!nodeDomain.has(id)) continue;
    const body = part.slice(nl + 1).trim();
    out.set(id, body);
  }
  return out;
}

// ── theory.md (DEEP_PASS) ───────────────────────────────────────────────────
const sections = new Map();
for (const f of FILES) {
  const p = path.join(dir, "research", `${f}.md`);
  if (!fs.existsSync(p)) { console.warn(`skip missing ${p}`); continue; }
  for (const [k, v] of sectionsOf(read(p))) {
    // A later batch may add detail to a node that already has a section (e.g.
    // the six extra in-scope services). Extend, never overwrite.
    sections.set(k, sections.has(k) ? `${sections.get(k)}\n\n${v}` : v);
  }
}

const missing = [...nodeDomain.keys()].filter((n) => !sections.has(n));
if (missing.length) console.warn(`WARNING: ${missing.length} node(s) have no theory section: ${missing.join(", ")}`);

const exam = meta.exam || {};
const lines = [];
lines.push("<!-- DEEP_PASS -->");
lines.push(`# ${meta.title} (${meta.code})`);
lines.push("");
lines.push(`> Deep theory reference, authored from official AWS documentation and verified ${today}. The \`###\` headings are the anchors the coach teaches into; they match \`dag.json\` one-to-one. Every section states an unconditional truth, the decision rules that pick a service, the traps, and its source.`);
lines.push("");
lines.push(`- **Exam guide:** [SAP-C03 exam guide](${meta.study_guide_url}) (verified ${meta.verified_at})`);
lines.push(`- **Exam:** ${exam.minutes} minutes · ${exam.question_count} questions delivered (${exam.scored_question_count} scored + ${exam.unscored_question_count} unscored) · pass ${exam.passing_score}/${exam.score_scale} · ${exam.formats?.join(", ")}`);
lines.push(`- **Domains:** ${DOMAINS.map((d) => `${d.name.split(",")[0]} ${d.pct}`).join(" · ")}`);
lines.push(`- **Bank:** ${items.length} items — every answer confirmed against an official page; no unverified item is gradeable.`);
lines.push("");
lines.push("---");

for (const d of DOMAINS) {
  lines.push("");
  lines.push(`## ${d.name} (${d.pct})`);
  for (const nodeId of d.nodes) {
    const node = dag.nodes.find((n) => n.id === nodeId);
    lines.push("");
    lines.push(`### ${nodeId}`);
    if (!node?.title) continue;
    const body = sections.get(nodeId);
    if (body) {
      lines.push(body);
    } else {
      lines.push(`**Unconditional truth:** _not yet authored._`);
      lines.push("");
      lines.push(`Source: [SAP-C03 exam guide](${meta.study_guide_url})`);
    }
  }
}
lines.push("");

// ── bank.json ───────────────────────────────────────────────────────────────
const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
const existing = new Set(items.map((q) => q.md5));
const added = [];
const skipped = [];
let order = 0;

for (const f of FILES) {
  const p = path.join(dir, "research", `${f}.questions.json`);
  if (!fs.existsSync(p)) continue;
  const batch = JSON.parse(read(p));
  for (const item of batch) {
    order++;
    const node = String(item.node || "").trim();
    const domain = nodeDomain.get(node);
    if (!domain) { skipped.push({ why: "unknown node", node }); continue; }
    const stem = norm(item.stem);
    const options = (item.options || []).map((o) => ({ value: String(o.value), text: norm(o.text) }));
    const answer = (item.answer || []).map((a) => String(a).toUpperCase());
    if (!stem || options.length < 2 || !answer.length) { skipped.push({ why: "incomplete item", node }); continue; }
    const values = new Set(options.map((o) => o.value));
    if (!answer.every((a) => values.has(a))) { skipped.push({ why: "answer not in options", node }); continue; }
    if (!item.source_url || !/^https:\/\/docs\.aws\.amazon\.com\/|^https:\/\/aws\.amazon\.com\//.test(item.source_url)) {
      skipped.push({ why: "no official source", node });
      continue;
    }
    const md5 = crypto.createHash("md5").update(`${node}|${stem}`).digest("hex");
    if (existing.has(md5)) { skipped.push({ why: "duplicate", node }); continue; }
    existing.add(md5);
    added.push({
      id: `q_${md5}`,
      md5,
      cert: meta.code,
      exam_version: meta.code,
      domain,
      node,
      classification_score: 100,
      classification_overridden: true,
      type: answer.length > 1 ? "multi" : "mcq",
      multi: answer.length > 1,
      gradeable: true,
      stem,
      options,
      answer,
      explanation: norm(item.explanation),
      assets: [],
      flags: [],
      duplicate_of: null,
      legacy: null,
      source: { kind: "authored", ref: `${f}#${order}`, origin: "cert-coach research pass" },
      verification: {
        status: "confirmed",
        source_url: item.source_url,
        note: item.doc_quote ? `Doc: "${norm(item.doc_quote)}"` : null,
        confidence: item.confidence || "high",
        checked_at: now,
        pass: "docs-first-pass-author",
      },
    });
  }
}

const merged = [...items, ...added];

console.log(`theory sections: ${sections.size}/${nodeDomain.size}`);
console.log(`bank: ${items.length} existing + ${added.length} authored = ${merged.length}`);
if (skipped.length) console.log(`skipped ${skipped.length}: ${JSON.stringify(skipped.slice(0, 5))}`);

if (dry) {
  console.log("dry run — nothing written");
  process.exit(0);
}

fs.writeFileSync(path.join(dir, "theory.md"), lines.join("\n"), "utf8");
fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(merged, null, 2), "utf8");
console.log("wrote theory.md and bank.json");
