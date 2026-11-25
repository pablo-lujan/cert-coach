/**
 * The reported bug, in a real browser: answering a probe question must not throw the page
 * back to the top. The card that opens its answer has to stay where the learner clicked.
 *
 * Exists because jsdom has no layout — tests/spa-probe-view.test.mjs proves the sheet is not
 * emptied (node identity), and this one proves the consequence the owner actually saw:
 * `window.scrollY` survives the answer and the answered card is still on screen.
 *
 * It drives the UI the way a learner does (Probe tab → start), and picks a *single-choice*
 * question — a multi-select or interactive card only ticks on the first click, so it would
 * never reach the reveal.
 */
import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeWorkspace } from "../../tests/fixtures.mjs";

const TOKEN = "probeScrollToken1";

let server;
let url;
let root;

test.beforeAll(async () => {
  ({ root } = makeWorkspace());
  const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
  server = spawn(process.execPath, [
    "web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", TOKEN, "--pi", fake,
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CERT_COACH_EXAM_GATE: "off" } });
  let out = "";
  server.stdout.on("data", (d) => { out += d.toString(); });
  server.stderr.on("data", (d) => { out += d.toString(); });
  await expect.poll(() => out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0], { timeout: 20_000 }).toBeTruthy();
  url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)[0];
});

test.afterAll(async () => {
  server?.kill("SIGTERM");
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
});

test("answering a question keeps the page where the learner was", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  // A normal window, not a full-page screenshot: the sheet has to be genuinely scrollable.
  await page.setViewportSize({ width: 1000, height: 450 });

  await page.goto(url);
  await page.locator('.side-nav button[data-tab="probe"]').click();
  if (await page.locator("#probe-start").count()) await page.locator("#probe-start").click();

  const cards = page.locator(".qcard");
  await expect(cards.first()).toBeVisible();
  // The fixture workspace holds a handful of items; the count is not the point here.
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  expect(pageErrors, "no script errors while the sheet renders").toEqual([]);

  // The deepest single-choice question: tall sheet, and a click that actually answers.
  const idx = await page.evaluate(() => {
    const all = [...document.querySelectorAll(".qcard")];
    const singles = all
      .map((c, i) => ({ i, ok: (c.querySelector(".qtop")?.textContent || "").includes("one answer") && !!c.querySelector(".option") }))
      .filter((x) => x.ok)
      .map((x) => x.i);
    return singles.length ? singles[singles.length - 1] : 0;
  });
  const target = cards.nth(idx);
  await target.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -160)); // a little context above, as a reader has

  const before = await page.evaluate(() => window.scrollY);
  expect(before, "the sheet is tall enough that the position matters").toBeGreaterThan(100);
  const boxBefore = await target.boundingBox();
  expect(boxBefore).not.toBeNull();

  await target.locator(".option").first().click();
  await expect(target).toHaveClass(/done/);

  const after = await page.evaluate(() => window.scrollY);
  expect(after, "the page did not jump back to the start").toBeGreaterThan(100);

  const boxAfter = await target.boundingBox();
  expect(boxAfter, "the answered card is still rendered").not.toBeNull();
  expect(Math.abs(boxAfter.y - boxBefore.y), "the answered card did not move on screen").toBeLessThan(250);
  expect(boxAfter.y, "and it is still in view").toBeGreaterThan(-100);
  expect(await target.locator(".verdict").count(), "the reveal opened in place").toBe(1);

  // Focus must follow the answer. Without it the clicked button dies with the old node and
  // focus falls to <body> — the owner's report: "focus on start of page instead on card opened".
  const focusInCard = await target.evaluate((el) => el.contains(document.activeElement));
  expect(focusInCard, "focus stayed inside the answered card").toBe(true);
});
