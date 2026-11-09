#!/usr/bin/env node
/**
 * Reset one cert's study progress so experiments start from a clean slate.
 *
 * Why this exists: readiness is computed from progress.json, so a cert that was
 * clicked through while testing the UI carries contaminated attempts forever
 * (there was no way to undo it short of hand-editing state, which the project
 * forbids). A simulator or a real learner needs a control group that starts at
 * zero attempts.
 *
 * Safety, in order:
 *   - dry run by default; --apply is required to write
 *   - refuses while a web console holds .cert-coach/web.lock (the server owns state)
 *   - snapshots progress.json into _backups/ before writing anything
 *   - never touches bank.json, overrides.json or the verification ledger
 *   - appends an audit line to study_log.md
 *
 * Usage:
 *   node engine/scripts/reset_progress.mjs DP600            # show what would change
 *   node engine/scripts/reset_progress.mjs DP600 --apply
 *   node engine/scripts/reset_progress.mjs DP600 --apply --why "clearing UI-test clicks"
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resetProgress, backupProgress, progressSummary } from "../../engine/core/cert-core.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");

const args = process.argv.slice(2);
const cert = (args.find((a) => !a.startsWith("--")) || "").toUpperCase();
const apply = args.includes("--apply");
const whyAt = args.indexOf("--why");
const why = whyAt >= 0 ? String(args[whyAt + 1] || "").trim() : "";

function fail(message) {
  console.error(`reset_progress: ${message}`);
  process.exit(1);
}

if (!cert) fail("pass a cert code, e.g. node engine/scripts/reset_progress.mjs DP600 [--apply]");

const dir = path.join(ROOT, cert);
if (!fs.existsSync(path.join(dir, "cert_meta.json"))) fail(`no workspace at ${cert}/ (missing cert_meta.json)`);
if (!fs.existsSync(path.join(dir, "progress.json"))) fail(`${cert}/progress.json is missing — nothing to reset`);

const lock = path.join(ROOT, ".cert-coach", "web.lock");
let lockCert = "";
if (fs.existsSync(lock)) {
  let owner = "";
  try {
    const l = JSON.parse(fs.readFileSync(lock, "utf8"));
    lockCert = String(l.cert || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    owner = `pid ${l.pid} (${l.cert}, started ${l.startedAt})`;
  } catch { /* unreadable lock */ }
  // Only the workspace the server actually owns is unsafe to reset.
  if (lockCert && lockCert === cert.replace(/[^A-Z0-9]/g, "")) {
    fail(`a web console is serving ${cert} and owns its state — ${owner || lock}. Close it first (or delete a stale lock if that process is gone).`);
  }
  if (lockCert) console.warn(`note: a web console is live on ${lockCert ?? "another cert"}; resetting ${cert} is safe.`);
}

const progressPath = path.join(dir, "progress.json");
const progress = JSON.parse(fs.readFileSync(progressPath, "utf8"));
const before = progressSummary(progress);

if (before.attempts === 0) {
  console.log(`${cert}: already clean — 0 attempts across ${before.items} items. Nothing to do.`);
  process.exit(0);
}

console.log(`${cert}: ${before.items} items, ${before.attempted} attempted, ${before.attempts} attempts`);
console.log(`  readiness ${before.readiness ?? "-"} · coverage ${before.coverage ?? "-"}`);
if (before.byDomain.length) {
  console.log("  per domain (seen/total, accuracy):");
  for (const d of before.byDomain) {
    console.log(`    ${d.id.padEnd(20)} ${String(d.seen + "/" + d.total).padStart(9)}  ${d.accuracy === null ? "-" : Math.round(d.accuracy * 100) + "%"}`);
  }
}

if (!apply) {
  console.log("\nDRY RUN — nothing written. Re-run with --apply to reset (a backup is taken first).");
  process.exit(0);
}

const backup = backupProgress(dir);
console.log(`\nbackup: ${path.relative(ROOT, backup)}`);

resetProgress(dir, progress);
const after = progressSummary(JSON.parse(fs.readFileSync(progressPath, "utf8")));
console.log(`${cert}: reset → ${after.attempts} attempts, readiness ${after.readiness ?? "-"}, coverage ${after.coverage ?? "-"}`);

const stamp = new Date().toISOString();
const note = `${stamp} · progress reset (${before.attempted} items / ${before.attempts} attempts cleared)${why ? ` — ${why}` : ""} · backup ${path.basename(backup)}`;
fs.appendFileSync(path.join(dir, "study_log.md"), `\n- ${note}\n`, "utf8");
console.log(`logged to ${cert}/study_log.md`);
