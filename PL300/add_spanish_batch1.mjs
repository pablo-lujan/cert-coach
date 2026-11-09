// Spanish keyless recovery — batch 1. Items whose `mine` solution field gives a
// definitive, doc-grounded answer (translated). Marked confirmed with the doc URL.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");
const now = new Date().toISOString();
const YESNO = ["Yes", "No"];

// Each item: type, domain, node, stem (with [n] blanks), options OR blanks, answer, explanation, url.
const items = [
  // Q240 — GENERATESERIES
  {
    type: "dropdown", domain: "model_data", node: "calculated_columns_tables",
    stem: "You need a calculated table named Numbers containing every integer from -100 to 100. Complete the DAX: Numbers = [1](-100, 100, 1).",
    blanks: [["GENERATESERIES", "CALENDAR", "CALENDARAUTO", "SELECTCOLUMNS"]],
    answer: ["GENERATESERIES"],
    explanation: "GENERATESERIES returns a one-column table of values between the start and end (inclusive) at the given increment.",
    url: "https://learn.microsoft.com/en-us/dax/generateseries-function-dax",
  },
  // Q248 — join types
  {
    type: "dropdown", domain: "prepare_data", node: "power_query_engine",
    stem: "You import Customers, Address, and Country. Not every customer has an address, but every address has a country. To combine the three into one query with the best refresh performance, merge Customers with Address using a [1], and Address with Country using an [2].",
    blanks: [["Left outer join", "Inner join", "Right outer join", "Full outer join"], ["Inner join", "Left outer join", "Right outer join", "Full outer join"]],
    answer: ["Left outer join", "Inner join"],
    explanation: "Customers without an address must be kept, so use a left outer join; every address has a country, so an inner join keeps only matching rows and is the most efficient.",
    url: "https://learn.microsoft.com/en-us/power-query/merge-queries-left-outer",
  },
  // Q255 — RANKX Dense
  {
    type: "dropdown", domain: "model_data", node: "dax_measures_calculate",
    stem: "You need a measure that ranks items by Quantity without skipping numbers on ties, and shows a blank total when nothing is filtered. Complete the DAX: IF( ISINSCOPE(Item[Item]), [1]( ALL(Item[Item]), [Quantity], , [2], Dense ) ).",
    blanks: [["RANKX", "RANK.EQ", "TOPN", "MAXX"], ["DESC", "ASC", "SKIP", "BLANK"]],
    answer: ["RANKX", "DESC"],
    explanation: "ISINSCOPE returns FALSE on the total row so it stays blank; RANKX over ALL(Item) ranks against all items, DESC orders descending, and Dense does not skip positions on ties.",
    url: "https://learn.microsoft.com/en-us/dax/rankx-function-dax",
  },
  // Q257 — relationships
  {
    type: "dropdown", domain: "model_data", node: "relationships",
    stem: "A model has Product, Sales, and Salesperson tables. Measure1 = DISTINCTCOUNT(Sales[ProductID]) must show the count of products sold by each salesperson. Configure Sales→Product as [1] with [2] filtering, and Sales→Salesperson as [3] with [4] filtering.",
    blanks: [["Many-to-one", "One-to-many", "Many-to-many", "One-to-one"], ["Single", "Both"], ["Many-to-one", "One-to-many", "Many-to-many", "One-to-one"], ["Single", "Both"]],
    answer: ["Many-to-one", "Single", "Many-to-one", "Single"],
    explanation: "Both relationships are many-to-one with single-direction filtering; a filter from Salesperson reaches Sales, and DISTINCTCOUNT counts the products sold per salesperson without bidirectional filtering.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand",
  },
  // Q258 — JSON import (build-list)
  {
    type: "build-list", domain: "prepare_data", node: "transformations",
    stem: "You are building a dataset from a JSON file containing an array of documents. You need to import the attributes of all documents as columns, so date attributes can be used as date hierarchies. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Get data from the JSON file" },
      { value: "B", text: "Convert the list to a table and expand the records into columns" },
      { value: "C", text: "Change the date attributes to the Date data type" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Connect to the JSON, expand the array records into columns, then set date columns to the Date type so Power BI can build date hierarchies.",
    url: "https://learn.microsoft.com/en-us/power-query/connectors/json",
  },
  // Q263 — remove columns + change type
  {
    type: "dropdown", domain: "model_data", node: "model_performance",
    stem: "ModelA is too large. ReportA (the only report connected to it) uses only OrderID, OrderDate, CustomerID, and ShippingAddress. To optimize and reduce the size of ModelA you should [1], and change OrderDate from Text to [2].",
    blanks: [["Remove the unused columns", "Hide the unused columns", "Keep all columns", "Add calculated columns"], ["Date", "Text", "Whole Number", "DateTime"]],
    answer: ["Remove the unused columns", "Date"],
    explanation: "Remove columns the report does not use; date and numeric types compress far better than text, so set OrderDate to Date.",
    url: "https://learn.microsoft.com/en-us/power-bi/guidance/import-modeling-data-reduction",
  },
  // Q276 — gateway (build-list)
  {
    type: "build-list", domain: "manage_secure", node: "gateway_refresh",
    stem: "You publish a dataset that connects to an on-premises SQL Server and must refresh daily. Place the actions in the correct order so the Power BI service can reach the database and refresh.",
    options: [
      { value: "A", text: "Install the on-premises data gateway (standard mode) on a machine that can reach SQL Server" },
      { value: "B", text: "Add the SQL Server data source to the gateway with its credentials" },
      { value: "C", text: "Assign the gateway connection to the semantic model" },
      { value: "D", text: "Configure a daily scheduled refresh" },
    ],
    answer: ["A", "B", "C", "D"],
    explanation: "Install the gateway, register the data source, bind the dataset to it, then schedule the daily refresh.",
    url: "https://learn.microsoft.com/en-us/power-bi/connect-data/service-gateway-onprem",
  },
  // Q283 — duplicate email DAX
  {
    type: "dropdown", domain: "model_data", node: "dax_measures_calculate",
    stem: "Several Customer records share the same Email Address. You need a calculated column that flags duplicate email addresses. Complete the DAX: IF( CALCULATE( COUNTROWS(Customer), [1](Customer, Customer[Email Address]) ) > 1, \"Duplicate\", \"Unique\" ).",
    blanks: [["ALLEXCEPT", "ALL", "ALLSELECTED", "FILTER"]],
    answer: ["ALLEXCEPT"],
    explanation: "ALLEXCEPT removes all row filters except the Email Address, so CALCULATE counts the rows sharing that email.",
    url: "https://learn.microsoft.com/en-us/dax/allexcept-function-dax",
  },
  // Q284 — Word Cloud (build-list)
  {
    type: "build-list", domain: "visualize_analyze", node: "visual_selection",
    stem: "You need to add a Word Cloud visual to a blank report with minimal development effort. Place the actions in the correct order.",
    options: [
      { value: "A", text: "In the Visualizations pane, select Get more visuals" },
      { value: "B", text: "Search for Word Cloud in AppSource and add it" },
      { value: "C", text: "Add the visual to the report and drag the text field to Category" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Get more visuals opens AppSource, where you add the Word Cloud, then place it and bind the text field.",
    url: "https://learn.microsoft.com/en-us/power-bi/developer/visuals/power-bi-custom-visuals",
  },
  // Q287 — remove top rows + header
  {
    type: "dropdown", domain: "prepare_data", node: "transformations",
    stem: "In Power Query Editor, the data always starts on row 3, and row 3 always contains the column names. You should [1], and then [2].",
    blanks: [["Remove the top 2 rows", "Remove the top 3 rows", "Filter to row 3", "Transpose"], ["Use the first row as headers", "Split by delimiter", "Unpivot", "Promote to a table"]],
    answer: ["Remove the top 2 rows", "Use the first row as headers"],
    explanation: "Removing the top two rows makes row 3 the first row, which then becomes the header row.",
    url: "https://learn.microsoft.com/en-us/power-query/data-shaping",
  },
  // Q291 — bookmarks (build-list)
  {
    type: "build-list", domain: "visualize_analyze", node: "bookmarks_navigation",
    stem: "A report has five bookmarks. You need an object that lets users navigate between three specific bookmarks. Place the actions in the correct order.",
    options: [
      { value: "A", text: "Group the three bookmarks in the Bookmarks pane" },
      { value: "B", text: "Insert a Button > Navigator > Bookmark navigator" },
      { value: "C", text: "In the navigator formatting, select that bookmark group" },
    ],
    answer: ["A", "B", "C"],
    explanation: "Group the three bookmarks, insert a bookmark navigator button, then point it at the group.",
    url: "https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-bookmarks",
  },
  // Q296 — RLS (build-list)
  {
    type: "build-list", domain: "manage_secure", node: "rls_security",
    stem: "You need to configure row-level security (RLS) to restrict data access for users with the Viewer role. Place the actions in the correct order.",
    options: [
      { value: "A", text: "In Power BI Desktop, Modeling > Manage roles, and create the role with its DAX filter" },
      { value: "B", text: "Publish the model to the Power BI service" },
      { value: "C", text: "In the dataset's Security page, add users or groups to the role" },
    ],
    answer: ["A", "B", "C"],
    explanation: "RLS roles are defined in Desktop, published, then membership is assigned in the service; enforcement applies to Viewer users.",
    url: "https://learn.microsoft.com/en-us/power-bi/enterprise/row-level-security",
  },
  // Q297 — DATESYTD + SAMEPERIODLASTYEAR
  {
    type: "dropdown", domain: "model_data", node: "time_intelligence",
    stem: "You need a measure for the year-to-date total up to the same date of the previous calendar year. Complete the DAX: TOTALYTD( [Total Sales], [1]( 'Date'[Date] ) ).",
    blanks: [["SAMEPERIODLASTYEAR", "DATEADD", "PARALLELPERIOD", "DATESYTD"]],
    answer: ["SAMEPERIODLASTYEAR"],
    explanation: "SAMEPERIODLASTYEAR shifts the dates back one year, then TOTALYTD accumulates up to the same date.",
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
