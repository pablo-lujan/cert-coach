/**
 * Shared cert_run runner. No pi dependency; the extension and package smoke use
 * the same code path.
 */
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
export const CERT_SCRIPTS = [
  "ingest",
  "validate",
  "build_theory",
  "verify_queue",
  "apply_verification",
  "build_gap_queue",
  "build_bundle",
];

export async function runCertScript({ root, packageRoot, script, cert = "", args = [] }) {
  if (!CERT_SCRIPTS.includes(script)) {
    return { ok: false, code: 2, stdout: "", stderr: `Unknown cert_run script: ${script}`, command: "" };
  }
  const scriptPath = [
    path.join(root, "engine/scripts", `${script}.mjs`),
    path.join(packageRoot, "engine/scripts", `${script}.mjs`),
  ].find((p) => fs.existsSync(p));
  if (!scriptPath) {
    return { ok: false, code: 2, stdout: "", stderr: `Missing scripts/${script}.mjs (workspace or package root).`, command: "" };
  }
  const argv = [scriptPath];
  const code = String(cert || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (script !== "build_bundle") {
    if (!code) return { ok: false, code: 2, stdout: "", stderr: `cert is required for ${script}.`, command: "" };
    argv.push(code);
  }
  argv.push(...(Array.isArray(args) ? args.map(String) : []));
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, argv, {
      cwd: root,
      timeout: 180_000,
      maxBuffer: 20 * 1024 * 1024,
      env: process.env,
    });
    return { ok: true, code: 0, stdout, stderr, command: `node ${argv.slice(1).join(" ")}` };
  } catch (e) {
    return { ok: false, code: e?.code ?? null, stdout: e?.stdout || "", stderr: e?.stderr || e?.message || "", command: `node ${argv.slice(1).join(" ")}` };
  }
}
