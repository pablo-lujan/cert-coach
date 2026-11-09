import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import path from "node:path";
import { makeWorkspace } from "../../tests/fixtures.mjs";

const pi = process.env.CERT_COACH_REAL_PI || process.env.PI_BIN || "";
test.skip(!pi, "Set CERT_COACH_REAL_PI to the real pi CLI to run this smoke.");
test.setTimeout(150_000);

let server;
let url;

test.beforeAll(async () => {
  const { root } = makeWorkspace();
  server = spawn(process.execPath, [
    "web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", "realmodeltoken", "--pi", pi,
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  server.stdout.on("data", (d) => { out += d.toString(); });
  await expect.poll(() => out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9]+/)?.[0], { timeout: 20_000 }).toBeTruthy();
  url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9]+/)[0];
});

test.afterAll(async () => {
  server?.kill("SIGTERM");
});

test("real pi model streams a teaching answer", async ({ page }) => {
  await page.goto(url);
  await page.locator("#chat-input").fill("In one short sentence, why is Direct Lake on OneLake not the same as DirectQuery?");
  await page.locator("#chat-send").click();
  await expect(page.locator(".chat-msg.assistant").last()).not.toHaveText("", { timeout: 90_000 });
  await expect(page.locator(".chat-msg.assistant").last()).toContainText(/Direct Lake/i, { timeout: 90_000 });
});
