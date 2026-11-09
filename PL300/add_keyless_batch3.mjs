// Keyless recovery batch 3 — Q201, Q208, Q220.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();

const items = [
  {
    domain: "prepare_data", node: "data_profiling_cleaning", type: "dropdown",
    stem: "A Power BI semantic model contains values that display as errors. You need to use data profiling features in Power Query to preview the data and identify the issues. To gain insight into the number of errors in the model, enable [1]; to resolve the errors, use [2].",
    blanks: [["Column quality", "Column distribution", "Column profile", "Data view"], ["Replace errors", "Remove errors", "Keep errors", "Filter to errors"]],
    answer: ["Column quality", "Replace errors"],
    explanation: "Column quality labels each value as Valid/Error/Empty and shows the error count; the ellipsis quick action Replace errors substitutes a value for each error cell without deleting rows.",
    source_url: "https://learn.microsoft.com/en-us/power-query/data-profiling-tools",
  },
  {
    domain: "prepare_data", node: "connectors_parameters", type: "dropdown",
    stem: "You plan to use Power Query Editor to get data from an API that returns a JSON response, using a username and password for the API. Use the [1] data source with [2] authentication.",
    blanks: [["Web", "OData feed", "JSON file", "Blank query"], ["Basic", "Anonymous", "Windows", "Organizational"]],
    answer: ["Web", "Basic"],
    explanation: "A REST API returning JSON is reached with the Web connector; a username and password pair is Basic authentication.",
    source_url: "https://learn.microsoft.com/en-us/power-query/connectors/web",
  },
  {
    domain: "model_data", node: "time_intelligence", type: "dropdown",
    stem: "You have a Power BI model with a Sales table and a related date table. Sales contains a measure named Total Sales. You need a measure that calculates the total sales from the equivalent month of the previous year. Complete the DAX: [1]( [Total Sales], [2]( [3] ) ).",
    blanks: [["CALCULATE", "CALCULATETABLE", "SUMX", "FILTER"], ["SAMEPERIODLASTYEAR", "DATEADD", "PARALLELPERIOD", "DATESYTD"], ["'Date'[Date]", "Sales[OrderDate]", "'Date'[DateKey]", "TODAY()"]],
    answer: ["CALCULATE", "SAMEPERIODLASTYEAR", "'Date'[Date]"],
    explanation: "CALCULATE applies a modified filter context; SAMEPERIODLASTYEAR shifts the current dates back one year (same period last year); the dates must come from the marked date table 'Date'[Date].",
    source_url: "https://learn.microsoft.com/en-us/dax/sameperiodlastyear-function-dax",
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
    options: null,
    blanks: it.blanks.map((b) => ({ options: b.map((v) => ({ value: v, text: v })) })),
    targets: null,
    answer: it.answer, gradeable: true, multi: false,
    explanation: it.explanation,
    verification: { status: "confirmed", confidence: "high", source_url: it.source_url, note: "Recovered keyless exam item; answer found via examtopics and verified against the official doc.", checked_at: now, pass: "recovered-keyless" },
  });
  added++;
}
fs.writeFileSync(p, JSON.stringify(bank, null, 2) + "\n");
console.log("added:", added);
