#!/usr/bin/env node
/**
 * Package smoke: pack, install, and exercise every script that cert_run wraps.
 * This intentionally runs installed scripts directly so it stays independent of
 * model/provider auth. cert_run is a thin path-resolver + execFile around these.
 */
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { makeWorkspace } from "./fixtures.mjs";

const repo = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cert-package-"));
const install = path.join(tmp, "install");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

try {
  const npmOpts = { cwd: repo, stdio: "ignore", shell: process.platform === "win32" };
  execFileSync(npm, ["pack", "--pack-destination", tmp], npmOpts);
  const tgz = fs.readdirSync(tmp).find((f) => f.endsWith(".tgz"));
  if (!tgz) throw new Error("npm pack produced no tarball");
  fs.mkdirSync(install, { recursive: true });
  execFileSync(npm, ["init", "-y"], { ...npmOpts, cwd: install });
  execFileSync(npm, ["install", "--ignore-scripts", "--no-audit", "--no-fund", path.join(tmp, tgz)], { ...npmOpts, cwd: install });

  const pkg = path.join(install, "node_modules", "cert-coach-web");
  for (const required of [
    "AGENTS.md",
    "EERO_PORT.md",
    ".pi/extensions/quiz.ts",
    ".pi/extensions/visual-tools/tools/mermaid_tools.ts",
    ".pi/skills/teach/SKILL.md",
    "web/server/main.mjs",
    ".pi/extensions/cert-coach.ts",
    "engine/scripts/build_bundle.mjs",
  ]) {
    if (!fs.existsSync(path.join(pkg, required))) throw new Error(`missing packaged file: ${required}`);
  }

  const allowed = ["ingest", "validate", "build_theory", "verify_queue", "apply_verification", "build_gap_queue", "build_bundle"];
  for (const script of allowed) {
    if (!fs.existsSync(path.join(pkg, "engine/scripts", `${script}.mjs`))) throw new Error(`missing cert_run script: ${script}`);
  }

  const { root } = makeWorkspace();
  const ingestRoot = makeWorkspace().root;

  const { runCertScript } = await import(pathToFileURL(path.join(pkg, "engine", "run-script.mjs")).href);
  const run = async (script, args = [], cwd = root, cert = "") => {
    const r = await runCertScript({ root: cwd, packageRoot: pkg, script, cert, args });
    if (!r.ok) {
      console.error(`FAILED ${script}:`);
      console.error(r.stdout || "");
      console.error(r.stderr || "");
      throw new Error(`cert_run runner failed: ${script}`);
    }
    return r;
  };

  // Baseline fixtures are already verified; exercise the read-only/report scripts there.
  await run("validate", [], root, "DP600");
  await run("build_theory", [], root, "DP600");
  await run("verify_queue", [], root, "DP600");
  await run("build_gap_queue", [], root, "DP600");
  fs.writeFileSync(path.join(root, "empty-batch.json"), "[]");
  await run("apply_verification", [path.join(root, "empty-batch.json")], root, "DP600");

  // Ingest gets its own workspace so it cannot disturb the baseline.
  const ingestCert = path.join(ingestRoot, "DP600");
  const bank = JSON.parse(fs.readFileSync(path.join(ingestCert, "bank.json"), "utf8"));
  fs.mkdirSync(path.join(ingestCert, "raw"), { recursive: true });
  const raw = bank.map((q) => ({
    md5: q.md5 || q.id.replace(/^q_/, ""),
    question: q.stem,
    options: q.options,
    correct: (q.answer || []).join(","),
    explanation: q.explanation || "smoke",
  }));
  fs.writeFileSync(path.join(ingestCert, "raw", "smoke.json"), JSON.stringify(raw));
  await run("ingest", [], ingestRoot, "DP600");

  // build_bundle must resolve AGENTS/EERO/.pi from the installed package.
  const bundle = path.join(root, "bundle-smoke.md");
  await run("build_bundle", [bundle], pkg, "");
  if (!fs.existsSync(bundle) || fs.statSync(bundle).size < 1000) throw new Error("installed build_bundle failed");

  console.log(`PACKAGE OK: installed tarball and exercised ${allowed.length} scripts`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
