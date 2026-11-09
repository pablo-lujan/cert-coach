// Keyless recovery batch 2 — three clear, doc-grounded answers.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();

const items = [
  {
    domain: "prepare_data", node: "transformations", type: "build-list",
    stem: "You use Power Query Editor to preview data. You need to clean and transform the query so that all rows are maintained and error values in the Discount column are replaced with a discount of 0.05, minimizing administrative effort. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Select the Discount column" },
      { value: "B", text: "Change the Discount column data type to Decimal Number" },
      { value: "C", text: "Replace Errors with the value 0.05" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Select the column, set it to a numeric (decimal) type, then Replace Errors with 0.05 — Replace Errors substitutes a value for each error cell while keeping every row (Remove Errors would delete the error rows).",
    source_url: "https://learn.microsoft.com/en-us/power-query/dealing-with-errors",
  },
  {
    domain: "prepare_data", node: "transformations", type: "dropdown",
    stem: "You attempt to create a custom column in Power Query Editor that concatenates a text value and a number using the & operator, and you receive an error. The error is caused by [1], and converting the number to text would produce [2].",
    blanks: [["mismatched data types", "invalid syntax", "a missing column", "an incomplete formula"], ["A1", "A 1", "an error", "a null"]],
    answer: ["mismatched data types", "A1"],
    explanation: "The concatenation operator & requires text operands; mixing text and a number is a data-type mismatch. Converting the number to text lets the expression produce the single text value A1.",
    source_url: "https://learn.microsoft.com/en-us/power-query/dealing-with-errors",
  },
  {
    domain: "prepare_data", node: "connectors_parameters", type: "dropdown",
    stem: "You have a folder that contains 50 JSON files. You need to use Power BI Desktop to make the metadata of the files available as a single dataset, and the solution must NOT store the data of the JSON files. Use the [1] data source, and [2].",
    blanks: [["Folder", "JSON", "Excel Workbook", "Web"], ["Delete the Content column", "Combine files", "Expand the Attribute column", "Filter to .json files"]],
    answer: ["Folder", "Delete the Content column"],
    explanation: "The Folder connector lists each file with its metadata and a binary Content column; deleting the Content column keeps only the file metadata so the JSON data is never stored.",
    source_url: "https://learn.microsoft.com/en-us/power-query/connectors/folder",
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
