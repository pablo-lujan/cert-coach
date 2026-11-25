/**
 * Boots the real console SPA in jsdom, against a real server on a real port.
 *
 * Why: the browser specs (web/e2e) are the only place the SPA was ever executed,
 * and they need a Chrome this host does not have (its Chromium is missing system
 * libraries). The new landing — the Map, then Priming, then the probe — would
 * otherwise ship with nothing executing it. This runs everywhere `npm test` runs.
 *
 * One boot per file: the SPA modules read `document` at import time, so the
 * globals must be in place before the first import.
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

test("console: opening lands on the Map, and Priming renders the compiled screen", async () => {
  const { root } = makeWorkspace();
  // Both priming layers: an authored intro and a line compiled from the bank.
  fs.writeFileSync(path.join(root, "DP600", "priming.md"), "## d1\n\nDomain one is the foundation.\n");
  const bankPath = path.join(root, "DP600", "bank.json");
  const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  bank[0].explanation = "Rule to remember: a read replica serves reads; the standby is failover.";
  fs.writeFileSync(bankPath, JSON.stringify(bank));
  // A third concept the bank has nothing for, depending on n2: the map must show
  // it (in words) and must place it after what it builds on.
  const dagPath = path.join(root, "DP600", "dag.json");
  const dag = JSON.parse(fs.readFileSync(dagPath, "utf8"));
  dag.nodes.push({ id: "n3", title: "Node 3", domain: "d2", anchor: "n3", summary: "Node 3 summary", doc_url: "https://learn.microsoft.com/n3", deps: ["n2"] });
  fs.writeFileSync(dagPath, JSON.stringify(dag));
  fs.writeFileSync(path.join(root, "DP600", "theory.md"), ["# Theory", "", "### n1", "Node 1 body.", "", "### n2", "Node 2 body.", "", "### n3", "Node 3 body.", ""].join("\n"));

  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  const api = createStudyServer({ root, loop, token: "boot-token" });
  const addr = await api.listen(0);
  const base = addr.url;
  try {
    const login = await fetch(base + "?token=boot-token");
    const cookie = (login.headers.get("set-cookie") || "").split(";")[0];

    // The page without its module script: jsdom does not run ES modules, the
    // SPA is imported below instead.
    const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8").replace(/<script type="module"[^>]*><\/script>/, "");
    const dom = new JSDOM(html, { url: "https://console.test/", pretendToBeVisual: true });
    const { window } = dom;

    // The SPA talks in relative URLs; jsdom has no fetch, so answer them from the
    // live server, carrying the auth cookie the login above handed out. Capture
    // the real fetch first: a wrapper that calls the global would call itself.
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
    assert.ok(await waitFor(() => shown("path-view")), "the Map is the landing");
    assert.equal(shown("study-view"), false, "no question is opened on load");
    assert.match(doc.querySelector("#path-view h1").textContent, /map/i);

    assert.ok(await waitFor(() => doc.querySelectorAll("#path-detail .nrow").length >= 3), "every node is on the map");
    const rows = [...doc.querySelectorAll("#path-detail .nrow")];
    assert.equal(rows.length, 3);
    assert.match(rows[0].textContent, /Node 1/, "a root comes first");
    assert.match(rows[rows.length - 1].textContent, /Node 3/, "a node that builds on another comes after it");
    assert.ok(rows.some((r) => /no questions yet/i.test(r.textContent)), "a node the bank cannot drill says so in words");
    assert.ok(rows.some((r) => /\d+\/\d+ seen/.test(r.textContent)), "a row carries seen/total");
    assert.match(doc.getElementById("path-route").textContent, /next:/i, "the map states the next action");

    // Opening a node goes to its theory, which carries the Drill button.
    rows[0].dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.ok(await waitFor(() => shown("theory-view")), "a node row opens its theory");
    assert.ok(await waitFor(() => [...doc.querySelectorAll("#theory-body button")].some((b) => /drill/i.test(b.textContent))), "the theory view offers a Drill button");

    // Priming: the intro and the compiled rule both render.
    doc.querySelector('.side-nav button[data-tab="prime"]').dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.ok(await waitFor(() => shown("prime-view")), "the Priming tab opens");
    assert.ok(await waitFor(() => /Domain one is the foundation/.test(doc.getElementById("prime-body").textContent)), "the authored intro renders");
    assert.match(doc.getElementById("prime-body").textContent, /read replica serves reads/, "the compiled rule renders");

    // The probe sheet: one page for every question, revealing as it is answered.
    doc.querySelector('.side-nav button[data-tab="probe"]').dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.ok(await waitFor(() => doc.getElementById("probe-body").querySelector("#probe-start")), "the Probe tab opens on its intro");
    doc.getElementById("probe-start").dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.ok(await waitFor(() => doc.querySelectorAll("#probe-body .qcard").length === 6), "the sheet holds every question at once");
    doc.querySelector("#probe-body .qcard .option").dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    assert.ok(await waitFor(() => doc.querySelector("#probe-body .qcard .verdict")), "answering reveals in place");
    assert.match(doc.querySelector("#probe-body .sheet-top").textContent, /1 of 6 answered/);
  } finally {
    await api.close();
  }
});
