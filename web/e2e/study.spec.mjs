import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeWorkspace } from "../../tests/fixtures.mjs";

let server;
let url;
let root;

test.beforeAll(async () => {
  ({ root } = makeWorkspace());
  fs.cpSync(path.join(root, "DP600"), path.join(root, "PL300"), { recursive: true });
  const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
  server = spawn(process.execPath, [
    "web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", "playwrighttoken", "--pi", fake,
    // This spec covers the opt-in surfaces, so it asks for them explicitly.
    "--with-chat", "--with-logs",
  ], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
    // The teaching chat is key-gated by design (web/server/provider-key.mjs): with no provider
    // key the input is disabled and the spec's fill() would wait until the test timed out. This
    // spec exists to exercise the opt-in surfaces, so it takes the documented escape hatch and
    // drives the chat with the fake pi.
    env: { ...process.env, CERT_COACH_FORCE_CHAT: "1" },
  });
  let out = "";
  server.stdout.on("data", (d) => { out += d.toString(); });
  await expect.poll(() => out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9]+/)?.[0], { timeout: 15_000 }).toBeTruthy();
  url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9]+/)[0];
});

test.afterAll(async () => {
  server?.kill("SIGTERM");
});

test("study, feedback, next, Path, chat tool card, live Mermaid", async ({ page }) => {
  await page.goto(url);
  // The console lands on the Map (docs/plan-2026-11-25/01): a question is one
  // Practice click away. A run can already own the screen (a fixture may seed
  // one), so stop it before expecting the idle menu — otherwise #start is inside
  // a hidden card and the click waits until the test times out.
  await page.locator('.side-nav button[data-tab="study"]').click();
  await page.waitForFunction(() => ["question-card", "feedback-card", "teach-card", "mock-card", "idle-card"]
    .some((id) => { const el = document.getElementById(id); return el && !el.hidden; }), null, { timeout: 25_000 });
  await page.evaluate(async () => { await fetch("/api/stop", { method: "POST", credentials: "same-origin" }); });
  await expect(page.locator("#idle-card")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("#start")).toBeEnabled();
  await page.locator("#start").click();
  await expect(page.locator("#stem")).toContainText(/Question/i);
  await expect(page.locator("body")).not.toContainText(/Because [ABC]\./);

  await page.locator(".option").first().click();
  await page.locator('[data-confidence="3"]').click();
  await page.locator("#submit").click();
  await expect(page.locator("#feedback-card")).toBeVisible();
  await expect(page.locator("#verdict")).toContainText(/correct/i);

  await page.locator("#next").click();
  await expect(page.locator("#question-card")).toBeVisible();

  await page.locator('.side-nav button[data-tab="path"]').click();
  await expect(page.locator("#path-view")).toBeVisible();
  await expect(page.locator("#path-view")).toContainText(/target/i);
  await expect(page.locator("#path-view")).toContainText(/probe|plan|progress/i);

  // Theory and Logs are separate modules; a broken import shows up only here.
  await page.locator('.side-nav button[data-tab="theory"]').click();
  await expect(page.locator("#theory-view")).toBeVisible();
  await expect(page.locator("#theory-body")).not.toBeEmpty();
  await expect(page.locator("#theory-nodes button").first()).toBeVisible();

  await page.locator('.side-nav button[data-tab="logs"]').click();
  await expect(page.locator("#logs-view")).toBeVisible();
  await expect(page.locator("#logs-body")).not.toBeEmpty();

  await page.locator('.side-nav button[data-tab="study"]').click();
  // Fail in ten seconds with a clear message if the chat is disabled, instead of
  // hanging on a fill() that waits for an editable element until the test times out.
  await expect(page.locator("#chat-input")).toBeEnabled({ timeout: 10_000 });
  await page.locator("#chat-input").fill("use a tool to teach me");
  await page.locator("#chat-send").click();
  await expect(page.locator(".chat-msg.assistant")).toContainText(/theory says/i);
  await expect(page.locator(".chat-tool")).toContainText(/cert_theory/i);

  await page.locator("#chat-input").fill("draw a mermaid diagram");
  await page.locator("#chat-send").click();
  await expect(page.locator("#chat-log svg")).toBeVisible({ timeout: 15_000 });
});

test("cert switch and isolated mock summary", async ({ page }) => {
  await page.goto(url);
  await expect(page.locator("#cert-select")).toBeVisible();
  await page.selectOption("#cert-select", "PL300");
  await expect(page.locator("#cert-line")).toContainText(/PL300/i);
  await page.selectOption("#cert-select", "DP600");
  await expect(page.locator("#cert-line")).toContainText(/DP600/i);

  await page.evaluate(async () => {
    await fetch("/api/stop", { method: "POST", credentials: "same-origin" });
  });
  await expect(page.locator("#idle-card")).toBeVisible();
  await page.selectOption("#mock-size", "10");
  await page.selectOption("#mock-minutes", "0");
  await page.locator("#start-mock").click();

  for (let i = 0; i < 12; i++) {
    if (await page.locator("#mock-card").isVisible()) break;
    await page.locator(".option").first().click();
    await page.locator('[data-confidence="2"]').click();
    await page.locator("#submit").click();
    await page.waitForTimeout(250);
  }
  await expect(page.locator("#mock-card")).toBeVisible();
  await expect(page.locator("#mock-title")).toContainText(/Test score/i);
});

test("design preview toggles Editorial Triptych and Command Center", async ({ page }) => {
  const preview = new URL("/preview", url).href;
  await page.goto(preview);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "editorial");
  await expect(page.locator(".side-nav")).toBeVisible();
  await expect(page.locator(".analytics-strip")).toBeHidden();
  await page.locator('button[data-layout="command"]').click();
  await expect(page.locator("#previewApp")).toHaveAttribute("data-layout", "command");
  await expect(page.locator(".topnav")).toBeVisible();
  await expect(page.locator(".analytics-strip")).toBeVisible();
  await page.locator('button[data-layout="triptych"]').click();
  await expect(page.locator("#previewApp")).toHaveAttribute("data-layout", "triptych");
  await expect(page.locator(".side-nav")).toBeVisible();
});

test("app Appearance switches Studio Triptych and Command Center", async ({ page }) => {
  await page.goto(url);
  await page.locator('[data-app-layout="command"]').click();
  await expect(page.locator("#app")).toHaveAttribute("data-layout", "command");
  await expect(page.locator("#command-strip")).toBeVisible();
  await page.locator('[data-app-layout="triptych"]').click();
  await expect(page.locator("#app")).toHaveAttribute("data-layout", "triptych");
  await expect(page.locator(".side-nav")).toBeVisible();
  await expect(page.locator("#command-strip")).toBeHidden();
});
