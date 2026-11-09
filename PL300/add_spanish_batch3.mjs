// Spanish keyless recovery — batch 3 (final clear items).
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();

const items = [
  {
    type: "dropdown", domain: "manage_secure", node: "distribution",
    stem: "You need to create a PivotTable report in Excel that uses a published datasetA as its data source, refreshes with the latest service data, and exposes all visible data. Connect Excel using [1]; the element of datasetA that is incompatible with the Excel connection is [2].",
    blanks: [["Analyze in Excel", "Export underlying data", "Download the .pbix", "Connect to a live data source"], ["implicit measures", "explicit measures", "calculated columns", "relationships"]],
    answer: ["Analyze in Excel", "implicit measures"],
    explanation: "Analyze in Excel connects Excel to the published model as an OLAP source; Excel can only aggregate explicit measures, so numeric columns that summarize only implicitly cannot be dragged to Values.",
    url: "https://learn.microsoft.com/en-us/power-bi/connect-data/service-datasets-build-permissions",
  },
  {
    type: "dropdown", domain: "model_data", node: "time_intelligence",
    stem: "You need a measure for the year-over-year change ratio compared to the same month of the previous year. Complete the DAX: VAR PY = CALCULATE( [Revenue], [1]( 'Date'[Date] ) ) RETURN [2]( [Revenue] - PY, PY ).",
    blanks: [["SAMEPERIODLASTYEAR", "DATEADD", "PARALLELPERIOD", "DATESYTD"], ["DIVIDE", "SUM", "CALCULATE", "IFERROR"]],
    answer: ["SAMEPERIODLASTYEAR", "DIVIDE"],
    explanation: "SAMEPERIODLASTYEAR shifts to the same period last year; DIVIDE computes the ratio and avoids division-by-zero when there is no prior year.",
    url: "https://learn.microsoft.com/en-us/dax/sameperiodlastyear-function-dax",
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
    verification: { status: "confirmed", confidence: "high", source_url: it.url, note: "Recovered Spanish keyless item (translated); answer from the simulator solution and verified against the official doc.", checked_at: now, pass: "recovered-keyless" },
  });
  added++;
}
fs.writeFileSync(p, JSON.stringify(bank, null, 2) + "\n");
console.log("added:", added);
