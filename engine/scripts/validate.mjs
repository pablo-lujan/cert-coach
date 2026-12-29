#!/usr/bin/env node
/**
 * validate.mjs — invariants for a certification workspace.
 *
 * Usage: node scripts/validate.mjs <CERT> [--strict] [--json]
 *
 * Exit 0 = no errors (warnings allowed). Exit 1 = errors (or warnings with --strict).
 * This is the gate the bootstrap runs before the coach is allowed to start.
 */

import fs from "node:fs";
import path from "node:path";
import { theoryBlocks } from "../core/cert-core.mjs";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
const strict = process.argv.includes("--strict");
const asJson = process.argv.includes("--json");
if (!cert) {
  console.error("usage: node scripts/validate.mjs <CERT> [--strict] [--json]");
  process.exit(2);
}
const dir = path.join(root, cert);
const P = (f) => path.join(dir, f);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));

const errors = [];
const warnings = [];
const info = {};
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

function need(p, label) {
  if (!fs.existsSync(p)) {
    err(`missing ${label}: ${path.relative(root, p)}`);
    return false;
  }
  return true;
}

for (const [f, label] of [
  ["cert_meta.json", "cert_meta"],
  ["dag.json", "dag"],
  ["bank.json", "bank"],
  ["progress.json", "progress"],
]) need(P(f), label);
if (errors.length) finish();

const meta = readJson(P("cert_meta.json"));
const dag = readJson(P("dag.json"));
const bank = readJson(P("bank.json"));
const progress = readJson(P("progress.json"));
const reportPath = P("ingest_report.json");
if (fs.existsSync(reportPath)) {
  const rep = readJson(reportPath);
  const pages = rep.extractor_pages;
  if (pages && pages.total && pages.processed < pages.total) {
    warn(`extractor processed ${pages.processed}/${pages.total} pages (free half); the bank does not cover the full exam`);
  } else if (pages && pages.full === false) {
    warn(`extractor did not reach the full page count (${pages.processed}/${pages.total ?? "?"})`);
  }
}

// ── cert_meta ────────────────────────────────────────────────────────────────
if (meta.schema !== 2) warn(`cert_meta.schema=${meta.schema}, expected 2`);
if (!meta.code || !meta.folder) err("cert_meta missing code/folder");
if (meta.folder && meta.folder !== path.basename(dir)) warn(`cert_meta.folder=${meta.folder} but directory is ${path.basename(dir)}`);
if (meta.verified_at) {
  const age = (Date.now() - Date.parse(meta.verified_at)) / 86400000;
  if (Number.isFinite(age) && age > 180) warn(`cert_meta.verified_at is ${Math.round(age)} days old; re-check the study guide`);
}
if (!Array.isArray(meta.domains) || meta.domains.length < 1) err("cert_meta has no domains");
if (!meta.study_guide_url) err("cert_meta.study_guide_url is required (truth anchor)");
if (!meta.verified_at) warn("cert_meta.verified_at is missing");

const domainIds = new Set();
let wMin = 0, wMax = 0;
for (const d of meta.domains || []) {
  if (!d.id) err("domain without id");
  if (domainIds.has(d.id)) err(`duplicate domain id ${d.id}`);
  domainIds.add(d.id);
  wMin += d.weight_min ?? 0;
  wMax += d.weight_max ?? 0;
  if (!(d.weight_min > 0) || !(d.weight_max >= d.weight_min)) err(`domain ${d.id}: invalid weights`);
  if (!d.source) warn(`domain ${d.id} has no source URL`);
  if (!Array.isArray(d.skills) || !d.skills.length) warn(`domain ${d.id} has no skills list`);
}
if (Math.abs((wMin + wMax) / 2 - 1) > 0.05) {
  err(`domain weights do not sum to 1.0 (min=${wMin.toFixed(2)}, max=${wMax.toFixed(2)})`);
}

// ── dag ──────────────────────────────────────────────────────────────────────
const nodes = new Map();
if (!Array.isArray(dag.nodes)) err("dag.nodes must be an array");
for (const n of dag.nodes || []) {
  if (!n.id) { err("dag node without id"); continue; }
  if (nodes.has(n.id)) err(`duplicate dag node ${n.id}`);
  nodes.set(n.id, n);
  if (!domainIds.has(n.domain)) err(`node ${n.id}: unknown domain ${n.domain}`);
  if (!n.summary) warn(`node ${n.id}: no summary`);
  if (!n.anchor) warn(`node ${n.id}: no theory anchor`);
  if (!n.doc_url) warn(`node ${n.id}: no doc_url (cannot be verified)`);
}
for (const n of dag.nodes || []) {
  for (const d of n.deps || []) {
    if (!nodes.has(d)) err(`node ${n.id}: missing dependency ${d}`);
  }
}
// schema 2 makes the graph typed: roots are marked, and every non-root node must
// depend on something so it can reach a root. Only applied when the DAG declares
// schema >= 2, so the flat legacy workspaces are unaffected.
if ((dag.schema || 0) >= 2) {
  const roots = (dag.nodes || []).filter((n) => n.role === "root");
  if (!roots.length) warn("dag schema 2 but no node has role=root");
  for (const n of dag.nodes || []) {
    if (n.role && n.role !== "root" && !(n.deps || []).length) err(`node ${n.id}: role=${n.role} but no deps (a non-root node must reach a root)`);
    if (n.role === "root" && (n.deps || []).length) err(`node ${n.id}: role=root but has deps`);
    if (n.role === "root" && n.type !== "unconditional_truth") warn(`node ${n.id}: root but type=${n.type}, expected unconditional_truth`);
  }
}
// cycle detection
const WHITE = 0, GRAY = 1, BLACK = 2;
const color = new Map([...nodes.keys()].map((k) => [k, WHITE]));
function dfs(id, stack) {
  color.set(id, GRAY);
  for (const d of nodes.get(id)?.deps || []) {
    if (!nodes.has(d)) continue;
    if (color.get(d) === GRAY) err(`dag cycle: ${[...stack, id, d].join(" -> ")}`);
    else if (color.get(d) === WHITE) dfs(d, [...stack, id]);
  }
  color.set(id, BLACK);
}
for (const id of nodes.keys()) if (color.get(id) === WHITE) dfs(id, []);

// roots -> sinks reachability (node with no deps at all)
const hasRoot = (id, seen = new Set()) => {
  if (seen.has(id)) return false;
  seen.add(id);
  const n = nodes.get(id);
  if (!n) return false;
  if (!(n.deps || []).length) return true;
  return n.deps.some((d) => hasRoot(d, seen));
};
for (const n of dag.nodes || []) if (!hasRoot(n.id)) warn(`node ${n.id} has no path to a root unconditional truth`);

// ── bank ─────────────────────────────────────────────────────────────────────
const ids = new Set();
const md5s = new Set();
const byDomain = new Map([...domainIds].map((d) => [d, { total: 0, gradeable: 0 }]));
const nodeUse = new Map();
const vstat = { pending: 0, confirmed: 0, corrected: 0, unverifiable: 0 };
const ALLOWED_VERIFICATION = new Set(["pending", "confirmed", "corrected", "unverifiable"]);
const vconf = { high: 0, medium: 0, low: 0, none: 0 };
const typeCount = {};
for (const q of bank) {
  if (!q.id) { err("question without id"); continue; }
  if (ids.has(q.id)) err(`duplicate question id ${q.id}`);
  ids.add(q.id);
  if (q.md5) {
    if (md5s.has(q.md5)) err(`duplicate md5 ${q.md5}`);
    md5s.add(q.md5);
  }
  typeCount[q.type] = (typeCount[q.type] || 0) + 1;
  if (!domainIds.has(q.domain)) err(`${q.id}: unknown domain ${q.domain}`);
  if (!q.node && q.type !== "broken") warn(`${q.id}: no concept node`);
  if (q.node) {
    if (!nodes.has(q.node)) err(`${q.id}: node ${q.node} not in dag`);
    else {
      nodeUse.set(q.node, (nodeUse.get(q.node) || 0) + 1);
      if (nodes.get(q.node).domain !== q.domain) warn(`${q.id}: domain ${q.domain} but node ${q.node} belongs to ${nodes.get(q.node).domain}`);
    }
  }
  if (!q.stem || q.stem.length < 15) err(`${q.id}: stem too short`);
  if (!q.explanation && q.gradeable) warn(`${q.id}: empty explanation`);
  if (/Correct Answer:|Vote an answer/i.test(q.explanation || "")) err(`${q.id}: explanation still contains scraper noise`);
  const optVals = new Set((q.options || []).map((o) => o.value));
  const tgtVals = new Set((q.targets || []).map((o) => o.value));
  const areaVals = new Set((q.areas || []).map((a) => String(a)));
  const actionVals = new Set((q.actions || []).map((a) => String(a)));
  const blankVals = (q.blanks || []).map((b) => new Set((b?.options || []).map((o) => String(o.value))));
  const hasText = (q.options || []).length >= 2 && (q.options || []).every((o) => (o.text || "").trim().length > 0);
  const GRADEABLE_TYPES = ["mcq", "multi", "build-list", "drag-drop", "dropdown", "hot-area", "active-screen", "yes_no_table"];
  const isDiagram = q.type === "hot-area" || q.type === "active-screen";
  const valueSet = q.type === "drag-drop" ? tgtVals : q.type === "hot-area" ? areaVals : q.type === "active-screen" ? actionVals : optVals;
  const ansOk =
    q.type === "dropdown" && blankVals.length
      ? Array.isArray(q.answer) && q.answer.length > 0 && q.answer.every((a, i) => blankVals[i]?.has(String(a)))
      : Array.isArray(q.answer) && q.answer.length > 0 && q.answer.every((a) => valueSet.has(q.type === "hot-area" || q.type === "active-screen" ? String(a) : a));
  const blanksOk = !q.blanks || (q.blanks.length > 0 && q.blanks.every((b) => (b?.options || []).length >= 2));
  if (q.gradeable) {
    if (!isDiagram && !hasText && !blankVals.length) err(`${q.id}: gradeable but has empty option text`);
    if (q.type === "dropdown" && q.blanks && (!blanksOk || (q.stem.match(/\[(\d+)\]/g) || []).length !== q.answer.length)) err(`${q.id}: dropdown blanks vs answer length mismatch`);
    if (isDiagram && !(q.svg && String(q.svg).trim().startsWith("<svg"))) err(`${q.id}: ${q.type} gradeable but missing an <svg> diagram`);
    if (!ansOk) err(`${q.id}: gradeable but answer is not in ${q.type === "drag-drop" ? "targets" : q.type === "hot-area" ? "areas" : q.type === "active-screen" ? "actions" : "options"} (${q.answer})`);
    if (!GRADEABLE_TYPES.includes(q.type)) err(`${q.id}: gradeable but type=${q.type}`);
    if (q.type === "multi" && q.answer.length < 2) warn(`${q.id}: multi type with one answer`);
    if (q.type === "mcq" && q.answer.length !== 1) err(`${q.id}: mcq with ${q.answer.length} answers`);
    if ((q.type === "build-list" || q.type === "drag-drop") && q.answer.length !== (q.options || []).length) err(`${q.id}: ${q.type} answer length ${q.answer.length} != options ${(q.options || []).length}`);
    if (q.type === "dropdown" && (q.stem.match(/\[(\d+)\]/g) || []).length !== q.answer.length) err(`${q.id}: dropdown blanks vs answer length mismatch`);
    if ((q.type === "hot-area" || q.type === "active-screen") && !(q.areas || q.actions || []).length) err(`${q.id}: ${q.type} has no clickable regions/controls`);
    // A matrix item is only gradeable when every statement has exactly one
    // judgement: rows and answers are positionally aligned, so a mismatch means
    // the key would silently grade the wrong row.
    if (q.type === "yes_no_table") {
      const rows = q.rows || [];
      if (!rows.length) err(`${q.id}: yes_no_table has no rows`);
      if (rows.some((r) => !String(r || "").trim())) err(`${q.id}: yes_no_table has an empty row`);
      if (rows.length !== q.answer.length) err(`${q.id}: yes_no_table has ${rows.length} row(s) but ${q.answer.length} answer(s)`);
    }
  } else if (GRADEABLE_TYPES.includes(q.type) && q.verification?.status !== "unverifiable") {
    err(`${q.id}: not gradeable but type=${q.type}`);
  }
  const d = byDomain.get(q.domain);
  if (d) {
    d.total++;
    if (q.gradeable) d.gradeable++;
  }
  const vs = q.verification?.status || "pending";
  if (!ALLOWED_VERIFICATION.has(vs)) err(`${q.id}: invalid verification status ${vs}`);
  vstat[vs] = (vstat[vs] || 0) + 1;
  if (vs === "confirmed" || vs === "corrected") {
    const c = q.verification?.confidence || "none";
    vconf[c] = (vconf[c] || 0) + 1;
  }
  if (q.duplicate_of) warn(`${q.id}: duplicate stem of ${q.duplicate_of}`);
}

// ── teaching steps ────────────────────────────────────────────────────────────
// Each step's check is `null` (unauthored) or the id of a bank item that verifies
// the step. A check that points nowhere is a claim with no way to test it.
for (const n of dag.nodes || []) {
  const seen = new Set();
  for (const s of n.steps || []) {
    if (!s.id) err(`node ${n.id}: a step has no id`);
    else if (seen.has(s.id)) err(`node ${n.id}: duplicate step id ${s.id}`);
    else seen.add(s.id);
    if (!s.claim) warn(`node ${n.id} step ${s.id}: no claim`);
    if (s.check && !ids.has(s.check)) err(`node ${n.id} step ${s.id}: check ${s.check} is not a bank item`);
    // A step's prose is drawn from the topic's own theory blocks; an index that
    // points past the section would silently teach the wrong paragraph.
    if (Array.isArray(s.covers)) {
      const blocks = theoryBlocks({ dir }, n.anchor || n.id);
      if (!s.covers.length) err(`node ${n.id} step ${s.id}: covers is empty`);
      for (const i of s.covers) if (!Number.isInteger(i) || i < 0 || i >= blocks.length) err(`node ${n.id} step ${s.id}: cover ${i} is outside the topic's ${blocks.length} theory blocks`);
    }
  }
}

// coverage vs blueprint
for (const dom of meta.domains || []) {
  const d = byDomain.get(dom.id);
  if (!d || d.total === 0) { err(`domain ${dom.id}: no questions`); continue; }
  if (d.gradeable < 10) warn(`domain ${dom.id}: only ${d.gradeable} gradeable items`);
  const share = d.total / bank.length;
  if (share < dom.weight_min * 0.75) warn(`domain ${dom.id}: ${(share * 100).toFixed(1)}% of bank vs blueprint ${(dom.weight_min * 100).toFixed(0)}-${(dom.weight_max * 100).toFixed(0)}% (under-covered)`);
  if (share > dom.weight_max * 1.25) warn(`domain ${dom.id}: ${(share * 100).toFixed(1)}% of bank vs blueprint ${(dom.weight_min * 100).toFixed(0)}-${(dom.weight_max * 100).toFixed(0)}% (over-covered)`);
}
for (const n of dag.nodes || []) if (n.role !== "root" && !nodeUse.get(n.id)) warn(`node ${n.id}: no questions mapped`);
if (vconf.medium + vconf.low > 0) {
  warn(`${vconf.medium + vconf.low} verified item(s) have medium/low confidence — run a targeted docs pass`);
}

// ── progress ─────────────────────────────────────────────────────────────────
if (progress.schema !== 2) warn(`progress.schema=${progress.schema}, expected 2`);
if (!progress.items || typeof progress.items !== "object") err("progress.items missing");
else {
  for (const id of Object.keys(progress.items)) {
    if (!ids.has(id)) warn(`progress has stale item ${id} (not in bank)`);
    const it = progress.items[id];
    if (![0, 1, 2, 3].includes(it.box)) err(`progress ${id}: invalid box ${it.box}`);
    if (it.due && Number.isNaN(Date.parse(it.due))) err(`progress ${id}: invalid due date`);
  }
  const tracked = Object.keys(progress.items).length;
  if (tracked < bank.length) warn(`progress tracks ${tracked}/${bank.length} bank items`);
}

// ── theory ───────────────────────────────────────────────────────────────────
const theoryPath = P("theory.md");
if (fs.existsSync(theoryPath)) {
  const theory = fs.readFileSync(theoryPath, "utf8");
  const missing = [];
  for (const n of dag.nodes || []) {
    if (!n.anchor) continue;
    const re = new RegExp(`(^|\\n)#{2,3}\\s+.*${n.anchor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
    if (!re.test(theory)) missing.push(n.anchor);
  }
  if (missing.length) warn(`theory.md missing anchors: ${missing.slice(0, 12).join(", ")}${missing.length > 12 ? "…" : ""}`);
} else {
  warn("theory.md not found (research phase not run)");
}

info.cert = meta.code;
info.bank = { total: bank.length, ...typeCount, verified: vstat, confidence: vconf };
info.domains = Object.fromEntries([...byDomain].map(([k, v]) => [k, { ...v, share_pct: +((v.total / bank.length) * 100).toFixed(1) }]));
info.nodes = { total: nodes.size, used: nodeUse.size, unused: [...nodes.keys()].filter((k) => !nodeUse.get(k)) };
info.progress_items = Object.keys(progress.items || {}).length;

function finish() {
  const out = { ok: errors.length === 0 && (!strict || warnings.length === 0), errors, warnings, info };
  if (asJson) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`\n${out.ok ? "PASS" : "FAIL"}  ${cert}`);
    if (Object.keys(info).length) console.log(JSON.stringify(info, null, 2));
    if (errors.length) { console.log(`\nERRORS (${errors.length})`); for (const e of errors) console.log("  - " + e); }
    if (warnings.length) { console.log(`\nWARNINGS (${warnings.length})`); for (const w of warnings) console.log("  - " + w); }
  }
  process.exit(out.ok ? 0 : 1);
}
finish();
