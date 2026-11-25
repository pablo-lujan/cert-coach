/**
 * Permanent regression tests for the checks that PASSED in the web-console UI
 * audit (docs/UI_AUDIT.md). Encodes the highest-value controls, card
 * transitions, option-type gates, exam transitions (including the fixed
 * review-back), the phase pill, and SVG diagram rendering/interaction.
 *
 * Uses the deterministic committed fixtures (tests/fixtures.mjs), never the real
 * learner workspaces. Same spawn pattern as web/e2e/study.spec.mjs.
 */
import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { makeTypesWorkspace, makeExamWorkspace } from "../../tests/fixtures.mjs";

const TOKEN = "uiControlsToken123";

function spawnServer(root, cert, extra = []) {
  const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
  return spawn(process.execPath, [
    "web/server/main.mjs", "--cert", cert, "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", TOKEN, "--pi", fake, ...extra,
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CERT_COACH_EXAM_GATE: "off" } });
}

async function waitUrl(getOut) {
  const re = /http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/;
  await expect.poll(() => getOut().match(re)?.[0], { timeout: 20_000 }).toBeTruthy();
  return getOut().match(re)[0];
}

function apiFor(url) {
  const base = url.split("/?")[0];
  return async (method, p, body) => {
    const res = await fetch(base + p, {
      method, headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
}

async function renderedType(page, sel = "#options") {
  return page.evaluate((s) => {
    const o = document.querySelector(s);
    if (o.querySelector("[data-area]")) return "hot-area";
    if (o.querySelector("[data-action]")) return "active-screen";
    if (o.querySelector(".dd-row")) return "drag-drop";
    if (o.querySelector(".dd-select")) return "dropdown";
    if (o.querySelector(".bl-item")) return "build-list";
    if (o.querySelector(".option")) return "mcq-or-multi";
    return "unknown";
  }, sel);
}

async function seed(api, node) {
  await api("POST", "/api/stop", {});
  await api("POST", "/api/start", { mode: "practice", node });
}

test.describe("study controls and option types", () => {
  let server, url, api, root;

  test.beforeAll(async () => {
    ({ root } = makeTypesWorkspace());
    server = spawnServer(root, "DP600");
    let out = "";
    server.stdout.on("data", (d) => { out += d.toString(); });
    server.stderr.on("data", (d) => { out += d.toString(); });
    url = await waitUrl(() => out);
    api = apiFor(url);
  });
  test.afterAll(async () => {
    server?.kill("SIGTERM");
    try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
  });

  test("idle → question → feedback → next, with submit gate", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    // The console lands on the Map (docs/plan-2026-11-25/01); the idle menu is
    // reached by opening Practice, not by reloading.
    await page.goto(url);
    await page.locator('.side-nav button[data-tab="study"]').click();
    await page.waitForFunction(() => ["question-card", "feedback-card", "teach-card", "mock-card", "idle-card"].some((id) => { const el = document.getElementById(id); return el && !el.hidden; }), null, { timeout: 25_000 });
    await api("POST", "/api/stop", {});
    await expect(page.locator("#idle-card")).toBeVisible();
    await expect(page.locator("#start")).toBeEnabled();
    await expect(page.locator("#start-probe")).toBeVisible();
    await expect(page.locator("#start-mock")).toBeVisible();

    await page.locator("#start").click();
    await expect(page.locator("#question-card")).toBeVisible();
    await expect(page.locator("#loading")).toBeHidden();

    await seed(api, "n_mcq");
    await page.goto(url);
    await expect(page.locator("#question-card")).toBeVisible();
    await expect(page.locator("#submit")).toBeDisabled();

    await page.locator("#options .option").first().click();
    await expect(page.locator("#submit")).toBeEnabled();
    await page.locator('[data-confidence="3"]').click();
    await expect(page.locator('[data-confidence="3"]')).toHaveClass(/active/);
    await page.locator("#submit").click();
    await expect(page.locator("#feedback-card")).toBeVisible();
    await expect(page.locator("#verdict")).toContainText(/correct|incorrect/i);

    await page.locator("#next").click();
    await expect(page.locator("#question-card")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("layout switches and side-nav tabs", async ({ page }) => {
    await page.goto(url);
    await page.locator('[data-app-layout="command"]').click();
    await expect(page.locator("#app")).toHaveAttribute("data-layout", "command");
    await expect(page.locator("#command-strip")).toBeVisible();
    await page.locator('[data-app-layout="triptych"]').click();
    await expect(page.locator("#app")).toHaveAttribute("data-layout", "triptych");
    await expect(page.locator("#command-strip")).toBeHidden();

    // Logs is opt-in (--with-logs); this server does not ask for it, so the
    // sweep covers the always-on views and asserts Logs is absent.
    for (const tab of ["path", "dashboard", "theory", "study"]) {
      await page.locator(`.side-nav button[data-tab="${tab}"]`).click();
      await expect(page.locator(`#${tab}-view`)).toBeVisible();
    }
    await expect(page.locator('.side-nav button[data-tab="logs"]')).toBeHidden();

  });

  const TYPES = [
    { node: "n_multi", type: "mcq-or-multi" },
    { node: "n_dropdown", type: "dropdown" },
    { node: "n_build", type: "build-list" },
    { node: "n_drag", type: "drag-drop" },
    { node: "n_hot", type: "hot-area" },
    { node: "n_active", type: "active-screen" },
  ];

  for (const { node, type } of TYPES) {
    test(`${node} renders and is answerable`, async ({ page }) => {
      await seed(api, node);
      await page.goto(url);
      await expect(page.locator("#question-card")).toBeVisible();
      await expect(page.locator("#options")).toBeVisible();
      expect(await renderedType(page)).toBe(type);

      if (type === "mcq-or-multi") {
        await page.locator("#options .option").first().click();
        // Multi-select must allow submitting a partial subset (intended).
        await expect(page.locator("#submit")).toBeEnabled();
        await expect(page.locator("#submit")).toContainText(/selection/i);
        await page.locator("#options .option").nth(1).click();
        await expect(page.locator('#options .option[aria-pressed="true"]')).toHaveCount(2);
      } else if (type === "dropdown" || type === "drag-drop") {
        const sels = page.locator("#options .dd-select");
        const n = await sels.count();
        await expect(page.locator("#submit")).toBeDisabled();
        for (let i = 0; i < n; i++) {
          const vals = await sels.nth(i).locator("option").evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
          await sels.nth(i).selectOption(vals[0]);
        }
        await expect(page.locator("#submit")).toBeEnabled();
      } else if (type === "build-list") {
        await expect(page.locator("#submit")).toBeEnabled();
        const before = await page.locator("#options .bl-item").evaluateAll((els) => els.map((e) => e.dataset.value));
        await page.locator("#options .bl-item").first().locator("button").nth(1).click();
        const after = await page.locator("#options .bl-item").evaluateAll((els) => els.map((e) => e.dataset.value));
        expect(after.join(",")).not.toBe(before.join(","));
      } else if (type === "hot-area") {
        // Click by region id, not by DOM position: index-based clicks were flaky
        // when a previous test left the node seeded differently.
        await page.locator('#options [data-area="r1"]').click();
        await expect(page.locator("#options [data-area].selected")).toHaveCount(1);
        await page.locator('#options [data-area="r2"]').click();
        await expect(page.locator("#options [data-area].selected")).toHaveCount(1);
        await expect(page.locator('#options [data-area="r2"]')).toHaveClass(/selected/);
      } else if (type === "active-screen") {
        await page.locator('#options [data-action="c1"]').click();
        await expect(page.locator("#options .as-chip")).toHaveCount(1);
        await page.locator('#options [data-action="c2"]').click();
        await expect(page.locator("#options .as-chip")).toHaveCount(2);
        await page.getByRole("button", { name: "Clear sequence" }).click();
        await expect(page.locator("#options .as-chip")).toHaveCount(0);
        await expect(page.locator("#submit")).toBeDisabled();
        await page.locator('#options [data-action="c1"]').click();
        await expect(page.locator("#options .as-chip")).toHaveCount(1);
      }

      await page.locator("#submit").click();
      await expect(page.locator("#feedback-card")).toBeVisible();
      await expect(page.locator("body")).not.toContainText(/Unknown (option|region|action)|No option selected|No region selected/i);
    });
  }

  test("SVG diagrams render, sanitise, and respond to label clicks", async ({ page }) => {
    await seed(api, "n_hot");
    await page.goto(url);
    await expect(page.locator("#question-card")).toBeVisible();
    await expect(page.locator("#options svg")).toHaveCount(1);

    const info = await page.evaluate(() => {
      const svg = document.querySelector("#options svg");
      const r = svg.getBoundingClientRect();
      return {
        areas: svg.querySelectorAll("[data-area]").length,
        scripts: svg.querySelectorAll("script").length,
        onAttrs: [...svg.querySelectorAll("*")].filter((e) => [...e.attributes].some((a) => a.name.startsWith("on"))).length,
        w: r.width, h: r.height,
      };
    });
    expect(info.areas).toBeGreaterThan(0);
    expect(info.scripts).toBe(0);
    expect(info.onAttrs).toBe(0);
    expect(info.w).toBeGreaterThan(50);
    expect(info.h).toBeGreaterThan(20);

    // clicking the <text> label inside a region selects the region
    await page.locator("#options [data-area] text").first().click();
    await expect(page.locator("#options [data-area].selected")).toHaveCount(1);
  });
});

test.describe("exam transitions", () => {
  let server, url, root;

  test.beforeAll(async () => {
    ({ root } = makeExamWorkspace());
    server = spawnServer(root, "DP600");
    let out = "";
    server.stdout.on("data", (d) => { out += d.toString(); });
    server.stderr.on("data", (d) => { out += d.toString(); });
    url = await waitUrl(() => out);
  });
  test.afterAll(async () => {
    server?.kill("SIGTERM");
    try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
  });

  test("intro → question → review → back → results → again, with phase pill", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    await page.goto(url);
    await page.locator('.side-nav button[data-tab="exam"]').click();
    await expect(page.locator("#exam-intro")).toBeVisible();
    await expect(page.locator("#exam-intro-body")).toContainText(/case[- ]stud/i);
    await expect(page.locator("#exam-begin")).toBeEnabled();
    await expect(page.locator("#phase-pill")).toContainText(/exam intro/i);

    await page.locator("#exam-begin").click();
    await expect(page.locator("#exam-question")).toBeVisible();
    await expect(page.locator("#exam-qmeta")).toContainText(/Question 1 of/);
    await expect(page.locator("#phase-pill")).toContainText(/exam/i);
    await expect(page.locator("#exam-prev")).toBeDisabled();

    // flag on the case study leads
    await page.locator("#exam-flag").click();
    await expect(page.locator("#exam-flag")).toContainText(/marked/i);
    await expect(page.locator(".exam-palette-cell.flagged")).not.toHaveCount(0);

    await page.locator("#exam-options .option").first().click();
    await expect(page.locator('#exam-options .option[aria-pressed="true"]')).toHaveCount(1);

    // jump to a standalone question, then review → back (the fixed path)
    const idx = await page.evaluate(() =>
      [...document.querySelectorAll("#exam-palette .exam-palette-cell")]
        .findIndex((c) => !c.classList.contains("case") && !c.classList.contains("series")));
    await page.locator(`.exam-palette-cell[data-index="${idx}"]`).click();
    await expect(page.locator("#exam-qmeta")).toContainText(new RegExp(`Question ${idx + 1} of`));
    await page.locator("#exam-options .option").first().click();

    await page.locator("#exam-review-btn").click();
    await expect(page.locator("#exam-review")).toBeVisible();
    await expect(page.locator("#phase-pill")).toContainText(/exam review/i);

    await page.locator("#exam-review-back").click();
    await expect(page.locator("#exam-question")).toBeVisible();
    await expect(page.locator("#exam-qmeta")).toContainText(new RegExp(`Question ${idx + 1} of`));

    await page.locator("#exam-review-btn").click();
    await expect(page.locator("#exam-review")).toBeVisible();
    await page.locator("#exam-finish").click();
    await expect(page.locator("#exam-results")).toBeVisible({ timeout: 25_000 });
    await expect(page.locator("#exam-results")).toContainText(/1000|score/i);
    await expect(page.locator("#phase-pill")).toContainText(/exam results/i);

    await page.locator("#exam-again").click();
    await expect(page.locator("#exam-intro")).toBeVisible();

    // abandon
    await page.locator("#exam-begin").click();
    await expect(page.locator("#exam-question")).toBeVisible();
    await page.locator("#exam-quit").click();
    await expect(page.locator("#study-view")).toBeVisible();
    await expect(page.locator("#notice")).toContainText(/abandoned/i);

    expect(errors).toEqual([]);
  });
});

test("the exam tab stays hidden until 80% coverage", async ({ page }) => {
  // This spec spawns the server with the gate disabled, so a second server is
  // started here with the default gate to prove the rule itself.
  const { spawn } = await import("node:child_process");
  const path = await import("node:path");
  const fs = await import("node:fs");
  const { makeWorkspace } = await import("../../tests/fixtures.mjs");
  const { root } = makeWorkspace();
  const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
  const srv = spawn(process.execPath, [
    "web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", "gateToken123", "--pi", fake,
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
  try {
    let out = "";
    srv.stdout.on("data", (d) => { out += d.toString(); });
    srv.stderr.on("data", (d) => { out += d.toString(); });
    await expect.poll(() => out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0], { timeout: 20_000 }).toBeTruthy();
    const url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)[0];

    await page.goto(url);
    await page.locator('.side-nav button[data-tab="study"]').click();
    // Wait for whichever card owns the screen, stop the run, then the idle menu owns it.
    await page.waitForFunction(() => ["question-card", "feedback-card", "teach-card", "mock-card", "idle-card"]
      .some((id) => { const el = document.getElementById(id); return el && !el.hidden; }), null, { timeout: 25_000 });
    await page.evaluate(async () => { await fetch("/api/stop", { method: "POST", credentials: "same-origin" }); });
    await expect(page.locator("#idle-card")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("#start")).toBeEnabled();
    await page.locator("#start").click();
    await expect(page.locator("#question-card")).toBeVisible();
    // Fresh workspace: coverage is ~0, so the tab is hidden and the tooltip says why.
    await expect(page.locator('.side-nav button[data-tab="exam"]')).toBeHidden();
    await expect(page.locator('.nav button[data-tab="exam"]')).toBeHidden();

    const status = await (await fetch(url.split("/?")[0] + "/api/status", {
      headers: { authorization: "Bearer gateToken123" },
    })).json();
    expect(status.plan.examUnlocked).toBe(false);
    expect(status.plan.examGate.need).toBe(0.8);
  } finally {
    srv.kill("SIGTERM");
    try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});

test("chat rail and Logs tab are hidden by default (opt-in only)", async ({ page }) => {
  const { spawn } = await import("node:child_process");
  const path = await import("node:path");
  const fs = await import("node:fs");
  const { makeWorkspace } = await import("../../tests/fixtures.mjs");
  const { root } = makeWorkspace();
  const fake = path.join(process.cwd(), "tests", "fake-pi.mjs");
  // default flags: no --with-chat, no --with-logs
  const srv = spawn(process.execPath, [
    "web/server/main.mjs", "--cert", "DP600", "--workspace", root, "--port", "0",
    "--no-open", "--no-teach-gate", "--token", "optInToken123", "--pi", fake,
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CERT_COACH_EXAM_GATE: "off" } });
  try {
    let out = "";
    srv.stdout.on("data", (d) => { out += d.toString(); });
    srv.stderr.on("data", (d) => { out += d.toString(); });
    await expect.poll(() => out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0], { timeout: 20_000 }).toBeTruthy();
    const url = out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)[0];

    await page.goto(url);
    await page.locator('.side-nav button[data-tab="study"]').click();
    // Same in-hiding trap as above: on a fresh server a run can already own the screen.
    await page.waitForFunction(() => ["question-card", "feedback-card", "teach-card", "mock-card", "idle-card"]
      .some((id) => { const el = document.getElementById(id); return el && !el.hidden; }), null, { timeout: 25_000 });
    await page.evaluate(async () => { await fetch("/api/stop", { method: "POST", credentials: "same-origin" }); });
    await expect(page.locator("#idle-card")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("#start")).toBeEnabled();
    await page.locator("#start").click();
    await expect(page.locator("#question-card")).toBeVisible();
    // the rail (teaching chat + coach log) is gone, and the study column widens
    await expect(page.locator(".rail")).toBeHidden();
    await expect(page.locator("#app")).toHaveAttribute("data-ui-chat", "off");
    // the Logs tab is not in the nav at all
    await expect(page.locator('.side-nav button[data-tab="logs"]')).toBeHidden();
    await expect(page.locator("#app")).toHaveAttribute("data-ui-logs", "off");

    const boot = await (await fetch(url.split("/?")[0] + "/api/bootstrap", {
      headers: { authorization: "Bearer optInToken123" },
    })).json();
    expect(boot.ui).toEqual({ chat: false, logs: false });
  } finally {
    srv.kill("SIGTERM");
    try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});
