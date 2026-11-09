#!/usr/bin/env node
/**
 * fresh-install-smoke.mjs — prove the colleague story end to end.
 *
 * A README sentence describing "no API key needed" is a claim. This script is the
 * proof: it packs the package, installs it into an empty directory, points the
 * agent dir at an empty folder so no key can be found, boots the INSTALLED server
 * against a copied cert workspace, and drives the key-free study loop over HTTP.
 *
 * What it asserts:
 *   - the tarball installs and the server boots with no key anywhere
 *   - /api/bootstrap reports chat disabled WITH an actionable reason
 *   - practice starts, a question renders, an answer is graded (all key-free)
 *   - theory and status respond
 *   - the public bind is 127.0.0.1 only
 *
 * Run: node tests/fresh-install-smoke.mjs
 * It makes no model calls and never touches a real cert workspace.
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const repo = process.cwd();
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const npmOpts = { cwd: repo, stdio: "ignore", shell: process.platform === "win32" };
const CERT = "SAPC03";
const steps = [];
let child = null;
const ok = (label, detail = "") => steps.push(`  OK   ${label}${detail ? ` — ${detail}` : ""}`);
const fail = (label, detail = "") => {
  steps.push(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
  console.error(steps.join("\n"));
  try { child?.kill(); } catch { /* already gone */ }
  process.exit(1);
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "colleague-"));
const install = path.join(tmp, "app");
const workspace = path.join(tmp, "workspace");
const emptyAgentDir = path.join(tmp, "no-key-here");

try {
  // 1. pack + install, exactly as a colleague would
  execFileSync(npm, ["pack", "--pack-destination", tmp], npmOpts);
  const tgz = fs.readdirSync(tmp).find((f) => f.endsWith(".tgz"));
  if (!tgz) fail("npm pack", "no tarball produced");
  fs.mkdirSync(install, { recursive: true });
  execFileSync(npm, ["init", "-y"], { ...npmOpts, cwd: install });
  execFileSync(npm, ["install", "--ignore-scripts", "--no-audit", "--no-fund", path.join(tmp, tgz)], { ...npmOpts, cwd: install });
  ok("tarball installs into an empty directory", tgz);

  // 2. a workspace with no progress, like a fresh handoff
  fs.mkdirSync(path.join(workspace, CERT), { recursive: true });
  for (const f of ["cert_meta.json", "dag.json", "bank.json", "theory.md"]) {
    fs.copyFileSync(path.join(repo, CERT, f), path.join(workspace, CERT, f));
  }
  fs.mkdirSync(emptyAgentDir, { recursive: true });
  ok("workspace copied (no progress.json)", `${CERT}: cert_meta, dag, bank, theory`);

  // 3. boot the installed server with no key reachable and no browser popup
  const server = path.join(install, "node_modules", "cert-coach-web", "web", "server", "main.mjs");
  if (!fs.existsSync(server)) fail("installed server entry", server);
  child = spawn(process.execPath, [server, "--cert", CERT, "--workspace", workspace, "--port", "0", "--no-open"], {
    cwd: workspace,
    env: {
      ...process.env,
      // the whole point: no key anywhere, and a home the detector inspects
      PI_CODING_AGENT_DIR: emptyAgentDir,
      OPENROUTER_API_KEY: "",
      ANTHROPIC_API_KEY: "",
      OPENAI_API_KEY: "",
      CERT_COACH_NO_OPEN: "1",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let out = "";
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server did not print a URL.\n${out}`)), 20_000);
    child.stdout.on("data", (chunk) => {
      out += chunk.toString();
      const m = out.match(/(http:\/\/127\.0\.0\.1:\d+\/\?token=[\w-]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    child.stderr.on("data", (chunk) => { out += chunk.toString(); });
    child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`server exited (code=${code}).\n${out}`)); });
  });
  ok("server boots with no API key", url.replace(/\?token=.*/, "?token=…"));

  const auth = url.match(/token=([\w-]+)/)[1];
  const base = url.replace(/\/\?token=.*/, "");
  const get = async (p) => {
    const res = await fetch(base + p, { headers: { authorization: `Bearer ${auth}` } });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  const post = async (p, body) => {
    const res = await fetch(base + p, {
      method: "POST",
      headers: { authorization: `Bearer ${auth}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };

  // 4. the key-free loop
  const boot = await get("/api/bootstrap");
  if (boot.status !== 200) fail("GET /api/bootstrap", `status ${boot.status}`);
  if (boot.body.chat?.enabled !== false) fail("chat should be disabled without a key", JSON.stringify(boot.body.chat));
  const reason = boot.body.chat?.status?.error || "";
  if (!/no model API key/i.test(reason)) fail("chat reason must name the missing key", reason);
  if (!/works without one/i.test(reason)) fail("chat reason must say study still works", reason);
  ok("bootstrap: chat off, reason is actionable");

  const start = await post("/api/start", { mode: "practice" });
  if (start.status >= 400) fail("POST /api/start", JSON.stringify(start.body).slice(0, 200));
  const question = start.body.state?.q;
  if (!question?.id || !question.options?.length) fail("a question should be served", JSON.stringify(start.body.state?.phase));
  ok("practice starts and serves a question", `${question.options.length} options`);

  const chosen = question.options[0].value;
  const answer = await post("/api/answer", {
    runId: start.body.state.runId, rev: start.body.state.rev, qid: question.id,
    selected: [chosen], confidence: 2, seconds: 3,
  });
  if (answer.status >= 400) fail("POST /api/answer", JSON.stringify(answer.body).slice(0, 200));
  const phase = answer.body.state?.phase;
  if (!["feedback", "teach"].includes(phase)) fail("grading should produce feedback", String(phase));
  ok("an answer is graded with no key", `phase ${phase}`);

  const status = await get("/api/status");
  if (status.status !== 200) fail("GET /api/status", `status ${status.status}`);
  const theory = await get("/api/theory");
  if (theory.status !== 200) fail("GET /api/theory", `status ${theory.status}`);
  ok("status + theory respond", `${(theory.body.nodes || []).length} nodes`);

  // 5. never exposed beyond loopback
  if (!url.startsWith("http://127.0.0.1:")) fail("server must bind loopback only", url);
  ok("bound to 127.0.0.1 only");

  child.kill();
  await new Promise((r) => { child.once("exit", r); setTimeout(r, 3000); });
  console.log("COLLEAGUE STORY OK — a keyless install studies end to end\n" + steps.join("\n"));
} catch (e) {
  try { console.error(steps.join("\n")); } catch { /* ignore */ }
  console.error(`\nFAILED: ${e.message}`);
  process.exit(1);
} finally {
  try { child?.kill(); } catch { /* already gone */ }
  await new Promise((r) => setTimeout(r, 300));
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* windows lock */ }
}
