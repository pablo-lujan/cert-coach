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

test("console: Predict this node walks every step, in place, without spinning the boxes", async () => {
  const { root } = makeWorkspace();
  // A topic with two steps, each owning its own block of the topic's prose, so
  // the card must offer the second step AND teach the second block.
  const dagPath = path.join(root, "DP600", "dag.json");
  const dag = JSON.parse(fs.readFileSync(dagPath, "utf8"));
  dag.nodes = dag.nodes.map((n) =>
    n.id === "n1"
      ? {
          ...n,
          steps: [
            { id: "s1", claim: "claim one", check: null, covers: [0] },
            { id: "s2", claim: "claim two", check: null, covers: [1] },
          ],
        }
      : n
  );
  fs.writeFileSync(dagPath, JSON.stringify(dag));
  fs.writeFileSync(path.join(root, "DP600", "theory.md"), "### n1\n\nFIRSTBLOCK the opening of the topic.\n\nSECONDBLOCK the closing of the topic.\n");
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

    // Predict draws a card ABOVE the theory panel and stays in the Theory view.
    click(predictBtn);
    assert.ok(await waitFor(() => shown("theory-predict")), "the predict card appears above the theory");
    assert.equal(shown("theory-view"), true, "the learner is NOT navigated away from the topic");
    assert.match(doc.getElementById("theory-predict").textContent, /step 1 of 2/i, "the card states which step it is");

    const record = () => [...doc.querySelectorAll("#theory-predict button")].find((b) => /record prediction/i.test(b.textContent));
    const stepButton = () => [...doc.querySelectorAll("#theory-predict button")].find((b) => /next step|drill this node/i.test(b.textContent));
    assert.ok(record(), "the card offers Record prediction");
    assert.equal(record().disabled, true, "nothing is selected yet, so it is disabled");
    const stemOf = () => doc.querySelector("#theory-predict .stem")?.textContent || "";
    const step1Stem = stemOf();
    assert.ok(step1Stem, "step 1 poses a question");

    // Step 1 — the click that used to be swallowed.
    const option = doc.querySelector("#theory-predict .option");
    assert.ok(option, "the card renders options");
    click(option);
    assert.equal(record().disabled, false, "choosing an option enables Record prediction");
    assert.ok(option.classList.contains("selected"), "the chosen option reads as selected");

    // Record step 1: resolved in place, and the NEXT step is offered.
    click(record());
    assert.ok(await waitFor(() => /You predicted/i.test(doc.getElementById("theory-predict").textContent)), "the prediction is resolved");
    assert.equal(shown("theory-view"), true, "still on the topic after recording");

    // The step's OWN paragraph — the topic's prose, partitioned — and the whole
    // topic section collapsed while the walk is on.
    const stepTheory = () => doc.querySelector("#theory-predict .predict-step-theory");
    const theoryBody = () => doc.getElementById("theory-body");
    assert.ok(await waitFor(() => stepTheory()), "the step's paragraph shows under the card");
    assert.match(stepTheory().textContent, /FIRSTBLOCK/, "step 1 teaches ITS block");
    assert.doesNotMatch(stepTheory().textContent, /SECONDBLOCK/, "and not step 2's block");
    assert.equal(theoryBody().classList.contains("predicting"), true, "the whole topic is collapsed while walking");
    const toggle = () => [...doc.querySelectorAll("#theory-predict button")].find((b) => /whole topic/i.test(b.textContent));
    assert.ok(toggle(), "there is a way back to the whole topic");
    click(toggle());
    assert.equal(theoryBody().classList.contains("predicting"), false, "the toggle restores the whole topic");
    click(toggle());
    assert.equal(theoryBody().classList.contains("predicting"), true, "and collapses it again");

    assert.ok(await waitFor(() => stepButton()), "the card offers the next step");
    assert.match(stepButton().textContent, /next step \(2 of 2\)/i, "the offer names step 2");

    // Step 2 — the walk continues, and the last step hands off to a drill.
    click(stepButton());
    assert.ok(await waitFor(() => doc.querySelector("#theory-predict .option")), "step 2 poses its own question");
    assert.match(doc.getElementById("theory-predict").textContent, /step 2 of 2/i, "the card moved to step 2");
    assert.notEqual(stemOf(), step1Stem, "step 2 asks a DIFFERENT question than step 1");
    click(doc.querySelector("#theory-predict .option"));
    click(record());
    assert.ok(await waitFor(() => stepButton()), "the last step offers its hand-off");
    assert.match(stepButton().textContent, /drill this node/i, "after the last step the offer is the drill");
    assert.match(stepTheory().textContent, /SECONDBLOCK/, "step 2 teaches ITS OWN block of the topic");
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
