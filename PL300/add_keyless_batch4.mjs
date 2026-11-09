// Keyless recovery batch 4 — Q196, Q222, Q199.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();

const items = [
  {
    domain: "model_data", node: "star_schema_model", type: "dropdown",
    stem: "You are designing a star schema data model with four tables: Date, Patient, Test, and Test Result. Test Result holds one row per administered test (date, test key, patient key, result value, comments). The fact table is [1], and the surrogate key in the Patient table is [2].",
    blanks: [["Test Result", "Date", "Patient", "Test"], ["Patient key", "Patient source ID", "Date of birth", "Last name"]],
    answer: ["Test Result", "Patient key"],
    explanation: "The fact table stores the measured events (Test Result: one row per administered test with the result value); Patient key is the surrogate key, whereas Patient source ID is the natural key from the source system.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/guidance/star-schema",
  },
  {
    domain: "model_data", node: "star_schema_model", type: "build-list",
    stem: "Report developers say a data model is too complex. It has Sales_Region, Region_Manager, Manager, and Sales_Manager tables with one-to-one relationships. You need to denormalize the model into a single table, keeping only managers associated with a sales region. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Merge Region_Manager and Manager using an inner join" },
      { value: "B", text: "Merge Sales_Region and Region_Manager using an inner join" },
      { value: "C", text: "Merge Sales_Region and Sales_Manager using an inner join" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Inner joins keep only matching rows, so each merge drops managers or sales managers with no region; the three merges flatten the tables into a single denormalized table.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-shape-and-combine-data",
  },
  {
    domain: "model_data", node: "model_performance", type: "dropdown",
    stem: "A Power BI semantic model has a Sales table with 10 million records; the related report displays weekly sales per region. To minimize the size of the model, for the CustomerID column you should [1], and for the PurchaseDateTime column you should [2].",
    blanks: [["Remove the column", "Change it to text", "Hide the column", "Mark it as a key"], ["Split into separate Date and Time columns and keep only Date", "Keep it as Date/Time", "Change it to text", "Split into Year and Month columns"]],
    answer: ["Remove the column", "Split into separate Date and Time columns and keep only Date"],
    explanation: "Weekly-per-region analysis needs neither CustomerID nor the time-of-day, so remove the unused high-cardinality CustomerID and split the date/time (dropping the time part) to reduce cardinality and model size.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/guidance/import-modeling-data-reduction",
  },
];

const p = "PL300/bank.json";
const bank = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const seen = new Set(bank.map((q) => q.id));
let added = 0;
for (const it of items) {
  const qid = id(it.stem);
  if (seen.has(qid)) { console.log("skip:", qid.slice(0, 12)); continue; }
  bank.push({
    id: qid, domain: it.domain, node: it.node, type: it.type, stem: it.stem,
    options: it.type === "dropdown" ? null : it.options,
    blanks: it.type === "dropdown" ? it.blanks.map((b) => ({ options: b.map((v) => ({ value: v, text: v })) })) : null,
    targets: null,
    answer: it.answer, gradeable: true, multi: false,
    explanation: it.explanation,
    verification: { status: "confirmed", confidence: "high", source_url: it.source_url, note: "Recovered keyless exam item; answer found via examtopics and verified against the official doc.", checked_at: now, pass: "recovered-keyless" },
  });
  added++;
}
fs.writeFileSync(p, JSON.stringify(bank, null, 2) + "\n");
console.log("added:", added);
