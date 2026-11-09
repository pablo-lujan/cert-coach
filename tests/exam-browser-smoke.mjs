// Manual browser smoke for the simulated-exam tab (needs a headless Chromium).
// Boots the real PL300 workspace and drives the exam UI end to end.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import path from "node:path";

const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
const server = spawn(process.execPath, [
  "web/server/main.mjs", "--cert", "PL300", "--workspace", process.cwd(), "--port", "0",
  "--no-open", "--no-teach-gate", "--token", "examtoken", "--pi", fake,
], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
let out = "";
server.stdout.on("data", (d) => { out += d.toString(); });
server.stderr.on("data", (d) => { out += d.toString(); });
const deadline = Date.now() + 20000;
while (!/http:\/\/127\.0\.0\.1:\d+\/\?token=/.test(out) && Date.now() < deadline) {
  await new Promise((r) => setTimeout(r, 200));
}
const url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9]+/)?.[0];
if (!url) { console.error("server did not start:\n" + out); process.exit(1); }

const browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console.error: " + m.text()); });

try {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.click('.side-nav button[data-tab="exam"]');
  await page.waitForSelector("#exam-intro:not([hidden])", { timeout: 10000 });
  console.log("intro:", await page.locator("#exam-intro-meta").textContent());

  await page.click("#exam-begin");
  await page.waitForSelector("#exam-question:not([hidden])", { timeout: 10000 });
  console.log("q1:", await page.locator("#exam-qmeta").textContent());
  console.log("palette cells:", await page.locator(".exam-palette-cell").count(), "| options:", await page.locator("#exam-options .option").count());

  await page.locator("#exam-options .option").first().click();
  await page.click("#exam-next");
  await page.waitForTimeout(400);
  console.log("after next:", await page.locator("#exam-qmeta").textContent());

  await page.click("#exam-flag");
  await page.waitForTimeout(300);
  console.log("flag:", await page.locator("#exam-flag").textContent());

  await page.locator('.exam-palette-cell[data-index="0"]').click();
  await page.waitForTimeout(400);
  console.log("after palette jump:", await page.locator("#exam-qmeta").textContent());

  await page.click("#exam-review-btn");
  await page.waitForSelector("#exam-review:not([hidden])", { timeout: 10000 });
  console.log("review:", await page.locator("#exam-review-meta").textContent());

  await page.click("#exam-finish");
  await page.waitForSelector("#exam-results:not([hidden])", { timeout: 10000 });
  console.log("results:", await page.locator("#exam-results-title").textContent());
  console.log("domain bars:", await page.locator("#exam-results-body .domain-row").count());
} finally {
  console.log("JS ERRORS:", errors.length ? JSON.stringify(errors, null, 2) : "none");
  await browser.close();
  server.kill("SIGTERM");
}
