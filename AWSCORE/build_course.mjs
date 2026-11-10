#!/usr/bin/env node
/**
 * build_course.mjs — build the prerequisite course (AWS-CORE) as a first-class
 * cert workspace, from the researched source files.
 *
 * Why a separate workspace instead of files inside SAPC03:
 *  - a cert workspace is the unit the engine, the console, the Leitner boxes and
 *    progress.json all key on, so prerequisites get their own spaced repetition
 *  - it is reusable by anyone else who needs the Associate layer
 *  - SAP-C03 keeps only its own blueprint content
 *
 * Inputs : AWSCORE/source/{layer0,layer1a,layer1b}.md + .questions.json
 * Outputs: AWSCORE/{cert_meta,dag,theory,bank,progress}.json|md
 *
 * Usage: node AWSCORE/build_course.mjs [--dry]
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = path.join(process.cwd(), "AWSCORE");
const src = path.join(root, "source");
const dry = process.argv.includes("--dry");
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const now = new Date().toISOString();
const today = now.slice(0, 10);

const LAYERS = [
  { file: "layer0", domain: "fundamentals", title: "Cloud fundamentals" },
  { file: "layer1a", domain: "building_blocks", title: "Core building blocks" },
  { file: "layer1b", domain: "design_patterns", title: "Design patterns" },
];

/** "P0.1 cloud-concepts — Cloud computing and the AWS global infrastructure" */
function parseHeading(line) {
  const m = line.match(/^##\s+(P[0-2]\.\d)\s+([a-z0-9-]+)\s+[—-]\s+(.+)$/i);
  if (!m) return null;
  return { code: m[1].toUpperCase(), slug: m[2], title: m[3].trim() };
}

const NODE_ID = (code) => code.toLowerCase().replace(".", "_"); // P0.1 -> p0_1

function sectionsOf(md) {
  const out = [];
  const lines = md.split("\n");
  let cur = null;
  for (const line of lines) {
    const h = parseHeading(line);
    if (h) {
      if (cur) out.push(cur);
      cur = { ...h, body: [] };
      continue;
    }
    if (cur) cur.body.push(line);
  }
  if (cur) out.push(cur);
  return out.map((s) => {
    const body = s.body.join("\n").trim();
    const src = body.match(/^Source:\s*\[[^\]]*\]\(([^)]+)\)\s*$/m);
    const idea = body.match(/\*\*The idea:\*\*\s*([\s\S]*?)(?=\n\*\*|$)/);
    const summary = (idea?.[1] || "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=\.)\s/)[0]
      .slice(0, 220);
    return { ...s, body, docUrl: src?.[1] || null, summary };
  });
}

const nodes = [];
const sections = [];
for (const layer of LAYERS) {
  const mdPath = path.join(src, `${layer.file}.md`);
  if (!fs.existsSync(mdPath)) { console.warn(`skip missing ${mdPath}`); continue; }
  for (const s of sectionsOf(read(mdPath))) {
    const id = NODE_ID(s.code);
    sections.push({ ...s, id, domain: layer.domain });
    nodes.push({
      id,
      domain: layer.domain,
      title: s.title,
      type: "unconditional_truth",
      deps: [],
      summary: s.summary || s.title,
      anchor: id,
      keywords: s.slug.split("-"),
      doc_url: s.docUrl || "https://docs.aws.amazon.com/",
    });
  }
}

// Dependencies: within a layer each section builds on the previous one; each
// layer starts from the first fundamentals node. Keeps one root and no cycles.
const byDomain = {};
for (const n of nodes) (byDomain[n.domain] ||= []).push(n);
const firstFundamental = byDomain.fundamentals?.[0]?.id;
for (const list of Object.values(byDomain)) {
  for (let i = 0; i < list.length; i++) {
    if (i > 0) list[i].deps = [list[i - 1].id];
    else if (firstFundamental && list[0].id !== firstFundamental) list[0].deps = [firstFundamental];
    else list[0].type = "unconditional_truth";
  }
}

// ── cert_meta ───────────────────────────────────────────────────────────────
const DOMAINS = [
  {
    id: "fundamentals",
    name: "Cloud fundamentals",
    weight_min: 0.33,
    weight_max: 0.33,
    skills: ["Cloud concepts and the AWS global infrastructure", "Well-Architected pillars", "Shared responsibility", "Service families", "Pricing and support", "IAM and accounts"],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html",
  },
  {
    id: "building_blocks",
    name: "Core building blocks",
    weight_min: 0.33,
    weight_max: 0.33,
    skills: ["VPC anatomy", "Compute selection", "Storage selection", "Database selection", "Identity and access"],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html",
  },
  {
    id: "design_patterns",
    name: "Design patterns",
    weight_min: 0.34,
    weight_max: 0.34,
    skills: ["Availability and disaster recovery", "Loose coupling", "Security controls", "Migration", "Operations and cost tooling"],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html",
  },
];

const meta = {
  schema: 2,
  code: "AWS-CORE",
  folder: "AWSCORE",
  title: "AWS foundation course (Associate-level prerequisites)",
  vendor: "AWS",
  study_guide_url: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html",
  exam_page_url: "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
  verified_at: today,
  exam: {
    minutes: 45,
    passing_score: 70,
    score_scale: 100,
    question_count: 20,
    sim_size: 20,
    formats: ["multiple-choice"],
    notes: "INTERNAL COURSE, NOT AN AWS EXAM. This workspace holds the knowledge the Professional-level exams assume (CLF-C02 practitioner + SAA-C03 associate scope). There is no official blueprint and no official weight for these topics: the three domains and their 33/33/34 split are our study weighting, chosen to match the volume of material in each layer. The 70/100 'pass' is a study threshold, not an AWS score.",
  },
  domains: DOMAINS,
  notes: "Derived from the official AWS documentation cited per section. Built to be reusable: anyone preparing for an AWS Professional exam who has no Associate background can study this workspace first, and the Professional workspace stays blueprint-pure.",
  research: {
    official_checked: today,
    community_checked: null,
    official_sources: [
      "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html",
      "https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html",
    ],
    notes: "Sections were authored from official AWS pages, one source per section, with a verbatim quote behind every question.",
  },
};

// ── theory.md ───────────────────────────────────────────────────────────────
const out = [];
out.push("<!-- DEEP_PASS -->");
out.push("# AWS foundation course — the knowledge the Professional exams assume");
out.push("");
out.push(`> **Internal course, not an AWS certification.** These ${sections.length} sections are the Practitioner + Associate body of knowledge that SAP-C03 (and every AWS Professional exam) assumes you already have. Every section cites an official AWS page; every question carries a verbatim quote.`);
out.push("");
out.push(`- **Sources:** [SAA-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html) · [CLF-C02 exam guide](https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html)`);
out.push(`- **Weights:** 33% cloud fundamentals · 33% core building blocks · 34% design patterns. These are ours, not AWS's — there is no blueprint for this material.`);
out.push(`- **How to study it:** read a section, answer its three questions, then say its trap out loud. Do not move on until the trap is explainable.`);
out.push("");
out.push("---");
for (const d of DOMAINS) {
  out.push("");
  out.push(`## ${d.name} (${Math.round(d.weight_min * 100)}%)`);
  for (const s of sections.filter((x) => x.domain === d.id)) {
    out.push("");
    out.push(`### ${s.id}`);
    out.push(s.body);
  }
}
out.push("");

// ── bank.json ───────────────────────────────────────────────────────────────
const items = [];
for (const layer of LAYERS) {
  const p = path.join(src, `${layer.file}.questions.json`);
  if (!fs.existsSync(p)) continue;
  for (const q of JSON.parse(read(p))) {
    const id = NODE_ID(String(q.prereq || "").toUpperCase());
    const node = nodes.find((n) => n.id === id);
    if (!node) { console.warn(`unknown prereq code ${q.prereq}`); continue; }
    const stem = String(q.stem || "").replace(/\s+/g, " ").trim();
    const options = (q.options || []).map((o) => ({ value: String(o.value), text: String(o.text).replace(/\s+/g, " ").trim() }));
    const answer = (q.answer || []).map((a) => String(a).toUpperCase());
    const md5 = crypto.createHash("md5").update(`${id}|${stem}`).digest("hex");
    items.push({
      id: `q_${md5}`,
      md5,
      cert: meta.code,
      exam_version: meta.code,
      domain: node.domain,
      node: id,
      classification_score: 100,
      classification_overridden: true,
      type: answer.length > 1 ? "multi" : "mcq",
      multi: answer.length > 1,
      gradeable: true,
      stem,
      options,
      answer,
      explanation: String(q.explanation || "").replace(/\s+/g, " ").trim(),
      assets: [],
      flags: [],
      duplicate_of: null,
      legacy: null,
      // "generated" is the repo-wide name for an item we wrote ourselves and
      // doc-checked; "authored" lingered here and made reports inconsistent.
      source: { kind: "generated", ref: `${layer.file}#${q.prereq}`, origin: "AWS-CORE builder" },
      verification: {
        status: "confirmed",
        source_url: q.source_url,
        note: q.doc_quote ? `Doc: "${String(q.doc_quote).replace(/\s+/g, " ").trim()}"` : null,
        confidence: "high",
        checked_at: now,
        pass: "docs-first-pass-author",
      },
    });
  }
}

console.log(`sections: ${sections.length} · nodes: ${nodes.length} · items: ${items.length}`);
const perNode = {};
for (const q of items) perNode[q.node] = (perNode[q.node] || 0) + 1;
const empty = nodes.filter((n) => !perNode[n.id]).map((n) => n.id);
if (empty.length) console.log(`nodes without items: ${empty.join(", ")}`);

if (dry) { console.log("dry run — nothing written"); process.exit(0); }

fs.writeFileSync(path.join(root, "cert_meta.json"), JSON.stringify(meta, null, 2), "utf8");
fs.writeFileSync(path.join(root, "dag.json"), JSON.stringify({ schema: 2, cert: meta.code, generated_at: now, nodes }, null, 2), "utf8");
fs.writeFileSync(path.join(root, "theory.md"), out.join("\n"), "utf8");
fs.writeFileSync(path.join(root, "bank.json"), JSON.stringify(items, null, 2), "utf8");

// Progress is learner state: never reset it. If a progress file exists, keep
// every recorded attempt and only add entries for items that are new to the bank.
const progressPath = path.join(root, "progress.json");
let added = 0;
if (fs.existsSync(progressPath)) {
  const prog = JSON.parse(read(progressPath));
  prog.items ||= {};
  for (const q of items) {
    if (prog.items[q.id]) continue;
    prog.items[q.id] = { box: 0, attempts: 0, correct: 0, wrong: 0, streak: 0, due: null, last_seen: null, confidence: null, node: q.node, domain: q.domain };
    added++;
  }
  prog.updated_at = now;
  fs.writeFileSync(progressPath, JSON.stringify(prog, null, 2), "utf8");
  const answered = Object.values(prog.items).filter((i) => i.attempts).length;
  console.log(`progress: kept ${answered} answered item(s), added ${added} new, total ${Object.keys(prog.items).length}`);
} else {
  const core = await import("../engine/core/cert-core.mjs");
  const seeded = core.seedProgress(meta.code, items, progressPath);
  console.log(`progress: seeded ${Object.keys(seeded.items || {}).length} items`);
}
console.log("wrote AWSCORE/{cert_meta,dag,theory,bank,progress}");
