/**
 * UI audit — every gradeable question type must be answerable through the DOM.
 *
 * This spec exists because the unit tests passed while the console could not
 * grade a single dropdown question (validation upper-cased the selection but
 * compared it to case-sensitive option values) and while several interactive
 * types left the Submit button permanently disabled.
 *
 * Each type lives on its own node in a fixture workspace, so practice can be
 * seeded onto exactly that type instead of waiting for the policy to draw it.
 */
import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeTypesWorkspace } from "../../tests/fixtures.mjs";

const TOKEN = "typesToken123";

const TYPES = [
  { type: "mcq", node: "n_mcq" },
  { type: "multi", node: "n_multi" },
  { type: "dropdown", node: "n_dropdown" },
  { type: "build-list", node: "n_build" },
  { type: "drag-drop", node: "n_drag" },
  { type: "hot-area", node: "n_hot" },
  { type: "active-screen", node: "n_active" },
];

let server;
let url;
let root;
let api;

test.beforeAll(async () => {
  ({ root } = makeTypesWorkspace());
  const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
  server = spawn(process.execPath, [
    "web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", TOKEN, "--pi", fake,
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  server.stdout.on("data", (d) => { out += d.toString(); });
  server.stderr.on("data", (d) => { out += d.toString(); });
  await expect.poll(() => out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0], { timeout: 20_000 }).toBeTruthy();
  url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)[0];
  const base = url.split("/?")[0];
  const headers = { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" };
  api = async (method, p, body) => {
    const res = await fetch(base + p, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
});

test.afterAll(async () => {
  server?.kill("SIGTERM");
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
});

/** Which interactive control (if any) the current question rendered. */
async function renderedType(page) {
  return page.evaluate(() => {
    const o = document.querySelector("#options");
    if (o.querySelector(".dd-row")) return "drag-drop";
    if (o.querySelector(".dd-select")) return "dropdown";
    if (o.querySelector(".bl-item")) return "build-list";
    if (o.querySelector("[data-area]")) return "hot-area";
    if (o.querySelector("[data-action]")) return "active-screen";
    if (o.querySelector(".option")) return "mcq-or-multi";
    return "unknown";
  });
}

/** Use the control the way a learner would; returns the number of controls set. */
async function interact(page, type) {
  if (type === "dropdown" || type === "drag-drop") {
    const selects = page.locator("#options .dd-select");
    const n = await selects.count();
    for (let i = 0; i < n; i++) {
      const values = await selects.nth(i).locator("option").evaluateAll((els) => els.map((o) => o.value).filter(Boolean));
      await selects.nth(i).selectOption(values[0]);
    }
    return n;
  }
  if (type === "hot-area") {
    await page.locator("#options [data-area]").first().click();
    return 1;
  }
  if (type === "active-screen") {
    await page.locator("#options [data-action]").first().click();
    return 1;
  }
  if (type === "build-list") return page.locator("#options .bl-item").count();
  const options = page.locator("#options .option");
  await options.first().click();
  if ((await page.locator("#submit").innerText()).match(/selection/i)) await options.nth(1).click();
  return options ? await options.count() : 0;
}

// One test per type: a failure names the exact control that regressed.
for (const spec of TYPES) {
  test(`${spec.type} is answerable through the console`, async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") pageErrors.push(m.text()); });

    // A stopped loop accepts a new shape; a running one ignores it.
    await api("POST", "/api/stop", {});
    const started = await api("POST", "/api/start", { mode: "practice", node: spec.node });
    expect(started.status, "practice starts").toBeLessThan(300);
    const seeded = started.json.state || started.json;
    expect(seeded.q?.node, "seeded question is on its node").toBe(spec.node);

    await page.goto(url);
    await expect(page.locator("#question-card")).toBeVisible();

    const seen = await renderedType(page);
    const expected = spec.type === "mcq" || spec.type === "multi" ? "mcq-or-multi" : spec.type;
    expect(seen, "renders its own control").toBe(expected);

    const hint = (await page.locator("#q-hint").innerText()).trim();
    if (spec.type === "mcq" || spec.type === "multi") expect(hint).toMatch(/A-H/);
    else expect(hint, "hint is not the A-H hint").not.toMatch(/A-H/);

    const count = await interact(page, seen);
    expect(count, "has controls").toBeGreaterThan(0);

    if (spec.type === "multi") {
      expect(await page.locator("#submit").innerText()).toMatch(/selection/i);
      expect(await page.locator("#options .option[aria-pressed='true']").count(), "two options stay selected").toBe(2);
    }

    // The regression: several controls never re-enabled Submit.
    await expect(page.locator("#submit"), "submit enables after interaction").toBeEnabled();
    await page.locator("#submit").click();
    await expect(page.locator("#feedback-card"), "feedback appears").toBeVisible();
    await expect(page.locator("body"), "answer was accepted").not.toContainText(/Unknown (option|region|action)|No option selected|No region selected/i);

    expect(pageErrors, "no page or console errors").toEqual([]);
  });
}
