import { test } from "node:test";
import assert from "node:assert/strict";
import { makeRepairer, repairDump, splitSqlKeywords } from "../engine/core/text-repair.mjs";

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
