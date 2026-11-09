// Build the verification batch for the 38 recovered hotspot items, keyed by
// sim_id. 34 answers settle against official docs; 4 depend on reading a
// screenshot exhibit and are marked unverifiable (study-only).
import fs from "node:fs";

const bank = JSON.parse(fs.readFileSync("PL300/bank.json", "utf8").replace(/^\uFEFF/, ""));
const recovered = bank.filter((q) => q.verification?.pass === "recovered-hotspot");
const bySim = {};
for (const q of recovered) {
  const m = /simulator (Q\d+)/.exec(q.verification?.note || "");
  if (m) bySim[m[1]] = q.id;
}

// confirmed decisions: sim -> { url, note }
const confirmed = {
  Q167: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode", note: "Dimension tables (Customer, Date) use Dual (cached or on-demand, reduces limited relationships); near-real-time Sales uses DirectQuery (not cached); weekly SalesAggregate uses Import (cached). Matches the storage-mode guidance." },
  Q168: { url: "https://learn.microsoft.com/en-us/power-query/append-queries", note: "Append Queries as New combines rows from another query into a new query (Merge adds columns); 'Disable load' keeps the intermediate query out of the model while still using it as a transformation source." },
  Q175: { url: "https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-shape-and-combine-data", note: "Merge adds columns from one query to another (Append adds rows); the intermediate Categories query should not be loaded, so disable its load." },
  Q232: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-scatter", note: "A scatter chart plots two numeric measures; 'Find clusters automatically' highlights groups of similar points." },
  Q237: { url: "https://learn.microsoft.com/en-us/power-bi/connect-data/service-datasets-build-permissions", note: "Build permission enables Analyze in Excel / exporting underlying data / XMLA; the Corp group's read-reshare-rebuild access comes from its existing dataset permissions." },
  Q239: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection", note: "Anomaly detection is only supported on line charts with time-series data, which needs a date field on the Axis." },
  Q243: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-column-chart-format-settings", note: "Series spacing on a clustered column/bar chart is set by Overlap; data labels are enabled per series to show values." },
  Q246: { url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces", note: "Viewer is read-only workspace access; Build permission lets users create new reports on a dataset without editing it." },
  Q247: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand", note: "One customer to many invoices is one-to-many; Single (one-way) cross-filter direction avoids bidirectional cost/ambiguity." },
  Q249: { url: "https://learn.microsoft.com/en-us/dax/min-function-dax", note: "MIN returns the earliest date in Table1; MAXX over a UNION of the two date columns returns the latest date; UNION stacks the single-column tables." },
  Q250: { url: "https://learn.microsoft.com/en-us/dax/topn-function-dax", note: "TOPN returns the top N rows ordered by an expression; DESC orders descending so the highest Total Sales come first." },
  Q251: { url: "https://learn.microsoft.com/en-us/powerquery-m/table-removecolumns", note: "Table.RemoveColumns drops columns; List.Select over Table.ColumnNames picks the names; Text.EndsWith tests each name for the 'sourceid' suffix." },
  Q253: { url: "https://learn.microsoft.com/en-us/dax/totalytd-function-dax", note: "TOTALYTD evaluates an expression from the first day of the year to the last date in the supplied date column 'Date'[Date]." },
  Q254: { url: "https://learn.microsoft.com/en-us/dax/calendar-function-dax", note: "YEAR(TODAY()) returns the current year; TODAY() returns the current date; CALENDAR returns a contiguous date table between boundaries." },
  Q260: { url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-create-excel-featured-tables", note: "A featured table uses a column as Row label and a Key column as the unique identifier, and is marked as a featured table to appear in Excel's data-type gallery." },
  Q266: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection", note: "Anomaly detection works on line charts with time-series data." },
  Q269: { url: "https://learn.microsoft.com/en-us/power-bi/create-reports/service-set-data-alerts", note: "Data alerts notify you when a dashboard tile's value crosses a threshold; subscriptions are schedule-based, not threshold-based." },
  Q270: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-influencers", note: "Key influencers: Analyze = the metric (Total Sales), Explain By = influence fields (Occupation), Expand By = level field (City)." },
  Q273: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode", note: "Small daily-refreshed tables (Customer 0.5M, Fact Marketing 10k) use Import; huge near-real-time FactSales (500M, every minute) uses DirectQuery to avoid a 500M-row cache." },
  Q274: { url: "https://learn.microsoft.com/en-us/power-query/data-profiling", note: "The stem states 75 non-null values and 51 unique; a table visual shows the distinct values (51), reduced from 75." },
  Q280: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-date-tables", note: "Time intelligence requires a marked date table with a unique, non-null date column; marking it enables the time hierarchy; the date column must be unique." },
  Q285: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand", note: "ProductCategory (one) to Products (many) is one-to-many; Single cross-filter direction avoids bidirectional performance issues." },
  Q286: { url: "https://learn.microsoft.com/en-us/power-bi/enterprise/row-level-security", note: "FALSE() denies all HR rows for the CFO; the manager filter uses [Email] = USERPRINCIPALNAME() (not USERNAME(), which differs in the service)." },
  Q288: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-auto-date-time", note: "Auto Date/Time creates hidden date hierarchies; marking a table as a date table disables Auto Date/Time and removes those generated hierarchies." },
  Q294: { url: "https://learn.microsoft.com/en-us/dax/lastdate-function-dax", note: "LASTDATE returns the last date in the current context, so CALCULATE(DISTINCTCOUNT(...), LASTDATE(...)) counts accounts on that single date only." },
  Q300: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-kpi", note: "A KPI visual takes Value = Sales[sales_amount], Trend axis = Date[month], Target = Targets[sales_target]." },
  Q307: { url: "https://learn.microsoft.com/en-us/power-query/merge-queries-inner", note: "Inner join keeps only matching rows (every Product has a SubCategory); left outer keeps all SubCategory rows even without a parent Category." },
  Q308: { url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces", note: "Build permission lets a user build reports on a dataset without editing it; Contributor can publish to a workspace but cannot add members." },
  Q309: { url: "https://learn.microsoft.com/en-us/power-bi/create-reports/performance-analyzer", note: "DAX query = time from the visual sending the query to the model returning results; Other = preparing queries / waiting for other visuals." },
  Q312: { url: "https://learn.microsoft.com/en-us/dax/calculate-function-dax", note: "CALCULATE evaluates an expression in a modified filter context; IsBlank tests whether TermDate is blank." },
  Q313: { url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-measures", note: "A column used in a relationship cannot be deleted, so hide it; an unused, unrelated column can be deleted to reduce model size." },
  Q315: { url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces", note: "Member can manage workspace content and apps; Contributor can create/edit content but cannot publish an app or manage permissions." },
  Q316: { url: "https://learn.microsoft.com/en-us/power-query/split-columns-delimiter", note: "Split Column > By Delimiter with 'Split into: Rows' puts each delimited value in its own row." },
  Q318: { url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-kpi", note: "KPI: Value = Sales[sales_amount], Trend axis = Date[month], Target = Targets[sales_target]." },
};

const unverifiable = {
  Q174: "The distinct (69) and unique (4) counts are read from a screenshot exhibit; the numbers are not in the stem, so the answer cannot be doc-verified.",
  Q252: "The Yes/No/No answers depend on reading the Sales fact table exhibit (which columns exist); cannot be settled from docs alone.",
  Q261: "The factor values (0.10 vs 0.30) and the Explain By action depend on reading the key-influencers exhibit.",
  Q268: "The Yes/No/Yes answers depend on the model-view exhibit (relationships/granularity); cannot be settled from docs alone.",
};

const batch = [];
for (const [sim, id] of Object.entries(bySim)) {
  if (confirmed[sim]) {
    batch.push({ target: id, status: "confirmed", confidence: "high", source_url: confirmed[sim].url, note: `${confirmed[sim].note} [recovered ${sim}]` });
  } else if (unverifiable[sim]) {
    batch.push({ target: id, status: "unverifiable", source_url: "https://learn.microsoft.com/en-us/power-bi/", note: `${unverifiable[sim]} [recovered ${sim}]` });
  } else {
    console.log("NO DECISION for", sim, id);
  }
}
fs.writeFileSync("PL300/verification_batch_recovered.json", JSON.stringify(batch, null, 2) + "\n");
console.log("batch entries:", batch.length, "· confirmed:", batch.filter((b) => b.status === "confirmed").length, "· unverifiable:", batch.filter((b) => b.status === "unverifiable").length);
