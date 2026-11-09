#!/usr/bin/env node
/**
 * build_gap_queue.mjs — turn "NO_BANK_ITEM" into an authoring/review queue.
 *
 * It never invents an answer. It reports:
 *   - DAG nodes with zero gradeable bank items
 *   - interactive/unanswerable dumps that can inspire new questions
 *   - the theory section + official source for each empty node
 *
 * Usage: node scripts/build_gap_queue.mjs <CERT>
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = String(process.argv[2] || "").toUpperCase();
if (!cert) {
  console.error("usage: node scripts/build_gap_queue.mjs <CERT>");
  process.exit(2);
}
const dir = path.join(root, cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const meta = readJson(path.join(dir, "cert_meta.json"));
const dag = readJson(path.join(dir, "dag.json"));
const bank = readJson(path.join(dir, "bank.json"));
let theory = "";
try { theory = fs.readFileSync(path.join(dir, "theory.md"), "utf8"); } catch { /* optional */ }

function flatten(nodes, out = []) {
  for (const n of nodes || []) {
    out.push(n);
    if (n.children?.length) flatten(n.children, out);
  }
  return out;
}
function section(anchor) {
  const lines = theory.split(/\r?\n/);
  const i = lines.findIndex((l) => l.trim().startsWith(`### ${anchor}`));
  if (i < 0) return "";
  const out = [];
  for (let j = i + 1; j < lines.length; j++) {
    if (/^###\s/.test(lines[j])) break;
    if (/^Source:\s/i.test(lines[j])) continue;
    out.push(lines[j]);
  }
  return out.join("\n").trim();
}

const nodes = flatten(dag.nodes || []);
const gradeable = bank.filter((q) => q.gradeable);
const gradeableByNode = new Map();
for (const q of gradeable) {
  const k = q.node || "(unmapped)";
  gradeableByNode.set(k, (gradeableByNode.get(k) || 0) + 1);
}
const dumpsByNode = new Map();
for (const q of bank.filter((q) => !q.gradeable)) {
  const k = q.node || "(unmapped)";
  if (!dumpsByNode.has(k)) dumpsByNode.set(k, []);
  dumpsByNode.get(k).push(q);
}

const emptyNodes = nodes
  .map((n) => ({
    id: n.id,
    title: n.title || n.id,
    domain: n.domain || "",
    summary: n.summary || "",
    anchor: n.anchor || n.id,
    doc_url: n.doc_url || "",
    type: n.type || "",
    deps: n.deps || [],
    theory: section(n.anchor || n.id),
    dump_items: (dumpsByNode.get(n.id) || []).map((q) => ({
      id: q.id,
      flags: q.flags || [],
      stem: String(q.stem || "").slice(0, 1200),
      explanation: String(q.explanation || "").slice(0, 1600),
      assets: q.assets || [],
    })),
    suggested_prompt: `Author 1-2 exam-style MCQs for the node "${n.title || n.id}" (${n.domain}). Use the official source and theory excerpt; mark answers pending until verified.`,
  }))
  .filter((n) => !gradeableByNode.has(n.id));

const interactive = bank
  .filter((q) => !q.gradeable)
  .map((q) => ({
    id: q.id,
    node: q.node || null,
    domain: q.domain || "",
    flags: q.flags || [],
    stem: String(q.stem || "").slice(0, 1200),
    explanation: String(q.explanation || "").slice(0, 1600),
    assets: q.assets || [],
    has_options: Array.isArray(q.options) && q.options.length > 0,
    has_answer: Array.isArray(q.answer) && q.answer.length > 0,
  }));

const queue = {
  cert,
  generated_at: new Date().toISOString(),
  stats: {
    dag_nodes: nodes.length,
    gradeable_questions: gradeable.length,
    nodes_with_gradeable: gradeableByNode.size,
    empty_nodes: emptyNodes.length,
    non_gradeable_items: interactive.length,
  },
  empty_nodes: emptyNodes,
  interactive_items: interactive,
};

const md = [
  `# ${cert} — gap / authoring queue`,
  "",
  `Generated ${queue.generated_at}`,
  "",
  `- DAG nodes: ${queue.stats.dag_nodes}`,
  `- Gradeable questions: ${queue.stats.gradeable_questions}`,
  `- Nodes with gradeable items: ${queue.stats.nodes_with_gradeable}`,
  `- **Empty nodes (NO_BANK_ITEM): ${queue.stats.empty_nodes}**`,
  `- Non-gradeable/interactive dumps: ${queue.stats.non_gradeable_items}`,
  "",
  "This file does not contain invented answers. Empty nodes need authored questions",
  "or an explicit decision to leave them as theory-only. Interactive dumps are",
  "inspiration for reconstruction; they cannot be graded until options + a verified",
  "answer exist.",
  "",
  "## Empty nodes",
  "",
];
for (const n of emptyNodes) {
  md.push(`### ${n.title}`, "", `- id: \`${n.id}\``, `- domain: \`${n.domain}\``, `- source: ${n.doc_url || "(missing)"}`, "");
  if (n.theory) md.push("Theory excerpt:", "", n.theory.split("\n").slice(0, 16).join("\n"), "");
  if (n.dump_items.length) {
    md.push(`Related non-gradeable dumps: ${n.dump_items.length}`);
    for (const d of n.dump_items.slice(0, 5)) md.push(`- \`${d.id}\` — ${d.stem.replace(/\s+/g, " ").slice(0, 220)}`);
    md.push("");
  }
  md.push(`Authoring prompt: ${n.suggested_prompt}`, "");
}
md.push("## Interactive / unanswerable dumps", "");
for (const q of interactive.slice(0, 200)) {
  md.push(`### \`${q.id}\``, "", `- node: \`${q.node || "(unmapped)"}\``, `- flags: ${q.flags.join(", ") || "(none)"}`, `- options: ${q.has_options ? "yes" : "no"} · answer: ${q.has_answer ? "yes" : "no"}`, "", q.stem.slice(0, 700).replace(/\s+/g, " "), "");
  if (q.explanation) md.push("Explanation excerpt:", "", q.explanation.slice(0, 700).replace(/\s+/g, " "), "");
}

fs.writeFileSync(path.join(dir, "gaps.md"), md.join("\n") + "\n", "utf8");
fs.writeFileSync(path.join(dir, "authoring_queue.json"), JSON.stringify(queue, null, 2) + "\n", "utf8");
console.log(JSON.stringify(queue.stats, null, 2));
console.log(`wrote ${cert}/gaps.md and ${cert}/authoring_queue.json`);
