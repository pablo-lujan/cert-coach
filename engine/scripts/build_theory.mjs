#!/usr/bin/env node
/**
 * build_theory.mjs — generate theory.md from cert_meta.json + dag.json.
 *
 * The DAG is the single source of truth for node ids, anchors, dependencies and
 * doc links. This script renders the scaffold; the research phase deepens each
 * section without changing its anchor. Run it again after editing the DAG.
 *
 * Usage: node scripts/build_theory.mjs <CERT>
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
if (!cert) {
  console.error("usage: node scripts/build_theory.mjs <CERT>");
  process.exit(2);
}
const dir = path.join(root, cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const meta = readJson(path.join(dir, "cert_meta.json"));
const dag = readJson(path.join(dir, "dag.json"));

const pct = (d) => `${Math.round(d.weight_min * 100)}\u2013${Math.round(d.weight_max * 100)}%`;
const nodeById = new Map(dag.nodes.map((n) => [n.id, n]));

const out = [];
out.push(`# ${meta.code} — ${meta.title}`);
out.push("");
out.push(`> Living theory reference generated from \`dag.json\`. Each section heading is the anchor the coach uses to teach into a gap. Node summaries are the minimum viable explanation; deepen a section with cited sources before teaching it, never from memory.`);
out.push("");
out.push(`- **Blueprint source:** ${meta.study_guide_url}`);
out.push(`- **Verified:** ${meta.verified_at}`);
out.push(`- **Exam:** ${meta.exam.minutes} minutes, passing ${meta.exam.passing_score}/${meta.exam.score_scale} (unofficial scale), formats: ${(meta.exam.formats || []).join(", ")}`);
out.push("");

for (const dom of meta.domains) {
  const nodes = dag.nodes.filter((n) => n.domain === dom.id);
  const roots = nodes.filter((n) => !(n.deps || []).length);
  out.push(`## Domain: ${dom.name} (${pct(dom)})`);
  out.push("");
  out.push(`**What the exam asks**`);
  out.push("");
  for (const s of dom.skills || []) out.push(`- ${s}`);
  out.push("");
  out.push(`**Roots (unconditional truths):** ${roots.map((n) => `\`${n.id}\``).join(", ") || "none"}`);
  out.push("");
  for (const n of nodes) {
    out.push(`### ${n.anchor} — ${n.title}`);
    out.push("");
    out.push(`- **Node:** \`${n.id}\` · **Type:** ${n.type.replace(/_/g, " ")} · **Depends on:** ${(n.deps || []).map((d) => `\`${d}\``).join(", ") || "nothing (root)"}`);
    out.push("");
    out.push(n.summary);
    out.push("");
    if (n.doc_url) out.push(`Source: <${n.doc_url}>`);
    else out.push(`Source: **missing** — verify before teaching.`);
    out.push("");
  }
  out.push("---");
  out.push("");
}

out.push("## Coverage gaps in the question bank");
out.push("");
out.push("Nodes with no mapped questions are not necessarily unimportant; they are places where the bank cannot measure you. The coach must generate variants or ask you to top up the bank.");
out.push("");
const bankPath = path.join(dir, "bank.json");
if (fs.existsSync(bankPath)) {
  const bank = readJson(bankPath);
  const used = new Set(bank.map((q) => q.node).filter(Boolean));
  const unused = dag.nodes.filter((n) => !used.has(n.id));
  if (unused.length) for (const n of unused) out.push(`- \`${n.id}\` — ${n.title}`);
  else out.push("- none");
} else {
  out.push("- bank.json not built yet");
}
out.push("");

const outPath = path.join(dir, "theory.md");
if (fs.existsSync(outPath) && fs.readFileSync(outPath, "utf8").includes("<!-- DEEP_PASS -->") && !process.argv.includes("--force")) {
  console.error(`${path.join(cert, "theory.md")} is a manual deep pass. Refusing to overwrite; use --force only if you intend to replace it with the generated scaffold.`);
  process.exit(2);
}
fs.writeFileSync(outPath, out.join("\n"), "utf8");
console.log(`wrote ${path.join(cert, "theory.md")} (${out.length} lines)`);
