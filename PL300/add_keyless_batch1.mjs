// Author three more recovered exam items whose answers are clear and doc-grounded
// (found via examtopics + official Learn docs). Q171 is a drag-drop (ordered steps);
// Q182/Q183 are hotspot "use the drop-down menus" (dropdown) items.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();

const items = [
  {
    domain: "prepare_data", node: "power_query_engine", type: "build-list",
    stem: "You have a Microsoft Excel workbook that contains two sheets named Sheet1 and Sheet2. Sheet1 contains a table named Table1 and Sheet2 contains a table named Table2. You need to use Power Query Editor to combine the products from Table1 and Table2 into a single column that contains no duplicate values. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Load Table1 and Table2 into Power Query Editor" },
      { value: "B", text: "Append Table2 to Table1" },
      { value: "C", text: "Remove duplicates from the Product column" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Load both tables, append Table2 to Table1 (append adds rows), then remove duplicates from the Product column to get one column of unique products.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-shape-and-combine-data",
  },
  {
    domain: "prepare_data", node: "connectors_parameters", type: "dropdown",
    stem: "You have three Azure SQL databases (dev, uat, prod) with identical tables and columns. You plan to build a single PBIX file that consumes data from the database corresponding to each lifecycle stage, without using Power BI deployment pipelines, minimizing administrative effort. Create [1] parameter(s) of type [2] to switch the connection.",
    blanks: [["One", "Two", "Three", "Four"], ["Text", "Number", "Date", "Binary"]],
    answer: ["One", "Text"],
    explanation: "A single Text parameter (e.g. Environment with a List of values dev/uat/prod) concatenated into the Sql.Database call switches server and database with minimal effort; parameters are the documented way to store connection details.",
    source_url: "https://learn.microsoft.com/en-us/power-query/power-query-query-parameters",
  },
  {
    domain: "prepare_data", node: "connectors_parameters", type: "dropdown",
    stem: "You are using Power BI Desktop to connect to an Azure SQL database. In the connection dialog, the default command timeout is [1] minutes, and clearing 'Navigate using full hierarchy' makes the navigator show [2].",
    blanks: [["10", "5", "30", "60"], ["only tables with data", "all tables including empty ones", "only views", "only the selected schema"]],
    answer: ["10", "only tables with data"],
    explanation: "Command timeout defaults to 10 minutes; Navigate using full hierarchy, when checked, shows the complete hierarchy, and when cleared shows only tables whose columns and rows contain data.",
    source_url: "https://learn.microsoft.com/en-us/power-query/connectors/azure-sql-database",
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
