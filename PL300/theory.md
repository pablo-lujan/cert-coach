<!-- DEEP_PASS -->
# PL-300 — Microsoft Certified: Power BI Data Analyst Associate

> Deep theory reference. The `###` headings are the anchors the coach uses to teach into a gap; they match `dag.json`. Official documentation is the source of truth. The community section is explicitly labelled and is not authoritative.

- **Blueprint:** [Study guide for PL-300](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300) (verified 2026-10-21)
- **Exam page:** [Power BI Data Analyst Associate](https://learn.microsoft.com/en-us/credentials/certifications/power-bi-data-analyst-associate/)
- **Exam:** 100 minutes · passing 700/1000 (scaled) · multiple-choice, multiple-select, case studies, drag-and-drop/hot-area items
- **Domains:** Prepare the data 25–30% · Model the data 25–30% · Visualize and analyze the data 25–30% · Manage and secure Power BI 15–20%
- **Bank note:** the local PL-300 bank covers the four-domain blueprint (532 items). 375 gradeable items, all answer-verified against docs (370 confirmed + 5 corrected); 157 study-only (unverifiable); 0 pending. Gradeable domain share: prepare 37% · model 26.5% · visualize 20.1% · manage 16.4%.

---

## Domain: Prepare the data (25–30%)

The exam asks you to get data, clean it, shape it, and choose how it is stored. Most questions are decision questions: which connector, which transformation, which storage mode, which refresh path. The DAX and visual questions are downstream of these choices.

### power-query — Power Query and the M engine

**Unconditional truth:** Power Query is the data-preparation engine. Every transformation is an M expression stored as an applied step; the query is evaluated when data is loaded or refreshed, not when you click the step.

- **Get Data** chooses a connector and creates a query. **Transform Data** opens Power Query Editor for the existing query.
- The applied steps are a recipe, not a log of executed commands. Reordering or deleting a step changes the result.
- **Reference** creates a new query that depends on the original; **Duplicate** copies the query. Reference is the low-maintenance path when several outputs share the same source cleaning.
- **Query dependencies** show which queries feed other queries. A query can be staged with **Enable load** off so it is used only as an intermediate.
- M is case-sensitive and whitespace-sensitive in identifiers. The formula bar is the authoritative view; the ribbon writes M for you.

**Trap:** “Transform Data” and “Get Data” are different entry points. “Applied steps” are evaluated top-to-bottom; a filter placed after a non-foldable step may pull all rows first.

Source: [Power Query UI](https://learn.microsoft.com/en-us/power-query/power-query-ui)

### connectors — Connectors, credentials, privacy levels, parameters

- A **connector** is protocol-specific: SQL Server, Azure SQL, PostgreSQL, SharePoint, Excel/CSV, OData, web, Dataverse, etc. The connector determines which transformations can fold.
- **Credentials** are stored per data source; the same server can need different credentials for different paths. In the service, credentials are managed in dataset settings or the gateway.
- **Privacy levels** (`Private`, `Organizational`, `Public`) control whether Power Query may combine data from different sources. A mismatch can block a merge/append even when both sources are reachable.
- **Parameters** are typed values reused across queries. They are how you avoid hard-coding a server, database, path, or date range. Incremental refresh requires `RangeStart` and `RangeEnd` parameters.
- **Data source settings** let you change credentials, privacy level, and the file path without editing every query.

**Trap:** A parameter is not a filter. A parameter changes the query definition; a filter changes the rows returned. Deployment rules substitute parameter values per stage; they do not rewrite the query.

Source: [Power Query connectors](https://learn.microsoft.com/en-us/power-query/connectors/)

### query-folding — Query folding

**Definition:** Query folding translates Power Query steps into a single query executed by the source. When folding is intact, the source does the filtering/aggregation/joining, and Power Query receives only the result.

- Check folding with **View Native Query** (enabled when the selected step folds) and the folding indicators.
- Steps that commonly break folding: adding an index, custom columns with unsupported M functions, certain merges, pivoting/unpivoting, changing type with locale, and some table-valued functions.
- Put foldable filters **before** transformations that break folding. A filter after a break is applied locally to all rows the source returned.
- `Table.NativeQuery` passes a native SQL statement through; `EnableFolding` tells Power Query that the result can still fold. Use these deliberately, not as a default.
- Folding matters for refresh time and for incremental refresh. Without folding, incremental refresh can still work but pulls far more data and may exhaust resources.

**Trap:** Folding is not the same as caching. Folding pushes work to the source; caching stores query results. DirectQuery and Import have different folding implications.

Source: [Query folding basics](https://learn.microsoft.com/en-us/power-query/query-folding-basics)

### profiling — Profiling and cleaning data

Power Query has three profiling tools:

| Tool | Shows | Use it for |
|---|---|---|
| Column quality | % valid, error, empty | Finding broken rows and nulls |
| Column distribution | distinct and unique counts, value frequency | Finding duplicates and outliers |
| Column profile | statistics and a value histogram | Understanding the shape of a column |

- Profiling is diagnostic, not a transformation. It does not remove errors or duplicates.
- “Column profiling based on entire dataset” scans all rows; the default preview profiles only the top rows. For a real data-quality decision, switch to the entire dataset.
- Clean with **Trim**, **Clean**, **Replace Values**, **Remove Duplicates**, **Remove Errors**, and explicit type changes. Fix the type at the source or in a deliberate step; do not rely on AutoDetect for dates.
- After cleaning, re-profile to prove the issue is gone.

**Trap:** Column quality counts empty strings and nulls differently from errors. A column can be 100% “valid” and still contain blanks that break a relationship.

Source: [Data profiling tools](https://learn.microsoft.com/en-us/power-query/data-profiling-tools)

### transformations — Transformations: types, columns, pivots, semi-structured data

- **Types:** set the correct type (Date, Decimal, Whole number, Text) before loading. A wrong type changes sorting, aggregation, and relationship behavior. Use “Using Locale” when day/month order is ambiguous.
- **Columns:** add, remove, rename, reorder, split, merge, extract, replace values, trim/clean, format.
- **Rows:** filter, remove duplicates, remove errors, keep top/bottom, sort.
- **Group By:** aggregate rows by key. This reduces rows and cardinality; it is a common performance step.
- **Pivot / Unpivot / Transpose:** pivot turns row values into columns; unpivot turns columns into rows. Unpivot is the usual fix for “month columns” that should be a Month dimension.
- **Semi-structured data:** expand JSON records/lists, parse XML, convert lists to tables, and split delimited text. Expand only the fields you need.
- **Merge vs append:** merge adds **columns** horizontally by matching keys; append adds **rows** vertically. They are not interchangeable.
- **Reference vs duplicate:** reference reuses the same query; duplicate copies the applied steps. Reference is preferred for shared cleaning.

**Trap:** Pivot creates a wide table and often increases cardinality. Unpivot creates a tall, narrow table that models better. The exam frequently asks which one to use.

Source: [Transform data in Power Query](https://learn.microsoft.com/en-us/power-query/power-query-ui)

### table-design — Fact/dimension tables and load strategy

- **Fact tables** hold measurable events at a defined grain (one row per order line, per transaction, per snapshot). They contain keys and numeric measures.
- **Dimension tables** hold descriptive attributes (Customer, Product, Date, Store) and a unique key. They are the filter surface of the model.
- **Star schema:** facts in the center, dimensions around them. Avoid snowflaking dimensions unless there is a real reuse or security reason.
- **Surrogate keys** are meaningless integer keys used in relationships. Hide them from report view; they are for the model, not the user.
- **Load strategy:** disable load for staging queries; enable load only for tables the model needs. “Include in report refresh” controls whether a query refreshes with the model.
- **Reference** shares one query; **duplicate** creates an independent copy. Use reference for shared cleaning and duplicate only when the two outputs must diverge.

**Trap:** Disabling load does not delete the query; it stays in the file and can still be referenced. A hidden column still consumes memory unless it is removed from the model.

Source: [Star schema guidance](https://learn.microsoft.com/en-us/power-bi/guidance/star-schema)

### storage-mode — Choose DirectLake, DirectQuery, or Import

**Unconditional truth:** A table’s storage mode decides where the data lives and how queries are answered.

| Mode | Data location | Query path | Strength | Cost |
|---|---|---|---|---|
| **Import** | Copied into VertiPaq in the model | In-memory engine | Fastest queries, full DAX | Refresh required; model size; memory |
| **DirectQuery** | Stays at the source | Query is translated and sent to source | Fresh data, no import copy | Slower; source load; limited DAX/transformations |
| **Dual** | Can act as Import or DirectQuery | Chosen by the query | Composite models; avoids duplicate storage | Complexity; relationship rules |
| **Direct Lake** | Delta/Parquet in OneLake (Fabric) | VertiPaq reads column segments directly | Import-like speed without copying | Fabric/OneLake dependency; guardrails; fallback |

- **Import** is the default for small/medium models where refresh latency is acceptable. It supports the full DAX surface.
- **DirectQuery** is for very large or fast-changing sources where a copy is impractical. It does not store the data; every visual query hits the source. It needs a gateway for on-prem/private sources.
- **Dual** is used in composite models so a table can be treated as Import for some queries and DirectQuery for others. It is not a third physical copy.
- **Direct Lake** reads Delta tables in OneLake directly into the VertiPaq engine. It is not DirectQuery: there is no SQL translation for the normal path. If a query exceeds Direct Lake guardrails and fallback is enabled, the model can fall back to DirectQuery. Direct Lake on the SQL analytics endpoint is a variant that reads through that endpoint.
- **Composite models** combine tables with different modes. They can reduce duplication, but they introduce relationship and refresh complexity.

Decision rule:

1. Is the data small enough to import and is refresh latency acceptable? → **Import**.
2. Does the report need near-real-time data and can the source handle the queries? → **DirectQuery**.
3. Is the data in Fabric OneLake as Delta and do you need Import-like speed without copying? → **Direct Lake**.
4. Do you need a mix? → **Composite** with Dual/Import/DirectQuery, and document the refresh path.

**Trap:** Direct Lake is not DirectQuery. Import cannot simply be “switched” to DirectQuery for a table after the model is built; storage mode is a design decision and changing it can require rebuilding the table. DirectQuery does not store data, so a visual can be slow even with a fast source.

Sources: [Storage modes](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode) · [Direct Lake overview](https://learn.microsoft.com/en-us/fabric/get-started/direct-lake-overview)

---

## Domain: Model the data (25–30%)

This domain is where most candidates lose points: relationships, evaluation context, date tables, and calculation design. The exam rewards the model that is simple, correctly related, and uses measures instead of stored columns.

### star-schema — Star schema and role-playing dimensions

**Unconditional truth:** A star schema has one or more fact tables surrounded by dimensions, with filters flowing from dimensions to facts.

- **Grain:** define what one fact row means before adding columns. Mixing grains in one fact table produces wrong totals.
- **Dimensions:** one row per key; attributes describe the key. A dimension should not contain repeated fact-level measures.
- **Role-playing dimension:** one physical dimension used in several roles (Order Date, Ship Date, Due Date). Implement it with separate relationships and `USERELATIONSHIP` in measures, or with separate date tables when simultaneous independent filtering is required.
- **Surrogate keys:** use integer keys for relationships; hide them from report view.
- **Snowflake vs star:** snowflaking normalizes a dimension into multiple tables. It can save space but adds joins and relationship paths. Prefer a star unless there is a clear reason.
- **Date table:** mark it as a date table and keep it contiguous. See `date-table`.

**Trap:** A “star schema” with a fact table that also contains descriptive attributes is a snowflake in disguise. Move the attributes to a dimension.

Source: [Understand star schema](https://learn.microsoft.com/en-us/power-bi/guidance/star-schema)

### relationships — Relationships, cardinality, cross-filter direction

- **Cardinality:** one-to-many (the common case), one-to-one, many-to-many. The “one” side is the dimension; the “many” side is the fact.
- **Cross-filter direction:** single (dimension filters fact) or both. Bidirectional filtering is powerful but can create ambiguous paths, duplicate results, and performance problems. Use it only when the requirement needs it.
- **Active vs inactive:** only one relationship between two tables can be active. Inactive relationships are activated inside a measure with `USERELATIONSHIP`.
- **Many-to-many:** use a bridge table when both sides are many. A direct many-to-many relationship is possible but can produce unexpected totals; a bridge gives explicit control.
- **Referential integrity:** missing keys create blank rows. Clean the dimension/fact keys before loading; do not rely on “assume referential integrity” unless you have verified it.
- **Ambiguity:** multiple paths between two tables make filter propagation ambiguous. Remove or deactivate the extra path, or use a bridge.

**Trap:** A bidirectional relationship is not a substitute for a correct star schema. It can make a visual “work” while producing duplicated totals.

Source: [Understand relationships](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand)

### date-table — Date table and time intelligence requirements

**Unconditional truth:** Time intelligence needs a contiguous date table marked as a date table.

- The date table must have one row per date, no gaps, a Date-typed key, and coverage from the earliest to the latest fact date (plus any fiscal periods).
- Mark it with **Table tools → Mark as date table**. This tells Power BI which column is the date key.
- A date table should contain Year, Quarter, Month, Month Name, Day, and any fiscal columns. Hide the raw key if it is not needed for slicing.
- **Auto date/time** creates hidden date tables for every date column. It increases model size and can create inconsistent hierarchies. Disable it when you have a proper date table.
- Fiscal calendars need explicit fiscal year/quarter/month columns; do not assume `TOTALYTD` understands your fiscal year without a fiscal year-end configuration.

**Trap:** A date table with missing weekends/holidays is not contiguous. `SAMEPERIODLASTYEAR`, `DATEADD`, and `TOTALYTD` can return blank or wrong results.

Source: [Set and use date tables](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-date-tables)

### calculated-columns — Calculated columns and calculated tables

| Object | Evaluated | Context | Stored | Use when |
|---|---|---|---|---|
| **Calculated column** | At refresh | Row context | Yes (VertiPaq) | You need a row-level attribute for slicing/grouping |
| **Calculated table** | At refresh | DAX table expression | Yes | You need a derived table (date, bridge, parameter table) |
| **Measure** | At query time | Filter context | No | You need an aggregate that responds to slicers |

- Calculated columns increase model size and refresh time. Prefer a Power Query column when the logic can be done upstream, and a measure when the result is an aggregate.
- Calculated columns can be used on rows, slicers, and axes. Measures cannot be used as a row-level grouping field.
- In DirectQuery, calculated columns are computed at query time in the source where supported, and can be expensive. Avoid them on large fact tables.

**Trap:** “Calculated column” is not a synonym for “measure.” A calculated column does not aggregate; it stores a value per row.

Source: [Calculated columns](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-calculated-columns)

### dax — Measures, filter context, CALCULATE

**Unconditional truths:**

1. A measure is evaluated in the **filter context** of the visual: slicers, page/report filters, and the visual’s rows/columns/axis.
2. A calculated column is evaluated in **row context**: the current row.
3. `CALCULATE` and `CALCULATETABLE` modify the filter context. They are not the only functions that can do so (time intelligence functions use them internally), but they are the explicit tool.
4. `CALCULATE` filter arguments on the **same columns** replace the existing filter; filters on **different columns** intersect. `KEEPFILTERS` preserves the existing filter instead of replacing it.
5. `ALL`/`REMOVEFILTERS` remove filters; `FILTER` returns a table and is iterated; `SUMX`/`AVERAGEX` create row context.
6. `VAR` is evaluated once and is a constant for the rest of the expression. It is not re-evaluated per row.

Common patterns:

```dax
Sales Amount = SUM ( Sales[SalesAmount] )

Sales Red =
CALCULATE (
    [Sales Amount],
    Product[Color] = "Red"
)

Sales % of All =
DIVIDE (
    [Sales Amount],
    CALCULATE ( [Sales Amount], REMOVEFILTERS ( Product ) )
)

Sales LY =
CALCULATE (
    [Sales Amount],
    SAMEPERIODLASTYEAR ( 'Date'[Date] )
)
```

- **Context transition:** `CALCULATE` inside a row context converts the current row into an equivalent filter. This is why iterators + `CALCULATE` can be expensive and why `SUMX` over a large table needs care.
- **DIVIDE** handles a zero denominator safely; `/` returns an error. Use `DIVIDE` for ratios.
- **Variables** improve readability and avoid repeated evaluation, but they are not a performance cure-all. A variable that stores a table can be materialized.
- **Filter context vs row context** is the most tested DAX concept. If a measure returns the same value on every row, the row context is not being converted or the filter is being removed.

**Trap:** “`CALCULATE` is the only function that changes filter context” is false. `CALCULATETABLE` also changes it, and time intelligence functions use filter modification internally. The precise statement is that `CALCULATE`/`CALCULATETABLE` are the explicit filter-context modifiers.

Sources: [DAX overview](https://learn.microsoft.com/en-us/dax/dax-overview) · [Introducing CALCULATE — SQLBI](https://www.sqlbi.com/articles/introducing-calculate-in-dax/)

### time-intelligence — Time intelligence measures

- `TOTALYTD`, `TOTALQTD`, `TOTALMTD` accumulate from the start of the period to the current date in filter context.
- `SAMEPERIODLASTYEAR` returns the equivalent dates in the prior year; `DATEADD` shifts by an interval; `PARALLELPERIOD` returns a full parallel period.
- All of these depend on a marked, contiguous date table and a Date-typed relationship.
- Fiscal time intelligence needs a fiscal calendar and, for `TOTALYTD`, the fiscal year-end setting.
- If a measure returns blank for prior year, check the date table coverage and the relationship, not the DAX first.

**Trap:** Time intelligence on a date column in the fact table (instead of a date dimension) works only in limited cases and breaks when the fact table has missing dates.

Source: [Time intelligence](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-time-intelligence)

### calculation-groups — Calculation groups and field parameters

- A **calculation group** is a table whose calculation items apply a DAX expression to any measure in the model. It removes duplicate measures such as Sales YTD, Sales MTD, Sales LY.
- `SELECTEDMEASURE()` refers to the measure the calculation item is applied to.
- **Dynamic format strings** attach a format expression to the selected calculation item (for example, a currency symbol or a percentage format). They are configured on the calculation item, not on every measure.
- **Precedence** controls the order when multiple calculation groups apply.
- Calculation groups are authored with external tools such as Tabular Editor (or TMSL/XMLA), then consumed in Power BI Desktop.
- **Field parameters** are a separate feature: a parameter table lets a report swap the field or measure used by a visual without editing the visual. Use them for “show Sales by Product or by Region” requirements.

**Trap:** A calculation group is not a field parameter. A calculation group changes the calculation applied to a measure; a field parameter changes which field/measure a visual uses.

Source: [Calculation groups](https://learn.microsoft.com/en-us/power-bi/transform-model/calculation-groups)

### model-performance — Model performance

Performance is a design property, not a DAX trick.

- Remove unused columns and rows. Every column has a cost, even if it is hidden.
- Reduce cardinality: avoid high-cardinality text keys, split datetime into date/time when useful, and avoid unnecessary precision.
- Prefer measures over calculated columns for aggregates. A calculated column is stored for every row.
- Keep the star schema simple. Avoid bidirectional filters and many-to-many paths unless required.
- Use **Performance Analyzer** to see DAX query, visual display, and other durations per visual. Use **DAX query view** to inspect the generated query.
- **Aggregations** can pre-aggregate a large DirectQuery fact table; the model routes matching queries to the aggregation.
- **Incremental refresh** uses `RangeStart`/`RangeEnd` parameters and a refresh policy to refresh only recent partitions. It reduces refresh time and source load; query folding makes it much more effective.
- For DirectQuery, reduce the number of visuals per page, avoid expensive DAX, and push filtering to the source.

**Trap:** “Other” dominates Performance Analyzer when the bottleneck is rendering/page complexity, not DAX. Reducing the number of visuals can beat rewriting a measure.

Source: [Performance Analyzer](https://learn.microsoft.com/en-us/power-bi/create-reports/performance-analyzer)

---

## Domain: Visualize and analyze the data (25–30%)

The exam tests whether you choose the right visual for the analytical question, then configure interactions, navigation, accessibility, and analytics features correctly.

### visual-selection — Choosing the right visual

| Question | Visual | Notes |
|---|---|---|
| Compare categories | Bar/column chart | Sort by the measure, not alphabetically, unless the category has a natural order |
| Trend over time | Line chart | Needs a date axis; do not use a bar chart for a long time series |
| Part-to-whole | Stacked bar, treemap, pie/donut | Pie/donut only for a few categories; too many slices are unreadable |
| Distribution | Histogram, box plot | Use bins or a custom visual |
| Correlation | Scatter chart | Show outliers; add a trend line only if it is meaningful |
| Single value / target | Card, KPI | KPI shows status against a target |
| Change between periods | Waterfall | Shows contributions to a change |
| Stages | Funnel | Shows conversion/drop-off |
| Detail | Table or matrix | Matrix supports row/column hierarchies and subtotals |
| Pixel-perfect/print | Paginated report | Multi-page, fixed layout; not an interactive report |

**Trap:** A pie chart is not wrong because it is a pie; it is wrong when there are too many categories or when the question is a trend/comparison.

Source: [Visualizations overview](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualizations-overview)

### interactions — Slicers, filters, and visual interactions

- **Slicers** filter one or more visuals. Types include list, dropdown, between (range), relative date, and hierarchy. A slicer can be synced across pages.
- **Filters** have scope: visual, page, report, and drillthrough. The same field can be filtered at multiple levels; the most specific scope wins.
- **Edit interactions** controls what a selected visual does to another: filter, highlight, or none. Highlighting keeps the full context and emphasizes the selected subset; filtering removes the rest.
- **Cross-filtering** is the default selection behavior; **cross-highlighting** is the default for many visuals.
- **Sync slicers** shares a slicer selection across pages; the advanced options control sync and visibility separately.
- **Drillthrough** is a page-level filter, not a slicer. See `drillthrough`.

**Trap:** A page-level filter does not automatically apply to a drillthrough page. Drillthrough has its own filter context.

Source: [Slicers](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-slicers)

### bookmarks — Bookmarks, buttons, and navigation

- A **bookmark** captures the state of a report page: filters, slicers, visibility, selections, and the current page (depending on the bookmark options).
- Use bookmarks for navigation (buttons that switch pages), reset filters, show/hide containers, and tell a story.
- The **Selection pane** controls visibility and layer order; bookmarks can capture visibility.
- **Bookmark groups** organize related bookmarks; **personal bookmarks** let a user save their own view.
- A bookmark does not store data; it stores report state. If the underlying data changes, the bookmark shows the new data with the saved state.

**Trap:** A bookmark that captures “Data” will restore filters/slicers; a bookmark that captures “Display” restores visibility. Choosing the wrong scope is a common exam distractor.

Source: [Bookmarks](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-bookmarks)

### drillthrough — Tooltips, drillthrough, and drill down

- **Tooltips:** default tooltip shows the values in the visual; a custom tooltip is a report page with a tooltip size; a report-page tooltip can contain multiple visuals.
- **Drillthrough:** a page with a drillthrough field. Selecting a value and choosing Drillthrough navigates to the page filtered to that value. “Keep all filters” controls whether the source page filters carry over.
- **Drill down/up:** moves through a hierarchy inside a visual (for example, Year → Quarter → Month). It is not a page navigation.
- **Drillthrough vs drill down:** drillthrough changes the page; drill down changes the level within the same visual.

**Trap:** A custom tooltip page must be configured as a tooltip page and have the correct size; a normal page will not behave as a tooltip.

Source: [Drillthrough](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-drillthrough)

### report-design — Report design, accessibility, mobile, and refresh

- **Theme:** a JSON theme applies colors, fonts, and visual defaults across the report. Use it for consistency, not as a substitute for a readable layout.
- **Conditional formatting:** rules, gradients, or field values. Use rules when the threshold is business logic; use field values when the format is data-driven.
- **Accessibility:** alt text for visuals, logical tab order, sufficient contrast, do not rely on color alone (use markers/shapes/labels), readable font sizes, and meaningful titles.
- **Mobile layout:** a separate phone layout; hide non-essential visuals and stack the important ones.
- **Automatic page refresh:** refreshes the page on a schedule; it is not a data refresh. It can be expensive and should be used only when the scenario needs it.
- **Export settings:** control what users can export (data, summarized data, images). Tenant settings can override report settings.
- **Paginated reports:** pixel-perfect, multi-page, printable; authored in Report Builder; require capacity. Use them for invoices, statements, and regulated layouts, not for interactive exploration.

**Trap:** A visually attractive report that relies on color alone fails accessibility. The exam often asks for the *minimum* change that makes it accessible.

Source: [Accessibility overview](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-overview)

### analytics — Analyze, grouping, forecasting, AI visuals

- **Analyze** explains an increase/decrease by finding the dimensions that contribute most to the change.
- **Grouping/binning/clustering:** group categorical values, bin numeric values, or cluster similar rows.
- **Forecasting:** available on a line chart with a date axis; configure forecast length, confidence interval, seasonality, and ignore the last points if needed.
- **Reference lines, error bars, and trend lines:** add context; do not imply causality.
- **Anomaly detection:** finds unexpected values in a time series; configure sensitivity.
- **AI visuals:** Key Influencers (what drives a metric), Decomposition Tree (drill into contributors), Q&A (natural-language questions), Smart Narrative (text summary).
- **Copilot:** can generate a report page, suggest content, summarize a semantic model, or create a narrative visual. It requires a supported capacity/tenant setting and a well-formed semantic model. Review the output; Copilot is an assistant, not a source of truth.

**Trap:** Forecasting needs a date axis and a continuous date range. A line chart with a categorical axis will not offer the same forecast behavior.

Source: [Analytics pane](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-analytics-pane)

### visual-calculations — Visual calculations and Copilot narratives

- **Visual calculations** are DAX calculations evaluated on the visual’s data, not added to the semantic model. They can use `RUNSUM`, `MOVINGAVERAGE`, `RANK`, `ROWNUMBER`, and visual-level context.
- They are useful for quick running totals, moving averages, and rankings without creating model measures.
- They are not a replacement for reusable model measures; if the calculation is needed in several visuals, put it in the model.
- **Copilot narrative:** generates a text summary of the visual/model. Verify the numbers and the wording; it can be wrong or omit context.
- **Copilot report page:** generates a page from a prompt. It is a starting point; check visual choices, filters, and accessibility.

**Trap:** Visual calculations are scoped to the visual. A running total in one visual does not become a model measure or affect other visuals.

Source: [Visual calculations](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-visual-calculations-overview)

---

## Domain: Manage and secure Power BI (15–20%)

This domain is small but easy to lose points on because the options sound similar: workspace role vs app, RLS vs OLS, sensitivity label vs endorsement, gateway vs cloud connection, deployment pipeline vs Git.

### workspaces — Workspaces and apps

- A **workspace** is the authoring container. Roles: **Admin** (full control, including members and settings), **Member** (publish/update app, add members, edit content), **Contributor** (create/edit content, cannot manage access), **Viewer** (view content, read data).
- An **app** is the packaged, read-only distribution of workspace content to an audience. Users of the app do not need workspace membership.
- **App audience** controls who sees the app. **Update app** publishes changes; users see the new version after it is updated.
- A workspace can contain multiple apps? A workspace publishes one app (with audiences). Use separate workspaces for separate apps.
- **Workspace vs app:** the workspace is where authors build; the app is what consumers use. A user with only app access cannot edit the workspace content.
- **Workspace settings** include license mode, Git integration, deployment pipeline assignment, and OneDrive/SharePoint connections.

**Trap:** Adding a user to an app does not give them workspace access. Adding them to the workspace does not automatically give them the app.

Source: [Workspaces](https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-new-workspaces)

### distribution — Dashboards, subscriptions, alerts, endorsement

- A **dashboard** is a canvas of pinned tiles. Tiles can come from one or more reports. A dashboard is not a report; it does not have pages or the full visual authoring surface.
- **Pin** a visual to a dashboard; the tile can be a live snapshot or a link to the report.
- **Subscriptions** send a scheduled email/snapshot of a report or dashboard. **Data alerts** notify when a threshold is crossed on a dashboard tile.
- **Apps** are the primary distribution method for a curated audience; dashboards/reports can be shared directly, but sharing is less governed.
- **Endorsement:** **Promoted** (any author can promote) and **Certified** (authorized reviewers certify). Endorsement signals trust; it is not a security boundary.
- **Sensitivity labels** from Microsoft Purview classify/protect content; they are separate from endorsement.
- **Export** settings control whether users can export data; tenant settings can override.

**Trap:** A dashboard tile is not a report page. You cannot add a slicer to a dashboard; slicers live on reports.

Source: [Dashboards](https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards)

### gateway — Gateways and scheduled refresh

- A **gateway** is required when the Power BI service must reach an on-premises or private-network data source. Cloud sources with a cloud connection do not need a gateway.
- **Standard mode** is for shared data sources, DirectQuery/live connections, and high availability; **personal mode** is for a single user’s refresh and cannot be shared.
- **Data source credentials** are configured on the gateway or in the dataset settings. A refresh can fail because the gateway is offline, the credentials expired, or the source is unreachable.
- **Scheduled refresh** controls how often an Import model reloads. DirectQuery does not need a dataset refresh for data freshness, but it still needs the source/gateway.
- **Incremental refresh** reduces refresh volume with `RangeStart`/`RangeEnd` and a policy; it is a refresh design, not a gateway feature.
- **Gateway clustering** provides high availability for standard mode.

**Trap:** A gateway is not needed for every data source. It is needed when the service cannot reach the source directly (on-prem/private network). “Install a gateway” is often the wrong answer for a cloud source.

Source: [On-premises data gateways](https://learn.microsoft.com/en-us/power-bi/connect-data/service-gateway-onprem)

### rls — Row-level security and sensitivity labels

**Unconditional truth:** RLS filters **rows** with a DAX predicate per role. OLS hides **objects** (tables/columns) from a role.

- **Static RLS:** a role with a filter such as `Region = "West"`.
- **Dynamic RLS:** a role with a filter such as `[Email] = USERPRINCIPALNAME()`, matched against a security table. `USERPRINCIPALNAME()` returns the UPN; `USERNAME()` may return blank in some Fabric scenarios.
- **Test as role:** in the Power BI service, test a role (and, for dynamic RLS, the user) to validate what the user sees. Testing the role is not the same as testing the user.
- **RLS vs OLS:** RLS restricts rows; OLS restricts which tables/columns a role can see. OLS is configured in Tabular Editor/XMLA, not the Power BI Desktop RLS dialog.
- **RLS vs workspace roles:** workspace roles control access to items and authoring; RLS controls data inside a model. A Viewer can still be filtered by RLS.
- **Direct Lake:** RLS is supported; if a DAX query falls back to DirectQuery, RLS filters still apply but performance can degrade.
- **Sensitivity labels:** classify and optionally encrypt content. They travel with the item and can be inherited by downstream items. They are not the same as endorsement.
- **Endorsement:** Promoted/Certified signals trust; it does not restrict access.

**Trap:** Creating a role does not fix a blank `USERNAME()`. The identity must be surfaced (use `USERPRINCIPALNAME()` or ensure the Entra UPN is available). Also, RLS does not hide a table; that is OLS.

Source: [RLS with Power BI](https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security)

### deployment — Deployment pipelines and lifecycle

- A **deployment pipeline** promotes content across stages, typically **Development → Test → Production**. Each stage is a workspace.
- **Deployment rules** substitute environment-specific values, such as data source connections or parameters, per stage.
- **Selective deployment** chooses which items move. It is useful when only part of the workspace changed.
- **Permissions:** pipeline access and workspace roles both matter. A user who can deploy to a stage also needs the appropriate workspace role in the target stage.
- **Deployment pipeline vs Git:** a pipeline is a release process; Git is version control. They can be used together, but one does not replace the other.
- **PBIP:** a Power BI project stores the report/model as text files for version control. PBIX is a single binary file and is not diff-friendly.
- **Lifecycle:** develop in a workspace, commit the PBIP to Git, deploy through the pipeline, validate in Test, then promote to Production. Record data source rules so the target stage points at the right source.

**Trap:** A deployment pipeline does not automatically rewrite a paginated report’s data source. Configure a data source rule for the paginated report (or the semantic model) or it may still point at the Development model.

Source: [Deployment pipelines overview](https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines)

---

## Community exam traps (not official)

These are recurring patterns reported by candidates and community study guides. Treat them as clues, not truth; verify against the official docs.

| Trap | The distinction |
|---|---|
| **Measure vs calculated column** | A measure aggregates in filter context; a column stores a value per row and increases model size. |
| **Merge vs append** | Merge adds columns by key; append adds rows. |
| **RLS vs OLS** | RLS filters rows; OLS hides tables/columns. |
| **Workspace vs app** | Workspace is for authors; app is the read-only distribution to consumers. |
| **Import vs DirectQuery** | Import is fast but needs refresh; DirectQuery is fresh but slower and source-dependent. |
| **Gateway need** | A gateway bridges on-prem/private sources; cloud sources usually do not need one. |
| **Star schema vs snowflake** | Star is simpler and faster; snowflake adds joins and paths. |
| **Columns increase size** | Every column costs memory/cardinality; remove unused columns. |
| **Date table required** | Time intelligence needs a contiguous, marked date table. |
| **Test as role** | Validate RLS by testing the role and, for dynamic RLS, the user. |
| **Bookmark scope** | Data vs Display vs Current page; choose the scope before saving. |
| **Deployment rules** | The pipeline promotes content; rules rebind data sources/parameters per stage. |
| **Sensitivity vs endorsement** | Sensitivity labels classify/protect; endorsement signals trust. |
| **Direct Lake vs DirectQuery** | Direct Lake reads Delta/Parquet in OneLake; DirectQuery federates SQL to the source. |
| **Query folding** | Folding pushes work to the source; a non-foldable step after a filter can pull all rows. |

Community sources used for this section:
- [OpenExamPrep PL-300 cheat sheet](https://open-exam-prep.com/cheat-sheet/pl-300) — common traps and the “last minute” list.
- [SQLBI: Introducing CALCULATE](https://www.sqlbi.com/articles/introducing-calculate-in-dax/) — filter context and CALCULATE semantics.
- [r/PowerBI PL-300 discussion](https://www.reddit.com/r/PowerBI/comments/15zv015/pl300_exam_any_tips_studytime/) — candidate experience (thread; use as a signal, not a source of facts).
- [Microsoft Learn practice assessment](https://learn.microsoft.com/en-us/credentials/certifications/power-bi-data-analyst-associate/) — official practice questions; use it after the theory, not instead of it.

---

## Sources

Official:
- [PL-300 study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300)
- [Power BI Data Analyst Associate exam page](https://learn.microsoft.com/en-us/credentials/certifications/power-bi-data-analyst-associate/)
- [Storage modes](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode)
- [Direct Lake overview](https://learn.microsoft.com/en-us/fabric/get-started/direct-lake-overview)
- [Star schema guidance](https://learn.microsoft.com/en-us/power-bi/guidance/star-schema)
- [Relationships](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand)
- [Date tables](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-date-tables)
- [Calculated columns](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-calculated-columns)
- [DAX overview](https://learn.microsoft.com/en-us/dax/dax-overview)
- [Time intelligence](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-time-intelligence)
- [Calculation groups](https://learn.microsoft.com/en-us/power-bi/transform-model/calculation-groups)
- [Performance Analyzer](https://learn.microsoft.com/en-us/power-bi/create-reports/performance-analyzer)
- [Visualizations overview](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualizations-overview)
- [Slicers](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-slicers)
- [Bookmarks](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-bookmarks)
- [Drillthrough](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-drillthrough)
- [Accessibility](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-overview)
- [Analytics pane](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-analytics-pane)
- [Visual calculations](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-visual-calculations-overview)
- [Workspaces](https://learn.microsoft.com/en-us/power-bi/collaborate-share/service-new-workspaces)
- [Dashboards](https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards)
- [Gateways](https://learn.microsoft.com/en-us/power-bi/connect-data/service-gateway-onprem)
- [RLS](https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security)
- [Deployment pipelines](https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines)

Community:
- [OpenExamPrep cheat sheet](https://open-exam-prep.com/cheat-sheet/pl-300)
- [SQLBI CALCULATE](https://www.sqlbi.com/articles/introducing-calculate-in-dax/)
- [r/PowerBI PL-300 thread](https://www.reddit.com/r/PowerBI/comments/15zv015/pl300_exam_any_tips_studytime/)

---

## Coverage gaps in the question bank

The local PL-300 bank has **532 items**, **375 gradeable** (all answer-verified: 370 confirmed + 5 corrected), **157 unverifiable** study-only, and **0 pending**. Gradeable domain share: prepare 37% (123/197) · model 26.5% (93/141) · visualize 20.1% (85/107) · manage 16.4% (74/87) versus the 25–30/25–30/25–30/15–20 blueprint — `prepare_data` runs a little heavy and `manage_secure` sits at the bottom of its range. The extraction is the free half: 47/95 pages.

Every DAG node now has mapped questions (27/27 used; no empty nodes). The thinnest nodes — `visual_calculations` (1), `query_folding` (2), `calculation_groups` (2), `bookmarks_navigation` (3) — are places where the coach should generate variants before relying on the bank. The bank also cannot measure the Copilot/paginated-report skills well; use the theory and generated variants.
