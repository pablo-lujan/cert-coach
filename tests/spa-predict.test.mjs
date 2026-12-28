/**
 * Boots the real console SPA in jsdom and drives the predict-before-teaching
 * flow. Separate file from spa-boot.test.mjs on purpose: the SPA modules read
 * `document` at import time, so a file boots the SPA exactly once.
 *
 * The regression it guards: the predict card reuses the question UI, but a click
 * on an option must select in the `predict` phase too — otherwise "Record
 * prediction" can never leave its disabled state.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

const PUBLIC = path.resolve(import.meta.dirname, "../web/public");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, ms = 2000) {
  const until = Date.now() + ms;
  for (;;) {
    if (fn()) return true;
    if (Date.now() > until) return false;
    await sleep(15);
  }
}

test("console: Predict this node selects, records, and the teaching step resolves it", async () => {
  const { root } = makeWorkspace();
  // A node the predict flow can pose an item for (no step check yet -> the flow
  // falls back to the node's own item, which is the behaviour we want to cover).
  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  const api = createStudyServer({ root, loop, token: "predict-token" });
  const addr = await api.listen(0);
  const base = addr.url;
  let dom = null;
  try {
    const login = await fetch(base + "?token=predict-token");
    const cookie = (login.headers.get("set-cookie") || "").split(";")[0];

    const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8").replace(/<script type="module"[^>]*><\/script>/, "");
    dom = new JSDOM(html, { url: "https://console.test/", pretendToBeVisual: true });
    const { window } = dom;

    const realFetch = globalThis.fetch;
    window.fetch = (u, opts = {}) =>
      realFetch(new URL(String(u), base).href, { ...opts, headers: { ...(opts.headers || {}), cookie } });
    window.EventSource = class { addEventListener() {} close() {} };

    globalThis.window = window;
    globalThis.document = window.document;
    globalThis.localStorage = window.localStorage;
    globalThis.EventSource = window.EventSource;
    globalThis.fetch = window.fetch;
    globalThis.location = window.location;
    globalThis.history = window.history;
    globalThis.CustomEvent = window.CustomEvent;

    await import("../web/public/app.js");

    const doc = window.document;
    const shown = (id) => doc.getElementById(id).hidden === false;
    const click = (node) => node.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

    // Map is the landing; a node row opens its theory, which carries the button.
    assert.ok(await waitFor(() => doc.querySelectorAll("#path-detail .nrow").length > 0), "the Map lists nodes");
    click(doc.querySelector("#path-detail .nrow"));
    assert.ok(await waitFor(() => shown("theory-view")), "a node row opens its theory");

    const predictBtn = await (async () => {
      await waitFor(() => [...doc.querySelectorAll("#theory-body button")].some((b) => /predict/i.test(b.textContent)));
      return [...doc.querySelectorAll("#theory-body button")].find((b) => /predict/i.test(b.textContent));
    })();
    assert.ok(predictBtn, "the theory view offers a Predict button");

    // Predict: the question card appears, and the button starts disabled.
    click(predictBtn);
    assert.ok(await waitFor(() => shown("question-card")), "Predict opens the question card");
    const submit = doc.getElementById("submit");
    assert.equal(submit.textContent, "Record prediction", "the button is relabelled");
    assert.equal(submit.disabled, true, "nothing is selected yet, so it is disabled");

    // Choose an option — this is the click that used to be swallowed.
    const option = doc.querySelector("#options .option");
    assert.ok(option, "the card renders options");
    click(option);
    assert.equal(submit.disabled, false, "choosing an option enables Record prediction");
    assert.ok(option.classList.contains("selected"), "the chosen option reads as selected");

    // Record it: the teaching step follows and resolves the prediction by name.
    click(submit);
    assert.ok(await waitFor(() => shown("teach-card")), "the teaching step follows the prediction");
    assert.match(doc.getElementById("teach-section").textContent, /You predicted/i, "the step resolves the prediction");
  } finally {
    // The SPA starts a ticking timer on the global setInterval; a FAILING run
    // never reaches stopTimer, so clear it here or node --test hangs instead of
    // reporting the failure.
    try {
      const { store } = await import("../web/public/spa-store.js");
      if (store.timerHandle) clearInterval(store.timerHandle);
    } catch { /* store not loaded */ }
    try { dom?.window?.close(); } catch { /* nothing to close */ }
    await api.close();
  }
});
