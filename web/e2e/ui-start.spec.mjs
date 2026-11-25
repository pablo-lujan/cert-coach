/**
 * The three start buttons on the idle card must actually launch their mode.
 *
 * This exists because "Start 20-question probe" silently did nothing: the probe
 * counter (`loop.asked`) was never reset between runs, so the probe finished
 * before asking a question, and — while the console was served over the LAN —
 * every POST was rejected by the origin check so *all three* buttons no-op'd.
 */
import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeWorkspace } from "../../tests/fixtures.mjs";

const TOKEN = "startToken123";

let server;
let url;
let root;
let api;

const CASES = [
  { button: "#start", mode: "practice", expect: { qmeta: /./, line: /practice/i } },
  { button: "#start-mock", mode: "mock", expect: { qmeta: /mock \d+\//i, line: /mock/i } },
];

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

  const base = url.split("/?")[0];
  const headers = { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" };
  api = async (p, body = {}) => {
    const res = await fetch(base + p, { method: "POST", headers, body: JSON.stringify(body) });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
});

test.afterAll(async () => {
  server?.kill("SIGTERM");
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
});

/**
 * The probe is not a mode of the practice loop any more: it is the one batched surface
 * (docs/plan-2026-11-25/01) — every question on one page, in its own view. This spec used
 * to expect `#question-card` with a `probe n/20` counter, which is why it sat red.
 */
test("the probe button opens the sheet, not a one-at-a-time question", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") pageErrors.push(m.text()); });

  await page.goto(url);
  await page.locator('.side-nav button[data-tab="study"]').click();
  await page.waitForFunction(() => ["question-card", "feedback-card", "teach-card", "mock-card", "idle-card"]
    .some((id) => { const el = document.getElementById(id); return el && !el.hidden; }), null, { timeout: 25_000 });
  await api("/api/stop");
  await expect(page.locator("#idle-card")).toBeVisible({ timeout: 20_000 });

  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/probe/start"), { timeout: 20_000 }),
    page.locator("#start-probe").click(),
  ]);
  expect(response.status(), "POST /api/probe/start accepted").toBeLessThan(300);

  await expect(page.locator("#probe-view")).toBeVisible({ timeout: 20_000 });
  const cards = page.locator(".qcard");
  await expect(cards.first()).toBeVisible();
  expect(await cards.count(), "the sheet shows many questions at once").toBeGreaterThan(1);
  await expect(page.locator("#question-card")).toBeHidden();

  // Answering reveals in place, and focus stays on the card that opened (CHANGELOG 166).
  const idx = await page.evaluate(() => {
    const all = [...document.querySelectorAll(".qcard")];
    const singles = all
      .map((c, i) => ({ i, ok: (c.querySelector(".qtop")?.textContent || "").includes("one answer") && c.querySelector(".option") }))
      .filter((x) => x.ok).map((x) => x.i);
    return singles.length ? singles[0] : -1;
  });
  if (idx >= 0) {
    const card = cards.nth(idx);
    await card.locator(".option").first().click();
    await expect(card).toHaveClass(/done/);
    expect(await card.locator(".verdict").count()).toBeGreaterThan(0);
    expect(await card.evaluate((el) => el.contains(document.activeElement)), "focus stays on the answered card").toBe(true);
  }
  expect(pageErrors, "no page or console errors").toEqual([]);
});

for (const spec of CASES) {
  test(`${spec.mode} starts from its button`, async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") pageErrors.push(m.text()); });

    // The console lands on the Map (docs/plan-2026-11-25/01); the idle menu with
    // the three start buttons lives in Practice.
    await page.goto(url);
    await page.locator('.side-nav button[data-tab="study"]').click();
    // A previous test may have left a question OR a mock summary on screen; wait
    // for whichever card owns the session, then stop it to get the menu.
    await page.waitForFunction(() => ["question-card", "feedback-card", "teach-card", "mock-card", "idle-card"].some((id) => { const el = document.getElementById(id); return el && !el.hidden; }), null, { timeout: 25_000 });
    await api("/api/stop");
    await expect(page.locator("#idle-card")).toBeVisible({ timeout: 20_000 });

    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/start"), { timeout: 20_000 }),
      page.locator(spec.button).click(),
    ]);
    // A rejected POST was the LAN symptom ("Cross-site request rejected.").
    expect(response.status(), "POST /api/start accepted").toBeLessThan(300);

    await expect(page.locator("#question-card")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("#qmeta")).toContainText(spec.expect.qmeta);
    await expect(page.locator("#cert-line")).toContainText(spec.expect.line);
    await expect(page.locator("body")).not.toContainText(/Cross-site request rejected|probe complete/i);

    // The loop must be answerable, not just displayed.
    await page.locator("#options .option").first().click();
    await expect(page.locator("#submit")).toBeEnabled();
    await page.locator("#submit").click();
    if (spec.mode === "mock") {
      // A test withholds feedback until the end: the next question appears instead.
      await expect(page.locator("#question-card")).toBeVisible({ timeout: 20_000 });
      await expect(page.locator("#qmeta")).toContainText(/mock \d+\//i);
      await expect(page.locator("#feedback-card")).toBeHidden();
    } else {
      await expect(page.locator("#feedback-card")).toBeVisible({ timeout: 20_000 });
    }

    expect(pageErrors, "no page or console errors").toEqual([]);
  });
}
