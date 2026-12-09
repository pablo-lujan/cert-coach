/**
 * coach-export.test.mjs — the single-file coach is a build artefact, so it gets
 * tested like one: build it, read the data back out of it, then actually run it
 * in a DOM and answer a question.
 *
 * Why this file exists: the export used to be ~1 400 lines of client code living
 * inside a JavaScript template literal, with no test that ever executed it. A
 * one-character regex escape produced blank coaches for every cert and nothing
 * caught it. The code now lives in export/coach/*.js (real files) and this test
 * fails if the packed page stops working.
 *
 * 2026-11-25 — extended for the new flow (docs/plan-2026-11-25/01+03): boots on
 * the map, the priming compile, the 20-at-once probe with per-answer reveal and
 * theory-on-miss, and the schema-versioned storage that migrates legacy progress.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";

const ROOT = path.resolve(import.meta.dirname, "..");

function build(cert = "AWSCORE") {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "coach-export-"));
  execFileSync(process.execPath, [path.join(ROOT, "engine/scripts/build_coach.mjs"), cert, out], {
    cwd: ROOT,
    stdio: "pipe",
  });
  return fs.readFileSync(path.join(out, `${cert}-coach.html`), "utf8");
}

const html = build();
const dataLine = html.match(/^const DATA = (.*);$/m);
const DATA = JSON.parse(dataLine[1]);

/**
 * Boot the emitted page in a DOM with a real origin, so localStorage works.
 * `prelude` (optional JS source) runs in a script BEFORE the app script — used
 * to seed legacy storage and prove the forward migration.
 */
function boot(source, prelude) {
  const seeded = prelude ? source.replace("<script>", "<script>" + prelude + "</script><script>") : source;
  const dom = new JSDOM(seeded, {
    runScripts: "dangerously",
    url: "https://coach.test/AWS-CORE-coach.html",
    pretendToBeVisual: true,
  });
  return dom;
}

const click = (win, node) => node.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
const button = (doc, label) =>
  [...doc.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === label) || null;

test("export: one self-contained file, no placeholder left behind", () => {
  for (const token of ["@@CSS@@", "@@APP@@", "@@DATA@@", "@@CERT@@", "@@TITLE@@"]) {
    assert.ok(!html.includes(token), `unreplaced token ${token}`);
  }
  // Self-contained means no external script/style/image fetch.
  assert.equal(/<script[^>]+src=/i.test(html), false, "an external script tag would break file:// use");
  assert.equal(/<link[^>]+stylesheet/i.test(html), false);
  assert.ok(html.startsWith("<!doctype html>"));
});

test("export: the data block carries the whole verified bank, the theory, and the priming compile", () => {
  assert.ok(DATA.items.length > 0);
  assert.equal(DATA.items.length, 63, "AWS-CORE ships all 63 doc-verified items");
  assert.equal(Object.keys(DATA.theory).length, 21, "one theory section per DAG node");
  assert.ok(DATA.prime && typeof DATA.prime === "object", "prime section missing from the payload");
  for (const n of DATA.nodes) {
    assert.ok(Array.isArray(n.p), `${n.id}: dependency list missing (the map needs it for foundations-first order)`);
  }
  for (const it of DATA.items) {
    assert.ok(it.id.startsWith("q_"), "stable md5 id");
    assert.ok(it.s.trim().length > 10, `${it.id}: empty stem`);
    assert.ok(it.a.length > 0, `${it.id}: no answer key`);
    assert.ok(it.o.length >= 2, `${it.id}: fewer than two options`);
    for (const a of it.a) assert.ok(it.o.some((o) => o.v === a), `${it.id}: answer ${a} is not an option`);
    assert.ok(it.e.trim().length > 0, `${it.id}: no explanation (it would teach nothing after a miss)`);
  }
});

test("export: the priming compiler produces intros and discriminator blocks for the Databricks pilot", () => {
  const dHtml = build("DATABRICKSDA");
  const dData = JSON.parse(dHtml.match(/^const DATA = (.*);$/m)[1]);
  assert.equal(Object.keys(dData.prime.intros).length, 9, "nine authored domain intros");
  const dl = dData.prime.nodes["delta_lake_basics"] || { groups: [] };
  assert.ok(dl.groups.length >= 1, "delta_lake_basics has compiled discriminator material");
  const totalBlocks = Object.values(dData.prime.nodes).reduce((a, b) => a + b.groups.length, 0);
  assert.ok(totalBlocks > 20, `expected a useful number of compiled discriminator blocks, got ${totalBlocks}`);
});

test("export: the Databricks pilot coach boots and its probe serves a full sheet of 20", () => {
  const dHtml = build("DATABRICKSDA");
  const dom = boot(dHtml);
  const { window } = dom;
  const doc = window.document;
  assert.match(doc.title, /DATABRICKS-DA/);
  click(window, button(doc, "Probe"));
  const start = button(doc, "Start the probe");
  assert.ok(start, "no probe start on the pilot coach");
  click(window, start);
  const cards = [...doc.querySelectorAll(".qcard")];
  assert.equal(cards.length, 20, "the pilot probe is one sheet of 20");
  for (const c of cards) {
    assert.ok(c.querySelector("button.opt, .blist, select, .svg-frame"), "a probe card rendered without an answer affordance");
  }
});

test("export: boots on the map — the landing is the certification, not a question", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;
  assert.match(doc.title, /AWS-CORE/);
  assert.equal(doc.querySelectorAll(".rail button").length, 6, "six ribbon entries");
  const main = doc.querySelector("#main");
  assert.match(main.textContent, /The map/);
  assert.equal(doc.querySelectorAll(".nrow").length, DATA.nodes.length, "every node is on the map");
  assert.equal(doc.querySelectorAll(".carry").length, 0, "no carry note on a fresh boot");
  // The footer carries the one link back to the newest builds (owner, 2026-12-02),
  // and it must be absolute: the page is opened from file://, where "/" goes nowhere.
  const portal = doc.querySelector("#foot a.portal");
  assert.ok(portal, "the footer must link the downloads page");
  assert.equal(portal.getAttribute("href"), DATA.portal);
  assert.ok(DATA.portal.startsWith("https://"), "the portal link must be absolute");
});

test("export: each discriminator carries its own confusors, and a big topic shows a '+N more' expander", () => {
  const src = build("DP700");
  const dom = boot(src);
  const { window } = dom;
  const doc = window.document;
  click(window, button(doc, "Priming"));
  // Every confusor sits under the discriminator it belongs to — not in one flat list elsewhere.
  const blocks = [...doc.querySelectorAll(".pdisc")];
  assert.ok(blocks.length > 0, "Priming renders discriminator blocks");
  const paired = blocks.some((d) => {
    const n = d.nextElementSibling;
    return n && n.classList.contains("pbaits-label") && /Confusors/.test(n.textContent);
  });
  assert.ok(paired, "at least one discriminator block carries its confusors right beneath it");
  // A DP-700 topic holds more blocks than the screen shows, so nothing may be silently cut.
  const more = doc.querySelector("details.pmore");
  assert.ok(more, "a topic bigger than the screen must show an expander");
  assert.match(more.querySelector("summary").textContent, /^\+\d+ more$/);
  assert.ok(more.querySelector(".pdisc"), "the hidden half holds whole discriminator blocks, not loose lines");
});

test("export: practice works from the ribbon, and only attempt state is persisted", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;

  // 1. Practice is reachable from the ribbon.
  const practice = button(doc, "Practice");
  assert.ok(practice, "no Practice button");
  click(window, practice);

  // 2. A question is on screen with selectable options.
  const stem = doc.querySelector("h2.stem");
  assert.ok(stem && stem.textContent.trim().length > 10, "no question stem rendered");
  const options = [...doc.querySelectorAll("button.opt")];
  assert.ok(options.length >= 2, "no options rendered");

  // 3. Select, then check. The verdict and the explanation must both appear.
  click(window, options[0]);
  const check = button(doc, "Check answer");
  assert.ok(check, "no Check answer button");
  assert.equal(check.disabled, false, "check stayed disabled after selecting an option");
  click(window, check);

  const verdict = doc.querySelector(".verdict");
  assert.ok(verdict, "no verdict after checking");
  assert.match(verdict.textContent, /^(Correct|Incorrect)$/);
  assert.match(doc.querySelector(".expl").textContent, /^Answer: /);

  // 4. The attempt was persisted — schema-versioned, attempts only, never the key.
  const raw = window.localStorage.getItem("cc_AWS-CORE_coach_v1");
  assert.ok(raw, "nothing written to localStorage");
  const saved = JSON.parse(raw);
  assert.equal(saved.schema, 2, "the save carries the schema stamp");
  assert.ok(saved.built, "the save carries the build stamp");
  const touched = Object.values(saved.items).filter((r) => r.attempts > 0);
  assert.equal(touched.length, 1, "expected exactly one recorded attempt");
  assert.equal(typeof touched[0].box, "number");
  assert.ok(!("a" in touched[0]) && !("answer" in touched[0]), "the key must not be stored with progress");
});

test("export: the probe is one sheet of 20, reveals per answer, opens the theory on a miss, and records a run", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;

  click(window, button(doc, "Probe"));
  const start = button(doc, "Start the probe");
  assert.ok(start, "no probe start button");
  click(window, start);

  const cards = [...doc.querySelectorAll(".qcard")];
  assert.equal(cards.length, 20, "all twenty questions render at once");

  // Answer the first card with "I don't know" → immediate reveal + theory block.
  const first = cards[0];
  const dk = [...first.querySelectorAll("button")].find((b) => b.textContent.trim() === "I don't know");
  assert.ok(dk, "no I-don't-know button on the first card");
  click(window, dk);
  assert.ok(first.querySelector(".verdict"), "no verdict revealed after answering");
  assert.ok(first.querySelector("details.theory"), "a miss must open the topic's theory");
  assert.match(doc.querySelector("#probeCount").textContent, /1 of 20/);

  // Answer the remaining cards the same way, so finishing needs no confirm().
  for (const card of cards) {
    const b = [...card.querySelectorAll("button")].find((x) => x.textContent.trim() === "I don't know");
    if (b) click(window, b);
  }
  assert.match(doc.querySelector("#probeCount").textContent, /20 of 20/);

  click(window, button(doc, "Finish & calibrate"));
  assert.ok(doc.querySelector(".big"), "summary score missing after finishing");
  const saved = JSON.parse(window.localStorage.getItem("cc_AWS-CORE_coach_v1"));
  assert.equal(saved.schema, 2);
  assert.equal(saved.probe.done, true, "probe run not marked done");
  assert.equal(saved.probe.runs.length, 1, "the run is not in the history");
  assert.equal(saved.probe.runs[0].total, 20);
  assert.equal(saved.probe.runs[0].correct, 0, "20 × I-don't-know is zero correct");
});

test("export: answering a probe question leaves the focus on the card that opened, never on <body>", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;

  click(window, button(doc, "Probe"));
  click(window, button(doc, "Start the probe"));

  // A single-choice card: answering is the click. (A multi card only ticks.)
  const card = [...doc.querySelectorAll(".qcard")]
    .find((c) => (c.querySelector(".qtop")?.textContent || "").includes("one answer") && c.querySelector("button.opt"));
  assert.ok(card, "no single-choice probe card found");

  const opt = card.querySelector("button.opt");
  opt.focus();
  click(window, opt);

  assert.ok(card.classList.contains("done"), "the card did not answer");
  assert.ok(card.contains(doc.activeElement),
    "focus fell out of the answered card (to <body>) — the owner's report of 2026-11-25");
});

test("export: legacy progress (schema 1, no build stamp) migrates forward and shows the carry note", () => {
  const id = DATA.items[0].id;
  const legacy = JSON.stringify({
    items: { [id]: { box: 1, attempts: 2, correct: 1, wrong: 1, due: null, last: false, seen: Date.now() - 5000 } },
    probe: { done: false, answered: 0, at: null },
    runs: [],
  });
  const prelude = `window.localStorage.setItem("cc_AWS-CORE_coach_v1", ${JSON.stringify(legacy)});`;
  const dom = boot(html, prelude);
  const { window } = dom;
  const doc = window.document;

  const carry = doc.querySelector(".carry");
  assert.ok(carry, "carry note missing when booting over legacy data");
  assert.match(carry.textContent, /earlier build/);

  // A save through the normal path stamps the new schema and keeps the old record.
  click(window, button(doc, "Practice"));
  click(window, doc.querySelectorAll("button.opt")[0]);
  click(window, button(doc, "Check answer"));
  const saved = JSON.parse(window.localStorage.getItem("cc_AWS-CORE_coach_v1"));
  assert.equal(saved.schema, 2, "migration did not stamp schema 2");
  assert.ok(saved.items[id] && saved.items[id].attempts === 2, "legacy record did not survive the migration");
});

test("export: a missing asset fails the build instead of shipping a broken page", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "coach-export-"));
  const assets = path.join(ROOT, "export", "coach");
  const moved = path.join(assets, "app.js.hidden");
  fs.renameSync(path.join(assets, "app.js"), moved);
  try {
    assert.throws(
      () =>
        execFileSync(process.execPath, [path.join(ROOT, "engine/scripts/build_coach.mjs"), "AWSCORE", out], {
          cwd: ROOT,
          stdio: "pipe",
        }),
      /missing asset/,
    );
  } finally {
    fs.renameSync(moved, path.join(assets, "app.js"));
  }
});
