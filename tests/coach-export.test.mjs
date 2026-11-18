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

/** Boot the emitted page in a DOM with a real origin, so localStorage works. */
function boot(source) {
  const dom = new JSDOM(source, {
    runScripts: "dangerously",
    url: "https://coach.test/DP700-coach.html",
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

test("export: the data block carries the whole verified bank and the theory", () => {
  assert.ok(DATA.items.length > 0);
  assert.equal(DATA.items.length, 63, "AWS-CORE ships all 63 doc-verified items");
  assert.equal(Object.keys(DATA.theory).length, 21, "one theory section per DAG node");
  for (const it of DATA.items) {
    assert.ok(it.id.startsWith("q_"), "stable md5 id");
    assert.ok(it.s.trim().length > 10, `${it.id}: empty stem`);
    assert.ok(it.a.length > 0, `${it.id}: no answer key`);
    assert.ok(it.o.length >= 2, `${it.id}: fewer than two options`);
    for (const a of it.a) assert.ok(it.o.some((o) => o.v === a), `${it.id}: answer ${a} is not an option`);
    assert.ok(it.e.trim().length > 0, `${it.id}: no explanation (it would teach nothing after a miss)`);
  }
});

test("export: boots, renders the path, and answers one practice question", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;

  // 1. The shell rendered: title and at least one tab.
  assert.match(doc.title, /AWS-CORE/);
  assert.ok(doc.querySelectorAll(".tabs button").length > 0, "no tabs rendered");

  // 2. Practice is reachable from the path view.
  const practice = button(doc, "Practice");
  assert.ok(practice, "no Practice button on the path view");
  click(window, practice);

  // 3. A question is on screen with selectable options.
  const stem = doc.querySelector("h2.stem");
  assert.ok(stem && stem.textContent.trim().length > 10, "no question stem rendered");
  const options = [...doc.querySelectorAll("button.opt")];
  assert.ok(options.length >= 2, "no options rendered");

  // 4. Select, then check. The verdict and the explanation must both appear.
  click(window, options[0]);
  const check = button(doc, "Check answer");
  assert.ok(check, "no Check answer button");
  assert.equal(check.disabled, false, "check stayed disabled after selecting an option");
  click(window, check);

  const verdict = doc.querySelector(".verdict");
  assert.ok(verdict, "no verdict after checking");
  assert.match(verdict.textContent, /^(Correct|Incorrect)$/);
  assert.match(doc.querySelector(".expl").textContent, /^Answer: /);

  // 5. The attempt was persisted, and only as attempt state (never the key).
  const raw = window.localStorage.getItem("cc_AWS-CORE_coach_v1");
  assert.ok(raw, "nothing written to localStorage");
  const saved = JSON.parse(raw);
  const touched = Object.values(saved.items).filter((r) => r.attempts > 0);
  assert.equal(touched.length, 1, "expected exactly one recorded attempt");
  assert.equal(typeof touched[0].box, "number");
  assert.ok(!("a" in touched[0]) && !("answer" in touched[0]), "the key must not be stored with progress");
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
