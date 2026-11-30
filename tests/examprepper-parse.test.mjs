/**
 * Tests for the pure text-parsing block of engine/examprepper-extractor.js.
 *
 * The extractor is a browser IIFE (it must stay self-contained to be pasted into
 * a console), so the test slices out the marked "PURE TEXT PARSING" region and
 * evaluates it in isolation. That keeps one source of truth: the same code the
 * browser runs is the code under test here.
 *
 * The fixture is a verbatim slice of a real page, pasted by the owner, after
 * every "Show Answer" was clicked on examprepper. It is the evidence that the
 * site has no answer key — only a comments thread.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, "..", "engine", "examprepper-extractor.js"), "utf8");
const begin = src.indexOf("// ── PURE TEXT PARSING (BEGIN)");
const end = src.indexOf("// ── PURE TEXT PARSING (END)");
assert.ok(begin > 0 && end > begin, "PURE TEXT PARSING markers must exist in the extractor");
const block = src.slice(begin, end);
// parseQuestionText reads `clean` and `OPT_LINE`, which are defined just above the
// block — slice those two lines from the same source so there is still one copy.
const cleanDef = src.match(/^[ \t]*const clean = .*$/m)[0];
const optLineDef = src.match(/^[ \t]*const OPT_LINE = .*$/m)[0];
const { votesFromText, pickAnswer, bestComment, threadFromText, interactiveType, stripInteractiveLabel, parseQuestionText } = new Function(`${cleanDef}\n${optLineDef}\n${block}; return { votesFromText, pickAnswer, bestComment, threadFromText, interactiveType, stripInteractiveLabel, parseQuestionText };`)();

const PAGE = `
Question 346
A company recently deployed an application on AWS. The application uses Amazon DynamoDB.

A solutions architect needs to implement a solution to minimize the cost of the table.

Which solution will meet these requirements?

A.

Use AWS Application Auto Scaling to increase capacity during the peak period.

B.

Configure on-demand capacity mode for the table.

C.

Configure DynamoDB Accelerator (DAX) in front of the table.

D.

Configure Amazon ElastiCache in front of the table.

[-]

zhangyu20000
25 points
almost 4 years ago
A is correct. On demand mode is for unknown load pattern, auto scaling is for know burst pattern

[-]

AimarLeo
1 point
almost 3 years ago
But the pattern here is known.. 4 hours peak time etc.. not sure if that would be the write answer

[-]

ccort
16 points
almost 4 years ago
Selected Answer: A

on-demand prices can be 7 times higher, given the options it is better to have reserved WCU and RCU.

[-]

wem
3 points
almost 2 years ago
Selected Answer: B

On-Demand Capacity Mode automatically adjusts to accommodate variable workloads. It eliminates the need to provision RCUs and WCUs.

[-]

Sin_Dan
2 points
about 2 years ago
Selected Answer: B

B is the right answer. Reserved RCU/WCU locks you into fixed cost.

[-]

awsent
1 point
about 3 years ago
Correct Answer: A

Application auto scaling can be used for scheduled scaling for DynamoDB tables and GSIs
`;

test("votes: Selected Answer counts 1, Correct Answer counts 2", () => {
  const v = votesFromText(PAGE);
  assert.equal(v.A, 3, "one Selected (1) + one Correct (2)");
  assert.equal(v.B, 2, "two Selected");
});

test("votes: 'Correct Answer' inside 'Selected Answer' must not double count", () => {
  const v = votesFromText("Selected Answer: C\nSelected Answer: C\n");
  assert.equal(v.C, 2);
  assert.deepEqual(Object.keys(v), ["C"]);
});

test("pickAnswer: plurality wins and confidence is reported", () => {
  const r = pickAnswer(votesFromText(PAGE), new Set(["A", "B", "C", "D"]));
  assert.deepEqual(r.answer, ["A"]);
  assert.equal(r.total, 5);
  assert.ok(r.agreement > 0.5 && r.agreement < 0.7, `agreement was ${r.agreement}`);
});

test("pickAnswer: letters outside the options are ignored", () => {
  // F cannot be an answer when there is no F option, even with the most votes.
  const r = pickAnswer({ A: 3, F: 9 }, new Set(["A", "B", "C", "D"]));
  assert.deepEqual(r.answer, ["A"], "F is not an option, so it cannot win");
  assert.equal(r.total, 3, "the tally is restricted to real options");
  // If the only votes point at a non-option, the item is keyless, not guessed.
  assert.deepEqual(pickAnswer({ F: 9 }, new Set(["A", "B", "C", "D"])).answer, []);
});

test("pickAnswer: too few votes means no key, not a guess", () => {
  assert.deepEqual(pickAnswer({ B: 1 }, new Set(["A", "B"])).answer, []);
  assert.deepEqual(pickAnswer({}, new Set(["A", "B"])).answer, []);
});

test("pickAnswer: split community yields both letters (multi-select shape)", () => {
  const r = pickAnswer({ A: 5, C: 4 }, new Set(["A", "B", "C", "D"]));
  assert.deepEqual(r.answer, ["A", "C"]);
});

test("bestComment: returns a comment body, not a username or a timestamp", () => {
  const c = bestComment(PAGE);
  assert.ok(c.length > 40, "should pick a real comment");
  assert.ok(!/^\d+ points?$/i.test(c));
  assert.ok(!/ago$/i.test(c.slice(-5)), "must not end on a timestamp line");
  assert.ok(!c.includes("zhangyu20000"), "must not include the username line");
});

test("bestComment: prefers the longest body", () => {
  const text = `[-]\nuser1\n5 points\nover 1 year ago\nshort\n[-]\nuser2\n2 points\nover 2 years ago\n${"x ".repeat(200)}`;
  assert.ok(bestComment(text).length > 100);
});

test("threadFromText: parses comments with user, points, age and body", () => {
  const t = threadFromText(PAGE);
  assert.ok(t.length >= 5, `expected several comments, got ${t.length}`);
  const first = t[0];
  assert.equal(first.user, "zhangyu20000");
  assert.equal(first.points, 25);
  assert.match(first.ago, /ago$/);
  assert.match(first.text, /^A is correct/);
  assert.ok(!first.text.includes("Selected Answer"), "the body must not swallow the vote line");
});

test("threadFromText: never includes the question block", () => {
  const t = threadFromText(PAGE);
  assert.ok(!JSON.stringify(t).includes("Amazon DynamoDB."), "stem must not appear in the discussion");
});

test("threadFromText: caps absurd threads", () => {
  const fake = "[-]\nuser\n1 point\nover 1 year ago\nhello".repeat(100);
  assert.equal(threadFromText(fake).length, 40);
});

// PL-300 is ~42% interactive items, which have no A/B/C/D options at all.
test("interactiveType: recognises the lab-style prefixes", () => {
  assert.equal(interactiveType("HOTSPOT - You plan to create the Power BI model shown in the exhibit."), "HOTSPOT");
  assert.equal(interactiveType("DRAG DROP - You have a folder that contains 100 CSV files."), "DRAG DROP");
  assert.equal(interactiveType("DRAG AND DROP - move the items"), "DRAG DROP");
  assert.equal(interactiveType("BUILD LIST - order the steps"), "BUILD LIST");
  assert.equal(interactiveType("CASE STUDY - Contoso Ltd"), "CASE STUDY");
});

test("interactiveType: works on REAL item text, which starts with 'Question N'", () => {
  // This is the exact shape that broke the PL-300 run: the label never starts
  // the string, so an anchored regex matched nothing.
  assert.equal(interactiveType("Question 41 HOTSPOT - You plan to create the Power BI model shown in the exhibit."), "HOTSPOT");
  assert.equal(interactiveType("Question 77 DRAG DROP - You plan to create a report that will display sales data."), "DRAG DROP");
  assert.equal(interactiveType("Question 9   HOTSPOT - extra spaces"), "HOTSPOT");
  assert.equal(stripInteractiveLabel("Question 41 HOTSPOT - You plan to create a model."), "You plan to create a model.");
});

test("interactiveType: ordinary questions are not interactive", () => {
  assert.equal(interactiveType("You have a CSV file that contains user complaints."), null);
  // A stem that merely MENTIONS a hotspot is not one.
  assert.equal(interactiveType("You need to configure a hotspot in the report."), null);
});

test("stripInteractiveLabel: leaves a readable stem", () => {
  assert.equal(stripInteractiveLabel("HOTSPOT - You plan to create a model."), "You plan to create a model.");
  assert.equal(stripInteractiveLabel("DRAG DROP - Move the items."), "Move the items.");
});

// ── DP-700 regression fixture ────────────────────────────────────────────────
// Built from the owner's print-to-PDF of https://www.examprepper.co/exam/73/1
// (page 1 of 23, captured 2026-11-30) — the page the DP-700 crawl will run on.
// Same comment shape as the SAA-C03 fixture above, so the parser is proven on
// this exam's real text before the crawl is launched.
const DP700_PAGE = `
Question 1

You have a Fabric workspace named WorkspaceA and a workspace named WorkspaceB.

You need to ensure that the data analysts can access the gold layer.

What should you do?

A.

Add the DataAnalyst group to the Viewer role for WorkspaceA.

B.

Share the lakehouse with the DataAnalysts group and grant the Build reports on the default semantic model permission.

C.

Share the lakehouse with the DataAnalysts group and grant the Read all SQL Endpoint data permission.

D.

Share the lakehouse with the DataAnalysts group and grant the Read all Apache Spark permission.

Hide Answer

[-]

alqazqzy.asseel
2 points
about 2 months ago
Selected Answer: C

Endpoint data permission.

[-]

juamd
2 points
7 months ago
Selected Answer: C

The system as a whole will follow the medallion architecture, bronze and silver will be in lakehouse1 and gold will be in lakehouse2, so the data analysts must have access only to this one and only though SQL

[-]

Josekonoor
1 point
9 months ago
Selected Answer: C

read all sql end point

[-]

Wipag
1 point
over 1 year ago
Selected Answer: C

This question centers on controlled access to data layers in Fabric. The gold layer is typically exposed through the SQL analytics endpoint of the lakehouse.
`;

test("DP-700: community votes resolve to the gold-layer answer (C)", () => {
  const v = votesFromText(DP700_PAGE);
  assert.equal(v.C, 4, "four Selected Answer: C votes");
  const r = pickAnswer(v, new Set(["A", "B", "C", "D"]));
  assert.deepEqual(r.answer, ["C"]);
  assert.ok(r.agreement === 1, `unanimous, agreement was ${r.agreement}`);
});

test("DP-700: the thread parses into user / points / age / body", () => {
  const t = threadFromText(DP700_PAGE);
  assert.equal(t.length, 4);
  assert.equal(t[0].user, "alqazqzy.asseel");
  assert.equal(t[0].points, 2);
  assert.match(t[0].ago, /ago$/);
  assert.equal(t[0].text, "Endpoint data permission.");
  assert.ok(!JSON.stringify(t).includes("What should you do?"), "the stem must not leak into the thread");
});

test("DP-700: HOTSPOT items (page 1 Q3) are recognised", () => {
  const t = interactiveType("Question 3 HOTSPOT\n\nYou have a Fabric workspace named Workspace1_DEV that contains the following items:");
  assert.equal(t, "HOTSPOT");
});

test("DP-700: bestComment drops the vote line and keeps the reasoning", () => {
  const c = bestComment(DP700_PAGE);
  assert.ok(c.length > 40, "picks a real comment");
  assert.ok(!c.includes("Selected Answer"), "the vote line is metadata, not reasoning");
  assert.ok(!/^\d+\s+points?$/i.test(c));
});

// The DP-700 page prints each choice as a two-column table, so the letter and the
// text arrive on separate lines. Both used to be dropped, which left the item with
// no options and misclassified it as interactive.
test("DP-700: a choice split across two lines (letter, then text) still parses", () => {
  const raw = `Question 4

You have a Fabric deployment pipeline that uses three workspaces named Dev, Test, and Prod.

You need to deploy an eventhouse as part of the deployment process.

What should you use to add the eventhouse to the deployment process?

A.
GitHub Actions
B.
a deployment pipeline
C.
an Azure DevOps pipeline

Hide Answer`;
  const r = parseQuestionText(raw);
  assert.deepEqual(r.options.map((o) => o.value), ["A", "B", "C"]);
  assert.equal(r.options[0].text, "GitHub Actions");
  assert.equal(r.options[2].text, "an Azure DevOps pipeline");
  assert.match(r.question, /What should you use to add the eventhouse/);
  assert.ok(!r.question.includes("GitHub Actions"), "options must not leak into the stem");
});

