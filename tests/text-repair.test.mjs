import { test } from "node:test";
import assert from "node:assert/strict";
import { makeRepairer, repairDump, splitSqlKeywords, splitSentenceBoundaries } from "../engine/core/text-repair.mjs";

const repairer = (corpus) => makeRepairer(corpus);

test("SQL: keywords fused to the previous word get a space", () => {
  assert.equal(
    splitSqlKeywords("SELECT a number_of_ordersFROM customersJOIN ordersON x"),
    "SELECT a number_of_orders FROM customers JOIN orders ON x"
  );
});

test("OCR: 'ji' repairs only when the corpus spells the real word", () => {
  const r = repairer(["customer_name", "customerjiame", "SELECT customer_name"]);
  assert.equal(r.one("customerjiame"), "customer_name");
  // no `customer_name` anywhere → no repair, no guessing
  assert.equal(repairer(["customerjiame"]).one("customerjiame"), "customerjiame");
});

test("OCR: '!' repairs to '1' when that entity name exists", () => {
  const r = repairer(["Workspace1", "Tenant1", "Workspace!", "Tenant!"]);
  assert.equal(r.one("Workspace!"), "Workspace1");
  assert.equal(r.one("Tenant!"), "Tenant1");
});

test("OCR: lowercase word with a stray digit is repaired", () => {
  const r = repairer(["that", "tha1"]);
  assert.equal(r.one("tha1"), "that");
});

test("REGRESSION: legitimate exam entity names are never rewritten", () => {
  // An earlier "one letter away from a known word" rule turned these into
  // Lakehousel / Tablet inside real banks. They must survive untouched.
  const r = repairer(["Lakehouse1", "Table1", "Model1", "Workspace1", "App1", "Group1", "User1", "Report1"]);
  for (const t of ["Lakehouse1", "Table1", "Model1", "Workspace1", "App1", "Group1", "User1", "Report1"]) {
    assert.equal(r.one(t), t, `${t} must not change`);
  }
});

test("REGRESSION: ordinary English with '!' is left alone", () => {
  const r = repairer(["correct!", "QED!", "good luck!"]);
  for (const t of ["correct!", "QED!", "good luck!"]) assert.equal(r.one(t), t);
});

test("repairDump: touches stems/options/explanations and reports the fixes", () => {
  const dump = {
    questions: [
      {
        question: "A workspace named Workspace! has a column customerjiame. Workspace1 exists.",
        options: [{ value: "A", text: "SELECT customerjiameFROM t" }, { value: "B", text: "no" }],
        explanation: "Use customer_name.",
      },
    ],
  };
  const report = repairDump(dump);
  assert.equal(dump.questions[0].question, "A workspace named Workspace1 has a column customer_name. Workspace1 exists.");
  assert.equal(dump.questions[0].options[0].text, "SELECT customer_name FROM t");
  assert.ok(report.fixes["customerjiame → customer_name"] >= 1);
  assert.ok(report.fixes["Workspace! → Workspace1"] >= 1);
});

test("repairDump --dry reports without writing", () => {
  const dump = { questions: [{ question: "customerjiame", options: [], explanation: "" }] };
  const before = dump.questions[0].question;
  repairDump(dump, { dry: true });
  assert.equal(dump.questions[0].question, before);
});

test("sentences: a fused sentence boundary gets its space back", () => {
  assert.equal(splitSentenceBoundaries("rather than SQL.Which connector?"), "rather than SQL. Which connector?");
  assert.equal(splitSentenceBoundaries("Requirements:Parallel processing is needed"), "Requirements: Parallel processing is needed");
});

test("sentences: URLs, domains, filenames, decimals and acronyms survive", () => {
  const keep = [
    "See https://docs.aws.amazon.com/x.Then continue",
    "Amazon.com stays",
    "The file report.csv stays",
    "Version 3.14 stays",
    "Initials U.S.A remain",
    "Acronym AWS.S3 intact",
    "Prices 1,000 stay",
  ];
  for (const t of keep) assert.equal(splitSentenceBoundaries(t), t, `${t} must not change`);
});

test("sentences: IAM actions and ARNs are never split", () => {
  for (const t of ["denying backup:DeleteRecoveryPoint to all", "allow s3:GetObject on the bucket", "arn:aws:iam::123456789012:role/x"]) {
    assert.equal(splitSentenceBoundaries(t), t, `${t} must not change`);
  }
});

test("sentences: Power Query / DAX function names are never split", () => {
  // `Table.Max` is a function, not the end of a sentence. Splitting it rewrote
  // 6 DP-600 options and 2 PL-300 explanations before this guard existed.
  for (const t of ["= Table.Max(Source, \"units\")", "List.Select and Text.EndsWith", "CodeDeployDefault.OneAtATime"]) {
    assert.equal(splitSentenceBoundaries(t), t, `${t} must not change`);
  }
  assert.equal(splitSentenceBoundaries("SQL.Which option"), "SQL. Which option");
});

test("sentences: a one-letter sentence opener gets its space; initials do not", () => {
  // `Region.A solutions architect` was the most common unsplit case in SAP-C03
  // (82 stems): the old rule required Upper+lower straight after the stop.
  assert.equal(splitSentenceBoundaries("the ap-east-1 Region.A solutions architect"), "the ap-east-1 Region. A solutions architect");
  assert.equal(splitSentenceBoundaries("a VPC.A backup of the EC2"), "a VPC. A backup of the EC2");
  assert.equal(splitSentenceBoundaries("Initials U.S.A remain"), "Initials U.S.A remain");
});

test("sentences: a table named Date is not the Date. namespace", () => {
  assert.equal(splitSentenceBoundaries("tables named Sales and Date.The Sales table"), "tables named Sales and Date. The Sales table");
  assert.equal(splitSentenceBoundaries("= Table.Max(Source)"), "= Table.Max(Source)");
});

test("OCR: a trailing digit on a resource name is never turned into a letter", () => {
  // `storage1` became `storagel` in DP-600, because another damaged item had
  // polluted the corpus with that spelling. A digit AFTER the letters is an
  // entity name in every Microsoft exam; only a digit INSIDE the word is damage.
  const r = repairer(["storagel", "storage1", "tha1", "that"]);
  assert.equal(r.one("storage1"), "storage1");
  assert.equal(r.one("tha1"), "that");
});
