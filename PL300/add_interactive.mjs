// Add the first batch of doc-grounded interactive items (build-list, drag-drop,
// dropdown) to the PL300 bank. Ids use md5(normStem(stem)) to match the ingest
// invariant, so re-ingest stays idempotent.
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");

const items = [
  // ── build-list ──────────────────────────────────────────────────────────────
  {
    type: "build-list", domain: "manage_secure", node: "gateway_refresh",
    stem: "You need to configure scheduled refresh for a semantic model in the Power BI service. Place the steps in the correct order.",
    options: [
      { value: "A", text: "Open the semantic model's Settings and select Scheduled refresh" },
      { value: "B", text: "Turn on Scheduled refresh" },
      { value: "C", text: "Set the refresh frequency, time, and time zone" },
      { value: "D", text: "Select Apply" },
    ],
    answer: ["A", "B", "C", "D"],
    explanation: "Scheduled refresh is configured from the semantic model's Settings > Scheduled refresh: turn it on, set the frequency/time/time zone, then Apply.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/connect-data/refresh-data",
  },
  {
    type: "build-list", domain: "model_data", node: "dax_measures_calculate",
    stem: "You need to create a measure in Power BI Desktop. Place the steps in the correct order.",
    options: [
      { value: "A", text: "In the Fields pane, select the table that will hold the measure" },
      { value: "B", text: "On the Modeling tab, select New measure" },
      { value: "C", text: "Enter the DAX formula in the formula bar" },
      { value: "D", text: "Press Enter to commit the measure" },
    ],
    answer: ["A", "B", "C", "D"],
    explanation: "A measure is created from the Modeling tab > New measure (with the target table selected), typed in the formula bar, then committed with Enter.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-measures",
  },
  {
    type: "build-list", domain: "manage_secure", node: "rls_security",
    stem: "You need to configure row-level security (RLS) for a Power BI model. Place the steps in the correct order.",
    options: [
      { value: "A", text: "On the Modeling tab, select Manage roles" },
      { value: "B", text: "Create a role" },
      { value: "C", text: "Add a DAX filter expression to the table for the role" },
      { value: "D", text: "Save, then publish the model to the service" },
      { value: "E", text: "Add members to the role in the Power BI service" },
    ],
    answer: ["A", "B", "C", "D", "E"],
    explanation: "RLS roles are defined in Power BI Desktop (Modeling > Manage roles > create role > DAX filter), published, then membership is assigned in the service.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/enterprise/row-level-security",
  },

  // ── drag-drop ───────────────────────────────────────────────────────────────
  {
    type: "drag-drop", domain: "prepare_data", node: "storage_mode_selection",
    stem: "Match each table storage mode to its description.",
    options: [
      { value: "A", text: "Import" },
      { value: "B", text: "DirectQuery" },
      { value: "C", text: "Direct Lake" },
    ],
    targets: [
      { value: "1", text: "Queries the source at report time" },
      { value: "2", text: "Loads a cached snapshot into memory" },
      { value: "3", text: "Reads Delta tables directly from OneLake" },
    ],
    answer: ["2", "1", "3"],
    explanation: "Import caches a snapshot; DirectQuery queries the source at report time; Direct Lake scans Delta tables in OneLake.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode",
  },
  {
    type: "drag-drop", domain: "manage_secure", node: "workspaces_apps",
    stem: "Match each workspace role to what it can do.",
    options: [
      { value: "A", text: "Viewer" },
      { value: "B", text: "Contributor" },
      { value: "C", text: "Member" },
      { value: "D", text: "Admin" },
    ],
    targets: [
      { value: "1", text: "View and interact with content" },
      { value: "2", text: "Create, edit, and delete content" },
      { value: "3", text: "Add members and manage workspace content" },
      { value: "4", text: "Update, delete, and fully manage the workspace" },
    ],
    answer: ["1", "2", "3", "4"],
    explanation: "Viewer reads; Contributor creates/edits content; Member adds users and manages content; Admin updates/deletes and fully manages the workspace.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces",
  },
  {
    type: "drag-drop", domain: "model_data", node: "dax_measures_calculate",
    stem: "Match each DAX function to what it computes.",
    options: [
      { value: "A", text: "SUM" },
      { value: "B", text: "DISTINCTCOUNT" },
      { value: "C", text: "CALCULATE" },
      { value: "D", text: "DATEADD" },
    ],
    targets: [
      { value: "1", text: "Adds the values in a column" },
      { value: "2", text: "Counts the unique values in a column" },
      { value: "3", text: "Changes the filter context of an expression" },
      { value: "4", text: "Shifts a set of dates by an interval" },
    ],
    answer: ["1", "2", "3", "4"],
    explanation: "SUM adds values; DISTINCTCOUNT counts unique values; CALCULATE changes filter context; DATEADD shifts dates by an interval.",
    source_url: "https://learn.microsoft.com/en-us/dax/dax-overview",
  },

  // ── dropdown ────────────────────────────────────────────────────────────────
  {
    type: "dropdown", domain: "prepare_data", node: "connectors_parameters",
    stem: "Power BI Desktop has no native connector for Cassandra, so you select the [1] connector and pair it with a Cassandra driver.",
    options: [
      { value: "A", text: "ODBC" },
      { value: "B", text: "OLE DB" },
      { value: "C", text: "OData" },
      { value: "D", text: "Microsoft SQL Server database" },
    ],
    answer: ["A"],
    explanation: "Cassandra has no native Power Query connector; the generic ODBC connector is used with a Cassandra ODBC driver.",
    source_url: "https://learn.microsoft.com/en-us/power-query/connectors/odbc",
  },
  {
    type: "dropdown", domain: "prepare_data", node: "storage_mode_selection",
    stem: "A model that uses [1] storage mode queries the source at report time, whereas [2] storage mode loads a cached snapshot.",
    options: [
      { value: "A", text: "DirectQuery" },
      { value: "B", text: "Import" },
      { value: "C", text: "Dual" },
      { value: "D", text: "Direct Lake" },
    ],
    answer: ["A", "B"],
    explanation: "DirectQuery queries the source at report time; Import loads a cached snapshot.",
    source_url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode",
  },
  {
    type: "dropdown", domain: "model_data", node: "dax_measures_calculate",
    stem: "The DAX [1] function returns rows that appear in both tables, and the [2] function shifts dates back one year for a prior-year comparison.",
    options: [
      { value: "A", text: "INTERSECT" },
      { value: "B", text: "UNION" },
      { value: "C", text: "EXCEPT" },
      { value: "D", text: "DATEADD" },
      { value: "E", text: "DATESYTD" },
      { value: "F", text: "TOTALYTD" },
    ],
    answer: ["A", "D"],
    explanation: "INTERSECT returns rows in both tables; DATEADD(Date[Date], -1, YEAR) returns the same period last year.",
    source_url: "https://learn.microsoft.com/en-us/dax/dax-overview",
  },
];

const bankPath = "PL300/bank.json";
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const seen = new Set(bank.map((q) => q.id));
const now = new Date().toISOString();
let added = 0;
for (const it of items) {
  const qid = id(it.stem);
  if (seen.has(qid)) { console.log("skip (exists):", qid); continue; }
  bank.push({
    id: qid,
    domain: it.domain,
    node: it.node,
    type: it.type,
    stem: it.stem,
    options: it.options,
    targets: it.targets || null,
    answer: it.answer,
    gradeable: true,
    multi: false,
    explanation: it.explanation,
    verification: {
      status: "confirmed",
      source_url: it.source_url,
      note: "Authored, doc-grounded interactive item (reviewed by the agent).",
      confidence: "high",
      checked_at: now,
      pass: "authored-interactive",
    },
  });
  added++;
}
fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log("added interactive items:", added);
