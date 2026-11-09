import { test } from "node:test";
import assert from "node:assert/strict";
import {
  toggleSelection,
  formatTimer,
  timerLabel,
  stemClass,
  mockSummary,
  phaseCard,
  isMultiSelect,
  parseCaseStudy,
} from "../web/public/spa-store.js";

test("toggleSelection replaces on single-select and toggles on multi-select", () => {
  const before = new Set(["A"]);
  const single = toggleSelection(before, "C", false);
  assert.deepEqual([...single], ["C"]);
  assert.deepEqual([...before], ["A"], "the input set is not mutated");

  const added = toggleSelection(new Set(["A"]), "C", true);
  assert.deepEqual([...added], ["A", "C"]);
  const removed = toggleSelection(new Set(["A", "C"]), "A", true);
  assert.deepEqual([...removed], ["C"]);
  const lastRemoved = toggleSelection(new Set(["A"]), "A", true);
  assert.deepEqual([...lastRemoved], [], "multi-select can reach an empty selection");
});

test("formatTimer renders m:ss and never goes negative", () => {
  assert.equal(formatTimer(0), "0:00");
  assert.equal(formatTimer(9), "0:09");
  assert.equal(formatTimer(65), "1:05");
  assert.equal(formatTimer(600), "10:00");
  assert.equal(formatTimer(-30), "0:00");
  assert.equal(formatTimer(undefined), "0:00");
  assert.equal(formatTimer(64.9), "1:04", "fractional seconds are floored");
});

test("timerLabel counts down for a timed mock and up otherwise", () => {
  const now = 1_000_000;
  assert.equal(timerLabel({ startedAt: now - 65_000 }, now), "1:05");
  assert.equal(timerLabel({ deadline: now + 65_000, startedAt: now - 5_000 }, now), "1:05 left");
  assert.equal(timerLabel({ deadline: now - 5_000, startedAt: now }, now), "0:00 left", "a passed deadline clamps at zero");
  assert.equal(timerLabel({ deadline: 0, startedAt: 0 }, 0), "0:00");
});

test("stemClass thresholds match the stylesheet classes", () => {
  assert.equal(stemClass(""), "");
  assert.equal(stemClass("x".repeat(220)), "", "220 chars is still default");
  assert.equal(stemClass("x".repeat(221)), "stem-long");
  assert.equal(stemClass("x".repeat(420)), "stem-long");
  assert.equal(stemClass("x".repeat(421)), "stem-xlong");
  assert.equal(stemClass(undefined), "");
});

test("mockSummary reports score, completion, and the timed-out case", () => {
  const plain = mockSummary({ correct: 7, completed: 10, requested: 12, score: 0.7 });
  assert.equal(plain.meta, "7/10 correct · 10/12 completed");
  assert.equal(plain.title, "Test score: 70%");
  assert.ok(plain.note.includes("Requested 12 questions; completed 10."));

  const timedOut = mockSummary({ correct: 3, completed: 5, requested: 10, score: 0.6, timedOut: true });
  assert.ok(timedOut.note.startsWith("Time expired. "));

  const noScore = mockSummary({ correct: 0, completed: 0, requested: 10 });
  assert.equal(noScore.title, "Test complete", "no score key means the run ended early");
  assert.equal(noScore.meta, "0/0 correct · 0/10 completed");
});

test("phaseCard maps every server phase to a card", () => {
  assert.equal(phaseCard("question"), "question");
  assert.equal(phaseCard("submitted"), "question");
  assert.equal(phaseCard("feedback"), "feedback");
  assert.equal(phaseCard("teach"), "teach");
  assert.equal(phaseCard("mock_summary"), "mock");
  assert.equal(phaseCard("idle"), "idle");
  assert.equal(phaseCard(undefined), "idle");
});

test("parseCaseStudy splits scenario tabs from the question", () => {
  const stem = [
    "Case Study 1 - Litware, Inc.",
    "Overview",
    "Litware, Inc. is an online retailer.",
    "Litware uses Azure Active Directory to authenticate users.",
    "Existing Environment",
    "Sales Data",
    "Litware has online sales data.",
    "Data Concerns",
    "You are concerned with negative sales amounts.",
    "Reporting Requirements",
    "- Executives require a visual that shows sales by region.",
    "- The maximum allowed latency is five minutes.",
    "You need to get data from the Microsoft SQL Server tables.",
    "What should you use to configure the connection?",
  ].join("\n");
  const r = parseCaseStudy(stem);
  assert.equal(r.title, "Case Study 1 - Litware, Inc.");
  assert.deepEqual(r.tabs.map((t) => t.label), ["Overview", "Existing Environment", "Requirements"]);
  assert.equal(r.tabs[0].body, "Litware, Inc. is an online retailer.\nLitware uses Azure Active Directory to authenticate users.");
  assert.equal(r.tabs[1].body, "Litware has online sales data.\nYou are concerned with negative sales amounts.");
  assert.equal(r.tabs[2].body, "- Executives require a visual that shows sales by region.\n- The maximum allowed latency is five minutes.");
  assert.equal(r.question, "You need to get data from the Microsoft SQL Server tables.\nWhat should you use to configure the connection?");
});

test("parseCaseStudy keeps the goal sentence when the question starts with You need to", () => {
  const stem = "Case Study 4 - Contoso Ltd 2\nOverview\nContoso makes widgets.\nYou need to create a hierarchy.\nWhat should you create?";
  const r = parseCaseStudy(stem);
  assert.equal(r.question, "You need to create a hierarchy.\nWhat should you create?");
  assert.equal(r.tabs[0].body, "Contoso makes widgets.");
});

test("parseCaseStudy anchors exhibits to their following table/columns references in order", () => {
  const stem = [
    "Case Study 1 - Litware, Inc.",
    "Overview",
    "Litware uses the data sources shown in the following table.",
    "Litware also ships from one warehouse.",
    "Existing Environment",
    "The Orders table contains the following columns.",
    "The Products table contains the following columns.",
    "You need to relate the tables.",
    "What should you create?",
  ].join("\n");
  const r = parseCaseStudy(stem);
  const ov = r.tabs.find((t) => t.id === "overview");
  const env = r.tabs.find((t) => t.id === "environment");
  // The "following table" reference in Overview is exhibit 0; the two
  // "following columns" references in the environment are exhibits 1 and 2.
  assert.deepEqual(ov.segments.map((s) => s.kind), ["text", "exhibit", "text"]);
  assert.equal(ov.segments[1].exhibit, 0);
  assert.deepEqual(env.segments.map((s) => s.kind), ["text", "exhibit", "text", "exhibit"]);
  assert.equal(env.segments[1].exhibit, 1);
  assert.equal(env.segments[3].exhibit, 2);
  // Body remains the plain joined text for backward compatibility.
  assert.equal(ov.body, "Litware uses the data sources shown in the following table.\nLitware also ships from one warehouse.");
});

test("isMultiSelect only trusts an explicit true", () => {
  assert.equal(isMultiSelect({ q: { multi: true } }), true);
  assert.equal(isMultiSelect({ q: { multi: false } }), false);
  assert.equal(isMultiSelect({ q: {} }), false);
  assert.equal(isMultiSelect(null), false);
});

test("mockSummary reports the pass mark, per-domain rows and the misses", () => {
  const summary = mockSummary({
    requested: 10,
    completed: 10,
    correct: 6,
    score: 0.6,
    byDomain: [
      { domain: "model_data", total: 6, correct: 4 },
      { domain: "prepare_data", total: 4, correct: 2 },
    ],
    missed: [{ qid: "q_1", stem: "Which storage mode?", selected: ["A"], answer: ["C"], explanation: "Because X." }],
    pass: { passing: 700, scale: 1000, score: 600, passed: false },
  });
  assert.equal(summary.meta, "6/10 correct · 10/10 completed");
  assert.match(summary.title, /60%/);
  assert.match(summary.title, /below the pass mark/);
  assert.equal(summary.domains.length, 2);
  assert.equal(summary.domains[0].correct, 4);
  assert.equal(summary.missed.length, 1);
  assert.equal(summary.missed[0].answer[0], "C");
  assert.equal(summary.pass.passed, false);
});

test("mockSummary degrades when the exam publishes no pass mark", () => {
  const summary = mockSummary({ requested: 5, completed: 5, correct: 5, score: 1 });
  assert.equal(summary.pass, null);
  assert.match(summary.title, /100%/);
  assert.deepEqual(summary.domains, []);
  assert.deepEqual(summary.missed, []);
});
