// probe: does a de-automated visible Chrome pass nter.udemy.com's Cloudflare check?
import { chromium } from "playwright";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

const PROFILE = path.join(os.homedir(), ".cache", "cert-coach-udemy-probe");
fs.rmSync(PROFILE, { recursive: true, force: true });

const ctx = await chromium.launchPersistentContext(PROFILE, {
  channel: "chrome",
  headless: false,
  viewport: null,
  ignoreDefaultArgs: ["--enable-automation", "--no-startup-window", "--remote-debugging-pipe"],
  args: [
    "--start-maximized",
    "--disable-blink-features=AutomationControlled",
    "--disable-features=AutomationControlled",
    "--exclude-switches=enable-automation",
    "--no-first-run",
    "--no-default-browser-check",
  ],
  ignoreHTTPSErrors: false,
});

const page = ctx.pages()[0] || (await ctx.newPage());

// hide the remaining tell before any page script runs
await ctx.addInitScript(() => {
  Object.defineProperty(navigator, "webdriver", { get: () => undefined });
  Object.defineProperty(navigator, "languages", { get: () => ["en-US", "en"] });
  Object.defineProperty(navigator, "plugins", { get: () => [1, 2, 3, 4, 5] });
});

const URL = "https://nter.udemy.com/course/aws-solutions-architect-professional/";
await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 }).catch((e) => console.log("goto:", e.message));

for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(4000);
  const t = await page.title().catch(() => "?");
  const u = page.url();
  const wd = await page.evaluate(() => navigator.webdriver).catch(() => "?");
  console.log(`${(i + 1) * 4}s  title="${t.slice(0, 60)}"  url=${u.slice(0, 80)}  webdriver=${wd}`);
  if (!/just a moment|attention required|verifying/i.test(t) && i > 0) {
    console.log("PASSED — Cloudflare cleared");
    break;
  }
}
await page.screenshot({ path: path.join(process.env.TMPDIR || ".", "cf-probe.png") }).catch(() => {});
await ctx.close();
