import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import {
  isInteractive,
  renderInteractive,
  collectInteractive,
  isInteractiveComplete,
} from "../web/public/spa-interactive.js";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.document = dom.window.document;
globalThis.Event = dom.window.Event;

function fresh() {
  return document.createElement("div");
}

const DIAGRAM = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
  <g data-area="a"><rect class="region" x="0" y="0" width="80" height="40" fill="#fff"/><text>Alpha</text></g>
  <g data-area="b"><rect class="region" x="100" y="0" width="80" height="40" fill="#fff"/><text>Beta</text></g>
</svg>`;

const ACTION_DIAGRAM = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
  <g data-action="a" data-label="Alpha"><rect class="region" x="0" y="0" width="80" height="40" fill="#fff"/><text>Alpha</text></g>
  <g data-action="b" data-label="Beta"><rect class="region" x="100" y="0" width="80" height="40" fill="#fff"/><text>Beta</text></g>
</svg>`;

test("isInteractive recognises every interactive format", () => {
  for (const t of ["build-list", "drag-drop", "dropdown", "hot-area", "active-screen", "yes_no_table"]) {
    assert.equal(isInteractive(t), true, t);
  }
  assert.equal(isInteractive("mcq"), false);
  assert.equal(isInteractive("multi"), false);
});

test("yes_no_table renders one control per row and collects them in row order", () => {
  const c = fresh();
  const q = {
    type: "yes_no_table",
    stem: "For each statement, select Yes or No.",
    rows: ["first statement", "second statement", "third statement"],
    options: [{ value: "yes", text: "Yes" }, { value: "no", text: "No" }],
    answer: ["yes", "no", "yes"],
  };
  renderInteractive(c, q, []);
  const selects = [...c.querySelectorAll(".dd-select")];
  assert.equal(selects.length, 3, "one control per statement");
  assert.deepEqual(selects.map((s) => s.value), ["", "", ""], "nothing chosen yet");
  assert.equal(isInteractiveComplete(c, q), false);

  // A partly-filled table is not submittable, and the blanks keep their row.
  selects[0].value = "yes";
  selects[0].dispatchEvent(new Event("change", { bubbles: true }));
  assert.equal(isInteractiveComplete(c, q), false, "one of three answered");
  assert.deepEqual(collectInteractive(c, q), ["yes", "", ""], "blank rows keep their position");

  selects[1].value = "no";
  selects[2].value = "yes";
  assert.equal(isInteractiveComplete(c, q), true);
  assert.deepEqual(collectInteractive(c, q), ["yes", "no", "yes"]);
});

test("yes_no_table restores a prior answer from the seed", () => {
  const c = fresh();
  const q = {
    type: "yes_no_table", stem: "s", rows: ["a", "b"],
    options: [{ value: "yes", text: "Yes" }, { value: "no", text: "No" }],
  };
  renderInteractive(c, q, ["no", "yes"]);
  assert.deepEqual(collectInteractive(c, q), ["no", "yes"]);
});

test("renderInteractive strips scripts and inline handlers from an authored diagram", () => {
  const c = fresh();
  renderInteractive(c, { type: "hot-area", stem: "pick", svg: `<svg><script>alert(1)</script><g data-area="x" onclick="alert(2)"><rect class="region"/></g></svg>`, areas: ["x"] }, []);
  assert.equal(c.querySelector("script"), null);
  const g = c.querySelector("[data-area=x]");
  assert.ok(g, "region survives sanitisation");
  assert.equal(g.getAttribute("onclick"), null, "inline handler stripped");
});

test("hot-area single-selects a region and collects its id", () => {
  const c = fresh();
  const q = { type: "hot-area", stem: "pick one", svg: DIAGRAM, areas: ["a", "b"] };
  renderInteractive(c, q, []);
  assert.equal(isInteractiveComplete(c, q), false, "nothing selected yet");

  c.querySelector('[data-area="a"]').dispatchEvent(new Event("click", { bubbles: true }));
  assert.equal(isInteractiveComplete(c, q), true);
  assert.deepEqual(collectInteractive(c, q), ["a"]);

  // clicking the other region replaces the selection (single-select)
  c.querySelector('[data-area="b"]').dispatchEvent(new Event("click", { bubbles: true }));
  assert.deepEqual(collectInteractive(c, q), ["b"]);
});

test("active-screen records the click order and can undo", () => {
  const c = fresh();
  const q = {
    type: "active-screen", stem: "in order", svg: ACTION_DIAGRAM,
    actions: ["a", "b"], answer: ["b", "a"],
  };
  renderInteractive(c, q, []);
  assert.equal(isInteractiveComplete(c, q), false);

  c.querySelector('[data-action="b"]').dispatchEvent(new Event("click", { bubbles: true }));
  c.querySelector('[data-action="a"]').dispatchEvent(new Event("click", { bubbles: true }));
  assert.deepEqual(collectInteractive(c, q), ["b", "a"], "order is preserved");
  assert.equal(isInteractiveComplete(c, q), true);

  // clicking an already-selected control removes it
  c.querySelector('[data-action="b"]').dispatchEvent(new Event("click", { bubbles: true }));
  assert.deepEqual(collectInteractive(c, q), ["a"]);
});

test("active-screen restores a prior answer from the seed", () => {
  const c = fresh();
  const q = { type: "active-screen", stem: "in order", svg: ACTION_DIAGRAM, actions: ["a", "b"] };
  renderInteractive(c, q, ["a", "b"]);
  assert.deepEqual(collectInteractive(c, q), ["a", "b"]);
  const chips = c.querySelectorAll(".as-seq .as-chip");
  assert.equal(chips.length, 2);
  assert.deepEqual([...chips].map((x) => x.dataset.action), ["a", "b"]);
});
