/**
 * coach-matrix.test.mjs — the standalone coach must render and grade the
 * yes_no_table ("select one answer per row") format, not only the console.
 *
 * Two renderers exist by design — export/coach/app.js for the single file and
 * web/public/spa-interactive.js for the console — and they must stay in
 * agreement. The console side is covered in tests/spa-interactive.test.mjs;
 * this file covers the packed page end to end: build it, read the data back
 * out, then actually answer a matrix item in a DOM.
 *
 * The format's whole point is that the answer is POSITIONAL (one judgement per
 * statement), so the test that matters is the swapped-row one: a set comparison
 * would call it correct.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";
import { makeWorkspace } from "./fixtures.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

/** A DP-600 workspace whose entire bank is matrix items, packed into one page. */
function buildMatrixPage() {
  const { root, dir } = makeWorkspace();
  const bank = JSON.parse(fs.readFileSync(path.join(dir, "bank.json"), "utf8"));
  for (const q of bank) {
    q.type = "yes_no_table";
    q.rows = ["The first statement is true.", "The second statement is true."];
    q.options = [
      { value: "yes", text: "Yes" },
      { value: "no", text: "No" },
    ];
    q.answer = ["yes", "no"];
    q.gradeable = true;
    q.verification = { status: "confirmed", source_url: "https://learn.microsoft.com/example" };
  }
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank, null, 2) + "\n");
  // build_coach reads the page assets from <cwd>/export/coach and the cert from
  // <cwd>/<CERT>, so the temp workspace needs a view of the real export dir.
  fs.symlinkSync(path.join(ROOT, "export"), path.join(root, "export"), "dir");
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "coach-matrix-"));
  execFileSync(process.execPath, [path.join(ROOT, "engine/scripts/build_coach.mjs"), "DP600", out], {
    cwd: root,
    stdio: "pipe",
  });
  return fs.readFileSync(path.join(out, "DP600-coach.html"), "utf8");
}

const html = buildMatrixPage();
const DATA = JSON.parse(html.match(/^const DATA = (.*);$/m)[1]);

function boot(source) {
  return new JSDOM(source, {
    runScripts: "dangerously",
    url: "https://coach.test/DP-600-coach.html",
    pretendToBeVisual: true,
  });
}
const click = (win, node) => node.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
const button = (doc, label) =>
  [...doc.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === label) || null;
const change = (win, node) => node.dispatchEvent(new win.Event("change", { bubbles: true }));

test("export: a yes_no_table item is packed with its rows, and never its key in progress", () => {
  const item = DATA.items.find((i) => i.t === "yes_no_table");
  assert.ok(item, "no matrix item in the packed data");
  assert.deepEqual(item.rows, ["The first statement is true.", "The second statement is true."]);
  assert.deepEqual(item.o.map((o) => o.v), ["yes", "no"]);
  assert.deepEqual(item.a, ["yes", "no"]);
});

test("export: the standalone renders one control per row and grades the table positionally", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;

  click(window, button(doc, "Practice"));

  // The card re-renders on every change, so the selects must be re-queried each
  // time rather than held by reference.
  const selects = () => [...doc.querySelectorAll(".blist select")];
  assert.equal(selects().length, 2, "one control per statement");

  const before = button(doc, "Check answer");
  assert.ok(before, "no Check answer button");
  assert.equal(before.disabled, true, "check must stay disabled until every row is answered");

  // Fill row 1 correctly and row 2 WRONGLY. The array is aligned to the rows, so
  // this is an incorrect answer — a set comparison would wrongly pass it.
  selects()[0].value = "yes";
  change(window, selects()[0]);
  assert.equal(button(doc, "Check answer").disabled, true, "one of two rows answered is not complete");

  selects()[1].value = "yes";
  change(window, selects()[1]);

  const check = button(doc, "Check answer");
  assert.equal(check.disabled, false, "check stayed disabled with the table filled in");
  click(window, check);

  assert.match(doc.querySelector(".verdict").textContent, /^Incorrect$/, "a swapped row must not pass");
  assert.match(doc.querySelector(".expl").textContent, /^Answer: Yes, No/);
});

test("export: a fully correct table grades as correct", () => {
  const dom = boot(html);
  const { window } = dom;
  const doc = window.document;

  click(window, button(doc, "Practice"));

  const selects = () => [...doc.querySelectorAll(".blist select")];
  selects()[0].value = "yes";
  change(window, selects()[0]);
  selects()[1].value = "no";
  change(window, selects()[1]);
  click(window, button(doc, "Check answer"));

  assert.match(doc.querySelector(".verdict").textContent, /^Correct$/);
});
