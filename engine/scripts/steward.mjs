#!/usr/bin/env node
/**
 * steward.mjs — Tier 1 checks: the ratchet that keeps this repo legible.
 *
 * Why: the repo is written by agents, so "it still works" is not the same as "a
 * human can still read it". T1 turns as much of that as possible into rules with
 * numbers, so the judgement part stays small and reviewable. See docs/STEWARD.md.
 *
 * The steward has NO external oracle, so it does not judge quality. It may only:
 *   1. detect regressions against a frozen baseline (this tool),
 *   2. state the worst unaddressed issue every run (mandatory negative),
 *   3. propose borrowed practices (not implemented yet; see the spec).
 *
 * Modes:
 *   node engine/scripts/steward.mjs --fast     # index + paths + secrets (used by npm test)
 *   node engine/scripts/steward.mjs            # full T1 (npm run steward)
 *   node engine/scripts/steward.mjs --seed     # freeze today's state as the baseline
 *   node engine/scripts/steward.mjs --selftest # prove the detectors fire on known-bad input
 *   node engine/scripts/steward.mjs --json
 *
 * Exit 1 only on a regression (or a failed selftest). Notes never fail the build.
 * It makes no model calls.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { walk, purposeOf, referencedBy } from "./scripts_index.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DIR = path.join(ROOT, "steward");
const BASELINE = path.join(DIR, "baseline.json");
const LEDGER = path.join(DIR, "ledger.jsonl");
const MAX_OPEN_ACCEPTED = 5;

const argv = process.argv.slice(2);
const has = (name) => argv.includes(`--${name}`);
const fast = has("fast");
const seed = has("seed");
const selftest = has("selftest");
const json = has("json");

// Machine-path hints as plain substrings: regex escaping here cost correctness
// twice, and a substring test cannot be misread.
// Assembled so this file does not contain the patterns it searches for.
const SLASH = String.fromCharCode(47);
const MACHINE_HINTS = ["C:" + String.fromCharCode(92) + "Users", SLASH + "Users" + SLASH, SLASH + "home" + SLASH, SLASH + "mnt" + SLASH];
const REF_EXT = /\.(mjs|js|cjs|ts|py|ps1|json|md|yml|yaml|html|css)$/;
const CODE_EXT = /\.(mjs|js|cjs|ts|py|ps1)$/;

// ── checks ───────────────────────────────────────────────────────────────────
// Each returns findings: {id, file, message, severity, excess?}
const CHECKS = {
  /** docs/SCRIPTS.md must match the code (a lying map is worse than none). */
  index() {
    try {
      execFileSync(process.execPath, [path.join(HERE, "scripts_index.mjs"), "--check"], { cwd: ROOT, stdio: "pipe" });
      return [];
    } catch {
      return [{ id: "index", file: "docs/SCRIPTS.md", message: "stale: run node engine/scripts/scripts_index.mjs", severity: "regression" }];
    }
  },

  /** Shipped executable code must not hardcode a machine path. */
  paths(files) {
    const out = [];
    for (const [rel, src] of Object.entries(files)) {
      if (!/^(engine|web|\.pi\/extensions)\//.test(rel)) continue;
      if (MACHINE_HINTS.some((h) => src.includes(h))) {
        out.push({ id: "paths", file: rel, message: "hardcoded machine path in shipped code", severity: "regression" });
      }
    }
    return out;
  },

  /** Nothing key-shaped may sit outside the config script. */
  secrets(files) {
    const out = [];
    const real = /(sk-or-v1-|sk-ant-|sk-proj-)[A-Za-z0-9_-]{20,}/;
    for (const [rel, src] of Object.entries(files)) {
      if (rel === "engine/scripts/configure-openrouter.mjs") continue;
      if (real.test(src)) out.push({ id: "secrets", file: rel, message: "key-shaped string committed", severity: "regression" });
    }
    return out;
  },

  /**
   * Documentation must match the data and the tree.
   *  · a generated STATUS block that disagrees with bank/dag is a **regression**:
   *    a lying count is worse than a stale tree, and prose drifts silently;
   *  · a path named in a doc that no longer exists is a **note** (README rot).
   */
  "docs-drift"() {
    const out = [];
    try {
      execFileSync(process.execPath, [path.join(HERE, "audit_material.mjs"), "--check-status"], { cwd: ROOT, stdio: "pipe" });
    } catch {
      out.push({
        id: "docs-drift",
        file: "AGENTS.md",
        message: "generated STATUS block is stale (run: node engine/scripts/audit_material.mjs --write-status)",
        severity: "regression",
      });
    }
    const docs = ["README.md", "HANDOFF.md", "AGENTS.md"];
    for (const dir of ["docs", ".pi/skills"]) {
      const abs = path.join(ROOT, dir);
      if (!fs.existsSync(abs)) continue;
      for (const name of fs.readdirSync(abs, { withFileTypes: true })) {
        const rel = name.isDirectory() ? `${dir}/${name.name}/SKILL.md` : name.name.endsWith(".md") ? `${dir}/${name.name}` : null;
        if (rel && fs.existsSync(path.join(ROOT, rel))) docs.push(rel);
      }
    }
    // Only paths that promise a real file: no wildcards, no placeholders.
    const PATH_RE = /`((?:engine|web|tests|docs|sim|steward|\.pi)\/[^`\s)]+?\.(?:mjs|js|ts|md|json|ps1|py|html|css))`/g;
    for (const rel of new Set(docs)) {
      const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
      for (const m of src.matchAll(PATH_RE)) {
        const p = m[1];
        if (/[*…<>{}]/.test(p) || fs.existsSync(path.join(ROOT, p))) continue;
        out.push({ id: "docs-drift", file: rel, message: `names a path that does not exist: ${p}`, severity: "note" });
      }
    }
    return out;
  },

  /** Every non-test script states its purpose in the header. */
  purpose(files) {
    const out = [];
    for (const [rel, src] of Object.entries(files)) {
      if (rel.startsWith("tests/") || !CODE_EXT.test(rel)) continue;
      if (rel.endsWith(".d.ts")) continue;
      if (!purposeOf(src)) out.push({ id: "purpose", file: rel, message: "no purpose sentence in the first 25 lines", severity: "note", excess: 1 });
    }
    return out;
  },

  /** File length: legibility scales with size. */
  size(files) {
    const out = [];
    for (const [rel, src] of Object.entries(files)) {
      if (rel.startsWith("tests/") || rel.includes("/vendor/") || !CODE_EXT.test(rel)) continue;
      const lines = src.split("\n").length;
      if (lines > 400) out.push({ id: "size", file: rel, message: `${lines} lines (>400)`, severity: "regression", excess: lines - 400 });
      else if (lines > 250) out.push({ id: "size", file: rel, message: `${lines} lines (>250)`, severity: "note", excess: lines - 250 });
    }
    return out;
  },

  /** Longest function body: a 60-line function is a wall, not a unit. */
  "fn-size"(files) {
    const out = [];
    for (const [rel, src] of Object.entries(files)) {
      if (rel.startsWith("tests/") || !CODE_EXT.test(rel)) continue;
      const lines = src.split("\n");
      let start = -1;
      let depth = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (start === -1 && /^\s*(export\s+)?(async\s+)?function\s+\w+\s*\(/.test(line)) { start = i; depth = 0; }
        else if (/^\s*(export\s+)?const\s+\w+\s*=\s*(async\s*)?\([^)]*\)\s*=>\s*\{/.test(line)) { start = i; depth = 0; }
        if (start !== -1) {
          depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
          if (depth <= 0 && i > start) {
            const len = i - start + 1;
            if (len > 60) out.push({ id: "fn-size", file: rel, message: `${len}-line function at line ${start + 1}`, severity: "regression", excess: len - 60 });
            else if (len > 40) out.push({ id: "fn-size", file: rel, message: `${len}-line function at line ${start + 1}`, severity: "note", excess: len - 40 });
            start = -1;
          }
        }
      }
    }
    return out;
  },

  /** A file nothing refers to is dead weight on the reading path. */
  orphan(files, corpus) {
    const out = [];
    for (const rel of Object.keys(files)) {
      if (rel.startsWith("tests/") || rel.startsWith(".pi/skills/")) continue;
      if (!referencedBy(rel, corpus).length) out.push({ id: "orphan", file: rel, message: "no inbound reference", severity: "regression" });
    }
    return out;
  },

  /** The deterministic engine must never spawn a model. */
  spawn(files) {
    const out = [];
    for (const [rel, src] of Object.entries(files)) {
      if (!rel.startsWith("engine/") || rel.startsWith("engine/extractor")) continue;
      if (/\bspawn\(|RpcProcess|provider-key/.test(src)) {
        out.push({ id: "spawn", file: rel, message: "engine code spawns or configures a model process", severity: "regression" });
      }
    }
    return out;
  },
};

function runChecks({ onlyFast = false } = {}) {
  const scriptFiles = Object.fromEntries(walk(ROOT).map((rel) => [rel, fs.readFileSync(path.join(ROOT, rel), "utf8")]));
  const corpus = {};
  for (const rel of walk(ROOT, [], REF_EXT)) {
    try { corpus[rel] = fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { /* unreadable */ }
  }
  const order = onlyFast
    ? ["index", "paths", "secrets", "docs-drift"]
    : ["index", "paths", "secrets", "docs-drift", "purpose", "size", "fn-size", "orphan", "spawn"];
  const findings = [];
  const executed = [];
  for (const id of order) {
    executed.push(id);
    try {
      findings.push(...CHECKS[id](scriptFiles, corpus));
    } catch (e) {
      findings.push({ id, file: "-", message: `check crashed: ${e.message}`, severity: "regression" });
    }
  }
  return { findings, executed };
}

// ── selftest: prove the detectors fire on known-bad input ────────────────────
function runSelftest() {
  const bad = {
    "engine/scripts/bad_nopurpose.mjs": `import x from "y";\n${"const a = 1;\n".repeat(500)}`,
    // Assembled at runtime so this file does not itself contain a machine path.
    "engine/scripts/bad_paths.mjs": "// Purpose: a script that hardcodes a home directory path for no reason.\nconst p = \"" +
      "C:" + String.fromCharCode(92) + "Users" + String.fromCharCode(92) + "someone\";\n",
    // Assembled at runtime for the same reason (the secrets check scans this file).
    "engine/scripts/bad_secret.mjs": "// Purpose: a script that commits a provider key value here.\nconst k = \"" +
      String("sk-" + "or-v1-" + "abcdefghijklmnopqrstuvwxyz012345") + "\";\n",
  };
  const cases = [
    ["purpose", () => CHECKS.purpose(bad).some((f) => f.file === "engine/scripts/bad_nopurpose.mjs")],
    ["size", () => CHECKS.size(bad).some((f) => f.file === "engine/scripts/bad_nopurpose.mjs" && f.id === "size")],
    ["paths", () => CHECKS.paths(bad).some((f) => f.file === "engine/scripts/bad_paths.mjs")],
    ["secrets", () => CHECKS.secrets(bad).some((f) => f.file === "engine/scripts/bad_secret.mjs")],
    ["spawn", () => CHECKS.spawn({ "engine/x.mjs": "spawn('node', [])" }).length === 1],
  ];
  const results = cases.map(([id, fn]) => ({ id, fired: (() => { try { return fn(); } catch { return false; } })() }));
  const missed = results.filter((r) => !r.fired);
  for (const r of results) console.log(`  ${r.fired ? "OK  " : "MISS"}  canary ${r.id}`);
  if (missed.length) {
    console.error(`\nSELFTEST FAILED — ${missed.length} detector(s) did not fire. A clean run from this tool is invalid.`);
    process.exit(1);
  }
  console.log("\nSELFTEST OK — every detector fires on a planted defect.");
}

if (selftest) {
  runSelftest();
  process.exit(0);
}

// ── baseline / ledger ────────────────────────────────────────────────────────
const key = (f) => `${f.id}:${f.file}`;

function readBaseline() {
  if (!fs.existsSync(BASELINE)) return null;
  try { return JSON.parse(fs.readFileSync(BASELINE, "utf8")); } catch { return null; }
}

function dispositions() {
  if (!fs.existsSync(LEDGER)) return {};
  const last = {};
  for (const line of fs.readFileSync(LEDGER, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      last[row.key] = row.disposition;
    } catch { /* skip malformed */ }
  }
  return last;
}

const { findings, executed } = runChecks({ onlyFast: fast });

if (seed) {
  const counts = {};
  for (const f of findings) counts[key(f)] = (counts[key(f)] || 0) + 1;
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(BASELINE, JSON.stringify({ seeded_at: new Date().toISOString(), checks: executed, counts }, null, 2) + "\n");
  console.log(`baseline seeded: ${findings.length} findings across ${Object.keys(counts).length} keys (${executed.join(", ")})`);
  process.exit(0);
}

const baseline = readBaseline();
if (!baseline) {
  console.error("steward: no baseline. Run `node engine/scripts/steward.mjs --seed` once to freeze today's state.");
  process.exit(1);
}

const known = baseline.counts || {};
const seen = {};
const regressions = [];
const notes = [];
for (const f of findings) {
  const k = key(f);
  seen[k] = (seen[k] || 0) + 1;
  const before = known[k] || 0;
  const worse = seen[k] > before;
  if (f.severity === "regression" && worse) regressions.push({ ...f, was: before });
  else if (f.severity === "note" && worse) notes.push({ ...f, was: before });
}

// Mandatory negative: always name the worst unaddressed item, regression or not.
const disp = dispositions();
const open = findings.filter((f) => disp[key(f)] !== "wontfix" && disp[key(f)] !== "fixed");
const worst = [...open].sort((a, b) => (b.excess || 0) - (a.excess || 0))[0] || null;

const acceptedOpen = Object.entries(disp).filter(([, d]) => d === "accepted").length;
const atTriage = acceptedOpen >= MAX_OPEN_ACCEPTED;

if (json) {
  console.log(JSON.stringify({ mode: fast ? "fast" : "full", executed, regressions, notes, worst, triageBlocked: atTriage, acceptedOpen }, null, 2));
  process.exit(regressions.length ? 1 : 0);
}

console.log(`steward T1 (${fast ? "fast" : "full"}) — checks: ${executed.join(", ")}`);
console.log(`  ${findings.length} findings, baseline ${Object.values(known).reduce((a, b) => a + b, 0)}`);

if (regressions.length) {
  console.log(`\nREGRESSIONS (${regressions.length}) — these block:`);
  for (const r of regressions) console.log(`  ✗ [${r.id}] ${r.file} — ${r.message}${r.was ? ` (was ${r.was})` : " (new)"}`);
} else {
  console.log("\nNo regressions against the baseline.");
}

if (notes.length) {
  console.log(`\nWorsened notes (${notes.length}, non-blocking):`);
  for (const n of notes) console.log(`  · [${n.id}] ${n.file} — ${n.message}`);
}

console.log("\nWorst unaddressed:");
console.log(worst ? `  ${worst.file} — [${worst.id}] ${worst.message}` : "  nothing open (all findings are wontfix/fixed)");

if (atTriage) {
  console.log(`\nTRIAGE REQUIRED — ${acceptedOpen} accepted items open (cap ${MAX_OPEN_ACCEPTED}).`);
  console.log("  Resolve or mark `wontfix` one before new findings will be accepted:");
  for (const [k, d] of Object.entries(disp)) if (d === "accepted") console.log(`    - ${k}`);
}

console.log(`\nNot checked: ${["exec-class", "t2-rubric", "t3-architecture"].join(", ")} (see docs/STEWARD.md)`);
process.exit(regressions.length ? 1 : 0);
