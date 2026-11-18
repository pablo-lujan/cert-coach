#!/usr/bin/env node
/**
 * Generate docs/SCRIPTS.md — a truthful index of every script and tool in the repo.
 *
 * Why: markdown is readable, code is not, so a reader needs one place that answers
 * "what does this file do, is it safe to run, and does it call a model?" It is
 * generated from the code rather than hand-written, because a hand-written index
 * drifts and then lies. Regenerate with:
 *
 *   node engine/scripts/scripts_index.mjs           # write docs/SCRIPTS.md
 *   node engine/scripts/scripts_index.mjs --check   # exit 1 if the file is stale
 *
 * Execution class is the distinction that matters when auditing:
 *   deterministic — logic you can verify by reading it
 *   llm-backed    — can reach a model; output is not reproducible
 *   agent-tool    — a pi extension: deterministic code the agent calls
 *   ui            — browser code
 *
 * It makes no model calls itself.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const OUT = path.join(ROOT, "docs", "SCRIPTS.md");
const check = process.argv.includes("--check");

// "steward" is excluded because its baseline/ledger mention file paths; counting
// them as references would let the audit feed on its own output (and hide orphans).
const SKIP_DIRS = new Set(["node_modules", ".git", "tmp", "_backups", ".cert-coach", "legacy", "steward", "runs"]);
const EXT = /\.(mjs|js|cjs|ts|py|ps1)$/;
// Anything text-ish can *reference* a script (package.json scripts, README, logs),
// so the reference corpus is wider than the index itself.
const REF_EXT = /\.(mjs|js|cjs|ts|py|ps1|json|md|yml|yaml|html|css)$/;
const VENDOR = /vendor[\\/]|\.min\.js$/;

export function walk(dir, out = [], ext = EXT) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".") && entry.name !== ".pi") continue;
      walk(path.join(dir, entry.name), out, ext);
    } else if (ext.test(entry.name) && !VENDOR.test(path.join(dir, entry.name))) {
      if (entry.name.endsWith(".d.ts")) continue;
      const rel = path.relative(ROOT, path.join(dir, entry.name)).replace(/\\/g, "/");
      if (!rel.startsWith("node_modules/")) out.push(rel);
    }
  }
  return out;
}

/** First meaningful sentence of the file header, or "" when there is none. */
export function purposeOf(source) {
  const head = source.split("\n").slice(0, 25);
  const candidates = [];
  for (const line of head) {
    const m = line.match(/^\s*(?:\*|\/\/|#)\s*(.+?)\s*$/);
    if (!m) continue;
    const text = m[1].replace(/^[-–—\s]+/, "").trim();
    if (text.length < 20) continue;
    if (/^(eslint|@ts-|prettier)/i.test(text)) continue;
    if (/\.(mjs|js|cjs|py|ts|ps1)\b/.test(text) && text.length < 70) continue;
    candidates.push(text);
    if (candidates.length === 2) break;
  }
  if (!candidates.length) return "";
  // Header sentences often wrap; join a second line when the first is incomplete.
  let out = candidates[0];
  if (candidates[1] && !/[.!?]$/.test(out)) out = `${out} ${candidates[1]}`;
  return out.replace(/[.]$/, "");
}

export function execClassOf(rel, source) {
  if (rel.startsWith("web/public/") || rel.startsWith("export/coach/")) return "ui";
  if (rel.startsWith(".pi/extensions/")) return "agent-tool";
  if (/spawn\(|RpcProcess|chat\.mjs|provider-key|rpc\.mjs/.test(source)) return "llm-backed";
  return "deterministic";
}

/** Is this file mentioned anywhere else in the repo? */
export function referencedBy(rel, allSources) {
  const base = path.basename(rel);
  const hits = new Set();
  for (const [other, src] of Object.entries(allSources)) {
    if (other === rel) continue;
    if (src.includes(base) || src.includes(rel)) hits.add(other);
  }
  return [...hits];
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("scripts_index.mjs")) {
  const files = walk(ROOT).sort();
  const sources = {};
  for (const rel of files) sources[rel] = fs.readFileSync(path.join(ROOT, rel), "utf8");
  // Wider corpus for "is anything referencing this?" so package.json/docs count.
  const corpus = {};
  const outRel = path.relative(ROOT, OUT).replace(/\\/g, "/");
  for (const rel of walk(ROOT, [], REF_EXT)) {
    // The generated index lists every file, so counting it would make every file
    // look referenced (and flip its own output on every regeneration).
    if (rel === outRel) continue;
    try { corpus[rel] = fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { /* binary-ish */ }
  }

  const rows = files.map((rel) => {
    const src = sources[rel];
    const refs = referencedBy(rel, corpus);
    return {
      rel,
      cls: execClassOf(rel, src),
      purpose: purposeOf(src),
      lines: src.split("\n").length,
      refs,
    };
  });

  const order = ["deterministic", "llm-backed", "agent-tool", "ui"];
  const label = {
    deterministic: "Deterministic — readable logic, reproducible output",
    "llm-backed": "LLM-backed — can reach a model, output not reproducible",
    "agent-tool": "Agent tools — pi extensions the agent calls",
    ui: "UI — browser code",
  };

  const md = [];
  md.push("# Script & tool index", "");
  md.push("Generated by `node engine/scripts/scripts_index.mjs` — do not edit by hand.");
  md.push("`refs` is how many other files mention this one; `0` means a possible orphan.", "");
  for (const cls of order) {
    const group = rows.filter((r) => r.cls === cls);
    if (!group.length) continue;
    md.push(`## ${label[cls]}`, "");
    md.push("| File | Lines | Purpose | Refs |", "|---|---:|---|---:|");
    for (const r of group) {
      const purpose = r.purpose || "**missing purpose line**";
      md.push(`| \`${r.rel}\` | ${r.lines} | ${purpose.replace(/\|/g, "\\|")} | ${r.refs.length} |`);
    }
    md.push("");
  }
  const missing = rows.filter((r) => !r.purpose);
  const orphans = rows.filter((r) => r.refs.length === 0);
  md.push("## Summary", "");
  md.push(`- ${rows.length} files across ${new Set(rows.map((r) => r.cls)).size} execution classes`);
  md.push(`- ${missing.length} without a purpose line${missing.length ? `: ${missing.map((m) => "`" + m.rel + "`").join(", ")}` : ""}`);
  md.push(`- ${orphans.length} with no inbound reference${orphans.length ? `: ${orphans.map((m) => "`" + m.rel + "`").join(", ")}` : ""}`);
  md.push("");

  const text = md.join("\n");
  if (check) {
    const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    if (current !== text) {
      console.error(`docs/SCRIPTS.md is stale (${rows.length} files scanned). Run: node engine/scripts/scripts_index.mjs`);
      process.exit(1);
    }
    console.log(`docs/SCRIPTS.md is current (${rows.length} files).`);
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text, "utf8");
  console.log(`wrote docs/SCRIPTS.md — ${rows.length} files`);
  console.log(`  missing purpose line: ${missing.length}`);
  console.log(`  no inbound reference: ${orphans.length}`);
  for (const o of orphans) console.log(`    orphan? ${o.rel}`);
}
