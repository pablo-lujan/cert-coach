// Spanish keyless recovery — batch 2.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();
const PRO = ["Power BI Pro", "Power BI Free", "Power BI Premium Per User", "Fabric F64 capacity"];

const items = [
  // Q272 — mobile dashboard (build-list)
  {
    type: "build-list", domain: "manage_secure", node: "distribution",
    stem: "You need to build a dashboard that will frequently be viewed in portrait mode on phones. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Pin visuals from existing reports to a dashboard" },
      { value: "B", text: "Open the dashboard" },
      { value: "C", text: "Edit > Mobile layout" },
      { value: "D", text: "Rearrange and resize the tiles for the phone's portrait view" },
    ],
    answer: ["A", "B", "C", "D"],
    explanation: "Pin the visuals, open the dashboard, switch to Mobile layout, then rearrange and resize tiles for portrait.",
    url: "https://learn.microsoft.com/en-us/power-bi/create-reports/service-create-dashboard-mobile-phone-view",
  },
  // Q290 — RLS case (build-list)
  {
    type: "build-list", domain: "manage_secure", node: "rls_security",
    stem: "Business-unit analysts must see only their own unit's profit-and-loss data and be able to build their own reports from it. Place the actions in the correct order.",
    options: [
      { value: "A", text: "In Power BI Desktop, create an RLS role with a DAX filter by business unit" },
      { value: "B", text: "Publish the model" },
      { value: "C", text: "In the service, add the analysts (or their groups) to the role" },
      { value: "D", text: "Grant them Build permission on the profit-and-loss dataset" },
    ],
    answer: ["A", "B", "C", "D"],
    explanation: "Define the role, publish, assign members in the service, and grant Build permission so they can create their own reports.",
    url: "https://learn.microsoft.com/en-us/power-bi/enterprise/row-level-security",
  },
  // Q292 — visuals (dropdown)
  {
    type: "dropdown", domain: "visualize_analyze", node: "visual_selection",
    stem: "A quarterly profit report must emphasize the percentage of total profit by product category (in dollars and as a percentage) and compare profit margins across sales regions. For the category share use a [1]; for the regional margin comparison use a [2].",
    blanks: [["Donut chart", "Line chart", "Scatter chart", "Matrix"], ["Clustered bar chart", "Donut chart", "Pie chart", "Card"]],
    answer: ["Donut chart", "Clustered bar chart"],
    explanation: "A donut/pie shows each category's share of the total (value + percentage); a clustered bar/column chart compares margins across regions.",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualizations-overview",
  },
  // Q293 — unpivot financial (build-list)
  {
    type: "build-list", domain: "prepare_data", node: "transformations",
    stem: "An Excel source stores period columns across the top. You need visualizations over time and year-over-year calculations. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Use the first row as headers" },
      { value: "B", text: "Unpivot the period columns" },
      { value: "C", text: "Rename the Attribute and Value columns" },
      { value: "D", text: "Change the data types to Date and Number" },
    ],
    answer: ["A", "B", "C", "D"],
    explanation: "Promote headers, unpivot the period columns so measures are in rows over time, rename the generated columns, then set proper data types.",
    url: "https://learn.microsoft.com/en-us/power-query/unpivot-column",
  },
  // Q298 — IF active store
  {
    type: "dropdown", domain: "model_data", node: "calculated_columns_tables",
    stem: "Active Store Name must return Store Name when Status = \"A\", otherwise \"Inactive - \" prefixed to Store Name. Complete the DAX: Active Store Name = [1]( Stores[Status] = \"A\", Stores[Store Name], \"Inactive - \" & Stores[Store Name] ).",
    blanks: [["IF", "SWITCH", "IFERROR", "COALESCE"]],
    answer: ["IF"],
    explanation: "IF returns the second argument when the condition is true, else the third argument.",
    url: "https://learn.microsoft.com/en-us/dax/if-function-dax",
  },
  // Q301 — CALENDAR MIN/MAX
  {
    type: "dropdown", domain: "model_data", node: "date_table",
    stem: "You need a calculated date table covering the date range of both Sales and Forecast. Complete the DAX: Calendar = CALENDAR( [1]( MIN(Sales[Date]), MIN(Forecast[Date]) ), [2]( MAX(Sales[Date]), MAX(Forecast[Date]) ) ).",
    blanks: [["MIN", "MAX", "MINX", "MAXX"], ["MAX", "MIN", "MAXX", "MINX"]],
    answer: ["MIN", "MAX"],
    explanation: "MIN and MAX with two scalar arguments return the earliest and latest date across both tables.",
    url: "https://learn.microsoft.com/en-us/dax/min-function-dax",
  },
  // Q302 — SWITCH
  {
    type: "dropdown", domain: "model_data", node: "dax_measures_calculate",
    stem: "Opportunity[Qualification] holds values from 0 to 1. Score opportunities Low/Medium/High. Complete the DAX: = [1]( TRUE(), Opportunity[Qualification] < 0.33, \"Low\", Opportunity[Qualification] < [2], \"Medium\", \"High\" ).",
    blanks: [["SWITCH", "IF", "IFS", "CHOOSE"], ["0.66", "0.5", "0.75", "1"]],
    answer: ["SWITCH", "0.66"],
    explanation: "SWITCH(TRUE(), …) evaluates conditions in order and returns the first that is true; the Medium band is 0.33 to 0.66.",
    url: "https://learn.microsoft.com/en-us/dax/switch-function-dax",
  },
  // Q303 — tile insights (build-list)
  {
    type: "build-list", domain: "manage_secure", node: "distribution",
    stem: "DashboardA has a tile TileA (a treemap). You need to give users additional tiles related to TileA's content. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Open TileA's ellipsis (...) menu" },
      { value: "B", text: "Select View insights (Quick insights)" },
      { value: "C", text: "Pin the insight visuals to the dashboard" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Open the tile menu, view its insights, and pin the useful insight visuals to the dashboard.",
    url: "https://learn.microsoft.com/en-us/power-bi/create-reports/service-insights",
  },
  // Q310 — percent of total
  {
    type: "dropdown", domain: "model_data", node: "dax_measures_calculate",
    stem: "You need a measure for the percentage of revenue by product category. Complete the DAX: Category % = DIVIDE( SUM(Revenue[Amount]), CALCULATE( SUM(Revenue[Amount]), [1]( Product[Category] ) ) ).",
    blanks: [["ALL", "ALLEXCEPT", "ALLSELECTED", "REMOVEFILTERS"]],
    answer: ["ALL"],
    explanation: "ALL removes the category filter so the denominator is the grand total, and DIVIDE avoids division-by-zero.",
    url: "https://learn.microsoft.com/en-us/dax/all-function-dax",
  },
  // Q311 — visible/hide/remove
  {
    type: "dropdown", domain: "model_data", node: "model_performance",
    stem: "A report needs only Order_amount, Order_date, and Full_name. To minimize the published dataset size, for columns used in relationships you should [1], and for unused columns you should [2].",
    blanks: [["Hide them", "Remove them", "Keep them visible", "Rename them"], ["Remove them", "Hide them", "Keep them visible", "Rename them"]],
    answer: ["Hide them", "Remove them"],
    explanation: "Relationship keys cannot be deleted, so hide them; unused columns can be removed to reduce model size.",
    url: "https://learn.microsoft.com/en-us/power-bi/guidance/import-modeling-data-reduction",
  },
  // Q314 — semi-additive LASTDATE
  {
    type: "dropdown", domain: "model_data", node: "dax_measures_calculate",
    stem: "Inventory is recorded daily; the correct quantity for a month is the last recorded value of that month. Complete the DAX: Inventory Qty = CALCULATE( SUM(Inventory[Quantity]), [1]( 'Date'[Date] ) ).",
    blanks: [["LASTDATE", "MAX", "LASTNONBLANK", "MIN"]],
    answer: ["LASTDATE"],
    explanation: "LASTDATE returns the last date in the current period, so the measure reads the closing balance instead of summing daily quantities.",
    url: "https://learn.microsoft.com/en-us/dax/lastdate-function-dax",
  },
  // Q317 — profile text length (build-list)
  {
    type: "build-list", domain: "prepare_data", node: "data_profiling_cleaning",
    stem: "You need to find the maximum length of each value in a Location Name column without modifying the data. Place the actions in the correct order.",
    options: [
      { value: "A", text: "On the View tab, enable Column profile" },
      { value: "B", text: "Select the Location Name column" },
      { value: "C", text: "In the value distribution, choose the ellipsis (...) > Group by > Text length" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Enable column profiling, select the column, then group the value distribution by text length to see lengths without creating columns.",
    url: "https://learn.microsoft.com/en-us/power-query/data-profiling-tools",
  },
  // Q319 — licenses
  {
    type: "dropdown", domain: "manage_secure", node: "distribution",
    stem: "Twenty sales users will access a published app, modify reports in a workspace, and share dashboards from My workspace. Using the cheapest licenses that suffice in shared capacity: accessing the app requires [1], editing reports requires [2], and sharing dashboards requires [3].",
    blanks: [PRO, PRO, PRO],
    answer: ["Power BI Pro", "Power BI Pro", "Power BI Pro"],
    explanation: "In shared capacity, viewing an app, editing workspace reports, and sharing dashboards all require Power BI Pro; Free only covers personal content or Premium/Fabric F64+ capacity.",
    url: "https://learn.microsoft.com/en-us/power-bi/enterprise/service-admin-licensing-organization",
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
    verification: { status: "confirmed", confidence: "high", source_url: it.url, note: "Recovered Spanish keyless item (translated); answer from the simulator solution and verified against the official doc.", checked_at: now, pass: "recovered-keyless" },
  });
  added++;
}
fs.writeFileSync(p, JSON.stringify(bank, null, 2) + "\n");
console.log("added:", added);
