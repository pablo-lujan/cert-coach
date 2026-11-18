/**
 * sb-capture.mjs — open a real Chrome window, let the owner sign in, then read
 * their AWS Skill Builder plan pages into the workspace.
 *
 * Design notes:
 *  - The owner types their own credentials in a visible browser window. This
 *    process never sees, logs, or stores a password.
 *  - The session lives in a dedicated browser profile so an interrupted run can
 *    resume: pass --profile <dir> to reuse, or --fresh to start clean.
 *  - Nothing is written to the repo except the extracted page text.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const args = process.argv.slice(2);
const fresh = args.includes("--fresh");
const outDir = path.join(process.cwd(), "SAPC03", "research");
const OUT = path.join(outDir, "skillbuilder-plan.md");
const LOG = path.join(outDir, "skillbuilder-capture.log");
const PROFILE = path.join(os.homedir(), ".cache", "cert-coach-sb-profile");

const URLS = [
  ["SAP-C03 exam prep plan", "https://skillbuilder.aws/learning-plan/M4WVZHZ8SK/exam-prep-plan-aws-certified-solutions-architect--professional-sapc03--english/43P6VNDHGM"],
  ["Architecting on AWS", "https://skillbuilder.aws/learn/U26UASAJ4R/architecting-on-aws/EXNT642F5N"],
  ["Solutions Architect Advanced learning plan (includes labs)", "https://skillbuilder.aws/learning-plan/X34U4HHQ76/aws-solutions-architect-advanced-learning-plan-includes-labs/88TUXWD6NV"],
  ["Solutions Architect learning plan (includes labs)", "https://skillbuilder.aws/learning-plan/EB6SVX4CTK/aws-solutions-architect-learning-plan-includes-labs/SAJSTUCC44"],
];

fs.mkdirSync(outDir, { recursive: true });
if (fresh) fs.rmSync(PROFILE, { recursive: true, force: true });
const log = (m) => {
  const line = `${new Date().toISOString().slice(11, 19)} ${m}`;
  fs.appendFileSync(LOG, line + "\n");
  console.log(line);
};

log(`starting (profile: ${PROFILE})`);
const ctx = await chromium.launchPersistentContext(PROFILE, {
  channel: "chrome",
  headless: false,
  viewport: { width: 1440, height: 900 },
  args: ["--start-maximized"],
});
const page = ctx.pages()[0] || (await ctx.newPage());

log("opening the SAP-C03 plan page — SIGN IN in the window that just appeared");

/** Strong signals: a real session cookie AND a plan page, not the login screen. */
async function sessionCookie() {
  const cookies = await ctx.cookies("https://skillbuilder.aws").catch(() => []);
  const hits = cookies.filter((c) => /session|token|auth|id_token|user/i.test(c.name) && String(c.value || "").length > 40);
  return hits.map((c) => c.name);
}
async function onPlan() {
  const url = page.url();
  if (!url.includes("skillbuilder.aws") || url.includes("/login") || url.includes("login.us-east-1")) return false;
  const t = await page.evaluate(() => (document.body?.innerText || "").toLowerCase()).catch(() => "");
  if (!t || /sign in or create account/.test(t)) return false;
  return /module|start plan|continue|progress|course|lab/.test(t);
}

const PLAN0 = "https://skillbuilder.aws/learning-plan/M4WVZHZ8SK/exam-prep-plan-aws-certified-solutions-architect--professional-sapc03--english/43P6VNDHGM";
await page.goto(PLAN0, { waitUntil: "domcontentloaded" }).catch(() => {});

const deadline = Date.now() + 25 * 60 * 1000; // 25 minutes to sign in
let ok = false;
let lastNote = 0;
while (Date.now() < deadline) {
  const cookies = await sessionCookie();
  const plan = await onPlan();
  if (cookies.length && plan) { ok = true; log(`signed in (session cookie: ${cookies.join(",")})`); break; }
  if (Date.now() - lastNote > 60_000) {
    lastNote = Date.now();
    log(`still waiting — url=${page.url().slice(0, 80)} cookies=[${cookies.join(",")}] planPage=${plan}`);
  }
  await page.waitForTimeout(4000);
}
if (!ok) {
  log("no signed-in session detected before the deadline — closing. Re-run to resume; the profile keeps any session.");
  await ctx.close();
  process.exit(2);
}

const parts = [];
parts.push("# AWS Skill Builder — captured plan contents");
parts.push("");
parts.push(`Captured ${new Date().toISOString()} from the owner's signed-in session.`);
parts.push("Source pages are Skill Builder learning plans (login-walled); this file is the module list they contain.");
parts.push("");

for (const [label, url] of URLS) {
  log(`reading: ${label}`);
  try {
    let navErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await page.goto(url, { waitUntil: "load", timeout: 60_000 });
        navErr = null;
        break;
      } catch (e) {
        navErr = e;
        await page.waitForTimeout(2500);
      }
    }
    if (navErr) throw navErr;
    // Give the SPA time to render the module list.
    await page.waitForTimeout(6000);
    const data = await page.evaluate(() => {
      const text = (document.body?.innerText || "").replace(/\n{3,}/g, "\n\n").trim();
      const heads = [...document.querySelectorAll("h1,h2,h3,h4,[role='heading']")]
        .map((el) => (el.innerText || "").trim())
        .filter((s) => s && s.length > 2);
      const links = [...document.querySelectorAll("a[href]")]
        .map((a) => ({ text: (a.innerText || "").trim(), href: a.href }))
        .filter((x) => x.text && x.text.length > 3);
      return { title: document.title, url: location.href, text, heads: [...new Set(heads)], links: links.slice(0, 200) };
    });

    parts.push(`## ${label}`);
    parts.push("");
    parts.push(`URL: ${data.url}`);
    parts.push(`Page title: ${data.title}`);
    parts.push("");
    if (data.heads.length) {
      parts.push("### Headings");
      for (const h of data.heads.slice(0, 80)) parts.push(`- ${h}`);
      parts.push("");
    }
    parts.push("### Page text");
    parts.push("```text");
    parts.push(data.text.slice(0, 12_000));
    parts.push("```");
    parts.push("");
    log(`  captured ${data.text.length} chars, ${data.heads.length} headings`);
  } catch (e) {
    parts.push(`## ${label}`);
    parts.push("");
    parts.push(`FAILED to capture: ${String(e?.message || e)}`);
    parts.push("");
    log(`  FAILED: ${e?.message}`);
  }
}

fs.writeFileSync(OUT, parts.join("\n"), "utf8");
log(`wrote ${OUT}`);
await ctx.close();
log("done — browser closed");
