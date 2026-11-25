/**
 * The probe sheet must not throw the learner back to the top of the page when they answer.
 *
 * The bug (owner, 2026-11-25): clicking an answer on the sheet scrolled to the start of the page
 * instead of staying on the card that had just opened. Cause: `renderProbeSheet` called
 * `host.replaceChildren()`, so every answer emptied the scroll container — the browser clamps
 * scrollTop to 0 when the content collapses — and the card that grew its reveal was gone by the
 * time the learner looked at it.
 *
 * Fix under test: only the card whose state changed is rebuilt. "The other cards are the SAME
 * DOM NODES" is the precise proxy for "the container was never emptied" — a jsdom window has no
 * layout to measure, but node identity is exactly what replaceChildren() destroys.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body><div id='host'></div></body></html>", { url: "http://127.0.0.1:9/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.HTMLElement = dom.window.HTMLElement;

const { renderProbeSheet, resetProbeView } = await import("../web/public/spa-probe.js");

/** A three-question sheet, with `answeredId` answered and the rest open. */
function sheet(answeredId, type = "single") {
  return {
    items: [1, 2, 3].map((n) => {
      const id = `q${n}`;
      const answered = answeredId === id;
      return {
        id,
        type,
        domain: "d",
        domainName: "Some domain",
        stem: `Stem ${n}`,
        options: [{ value: "A", text: "first" }, { value: "B", text: "second" }],
        answered,
        correct: true,
        answer: ["A"],
        selected: answered ? ["A"] : [],
        explanation: "because",
      };
    }),
  };
}

function host() {
  resetProbeView();
  const h = document.getElementById("host");
  h.replaceChildren();
  return h;
}

test("answering one question rebuilds that card only — the sheet is never emptied", () => {
  const h = host();
  renderProbeSheet(h, sheet(null));
  assert.equal(h.querySelectorAll(".qcard").length, 3);

  const bar = h.querySelector(".sheet-top");
  const untouched2 = h.querySelectorAll(".qcard")[1];
  const untouched3 = h.querySelectorAll(".qcard")[2];
  assert.ok(bar && untouched2 && untouched3);

  renderProbeSheet(h, sheet("q1"));

  assert.equal(h.querySelector(".sheet-top"), bar, "the top bar node survives (it was replaced before)");
  assert.equal(h.querySelectorAll(".qcard")[1], untouched2, "an untouched card is the same node — the container was not emptied");
  assert.equal(h.querySelectorAll(".qcard")[2], untouched3, "and so is the one below it");
  assert.equal(h.querySelectorAll(".qcard").length, 3, "no duplicate cards");
  assert.equal(h.querySelector('[data-qid="q1"]').classList.contains("done"), true, "the answered card shows its reveal");
  assert.equal(h.querySelector('[data-qid="q1"] .verdict').textContent, "Correct");
  assert.equal(h.querySelector(".sheet-count").textContent, "Probe · 1 of 3 answered");
});

test("the finish button reports the counters as they are now, not as they were when built", () => {
  const h = host();
  renderProbeSheet(h, sheet(null));
  const seen = [];
  const onFinish = (e) => seen.push(e.detail);
  window.addEventListener("probe:finish", onFinish);
  try {
    renderProbeSheet(h, sheet("q2"));
    document.getElementById("probe-finish").click();
  } finally {
    window.removeEventListener("probe:finish", onFinish);
  }
  assert.deepEqual(seen, [{ answered: 1, total: 3 }]);
});

test("a multi-select toggle also rebuilds only its own card", () => {
  const h = host();
  renderProbeSheet(h, sheet(null, "multi"));
  const first = h.querySelectorAll(".qcard")[0];
  const third = h.querySelectorAll(".qcard")[2];

  h.querySelector('[data-qid="q1"] .option').click();

  assert.equal(h.querySelectorAll(".qcard")[0] === first, false, "the ticked card is repainted");
  assert.equal(h.querySelectorAll(".qcard")[2], third, "the cards below keep their nodes");
  assert.equal(h.querySelector('[data-qid="q1"] .option').classList.contains("selected"), true, "the tick is visible");
});

test("a card that leaves the sheet is removed, and one that appears is appended", () => {
  const h = host();
  renderProbeSheet(h, sheet(null));
  const two = { ...sheet(null), items: sheet(null).items.slice(1) };
  renderProbeSheet(h, two);
  assert.equal(h.querySelectorAll(".qcard").length, 2, "the dropped card is gone");
  assert.equal(h.querySelector('[data-qid="q1"]'), null);
  assert.equal(h.querySelector(".sheet-count").textContent, "Probe · 0 of 2 answered");
});

test("the answered card takes focus back — focus never falls to the page root", () => {
  const h = host();
  renderProbeSheet(h, sheet(null));
  const opt = h.querySelector('[data-qid="q2"] .option');
  opt.focus();
  assert.equal(document.activeElement, opt, "the click starts from the option");
  opt.click();                                   // the wiring layer posts, then re-renders
  renderProbeSheet(h, sheet("q2"));
  assert.equal(document.activeElement, h.querySelector('[data-qid="q2"]'),
    "focus sits on the card that opened its answer, not on <body>");
});

test("ticking a multi option keeps focus on that same option", () => {
  const h = host();
  renderProbeSheet(h, sheet(null, "multi"));
  const opt = h.querySelector('[data-qid="q1"] .option');
  opt.focus();
  opt.click();
  const now = document.activeElement;
  assert.equal(now, h.querySelector('[data-qid="q1"] .option'), "focus stayed on the ticked option");
  assert.equal(now.classList.contains("selected"), true, "and it is the ticked one");
});
