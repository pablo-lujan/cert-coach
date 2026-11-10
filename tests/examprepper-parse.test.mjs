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
const { votesFromText, pickAnswer, bestComment, threadFromText, interactiveType, stripInteractiveLabel } = new Function(`${block}; return { votesFromText, pickAnswer, bestComment, threadFromText, interactiveType, stripInteractiveLabel };`)();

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
