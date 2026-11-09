/**
 * UI audit — the simulated exam, end to end, through the DOM.
 *
 * Guards the defects that shipped in 0.1.2 and were invisible to unit tests:
 *   - exam endpoints were called with GET (server only accepts POST) → HTTP 404
 *   - the exam view never wrote `store.state`, so the timer stayed blank, the
 *     flag button did nothing, and Next always jumped to question 2
 *   - "Mark for review" was hidden on every locked question (i.e. on the case
 *     study the exam opens with)
 *   - the palette dropped the flagged/answered state of the current cell
 *   - the review list could not show a question that was both unanswered and flagged
 */
import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeExamWorkspace } from "../../tests/fixtures.mjs";

const TOKEN = "examUiToken123";

let server;
let url;
let root;
let stopLoop;

test.beforeAll(async () => {
  ({ root } = makeExamWorkspace());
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
  const base = url.split("/?")[0];
  stopLoop = async () => {
    await fetch(`${base}/api/stop`, {
      method: "POST",
      headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
      body: "{}",
    });
  };
});

test.afterAll(async () => {
  server?.kill("SIGTERM");
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
});

test("exam opens on the case study, flagging works, and the run completes", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") pageErrors.push(m.text()); });

  await page.goto(url);
  await page.locator('.side-nav button[data-tab="exam"]').click();

  // ── intro ────────────────────────────────────────────────────────────────
  await expect(page.locator("#exam-intro")).toBeVisible();
  await expect(page.locator("#exam-begin"), "Begin exam must not stay disabled").toBeEnabled({ timeout: 20_000 });
  await expect(page.locator("#exam-intro-body")).toContainText(/case[- ]stud/i);

  await page.locator("#exam-begin").click();

  // ── question 1: the case study leads ─────────────────────────────────────
  await expect(page.locator("#exam-question")).toBeVisible();
  await expect(page.locator("#exam-qmeta")).toContainText(/case stud/i);

  // A dead timer was the visible symptom of `store.state` never being set.
  await expect(page.locator("#exam-timer")).toContainText(/left/i);

  const flag = page.locator("#exam-flag");
  await expect(flag, "flag button visible on the case study").toBeVisible();
  await expect(flag, "flag button enabled on the case study").toBeEnabled();
  await flag.click();
  await expect(flag).toHaveText(/marked/i);
  await expect(page.locator(".exam-palette-cell.flagged"), "palette shows the flag").toHaveCount(1);

  // ── Study must not strand the learner on the "Loading..." placeholder ────
  await page.locator('.side-nav button[data-tab="study"]').click();
  await expect(page.locator("#exam-question"), "Study during an exam returns to the exam").toBeVisible();
  await expect(page.locator("#notice")).toContainText(/exam is in progress/i);

  // ── series: locked, so the flag is disabled with a reason ────────────────
  await page.locator("#exam-next").click();
  await expect(page.locator("#exam-qmeta")).toContainText(/series|case stud/i);
  // walk past any further case questions to the series section
  for (let i = 0; i < 4 && !/series/i.test(await page.locator("#exam-qmeta").innerText()); i++) {
    await page.locator("#exam-next").click();
  }
  await expect(page.locator("#exam-qmeta")).toContainText(/series/i);
  await expect(flag).toBeVisible();
  await expect(flag).toBeDisabled();
  await expect(flag).toHaveAttribute("title", /cannot be flagged/i);

  // ── standalone: answer, navigate, and confirm everything persisted ───────
  const standalone = await page.evaluate(() =>
    [...document.querySelectorAll("#exam-palette .exam-palette-cell")]
      .findIndex((c) => !c.classList.contains("case") && !c.classList.contains("series")));
  expect(standalone, "fixture has a standalone question").toBeGreaterThan(0);
  await page.locator(`.exam-palette-cell[data-index="${standalone}"]`).click();
  await expect(page.locator("#exam-qmeta")).not.toContainText(/case stud|series/i);
  await expect(flag).toBeEnabled();

  await page.locator("#exam-options .option").first().click();
  await expect(page.locator('#exam-options .option[aria-pressed="true"]')).toHaveCount(1);

  const before = Number((await page.locator("#exam-qmeta").innerText()).match(/Question (\d+)/)?.[1]);
  await page.locator("#exam-next").click();
  await expect(page.locator("#exam-qmeta")).toContainText(new RegExp(`Question ${before + 1} of`));

  await page.locator(`.exam-palette-cell[data-index="${before - 1}"]`).click();
  await expect(page.locator('#exam-options .option[aria-pressed="true"]'), "selection survives navigation").toHaveCount(1);
  await expect(page.locator(".exam-palette-cell.answered")).not.toHaveCount(0);

  // flag the standalone too, then check both tags in the review list
  await flag.click();
  await expect(flag).toHaveText(/marked/i);
  await page.locator("#exam-review-btn").click();
  await expect(page.locator("#exam-review")).toBeVisible();
  const reviewText = await page.locator("#exam-review-list").innerText();
  expect(reviewText).toMatch(/flagged/i);
  expect(reviewText).toMatch(/unanswered/i);

  // ── finish: results render and a new exam can start ──────────────────────
  await page.locator("#exam-finish").click();
  await expect(page.locator("#exam-results")).toBeVisible({ timeout: 25_000 });
  await expect(page.locator("#exam-results")).toContainText(/\/\s*1000/i);
  await expect(page.locator("#exam-results")).toContainText(/below the pass mark|passed/i);

  await page.locator("#exam-again").click();
  await expect(page.locator("#exam-intro")).toBeVisible();
  await expect(page.locator("#exam-begin")).toBeEnabled({ timeout: 20_000 });
  await page.locator("#exam-begin").click();
  await expect(page.locator("#exam-qmeta")).toContainText(/Question 1 of/);
  await expect(page.locator("#exam-qmeta")).toContainText(/case stud/i);

  expect(pageErrors, "no page or console errors").toEqual([]);
});

test("an exam can be abandoned without finishing it", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));

  // Tests share one server: reset the loop so this one starts from idle.
  await stopLoop();
  await page.goto(url);
  await page.locator('.side-nav button[data-tab="exam"]').click();
  // Wait for the intro to be populated: the button is enabled in the markup
  // before the exam plan arrives, and clicking early hits an idle loop.
  await expect(page.locator("#exam-intro-body")).toContainText(/questions/i, { timeout: 20_000 });
  await expect(page.locator("#exam-begin")).toBeEnabled({ timeout: 20_000 });
  await page.locator("#exam-begin").click();
  await expect(page.locator("#exam-question")).toBeVisible({ timeout: 20_000 });

  await page.locator("#exam-quit").click();
  await expect(page.locator("#study-view")).toBeVisible();
  await expect(page.locator("#question-card, #idle-card").first()).toBeVisible();
  await expect(page.locator("#notice")).toContainText(/abandoned/i);
  await expect(page.locator("#loading")).toBeHidden();
  // The idle card must not leak internal stop reasons ("stopped by client").
  if (await page.locator("#idle-card").isVisible()) {
    await expect(page.locator("#idle-note")).not.toContainText(/client|sigint|sigterm/i);
    await expect(page.locator("#idle-note")).toContainText(/[a-z]+ .+[a-z]+/i);
  }

  // Study is usable again: the exam no longer owns the session.
  await page.locator('.side-nav button[data-tab="study"]').click();
  await expect(page.locator("#question-card, #idle-card").first()).toBeVisible();
  expect(pageErrors).toEqual([]);
});
