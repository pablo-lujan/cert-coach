// Convert the 38 keyed hotspot items extracted from the simulator HTML into
// `dropdown` items (the real exam's "select the appropriate options in the
// answer area" format), keeping the authentic stem, the authentic screenshot
// (already in vision_assets/<id>/), and the authentic answer key from the dump.
//
// Every item is emitted with verification.status = "pending": a dump answer is
// a SIGNAL, not truth (project rule 1). They are excluded from grading until a
// docs pass confirms or corrects each one. Ids use md5(normStem(stem)).
import fs from "node:fs";
import crypto from "node:crypto";

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const id = (stem) => "q_" + crypto.createHash("md5").update(normStem(stem)).digest("hex");

// Shared option sets.
const STORAGE = ["Import", "DirectQuery", "Dual"];
const YESNO = ["Yes", "No"];
const LOAD = ["Enable load", "Disable load"];
const MERGE_APPEND_NEW = ["Merge Queries", "Append Queries", "Merge Queries as New", "Append Queries as New"];
const MERGE_APPEND = ["Merge Queries", "Append Queries"];
const JOIN_KIND = ["Inner join", "Left outer join", "Right outer join", "Full outer join", "Left anti join"];
const ROLES4 = ["Viewer", "Contributor", "Member", "Admin"];
const CARDINALITY = ["One-to-many", "Many-to-one", "One-to-one", "Many-to-many"];
const CROSSFILTER = ["Single", "Both"];
const DAX_FN = ["SUM", "MIN", "MAX", "MAXX", "UNION", "TOPN", "CALCULATE", "TOTALYTD", "YEAR", "TODAY", "CALENDAR", "IsBlank", "DISTINCTCOUNT", "LASTDATE"];

const items = [
  // ── English ────────────────────────────────────────────────────────────────
  {
    sim: "Q167", domain: "prepare_data", node: "storage_mode_selection",
    stem: "You plan to create the Power BI model shown in the exhibit. The data has the following refresh requirements: Customer must be refreshed daily; Date must be refreshed once every three years; Sales must be refreshed in near real time; SalesAggregate must be refreshed once per week. You need to select the storage modes for the tables, minimizing visual load times while loading data based on the refresh requirements. For each table, select the storage mode: Customer [1], Date [2], Sales [3], SalesAggregate [4].",
    blanks: [STORAGE, STORAGE, STORAGE, STORAGE],
    answer: ["Dual", "Dual", "DirectQuery", "Import"],
    explanation: "Dimension tables (Customer, Date) use Dual so they can be cached or queried on demand and reduce limited relationships; Sales (near real time) uses DirectQuery so it is not cached; SalesAggregate (weekly) uses Import so it is cached.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode",
  },
  {
    sim: "Q168", domain: "prepare_data", node: "power_query_engine",
    stem: "You have two Azure SQL databases that contain the same tables and columns. For each database you create a query that retrieves data from a table named Customer. You need to combine the Customer tables into a single table, minimizing the size of the data model and supporting scheduled refresh. You should [1], and for the intermediate query you should [2].",
    blanks: [MERGE_APPEND_NEW, LOAD],
    answer: ["Append Queries as New", "Disable load"],
    explanation: "Appending adds rows from another table into a new query (merging adds columns); disabling load keeps the intermediate query out of the model while still letting it be used as a transformation source.",
    url: "https://learn.microsoft.com/en-us/power-query/append-queries",
  },
  {
    sim: "Q174", domain: "prepare_data", node: "data_profiling_cleaning",
    stem: "You are profiling data in Power Query Editor. A table named Reports has a column named State; the column distribution and quality metrics are shown in the exhibit. Based on the graphic, the column has [1] distinct values and [2] unique values.",
    blanks: [["68", "69", "70", "71", "72"], ["2", "3", "4", "5", "6"]],
    answer: ["69", "4"],
    explanation: "Column Distribution reports the number of distinct values (all different values) and the number of unique values (values that appear exactly once); the exhibit shows 69 distinct and 4 unique.",
    url: "https://learn.microsoft.com/en-us/power-query/data-profiling",
  },
  {
    sim: "Q175", domain: "prepare_data", node: "power_query_engine",
    stem: "You import two CSV files, Products and Categories, into Power Query Editor. You need a single table named Product that combines the columns of both. You should [1] the queries, and on the Categories query you should [2].",
    blanks: [MERGE_APPEND, LOAD],
    answer: ["Merge Queries", "Disable load"],
    explanation: "Merging adds columns from one query to another (appending adds rows); the intermediate Categories query should not be loaded into the model, so disable its load.",
    url: "https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-shape-and-combine-data",
  },

  // ── Spanish, translated ─────────────────────────────────────────────────────
  {
    sim: "Q232", domain: "visualize_analyze", node: "visual_selection",
    stem: "You have a dataset named Pens with columns Item, Unit Price and Quantity Ordered. You need a visual that shows the relationship between Unit Price and Quantity Ordered and highlights orders with a similar unit price and quantity. You should use [1], and enable [2].",
    blanks: [["Scatter chart", "Line chart", "Bar chart", "Matrix"], ["Find clusters automatically", "Data labels", "Trend line", "Drill-down"]],
    answer: ["Scatter chart", "Find clusters automatically"],
    explanation: "A scatter chart plots two numeric measures against each other; 'Find clusters automatically' highlights groups of similar points (clusters).",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-scatter",
  },
  {
    sim: "Q237", domain: "manage_secure", node: "distribution",
    stem: "A dataset has the permissions shown in the exhibit. A user needs to work with the data outside Power BI. The user should [1], and the Corp group should be granted [2].",
    blanks: [["Use Analyze in Excel", "Use Quick Insights", "Rebuild the dataset", "Download the PBIX"], ["the Read permission", "the Build permission", "the Reshare permission", "Admin access"]],
    answer: ["Use Analyze in Excel", "the Read permission"],
    explanation: "Analyze in Excel (and exporting underlying data or the XMLA endpoint) requires Build permission on the dataset; the Corp group's read/reshare/rebuild access comes from its existing permissions.",
    url: "https://learn.microsoft.com/en-us/power-bi/connect-data/service-datasets-build-permissions",
  },
  {
    sim: "Q239", domain: "visualize_analyze", node: "analytics_features",
    stem: "You need to use anomaly detection in Power BI on a dataset of last year's revenue. You should use a [1] visual, and [2].",
    blanks: [["Line chart", "Column chart", "Scatter chart", "Pie chart"], ["Add a date field to the Axis", "Add a category to the Legend", "Enable data labels", "Enable a trend line"]],
    answer: ["Line chart", "Add a date field to the Axis"],
    explanation: "Anomaly detection is only supported on line charts with time-series data, which requires a date field on the Axis.",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection",
  },
  {
    sim: "Q243", domain: "visualize_analyze", node: "visual_selection",
    stem: "You need to change the spacing between series in a clustered column chart and add percentage-change labels. You should [1], and [2].",
    blanks: [["Increase the Overlap for each series", "Decrease the Overlap", "Increase the X-axis padding", "Rotate the axis labels"], ["Enable data labels for the Plan series", "Enable a reference line", "Enable error bars", "Enable a trend line"]],
    answer: ["Increase the Overlap for each series", "Enable data labels for the Plan series"],
    explanation: "Series spacing on a clustered column/bar chart is controlled by the Overlap setting; data labels are enabled per series to show values (e.g. percentage change).",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-column-chart-format-settings",
  },
  {
    sim: "Q246", domain: "manage_secure", node: "workspaces_apps",
    stem: "Business-unit analysts must see all board data except profit-and-loss data (restricted to their own unit) and must be able to build new reports from the profit-and-loss dataset. You should assign analysts [1], and grant them [2] on the dataset.",
    blanks: [ROLES4, ["Read permission", "Build permission", "Reshare permission", "Admin role"]],
    answer: ["Viewer", "Build permission"],
    explanation: "The Viewer role gives read-only access to workspace content; Build permission lets users create new reports on a dataset without editing it.",
    url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces",
  },
  {
    sim: "Q247", domain: "model_data", node: "relationships",
    stem: "Customers (one) is related to Invoice (many) through Customer ID. You need to define the relationship to optimize query performance. Set the cardinality to [1] and the cross-filter direction to [2].",
    blanks: [CARDINALITY, CROSSFILTER],
    answer: ["One-to-many", "Single"],
    explanation: "A customer can have many invoices, so the cardinality is one-to-many; a single (one-way) cross-filter direction avoids the performance cost and ambiguity of bidirectional filtering.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand",
  },
  {
    sim: "Q249", domain: "model_data", node: "dax_measures_calculate",
    stem: "You need a date table whose start is the earliest date in Table1 and whose end is the latest date across Table1 and Table2. Complete the DAX: start = [1](Table1[Date]), end = [2]( [3](...)) with a UNION of the two date columns.",
    blanks: [["MIN", "MAX", "MINX", "MAXX"], ["MIN", "MAX", "MINX", "MAXX"], ["UNION", "INTERSECT", "EXCEPT", "CROSSJOIN"]],
    answer: ["MIN", "MAXX", "UNION"],
    explanation: "MIN returns the earliest date in Table1; MAXX over a UNION of the two date columns returns the single latest date; UNION stacks the two single-column tables.",
    url: "https://learn.microsoft.com/en-us/dax/min-function-dax",
  },
  {
    sim: "Q250", domain: "model_data", node: "dax_measures_calculate",
    stem: "You need a calculated table that shows only the eight products with the highest Total Sales. Complete the DAX: [1](8, Product, Product[Total Sales], [2]).",
    blanks: [["TOPN", "FILTER", "SUMMARIZE", "CALCULATETABLE"], ["ASC", "DESC", "BLANK", "0"]],
    answer: ["TOPN", "DESC"],
    explanation: "TOPN returns the top N rows of a table ordered by an expression; DESC orders descending so the highest Total Sales come first.",
    url: "https://learn.microsoft.com/en-us/dax/topn-function-dax",
  },
  {
    sim: "Q251", domain: "prepare_data", node: "transformations",
    stem: "An API returns over 100 columns and you need to remove every column whose name ends in 'sourceid'. Complete the M code: [1](previous, [2](Table.ColumnNames(previous), each [3](_, \"sourceid\"))).",
    blanks: [["Table.RemoveColumns", "Table.SelectColumns", "Table.RenameColumns", "Table.RemoveRows"], ["List.Select", "List.RemoveItems", "List.Contains", "List.Transform"], ["Text.EndsWith", "Text.StartsWith", "Text.Contains", "Text.Length"]],
    answer: ["Table.RemoveColumns", "List.Select", "Text.EndsWith"],
    explanation: "Table.RemoveColumns drops columns; List.Select over Table.ColumnNames returns the list of column names to remove; Text.EndsWith tests each name for the 'sourceid' suffix.",
    url: "https://learn.microsoft.com/en-us/powerquery-m/table-removecolumns",
  },
  {
    sim: "Q252", domain: "model_data", node: "model_performance",
    stem: "You are building an imported model for basket analysis and evaluating how to optimize it. For each statement select Yes if true: [1] removing two unused columns from the fact table; [2] removing the surrogate key OrderDateKey; [3] removing the tax-charged column.",
    blanks: [YESNO, YESNO, YESNO],
    answer: ["Yes", "No", "No"],
    explanation: "Unused columns can be removed to reduce model size; the surrogate key and the tax column are needed for the analysis, so removing them would not be correct.",
    url: "https://learn.microsoft.com/en-us/power-bi/guidance/import-modeling-data-reduction",
  },
  {
    sim: "Q253", domain: "model_data", node: "time_intelligence",
    stem: "You need a measure that returns the sum of Total Sales from the start of the year to a selected date. Complete the DAX: [1]([Total Sales], [2]).",
    blanks: [["TOTALYTD", "TOTALQTD", "TOTALMTD", "DATESYTD"], ["'Date'[Date]", "Date[DateKey]", "'Date'[Year]", "TODAY()"]],
    answer: ["TOTALYTD", "'Date'[Date]"],
    explanation: "TOTALYTD evaluates an expression from the first day of the year to the last date in the supplied date column, which must be the date column 'Date'[Date].",
    url: "https://learn.microsoft.com/en-us/dax/totalytd-function-dax",
  },
  {
    sim: "Q254", domain: "model_data", node: "date_table",
    stem: "Complete the DAX to build a date table spanning 10 full calendar years including the current year. Select the function that returns the current year: [1]; the function that returns the current date: [2]; and the function that returns the contiguous date range: [3].",
    blanks: [["YEAR", "MONTH", "DAY", "YEARFRAC"], ["TODAY", "NOW", "UTCTODAY", "DATEVALUE"], ["CALENDAR", "CALENDARAUTO", "DATE", "EDATE"]],
    answer: ["YEAR", "TODAY", "CALENDAR"],
    explanation: "YEAR(TODAY()) returns the current year; TODAY() returns the current date; CALENDAR returns a contiguous date table between two boundaries.",
    url: "https://learn.microsoft.com/en-us/dax/calendar-function-dax",
  },
  {
    sim: "Q260", domain: "manage_secure", node: "distribution",
    stem: "You need to expose a table as an organizational data type in Excel. Set the Row label property to [1], the Key column to [2], and mark the table as featured: [3].",
    blanks: [["Name", "ID", "Category", "Sales"], ["ID", "Name", "Category", "Sales"], YESNO],
    answer: ["Name", "ID", "Yes"],
    explanation: "A featured table uses a column as the row label and a Key column as the unique identifier, and must be marked as a featured table to appear in Excel's data-type gallery.",
    url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-create-excel-featured-tables",
  },
  {
    sim: "Q261", domain: "visualize_analyze", node: "analytics_features",
    stem: "A key influencers visual shows a factor with a 0.10 value that should be 0.30. To improve the analysis you should [1], and the factor is [2] times more influential.",
    blanks: [["add more fields to Explain By", "remove fields from Explain By", "add more fields to Analyze", "switch to a bar chart"], ["2", "3", "4", "5"]],
    answer: ["add more fields to Explain By", "3"],
    explanation: "Adding fields to Explain By expands the analysis; 0.30 is three times 0.10.",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-influencers",
  },
  {
    sim: "Q266", domain: "visualize_analyze", node: "analytics_features",
    stem: "A visual uses indicators to show out-of-range values. To highlight these automatically you should use [1], which relies on [2].",
    blanks: [["a line chart", "a clustered column chart", "a line and clustered column chart", "a KPI"], ["anomaly detection", "a trend line", "error bars", "a reference line"]],
    answer: ["a line chart", "anomaly detection"],
    explanation: "Anomaly detection works on line charts with time-series data and automatically detects and explains anomalies.",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection",
  },
  {
    sim: "Q268", domain: "model_data", node: "model_performance",
    stem: "The Orders model is near the shared-capacity size limit and must support total sales over time, order count over time, and new vs returning customers. For each statement select Yes if true: [1] removing the relationship to Date still supports total sales over time; [2] removing CustomerID still supports new vs returning customers; [3] keeping the current granularity supports all three.",
    blanks: [YESNO, YESNO, YESNO],
    answer: ["No", "No", "Yes"],
    explanation: "Total sales over time requires the Date relationship; new vs returning customers requires CustomerID; keeping the current structure supports all three analyses.",
    url: "https://learn.microsoft.com/en-us/power-bi/guidance/import-modeling-data-reduction",
  },
  {
    sim: "Q269", domain: "manage_secure", node: "distribution",
    stem: "The warehouse shipping department must be notified if the percentage of late orders this month exceeds 5%. Create a [1] and configure a [2].",
    blanks: [["dashboard", "report page", "paginated report", "dataflow"], ["data alert", "subscription", "refresh schedule", "gateway"]],
    answer: ["dashboard", "data alert"],
    explanation: "Data alerts notify you when a dashboard tile's value crosses a threshold you set; subscriptions deliver reports on a schedule but do not threshold-alert.",
    url: "https://learn.microsoft.com/en-us/power-bi/create-reports/service-set-data-alerts",
  },
  {
    sim: "Q270", domain: "visualize_analyze", node: "analytics_features",
    stem: "You have columns City, Total Sales and Occupation. For a key influencers visual, set Analyze to [1], Explain By to [2], and Expand By to [3].",
    blanks: [["Total Sales", "City", "Occupation", "City and Occupation"], ["Occupation", "Total Sales", "City", "Total Sales and Occupation"], ["City", "Occupation", "Total Sales", "Occupation and Total Sales"]],
    answer: ["Total Sales", "Occupation", "City"],
    explanation: "Key influencers analyzes a metric (Total Sales) and explains it with fields (Occupation); Expand By adds a field (City) to set the analysis level without seeking new influencers.",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-influencers",
  },
  {
    sim: "Q273", domain: "prepare_data", node: "storage_mode_selection",
    stem: "Model1 has a Customer table (0.5M rows, refreshed daily), FactSales (500M rows, refreshed every minute), and Fact Marketing (10k rows, refreshed daily). To minimize query response time, set Customer to [1], FactSales to [2], and Fact Marketing to [3].",
    blanks: [STORAGE, STORAGE, STORAGE],
    answer: ["Import", "DirectQuery", "Import"],
    explanation: "Small, daily-refreshed tables use Import for fast cached queries; the huge near-real-time FactSales uses DirectQuery to avoid a 500M-row cache; the small Fact Marketing uses Import.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode",
  },
  {
    sim: "Q274", domain: "prepare_data", node: "data_profiling_cleaning",
    stem: "The column UnitsInStock has 75 non-null values, of which 51 are unique. A table visual will show [1] values, and distinct values are [2] from the value count.",
    blanks: [["51", "75", "24", "126"], ["reduced", "increased", "unchanged", "duplicated"]],
    answer: ["51", "reduced"],
    explanation: "A table visual shows the distinct values (51), which are reduced from the total non-null value count (75) after deduplication.",
    url: "https://learn.microsoft.com/en-us/power-query/data-profiling",
  },
  {
    sim: "Q280", domain: "model_data", node: "date_table",
    stem: "Dim_Date must support DAX time intelligence and a time hierarchy on DateKey. For each statement select Yes if true: [1] Dim_Date must be marked as a date table for time intelligence; [2] marking it enables DateKey in a time hierarchy; [3] a date table may contain duplicate dates.",
    blanks: [YESNO, YESNO, YESNO],
    answer: ["Yes", "Yes", "No"],
    explanation: "Time intelligence requires a marked date table with a unique, non-null date column; marking it enables the time hierarchy; the date column must contain unique values.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-date-tables",
  },
  {
    sim: "Q285", domain: "model_data", node: "relationships",
    stem: "Products relates to ProductCategory through ProductCategoryID. To analyze sales by product category, set the cardinality to [1] and the cross-filter direction to [2].",
    blanks: [CARDINALITY, CROSSFILTER],
    answer: ["One-to-many", "Single"],
    explanation: "ProductCategory (one) to Products (many) is one-to-many; single direction filters from the one side and avoids bidirectional performance issues.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand",
  },
  {
    sim: "Q286", domain: "manage_secure", node: "rls_security",
    stem: "You create RLS roles Manager and CFO. Each manager must see only their own country's Sales and HR data; the CFO must not see HR data but must see all countries' sales. The HR filter for the CFO role is [1], and the manager filter is [2].",
    blanks: [["FALSE()", "TRUE()", "[Country] = USERNAME()", "[Email] = USERPRINCIPALNAME()"], ["FALSE()", "TRUE()", "[Country] = USERNAME()", "[Email] = USERPRINCIPALNAME()"]],
    answer: ["FALSE()", "[Email] = USERPRINCIPALNAME()"],
    explanation: "FALSE() denies all HR rows for the CFO; the manager filter matches the current user's email to their assigned country. USERPRINCIPALNAME() is the right function (not USERNAME(), which differs in the service).",
    url: "https://learn.microsoft.com/en-us/power-bi/enterprise/row-level-security",
  },
  {
    sim: "Q288", domain: "model_data", node: "date_table",
    stem: "A table Date shows an automatically generated date hierarchy. This hierarchy was created by [1], and marking the table as a date table removes [2].",
    blanks: [["Auto Date/Time", "a manual hierarchy", "CALENDARAUTO", "a calculated column"], ["the auto-generated MonthEndDate hierarchy", "the Date column", "the relationship", "the measures"]],
    answer: ["Auto Date/Time", "the auto-generated MonthEndDate hierarchy"],
    explanation: "Auto Date/Time creates hidden date hierarchies for date columns; marking a table as a date table disables Auto Date/Time and removes those generated hierarchies.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-auto-date-time",
  },
  {
    sim: "Q294", domain: "model_data", node: "dax_measures_calculate",
    stem: "A measure is: Accounts := CALCULATE(DISTINCTCOUNT(Balances[AccountID]), LASTDATE('Date'[Date])). For each statement select Yes if true: [1] it counts accounts active at any time; [2] it counts accounts active at the end of each month; [3] it counts accounts active on the last date in the current filter context.",
    blanks: [YESNO, YESNO, YESNO],
    answer: ["No", "No", "Yes"],
    explanation: "LASTDATE returns the last date in the current context, so the measure counts distinct AccountIDs on that single date, not across all time or each month.",
    url: "https://learn.microsoft.com/en-us/dax/lastdate-function-dax",
  },
  {
    sim: "Q300", domain: "visualize_analyze", node: "visual_selection",
    stem: "Sales managers need a visual comparing sales performance against targets. Use a [1] with Value [2], Trend axis [3], and Target [4].",
    blanks: [["KPI", "Gauge", "Card", "Line chart"], ["Sales[sales_amount]", "Targets[sales_target]", "Date[month]", "Sales[region]"], ["Date[month]", "Sales[sales_amount]", "Targets[sales_target]", "Sales[region]"], ["Targets[sales_target]", "Sales[sales_amount]", "Date[month]", "Sales[region]"]],
    answer: ["KPI", "Sales[sales_amount]", "Date[month]", "Targets[sales_target]"],
    explanation: "A KPI visual shows actual value, a target, and a trend axis: Value = Sales[sales_amount], Trend axis = Date[month], Target = Targets[sales_target].",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-kpi",
  },
  {
    sim: "Q307", domain: "prepare_data", node: "power_query_engine",
    stem: "Every Product has a ProductSubCategory; not every ProductSubCategory has a parent ProductCategory. To combine the three queries with the best performance, join Product to ProductSubCategory with [1], and join ProductSubCategory to ProductCategory with [2].",
    blanks: [JOIN_KIND, JOIN_KIND],
    answer: ["Inner join", "Left outer join"],
    explanation: "An inner join keeps only matching rows (every Product has a SubCategory); a left outer join keeps all SubCategory rows even when no parent Category exists.",
    url: "https://learn.microsoft.com/en-us/power-query/merge-queries-inner",
  },
  {
    sim: "Q308", domain: "manage_secure", node: "distribution",
    stem: "User1 must build reports on the HR dataset and publish to WorkspaceB, but must not modify HR or add users. You should [1], and assign User1 [2] for WorkspaceB.",
    blanks: [["Grant User1 Build permission on the HR dataset", "Grant User1 Admin on the HR dataset", "Grant User1 Reshare on HR", "Share the HR dataset"], ["the Contributor role", "the Member role", "the Admin role", "the Viewer role"]],
    answer: ["Grant User1 Build permission on the HR dataset", "the Contributor role"],
    explanation: "Build permission lets a user create reports on a dataset without editing it; Contributor can publish to a workspace but cannot add members.",
    url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces",
  },
  {
    sim: "Q309", domain: "model_data", node: "model_performance",
    stem: "Using Performance analyzer, you need the time spent retrieving data from a source and the time waiting for other visuals to finish. Review the [1] task category and the [2] task category.",
    blanks: [["DAX Query", "Visual display", "Other", "Data refresh"], ["Other", "DAX Query", "Visual display", "Data refresh"]],
    answer: ["DAX Query", "Other"],
    explanation: "DAX Query measures time from query submission to results (retrieving data); Other measures time a visual spends waiting for other visuals.",
    url: "https://learn.microsoft.com/en-us/power-bi/create-reports/performance-analyzer",
  },
  {
    sim: "Q312", domain: "model_data", node: "dax_measures_calculate",
    stem: "An employee is active if TermDate is blank. To count active employees, complete the DAX: [1](COUNTROWS(Employees), [2](Employees[TermDate])).",
    blanks: [["CALCULATE", "FILTER", "CALCULATETABLE", "SUMX"], ["IsBlank", "IsEmpty", "ISBLANK", "NOT"]],
    answer: ["CALCULATE", "IsBlank"],
    explanation: "CALCULATE evaluates an expression in a modified filter context; IsBlank tests whether TermDate has no value (a blank).",
    url: "https://learn.microsoft.com/en-us/dax/calculate-function-dax",
  },
  {
    sim: "Q313", domain: "model_data", node: "star_schema_model",
    stem: "employee_id is used in a relationship; employee_photo has no reporting requirement. To optimize the model, for employee_id you should [1], and for employee_photo you should [2].",
    blanks: [["Hide", "Delete", "Rename", "Mark as key"], ["Hide", "Delete", "Rename", "Mark as key"]],
    answer: ["Hide", "Delete"],
    explanation: "A column used in a relationship cannot be deleted, so hide it; a column with no reporting or relationship use can be deleted to reduce model size.",
    url: "https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-measures",
  },
  {
    sim: "Q315", domain: "manage_secure", node: "workspaces_apps",
    stem: "Using least privilege, a user who must publish and update an app (and change its permissions) gets [1], and a user who must only create and edit content gets [2].",
    blanks: [ROLES4, ROLES4],
    answer: ["Member", "Contributor"],
    explanation: "Member can add users and manage workspace content and apps; Contributor can create and edit content but cannot publish a new app or manage permissions.",
    url: "https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-roles-new-workspaces",
  },
  {
    sim: "Q316", domain: "prepare_data", node: "transformations",
    stem: "Products returns a ProductIDList column of delimited values; you need one row per ProductCategory/ProductID combination. Split the column [1], and set Split into to [2].",
    blanks: [["By delimiter", "By number of characters", "By positions", "By uppercase-to-lowercase"], ["Rows", "Columns", "Both", "A single value"]],
    answer: ["By delimiter", "Rows"],
    explanation: "Split Column > By Delimiter with 'Split into: Rows' turns each delimited value into its own row, repeating the other columns.",
    url: "https://learn.microsoft.com/en-us/power-query/split-columns-delimiter",
  },
  {
    sim: "Q318", domain: "visualize_analyze", node: "visual_selection",
    stem: "Create a KPI visual for sales performance against targets. Set Value to [1], Trend axis to [2], and Target to [3].",
    blanks: [["Sales[sales_amount]", "Targets[sales_target]", "Date[month]", "Sales[region]"], ["Date[month]", "Sales[sales_amount]", "Targets[sales_target]", "Sales[region]"], ["Targets[sales_target]", "Sales[sales_amount]", "Date[month]", "Sales[region]"]],
    answer: ["Sales[sales_amount]", "Date[month]", "Targets[sales_target]"],
    explanation: "A KPI compares Value (Sales[sales_amount]) against Target (Targets[sales_target]) with a Trend axis (Date[month]).",
    url: "https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-kpi",
  },
];

const bankPath = "PL300/bank.json";
const bank = JSON.parse(fs.readFileSync(bankPath, "utf8").replace(/^\uFEFF/, ""));
const seen = new Set(bank.map((q) => q.id));
const now = new Date().toISOString();
let added = 0;
for (const it of items) {
  const qid = id(it.stem);
  if (seen.has(qid)) { console.log("skip (exists):", qid, it.sim); continue; }
  const opts = it.blanks.every((b, i, a) => JSON.stringify(b) === JSON.stringify(a[0]))
    ? it.blanks[0].map((v) => ({ value: v, text: v }))
    : null;
  bank.push({
    id: qid,
    domain: it.domain,
    node: it.node,
    type: "dropdown",
    stem: it.stem,
    options: opts,
    blanks: opts ? null : it.blanks.map((b) => ({ options: b.map((v) => ({ value: v, text: v })) })),
    answer: it.answer,
    gradeable: true,
    multi: false,
    explanation: it.explanation,
    verification: {
      status: "pending",
      source_url: it.url,
      note: `Recovered from simulator ${it.sim} (dump answer, not yet doc-verified). Authentic screenshot in vision_assets.`,
      confidence: "none",
      checked_at: now,
      pass: "recovered-hotspot",
    },
  });
  added++;
}
fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n", "utf8");
console.log("added recovered hotspot dropdown items:", added);
