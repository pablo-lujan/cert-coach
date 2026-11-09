#!/usr/bin/env node
/**
 * Committed Chrome E2E smoke (no Playwright dependency).
 * Requires Google Chrome and a Windows/Linux path; set CHROME_PATH if needed.
 *
 * Covers: token URL, question render, feedback, next, Path, and teaching chat
 * with the fake pi child.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeWorkspace } from "./fixtures.mjs";

const CHROME = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => fs.existsSync(p));
if (!CHROME) {
  console.error("Chrome not found. Set CHROME_PATH.");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { root } = makeWorkspace();
const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
const token = "e2etoken";
const server = spawn(process.execPath, ["web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0", "--no-open", "--no-teach-gate", "--token", token, "--pi", fake], {
  cwd: process.cwd(),
  stdio: ["ignore", "pipe", "pipe"],
});
let serverOut = "";
server.stdout.on("data", (d) => { serverOut += d.toString(); });
server.stderr.on("data", (d) => process.stderr.write("[server] " + d));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--remote-debugging-port=0", "--user-data-dir=" + path.join(root, "chrome"), "about:blank"], { stdio: ["ignore", "pipe", "pipe"] });
let chromeErr = "";
chrome.stderr.on("data", (d) => { chromeErr += d.toString(); });

let ws;
let seq = 0;
const pending = new Map();
const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  const msg = { id, method, params };
  if (sessionId) msg.sessionId = sessionId;
  ws.send(JSON.stringify(msg));
});

async function main() {
  for (let i = 0; i < 120 && !/http:\/\/127\.0\.0\.1:\d+\/\?token=/.test(serverOut); i++) await sleep(100);
  const url = serverOut.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9]+/)?.[0];
  if (!url) throw new Error("server URL missing");
  for (let i = 0; i < 120 && !/DevTools listening on (ws:\/\/[^\s]+)/.test(chromeErr); i++) await sleep(100);
  const wsUrl = chromeErr.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1];
  if (!wsUrl) throw new Error("Chrome DevTools endpoint missing");

  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
    }
  };

  const { targetId } = await call("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
  await call("Page.enable", {}, sessionId);
  await call("Runtime.enable", {}, sessionId);
  await call("Page.navigate", { url }, sessionId);
  await sleep(2500);

  const ev = async (expression) => {
    const r = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result?.value;
  };

  let text = await ev("document.body.innerText");
  if (!/Question/.test(text)) throw new Error("question did not render");
  if (/Because [ABC]\./.test(text)) throw new Error("answer leaked before submit");
  // Mermaid is lazy-loaded on the first diagram, so do not require it yet.

  await ev("[...document.querySelectorAll('.option')][0].click(); document.querySelector('[data-confidence=\"3\"]').click(); document.getElementById('submit').click();");
  await sleep(700);
  text = await ev("document.body.innerText");
  if (!/(correct|incorrect)/i.test(text)) throw new Error("feedback did not render");

  await ev("document.getElementById('next').click()");
  await sleep(500);
  if (!/Question/.test(await ev("document.body.innerText"))) throw new Error("next question missing");

  await ev("[...document.querySelectorAll('.side-nav button')].find(b=>b.dataset.tab==='path').click()");
  for (let i = 0; i < 20; i++) {
    await sleep(100);
    text = await ev("document.body.innerText");
    if (/target/i.test(text) && /PROBE|PLAN|PROGRESS/i.test(text)) break;
  }
  if (!/PROBE|PLAN|PROGRESS/i.test(text)) throw new Error("Path route missing");
  if (!/target/i.test(text)) throw new Error("Path target missing");

  await ev("[...document.querySelectorAll('.side-nav button')].find(b=>b.dataset.tab==='study').click()");
  await sleep(300);
  await ev("document.getElementById('chat-input').value='use a tool to teach me'; document.getElementById('chat-send').click();");
  await sleep(1200);
  text = await ev("document.body.innerText");
  if (!/theory says/i.test(text)) throw new Error("chat response missing");
  if (!/cert_theory/.test(text)) throw new Error("chat tool card missing");

  await ev("document.getElementById('chat-input').value='draw a mermaid diagram'; document.getElementById('chat-send').click();");
  await sleep(1200);
  if (!(await ev("Boolean(document.querySelector('.chat-msg.assistant svg'))"))) throw new Error("Mermaid SVG did not render");

  console.log("E2E OK: render, feedback, next, Path, chat/tool card, Mermaid");
}

try {
  await main();
} catch (e) {
  console.error("E2E FAIL:", e.message);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch { /* ignore */ }
  try { chrome.kill("SIGKILL"); } catch { /* ignore */ }
  try { server.kill("SIGTERM"); } catch { /* ignore */ }
  await sleep(800);
  process.exit(process.exitCode || 0);
}
