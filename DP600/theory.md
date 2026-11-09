<!-- DEEP_PASS -->
# DP-600 — Microsoft Certified: Fabric Analytics Engineer Associate

> Deep theory reference. The `###` headings are the anchors the coach uses to teach into a gap; they match `dag.json`. Official documentation is the source of truth. Community signals are labelled and are not authoritative.

- **Blueprint:** [Study guide for DP-600](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-600)
- **Exam page:** [Fabric Analytics Engineer Associate](https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/)
- **Skills measured as of:** 2026-10-19 · **Guide last updated:** 2026-09-18
- **Exam:** 100 minutes · passing 700/1000 (scaled) · multiple-choice, multiple-select, case studies, drag-and-drop/hot-area items
- **Domains:** Prepare data 45–50% · Implement and manage semantic models 25–30% · Maintain a data analytics solution 25–30%
- **Blueprint change:** no domain changes; "Query and analyze data" has minor updates.
- **Bank note:** the local bank covers 105 items, 62 gradeable, 98 verified; 7 unverifiable; 0 pending. The extraction is the **free half** (21/43 pages).

---

## Domain: Prepare data (45–50%)

The exam is dominated by this domain. Most questions are decision questions: which store, which ingestion tool, which query engine, which maintenance operation, which security boundary. Get the physical architecture right and the rest follows.

### onelake — OneLake is the single tenant-wide lake

**Unconditional truth:** OneLake is one logical data lake per tenant, built on ADLS Gen2. Workspaces are containers inside it, not separate lakes.

- Every Fabric engine (Spark, SQL, KQL, Power BI) reads the same physical data. There is no per-workspace storage silo.
- Items (lakehouse, warehouse, eventhouse, semantic model) live in workspaces, but the data lives in OneLake.
- OneLake is hierarchical: tenant → workspace → item → folder/table. The `Tables/` and `Files/` areas of a lakehouse are conventions, not separate lakes.
- Shortcuts, mirroring, and external data all surface through OneLake, but they do not necessarily copy data into it.

**Trap:** "Each workspace has its own OneLake" is false. One tenant has one OneLake; workspaces are folders in it.

Source: [OneLake overview](https://learn.microsoft.com/en-us/fabric/onelake/onelake-overview)

### onelake-integration — OneLake integration and OneLake availability

Two different mechanisms sit under the single exam bullet "Implement OneLake integration for Eventhouse and semantic models". Keeping them apart is the whole point.

- **OneLake availability (Eventhouse / KQL database).** A KQL database stores data in its own KQL format. Turning on **OneLake availability** publishes that data to OneLake in **Delta Lake format**, so Spark, T-SQL, notebooks, and semantic models (including Direct Lake) can read the same data. Without it, the data is reachable only through KQL.
- **OneLake integration (semantic models).** For tables in **Import** storage mode, Fabric automatically writes the table data to **Delta tables in OneLake**, with no migration effort. That makes Import-model data readable through lakehouses and shortcuts, by SQL, and by notebooks. It **does not change the storage mode**: the model still answers queries from its own Import copy.

**Trap:** OneLake integration is not a storage-mode conversion, and OneLake availability is not a shortcut. Both produce Delta data in OneLake; neither turns a KQL database into a lakehouse or an Import table into Direct Lake.

Source: [Direct Lake overview](https://learn.microsoft.com/en-us/fabric/fundamentals/direct-lake-overview)

### onelake-catalog — OneLake catalog and Real-Time hub

- The **OneLake catalog** is the discovery surface for Fabric data items across workspaces. It lets users find lakehouses, warehouses, semantic models, and other items without knowing the workspace path.
- The **Real-Time hub** is the discovery/management surface for streaming data (eventstreams, KQL tables, real-time dashboards).
- Discovery is not access: finding an item in the catalog does not grant permission. Workspace roles, item permissions, and OneLake security still apply.
- The catalog is the "where is it?" layer; the data hub is the "what is it?" layer.

**Trap:** The OneLake catalog is not a security boundary. A user can discover an item and still be unable to read its data.

Source: [OneLake catalog](https://learn.microsoft.com/en-us/fabric/governance/onelake-catalog-overview)

### delta — Fabric tables are Delta tables

**Unconditional truth:** Lakehouse tables and Warehouse tables are stored as Delta Lake: Parquet files plus a `_delta_log/` transaction log.

- Parquet is the columnar file format; Delta adds ACID transactions, schema enforcement, time travel, and metadata.
- The `_delta_log` records table versions and operations. It is why `DESCRIBE HISTORY` can show past operations.
- Fabric engines can read the same Delta table: Spark reads Parquet + log; the SQL engine reads through the SQL analytics endpoint or Warehouse; Direct Lake reads the Parquet column segments.
- Delta is the table format, not a separate storage account.

**Trap:** Delta is not "Parquet with a different extension." The transaction log is the defining part. A folder of Parquet files without `_delta_log` is not a Delta table.

Source: [Lakehouse and Delta tables](https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-and-delta-tables)

### lakehouse-vs-warehouse — Lakehouse vs Warehouse selection

| Dimension | Lakehouse | Warehouse |
|---|---|---|
| Primary compute | Spark (PySpark, Scala, Spark SQL) + read-only SQL analytics endpoint | T-SQL engine with full DDL/DML |
| Data | Files + managed/external Delta tables | Relational tables, no `Files/` area |
| Write path | Spark / notebooks / dataflows / pipelines | T-SQL (`CREATE`, `INSERT`, `UPDATE`, `DELETE`, `MERGE`, CTAS, `COPY INTO`) |
| SQL endpoint | Read-only; Delta tables exposed as views | The warehouse itself is the SQL surface |
| Best for | Semi-structured/unstructured data, Spark engineering, medallion layers | T-SQL developers, relational marts, cross-database queries, BI serving |
| Security | Workspace roles, item permissions, OneLake security roles, RLS/CLS/OLS | Same Fabric security + T-SQL RLS/OLS/CLS |

- Choose **Lakehouse** when the work is Spark-first, the data is files/JSON/Parquet, or you need a medallion architecture.
- Choose **Warehouse** when the work is T-SQL-first, you need multi-table transactions, stored procedures, views, or cross-database queries.
- The Lakehouse SQL analytics endpoint is **read-only**. You cannot `INSERT`, `UPDATE`, or `DELETE` through it; use Spark or a Warehouse.
- Warehouse tables are Delta tables too; the difference is the compute and T-SQL surface, not the file format.

**Trap:** "The SQL analytics endpoint is the same as a Warehouse" is false. It is a read-only T-SQL surface over Delta tables. External Spark tables are not exposed through it.

Source: [Lakehouse vs Warehouse decision guide](https://learn.microsoft.com/en-us/fabric/fundamentals/decision-guide-lakehouse-warehouse)

### shortcuts — Shortcuts are pointers, not copies

- A OneLake shortcut exposes data from another location as if it were local: OneLake, ADLS Gen2, Amazon S3, Google Cloud Storage, Dataverse, and other supported sources.
- Shortcuts are metadata pointers. Reading through a shortcut reads the source; there is no data duplication.
- Shortcut caching can improve performance for remote sources, but caching is not a copy of the dataset into the lakehouse.
- Shortcuts appear as tables or files in the lakehouse. A shortcut to a Delta table can be queried like a table; a shortcut to files appears under `Files/`.
- Security: the shortcut does not bypass the source's permissions. OneLake security and the source's auth still apply.

**Trap:** "Create a shortcut to copy the data" is wrong. A shortcut avoids the copy. If the requirement is to persist an independent copy, use a pipeline/notebook copy, not a shortcut.

Source: [OneLake shortcuts](https://learn.microsoft.com/en-us/fabric/onelake/onelake-shortcuts)

### spark — Spark notebooks for distributed transformation

- A Fabric notebook runs PySpark, Scala, Spark SQL, or Python on a Spark cluster. Use it for large-scale, parallel transformation and writing Delta tables.
- `display(df)` renders the DataFrame in the notebook's chart view; `df.show()` prints rows; `df.summary()`/`df.describe()` compute statistics; `df.explain()` prints the physical plan.
- `broadcast(small_df)` is a join hint that avoids shuffling the large side. Use it when one side is small enough to broadcast.
- `mergeSchema = true` evolves the table schema when appending new columns; `overwriteSchema = true` replaces the schema. They are not interchangeable.
- `saveAsTable("tables/name")` writes a managed table; `partitionBy(...)` controls physical layout.
- `spark.sql(...)` runs Spark SQL; `spark.read.format("delta").load(...)` reads a path.

**Trap:** `df.show()` is not a statistical summary; `df.explain()` is not a maintenance check. `display()` is the chart-view function. A billion-row transformation needs Spark, not pandas.

Source: [Use a notebook](https://learn.microsoft.com/en-us/fabric/data-engineering/how-to-use-notebook)

### dataflows — Dataflows Gen2 and Power Query Online

- A Dataflow Gen2 runs Power Query Online transformations and writes to Lakehouse, Warehouse, Azure SQL, KQL Database, or other destinations.
- It is the low-code path: Power Query M, applied steps, query folding, staging queries.
- Dataflows can stage output in a lakehouse before a pipeline loads it. This separates transformation from orchestration.
- `Table.NativeQuery` passes a native query through; `EnableFolding` tells Power Query the result can still fold.
- Dataflows are not a substitute for Spark at very large scale; they are a managed Power Query engine.

**Trap:** A Dataflow activity in a pipeline executes a dataflow; a Copy activity moves bytes; a Notebook activity runs Spark. Choose by the transformation language and scale, not by habit.

Source: [Dataflows Gen2](https://learn.microsoft.com/en-us/fabric/data-factory/dataflows-gen2-overview)

### pipelines — Pipelines orchestrate movement

- A Data Pipeline is the orchestration layer. Activities include **Copy data**, **Dataflow**, **Notebook**, **Script/Stored procedure**, **Invoke pipeline**, **ForEach**, **If condition**, and **Wait**.
- Dependencies between activities define sequence. `Upon Success` runs only on success; `Upon Failure` only on failure; `Upon Completion` runs regardless; `Upon Skip` runs when the activity is skipped.
- Parameters pass values between activities and into notebooks/stored procedures. Schedule triggers run the pipeline on a cadence.
- `Invoke pipeline` is the orchestration pattern for a medallion pipeline: one parent pipeline calls child pipelines in order.
- A Copy activity supports many connectors but does not run Power Query M transformations; use a Dataflow activity for M.

**Trap:** `Upon Completion` is the path that runs whether the previous activity succeeds or fails. If a failure must not block the next activity, choose `Upon Completion`, not `Upon Success`.

Source: [Activity overview](https://learn.microsoft.com/en-us/fabric/data-factory/activity-overview)

### t-sql — T-SQL surface of the Warehouse and SQL endpoint

- The **Warehouse** supports full T-SQL DDL/DML: `CREATE TABLE`, `INSERT`, `UPDATE`, `DELETE`, `MERGE`, CTAS, views, stored procedures, functions, and cross-database queries.
- **CTAS** (`CREATE TABLE ... AS SELECT ...`) creates a new table from a query and inherits column types in one operation.
- `COPY INTO` is the high-throughput ingestion path for files into a Warehouse table.
- The **Lakehouse SQL analytics endpoint** is read-only. It exposes Delta tables as views; it does not support DML or external Spark tables.
- `sys.dm_exec_requests` is a Fabric Warehouse DMV for active requests; the `sys.dm_pdw_*` DMVs belong to Synapse dedicated SQL pools.
- A Warehouse can query a Lakehouse table through the lakehouse's SQL analytics endpoint using a three-part name (cross-database query).

**Trap:** A read-only SQL endpoint cannot `UPDATE` or `DELETE`. If the requirement is to modify data with T-SQL, use a Warehouse, not the lakehouse endpoint.

Source: [Query a Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/query-warehouse)

### visual-query — Visual query editor

- The visual query editor builds transformations over Lakehouse/Warehouse tables without writing code: joins, filters, aggregations, column selection.
- It outputs a table or view that can be materialized or used downstream.
- Join semantics matter: inner returns rows present in both; left outer keeps all left rows; full outer keeps all rows; anti joins return non-matches.
- The visual editor is a Power Query-style surface; for complex transformations, a notebook or T-SQL may be clearer.

**Trap:** "Returns all rows present in both tables" means **inner join**, not left outer or full outer. Read the wording literally.

Source: [Visual query editor](https://learn.microsoft.com/en-us/fabric/data-warehouse/visual-query-editor)

### medallion — Medallion layering (bronze/silver/gold)

- **Bronze:** raw ingestion, minimal transformation, schema-on-read, append-oriented.
- **Silver:** cleansed, conformed, deduplicated, typed, joined; the trusted detail layer.
- **Gold:** business-level aggregates, dimensional models, and serving tables for BI.
- Each layer is typically a set of Delta tables in a lakehouse; the pattern works with pipelines, notebooks, and dataflows.
- Medallion is a design pattern, not a Fabric feature. The exam may test the layer purpose, not a specific button.

**Trap:** Gold is not "the raw data with a nicer name." Gold is business-ready and often aggregated; bronze is raw. Putting raw data in gold defeats the pattern.

Source: [Medallion architecture](https://learn.microsoft.com/en-us/fabric/onelake/onelake-medallion-lakehouse-architecture)

### star-schema — Star schema and denormalization

- A star schema has fact tables at the center and dimension tables around them. Facts hold measures and keys; dimensions hold descriptive attributes.
- Denormalizing a dimension means collapsing related attributes into one row per key to reduce joins and improve query performance.
- Surrogate keys are meaningless integer keys used in relationships; hide them from report view.
- Avoid snowflaking dimensions unless there is a real reuse or security reason.
- The grain of the fact table must be explicit; mixing grains produces wrong totals.

**Trap:** A "star schema" with descriptive attributes on the fact table is a snowflake in disguise. Move attributes to dimensions.

Source: [Dimensional modeling](https://learn.microsoft.com/en-us/fabric/data-warehouse/dimensional-modeling-overview)

### delta-maintenance — Delta maintenance: V-Order, OPTIMIZE, VACUUM

- **V-Order** is a write-time Parquet layout optimized for Fabric engines. It improves compression and scan performance; it is applied at write time.
- **OPTIMIZE** compacts small Parquet files into larger files and can apply Z-Order. It reduces the small-file penalty.
- **VACUUM** removes data files no longer referenced by the transaction log and older than the retention threshold. The default retention is **7 days**.
- Running `VACUUM` with retention below 7 days requires disabling the retention duration check (`spark.databricks.delta.retentionDurationCheck.enabled = false`), not the parallel-delete setting.
- `DESCRIBE HISTORY` shows table operations (OPTIMIZE, VACUUM, MERGE); `DESCRIBE DETAIL` shows metadata (format, schema, size, file count). `REFRESH TABLE` only refreshes metadata; `EXPLAIN` shows a query plan.

**Trap:** `VACUUM` does not optimize layout; `OPTIMIZE` does not remove old files beyond retention. `DESCRIBE DETAIL` does not tell you whether maintenance ran; `DESCRIBE HISTORY` does.

Source: [Delta optimization and V-Order](https://learn.microsoft.com/en-us/fabric/data-engineering/delta-optimization-and-v-order)

### eventhouse — Eventhouse and KQL for real-time data

- An **Eventhouse** stores streaming/telemetry data in KQL databases, queried with KQL. It integrates with OneLake.
- KQL is optimized for time-series and log analytics: `where`, `summarize`, `project`, `sort by`, `bin`, `prev`, `row_rank_min`, `row_number`.
- `prev(column)` needs a sorted order; `sort by Datetime asc` before `extend Delta = Temperature - prev(Temperature)`.
- `row_rank_min` returns the first/minimum value in each partition; `bin(timestamp, 1h)` buckets time.
- `summarize` aggregates and collapses rows; it is not a projection of the original columns.

**Trap:** A KQL query with `summarize` loses the detail columns. If the required output includes the original rows, use `extend`/`project` rather than `summarize`.

Source: [Real-Time Intelligence overview](https://learn.microsoft.com/en-us/fabric/real-time-analytics/overview)

---

## Domain: Implement and manage semantic models (25–30%)

This domain tests model design and the Direct Lake decision. The most common trap is conflating Direct Lake with DirectQuery, or assuming fallback exists for every Direct Lake model.

### storage-modes — Storage modes: Import, DirectQuery, Dual, Direct Lake

| Mode | Data location | Query path | Strength | Cost |
|---|---|---|---|---|
| **Import** | Copied into VertiPaq | In-memory engine | Fastest, full DAX | Refresh; model size; memory |
| **DirectQuery** | Stays at source | Query translated to source | Fresh data, no copy | Slower; source load; limited DAX |
| **Dual** | Can act as either | Chosen by query | Composite models | Complexity; relationship rules |
| **Direct Lake** | Delta/Parquet in OneLake | VertiPaq reads column segments | Import-like speed, no copy | Fabric/OneLake; guardrails; fallback only on SQL endpoint |

- **Import** is the default for small/medium models with acceptable refresh latency.
- **DirectQuery** is for very large/fast-changing sources where a copy is impractical. It does not store data.
- **Dual** is a composite-model tool: a table can be treated as Import or DirectQuery per query.
- **Direct Lake** reads Delta tables in OneLake directly. It is not DirectQuery; there is no SQL translation on the normal path.
- **Composite models** mix modes; they can reduce duplication but add relationship/refresh complexity.

**Trap:** Direct Lake is not DirectQuery. Import cannot simply be "switched" to DirectQuery for a table after the model is built; storage mode is a design decision. DirectQuery does not store data.

Source: [Storage modes](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode)

### direct-lake — Direct Lake reads Delta without copying

- Direct Lake loads column segments from Delta Parquet files in OneLake directly into the VertiPaq engine at query time. There is no import refresh and no SQL translation.
- It is the recommended option for new Fabric semantic models when the data is Delta in OneLake.
- Guardrails include the number of Parquet files, row groups, and rows per table; exceeding a limit can prevent Direct Lake for the table/model.
- **Direct Lake on OneLake runs in DirectLakeOnly mode and does not support DirectQuery fallback.** If the data cannot be served in Direct Lake, the query fails rather than silently switching.
- Framing/refresh keeps the model's metadata in sync with the Delta log; a model must be framed after table changes.

**Trap:** "Direct Lake always falls back to DirectQuery" is false. Direct Lake on OneLake has no fallback; only Direct Lake on SQL analytics endpoints supports fallback.

Source: [Direct Lake overview](https://learn.microsoft.com/en-us/fabric/get-started/direct-lake-overview)

### direct-lake-fallback — Direct Lake guardrails and fallback

- **Direct Lake on OneLake:** DirectLakeOnly; no DirectQuery fallback.
- **Direct Lake on SQL analytics endpoint:** fallback is supported. `DirectLakeBehavior` controls it:
  - **Automatic** (default): silently falls back to DirectQuery when conditions are not met.
  - **DirectLakeOnly:** fails with an error when conditions are not met; use during development.
  - **DirectQueryOnly:** always uses DirectQuery; use to measure fallback performance.
- Fallback causes: SQL RLS/DDM/OLS at the endpoint, unmaterialized SQL views, guardrail limits (Parquet files/row groups/rows), table not framed, table missing, transient errors, capacity memory pressure.
- Fallback is per query/table; the table no longer operates in Direct Lake mode for that query and may be slower.
- Diagnose with `EVALUATE TABLETRAITS()`; the `[DirectLakeFallbackInfo]` column shows the reason (`None` means Direct Lake).

**Trap:** Fallback is not a storage-mode change and not available for Direct Lake on OneLake. "Fallback is supported by Direct Lake" is only true for the SQL analytics endpoint variant.

Source: [How Direct Lake works](https://learn.microsoft.com/en-us/fabric/fundamentals/direct-lake-how-it-works)

### direct-lake-refresh — Direct Lake refresh is framing, not a data copy

- A **Direct Lake refresh copies only metadata**, a process called **framing**: it reads the latest Delta table metadata and updates the model's references to the newest files in OneLake. It typically takes seconds and does not reproduce the data, unlike an Import refresh that builds a full compressed copy.
- **Automatic updates** keep the model synchronized with its sources, so new data appears **without refresh schedules**; *programmatic reframing* is the alternative when automatic updates are off.
- **Refresh history:** the **Direct Lake** tab lists Direct Lake-related refresh failures. A successful framing operation is normally **not** listed unless its status changed (for example, from failed to succeeded).
- **"Default fallback"** means `DirectLakeBehavior = Automatic` on a **Direct Lake on SQL analytics endpoint** model: when a table cannot be read directly, the query falls back to DirectQuery. `DirectLakeOnly` fails fast; `DirectQueryOnly` always uses DirectQuery. Direct Lake **on OneLake** has no DirectQuery fallback at all.
- **Guardrail breaches behave differently by variant.** Direct Lake **on OneLake**: the refresh fails and the model cannot be queried until the Delta tables are optimized to fit the limits. Direct Lake **on SQL**: queries fall back to DirectQuery, the refresh succeeds **with a warning**, and results are slower.
- **Tables created through XMLA applications** are unprocessed until a refresh is sent: queries error on Direct Lake on OneLake, and fall back to DirectQuery on Direct Lake on SQL. XMLA tools need **compatibilityLevel 1604 or higher**.
- **Capacity guardrails** (evaluated per query unless marked): F2/F4/F8 then 1,000 Parquet files per table, 1,000 row groups, 300 million rows, 10 GB max model size on disk (model-level), 3 GB memory. F64/FT1/P1 then 5,000 / 5,000 / 1,500 M / unlimited / 25 GB. F128 then 3,000 M / 50 GB; F256 then 6,000 M / 100 GB; F512 then 12,000 M / 200 GB; F1024+ then 24,000 M / 400 GB.
- **Constraints worth memorising:** the model must be in the **same region** as the data source; **My workspace** is not supported; **no gateway** (cloud connections only); complex Delta types (binary, GUID) are unsupported; string values are capped at **32,764 characters**; `NaN` is unsupported.

**Trap:** "Refresh" in Direct Lake does not reload data. Quoting an Import-style refresh cost (time, memory, capacity) for a Direct Lake model is wrong by an order of magnitude.

Source: [Direct Lake overview](https://learn.microsoft.com/en-us/fabric/fundamentals/direct-lake-overview)

### direct-lake-sql-endpoint — Direct Lake on the SQL analytics endpoint

- This variant reads Delta tables through the SQL analytics endpoint of a lakehouse or warehouse, rather than reading OneLake directly.
- It supports DirectQuery fallback and `DirectLakeBehavior`; it can use SQL-based security (RLS/DDM/OLS) at the endpoint.
- It is a different path from Direct Lake on OneLake: different auth/security integration, different fallback behavior, and potentially different performance.
- Use it when you need SQL-based security or fallback tolerance; use Direct Lake on OneLake for the tighter OneLake path and no-fallback guarantee.
- Direct Lake on OneLake is recommended for new models unless the SQL endpoint path is specifically required.

**Trap:** "Direct Lake on SQL analytics endpoint" is not the same as "Direct Lake on OneLake." The endpoint variant is the one that can fall back.

Source: [Develop Direct Lake models](https://learn.microsoft.com/en-us/fabric/fundamentals/direct-lake-develop)

### dax — DAX evaluation contexts and CALCULATE

**Unconditional truths:**

1. A measure evaluates in the **filter context** of the visual.
2. A calculated column evaluates in **row context** for the current row.
3. `CALCULATE` and `CALCULATETABLE` modify filter context. They are not the only functions that can do so (time intelligence functions use them internally), but they are the explicit tools.
4. `CALCULATE` filters on the same columns replace existing filters; filters on different columns intersect. `KEEPFILTERS` preserves the existing filter.
5. `ALL`/`REMOVEFILTERS` remove filters; `FILTER` returns a table; `SUMX`/`AVERAGEX` create row context.
6. `VAR` is evaluated once and is a constant for the rest of the expression.

Common patterns:

```dax
Sales Amount = SUM ( Sales[SalesAmount] )

Sales Red =
CALCULATE ( [Sales Amount], Product[Color] = "Red" )

Sales % of All =
DIVIDE ( [Sales Amount], CALCULATE ( [Sales Amount], REMOVEFILTERS ( Product ) ) )

Sales LY =
CALCULATE ( [Sales Amount], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
```

- **Context transition:** `CALCULATE` inside a row context converts the current row into an equivalent filter. This is why iterators + `CALCULATE` can be expensive.
- **DIVIDE** handles a zero denominator safely; `/` returns an error.
- **Variables** improve readability and avoid repeated evaluation, but they are not a performance cure-all.

**Trap:** "`CALCULATE` is the only function that changes filter context" is false. `CALCULATETABLE` also does, and time intelligence functions use filter modification internally.

Sources: [DAX overview](https://learn.microsoft.com/en-us/dax/dax-overview) · [Introducing CALCULATE — SQLBI](https://www.sqlbi.com/articles/introducing-calculate-in-dax/)

### relationships — Relationships, cardinality, and bridge tables

- **Cardinality:** one-to-many (common), one-to-one, many-to-many. The "one" side is the dimension; the "many" side is the fact.
- **Cross-filter direction:** single (dimension → fact) or both. Bidirectional filtering can create ambiguous paths, duplicate results, and performance problems.
- **Active vs inactive:** only one relationship between two tables can be active. Use `USERELATIONSHIP` inside a measure to activate an inactive relationship.
- **Many-to-many:** use a bridge table for explicit control; a direct M:M relationship can produce unexpected totals.
- **Referential integrity:** missing keys create blank rows. Clean keys before loading; do not assume referential integrity unless verified.
- **Ambiguity:** multiple paths between tables make filter propagation ambiguous; remove/deactivate the extra path or use a bridge.

**Trap:** A bidirectional relationship is not a substitute for a correct star schema. It can make a visual "work" while duplicating totals.

Source: [Understand relationships](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand)

### calculation-groups — Calculation groups and field parameters

- A **calculation group** is a table whose calculation items apply a DAX expression to any measure. It removes duplicate measures such as Sales YTD, MTD, LY.
- `SELECTEDMEASURE()` refers to the measure the calculation item is applied to.
- **Dynamic format strings** attach a format expression to the selected calculation item (currency, percentage).
- **Precedence** controls the order when multiple calculation groups apply.
- Calculation groups are authored with external tools such as Tabular Editor (or TMSL/XMLA), then consumed in Power BI Desktop.
- **Field parameters** are a separate feature: a parameter table lets a report swap the field/measure used by a visual.

**Trap:** A calculation group changes the calculation applied to a measure; a field parameter changes which field/measure a visual uses. They are not interchangeable.

Source: [Calculation groups](https://learn.microsoft.com/en-us/power-bi/transform-model/calculation-groups)

### composite — Composite models

- A composite model combines tables with different storage modes: Import + DirectQuery, Direct Lake + DirectQuery, or multiple DirectQuery sources.
- **Dual** tables can act as Import or DirectQuery depending on the query; they are common in composite models.
- **Aggregation tables** can pre-aggregate a large DirectQuery fact table; the model routes matching queries to the aggregation.
- Relationship rules matter: many-to-many and bidirectional paths are more complex across sources; verify filter propagation.
- Composite models can reduce duplication, but they add refresh and relationship complexity.

**Trap:** Dual is not a third physical copy; it is a behavior. A composite model is not automatically faster; it depends on the query routing.

Source: [Composite models](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-composite-models)

### large-model — Large semantic model storage format and incremental refresh

- The **large semantic model storage format** removes the default model-size limit and enables fine-grained partition control. It is often required for scale-out and very large models.
- **Incremental refresh** uses `RangeStart`/`RangeEnd` parameters and a refresh policy to refresh only recent partitions.
- Partitions are created by the policy; historical partitions are not reprocessed.
- Query folding makes incremental refresh much more effective; without folding, the source may still scan/return more data than expected.
- Large format and incremental refresh are related but separate: large format is about model storage; incremental refresh is about refresh scope.

**Trap:** Incremental refresh is not a substitute for query folding. A non-foldable query can make incremental refresh pull far more data and exhaust resources.

Source: [Large semantic models](https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-large-models)

### model-performance — Semantic model and DAX performance

- Remove unused columns and rows; every column has a cost, even if hidden.
- Reduce cardinality: avoid high-cardinality text keys, split datetime into date/time when useful, avoid unnecessary precision.
- Prefer measures over calculated columns for aggregates. A calculated column is stored for every row.
- Keep the star schema simple; avoid bidirectional filters and many-to-many paths unless required.
- Use **Performance Analyzer** to see DAX query, visual display, and other durations per visual.
- Use **DAX query view** to inspect the generated query.
- **Aggregations** can pre-aggregate a large DirectQuery fact; the model routes matching queries to the aggregation.
- For Direct Lake, avoid guardrail/fallback triggers; `OPTIMIZE`/`VACUUM` and capacity sizing matter.

**Trap:** When "Other" dominates Performance Analyzer, the bottleneck is often rendering/page complexity, not DAX. Reducing visuals can beat rewriting a measure.

Source: [Performance Analyzer](https://learn.microsoft.com/en-us/power-bi/create-reports/performance-analyzer)

### data-agent — Fabric data agent

- A Fabric data agent exposes a semantic model to natural-language questions and returns answers grounded in that model.
- It is reusable outside a single report; it is not the same as Copilot inside a report.
- It depends on a well-formed semantic model (names, relationships, measures) and the tenant/capacity configuration.
- The agent does not replace the semantic model; it is a natural-language interface to it.

**Trap:** "Copilot in Power BI" and "Fabric data agent" are different surfaces. The data agent is the reusable, model-grounded one.

Source: [Data agent](https://learn.microsoft.com/en-us/fabric/data-science/concept-data-agent)

---

## Domain: Maintain a data analytics solution (25–30%)

This domain is about the control plane: who can access what, how content moves between environments, and how the capacity behaves. The options sound similar; the distinctions are the exam.

### workspace-roles — Workspace roles

- **Admin:** full control, including members, settings, and deleting the workspace.
- **Member:** can add members, publish/update the app, and edit content.
- **Contributor:** can create/edit content, but cannot manage access or workspace settings.
- **Viewer:** can view content and query data, but cannot edit or publish.
- Workspace roles are the first security boundary in OneLake. They apply to all items in the workspace.
- Workspace membership is not the same as app access; app users do not need workspace membership.

**Trap:** A Contributor cannot add members or manage permissions. A Viewer can query data but cannot edit content. Workspace role ≠ item permission.

Source: [Roles in workspaces](https://learn.microsoft.com/en-us/fabric/fundamentals/roles-workspaces)

### item-permissions — Item-level access control

- Items can be shared individually with **Read**, **Build**, and **Reshare** permissions. Build lets a user build reports on the item's default semantic model.
- **OneLake security roles** grant access to data in an item at table/folder scope. They are grant-only; there is no Deny role.
- OneLake security integrates with workspace and item permissions: default roles cover users with the required item/workspace permission; custom roles refine the data scope.
- For folder-only access, share the item (Read) and add a OneLake data access role scoped to the folder. A workspace Viewer role grants ReadAll/DefaultReader, which is broader than the folder requirement.
- File-level access is enforced by OneLake security roles where supported.

**Trap:** A workspace role is broader than item sharing. OneLake security roles cannot deny access; they only grant. "Least privilege" usually means item permission + folder-scoped OneLake role, not a workspace-wide role.

Source: [Fabric security overview](https://learn.microsoft.com/en-us/fabric/security/security-overview)

### rls — Row, column, object, and file-level security

**Unconditional truth:** RLS filters **rows** with a DAX predicate per role. OLS hides **objects** (tables/columns) from a role.

- **Static RLS:** a role with a filter such as `Region = "West"`.
- **Dynamic RLS:** `[Email] = USERPRINCIPALNAME()` against a security table. `USERPRINCIPALNAME()` returns the UPN; `USERNAME()` may return blank in Fabric.
- **Test as role:** validate the role and, for dynamic RLS, the user. Testing the role is not the same as testing the user.
- **OLS:** hides tables/columns from a role; configured in Tabular Editor/XMLA, not the Desktop RLS dialog.
- **CLS:** column-level security; can be implemented with OLS plus measures.
- **File-level:** OneLake security roles restrict folders/files for engines that read OneLake.
- **Direct Lake:** RLS is supported; for the SQL endpoint variant, SQL RLS/DDM/OLS can trigger DirectQuery fallback. RLS filters still apply but performance can degrade.
- **Workspace roles vs RLS:** workspace roles control item access; RLS controls data inside a model.

**Trap:** Creating a role does not fix a blank `USERNAME()`; use `USERPRINCIPALNAME()` or ensure the Entra UPN is available. RLS does not hide a table; that is OLS. A workspace role is not a data-security boundary.

Source: [RLS with Power BI](https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security)

### sensitivity — Sensitivity labels and endorsement

- **Sensitivity labels** from Microsoft Purview classify and can protect/encrypt content. Labels can inherit to downstream items and travel with exports.
- **Endorsement:** **Promoted** (any author) and **Certified** (authorized reviewers). It signals trust; it is not a security boundary.
- A sensitivity label is not the same as endorsement, and neither replaces workspace/item permissions.
- Labels can be applied in the service or inherited from the source; protection behavior depends on the label policy.

**Trap:** Certifying an item does not make it secure. Promoting an item does not grant access. Sensitivity labels classify/protect; endorsement signals trust.

Source: [Information protection](https://learn.microsoft.com/en-us/fabric/governance/information-protection)

### git — Git integration and .pbip

- A workspace can be connected to a Git repository (Azure Repos/GitHub) for version control.
- A **Power BI Desktop project (.pbip)** stores the report and semantic model as text files that can be committed and diffed.
- `.pbix` is a single binary file; it is not diff-friendly and is not the source-control format.
- Git integration supports commit, update, branches, and conflict resolution; it is not a deployment pipeline.
- The workspace's Git state is tied to the branch/folder; changes can be committed from the workspace or pulled into it.

**Trap:** Git is version control, not release promotion. A deployment pipeline moves content across stages; Git tracks versions. `.pbip` is for source control; `.pbix` is for distribution/authoring.

Source: [Git integration](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/intro-to-git-integration)

### reusable-assets — Reusable assets: .pbip, .pbit, .pbids, shared semantic models

Four different answers to "how do I stop rebuilding the same thing", and exams trade on confusing them.

- **.pbip (Power BI Desktop project)** — a **folder** holding the report and semantic model as text (TMDL) files so Git can diff them. This is the version-control format: not a single file, and not a template.
- **.pbit (Power BI template)** — exported with *File > Export > Power BI template*. Contains report pages and visuals, the **data model definition** (schema, relationships, measures), and **all query definitions** — and **no data**, which is why it is smaller than a .pbix. Opening it prompts for parameters and then for credentials.
- **.pbids (Power BI data source file)** — standardises *Get Data*. It holds connection information for **exactly one** data source, contains **no authentication** and **no table or schema selection**, and may carry an optional connection mode (Import or DirectQuery); if the mode is absent, the user chooses. Opening it prompts for credentials, then shows the Navigator to select tables. Create one by exporting from *Data source settings*.
- **Shared semantic model** — reuse at the service level, governed by **Build** permission. Build is required to create new reports and dashboards on someone else's model, to export underlying data, and to reach the data through the XMLA endpoint. Contributor or higher in the workspace already has Build; owners can grant it directly, or include it for an app audience. Removing Build still lets a user **view** existing reports, but not edit them or export underlying data.

**Trap:** a .pbit carries no data and a .pbids carries no tables, so neither substitutes for sharing a semantic model. If the requirement is "another author builds new reports on the same data", the answer is **Build permission**, not a file.

Sources: [Report templates (.pbit)](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-templates) · [Data sources and .pbids](https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-data-sources) · [Build permission for shared semantic models](https://learn.microsoft.com/en-us/power-bi/connect-data/service-datasets-build-permissions)

### deployment-pipelines — Deployment pipelines

- A deployment pipeline promotes content across stages, typically **Development → Test → Production**. Each stage is a workspace.
- **Deployment rules** substitute environment-specific values (data source connections, parameters) per stage.
- **Selective deployment** chooses which items move.
- **Permissions:** pipeline access and workspace roles both matter. A user who can deploy still needs the appropriate role in the target workspace.
- Deployment pipelines are a release process; they do not replace Git.
- Paginated reports can need their own data source rule; otherwise they may still point at the Development model.

**Trap:** A deployment pipeline does not automatically rewrite every data source. Configure rules for the model and the paginated report. Pipeline ≠ Git.

Source: [Deployment pipelines overview](https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines)

### xmla — XMLA endpoint

- The XMLA endpoint exposes semantic models for programmatic management/deployment using TMSL/TOM and tools such as Tabular Editor, SSMS, and scripts.
- **Read/write** requires the workspace to be on Fabric capacity (or Premium); a Pro workspace does not support XMLA connections.
- **Contributor and above** have write semantic model permissions through XMLA, effectively database-admin rights.
- RLS rules are honored for read-only connections; metadata visibility depends on permissions.
- Use XMLA for model deployment, partitioning, calculation groups, and advanced scripting.

**Trap:** A Pro workspace has no XMLA endpoint. Read-only vs read/write is a capacity/workspace setting, not a model property. XMLA deployment is not the same as a deployment pipeline.

Source: [XMLA endpoint](https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-connect-tools)

### capacity — Capacity, CU, throttling, and smoothing

- Fabric capacities are measured in **Capacity Units (CUs)**. The F SKUs are the Fabric-native capacities; P/EM are Power BI capacities.
- When demand exceeds capacity, Fabric **throttles**; **smoothing** spreads burst usage over time. **Autoscale** can add capacity.
- Capacity admins assign workspaces to capacities and monitor utilization. A workspace on a capacity shares its compute with other workspaces.
- Capacity pressure can cause Direct Lake fallback (memory) and slow queries; size for the workload.
- CU is a compute measure, not a user count.

**Trap:** "Buy more users" is not the same as "buy more capacity." A capacity is shared compute; throttling/smoothing affect all workspaces on it.

Source: [Fabric licenses](https://learn.microsoft.com/en-us/fabric/enterprise/licenses)

### lineage — Lineage and impact analysis

- Fabric lineage shows upstream sources and downstream dependents across lakehouses, warehouses, dataflows, and semantic models.
- **Impact analysis** uses the lineage graph before changing or deleting an item.
- Lineage is item-level, not row-level; it shows dependencies, not data values.
- Endorsement and sensitivity labels are separate from lineage.

**Trap:** Lineage is not a security boundary and not a data-quality check. It tells you what depends on what.

Source: [Lineage](https://learn.microsoft.com/en-us/fabric/governance/lineage)

### tenant-settings — Tenant admin settings

- Fabric tenant settings in the admin portal control capabilities such as creating items, trying paid features, guest access, and publishing to web.
- Settings can be scoped to specific security groups or the entire organization.
- Tenant settings are not workspace settings or item permissions; they set the outer boundary.
- Use security groups for PoC/trial scoping; do not enable paid features for the entire organization when only a pilot group needs them.
- Capacity settings and tenant settings are different control planes.

**Trap:** A tenant setting can enable a capability, but it does not grant access to a specific workspace/item. You still need workspace/item permissions.

Source: [Tenant settings index](https://learn.microsoft.com/en-us/fabric/admin/tenant-settings-index)

---

## Community exam traps (not official)

These are recurring patterns reported by candidates and community study material. Verify against the official docs; treat them as clues, not truth.

| Trap | The distinction |
|---|---|
| **Direct Lake fallback** | Direct Lake on OneLake has **no** DirectQuery fallback. Only Direct Lake on SQL analytics endpoints supports fallback. |
| **SQL endpoint read-only** | The Lakehouse SQL analytics endpoint cannot `INSERT`/`UPDATE`/`DELETE`; a Warehouse can. |
| **Shortcut vs copy** | A shortcut is a pointer; it does not copy data. |
| **VACUUM retention** | Default 7 days; going below requires `retentionDurationCheck=false`, not `parallelDelete`. |
| **Lakehouse vs Warehouse** | Lakehouse is Spark/files + read-only SQL endpoint; Warehouse is T-SQL read/write. |
| **Direct Lake vs DirectQuery** | Direct Lake reads Delta/Parquet into VertiPaq; DirectQuery federates SQL to the source. |
| **DESCRIBE DETAIL vs HISTORY** | Detail = table metadata; History = operations (OPTIMIZE/VACUUM). |
| **REFRESH TABLE / EXPLAIN** | Refresh = metadata sync; Explain = query plan. Neither proves maintenance ran. |
| **Workspace role vs item permission** | Workspace role is broad; item sharing is narrower; OneLake security roles refine data scope. |
| **RLS vs OLS** | RLS filters rows; OLS hides tables/columns. |
| **OneLake security roles** | Grant-only; no Deny. Workspace roles are the first boundary. |
| **XMLA** | Read/write requires Fabric/Premium capacity; Pro workspace has no XMLA. |
| **Deployment vs Git** | Pipeline promotes across stages; Git tracks versions. |
| **Paginated report deployment** | Needs its own data source rule or it may still point at Development. |
| **Capacity** | CU is shared compute; throttling/smoothing affect all workspaces. |
| **CTAS vs INSERT** | CTAS creates the table from a query; INSERT requires an existing table. |
| **mergeSchema vs overwriteSchema** | mergeSchema evolves columns; overwriteSchema replaces the schema. |
| **display vs show** | `display` is chart view; `show` prints rows; `summary` computes stats; `explain` prints a plan. |
| **KQL summarize** | `summarize` collapses rows; `project`/`extend` preserve detail. |
| **Calculation group vs field parameter** | Calculation group changes the calculation; field parameter changes the field/measure used by a visual. |

Community sources used for this section:
- [Microsoft Fabric community](https://community.fabric.microsoft.com/) — practitioner discussions and release notes.
- [r/MicrosoftFabric](https://www.reddit.com/r/MicrosoftFabric/) — candidate experience; use as a signal, not a source of facts.
- [SQLBI: Introducing CALCULATE](https://www.sqlbi.com/articles/introducing-calculate-in-dax/) — filter context and CALCULATE semantics.
- [Microsoft Learn practice assessment](https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/) — official practice questions; use after the theory, not instead of it.

---

## Sources

Official:
- [DP-600 study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-600)
- [Fabric Analytics Engineer Associate exam page](https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/)
- [OneLake overview](https://learn.microsoft.com/en-us/fabric/onelake/onelake-overview)
- [OneLake catalog](https://learn.microsoft.com/en-us/fabric/governance/onelake-catalog-overview)
- [Lakehouse and Delta tables](https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-and-delta-tables)
- [Lakehouse vs Warehouse](https://learn.microsoft.com/en-us/fabric/fundamentals/decision-guide-lakehouse-warehouse)
- [OneLake shortcuts](https://learn.microsoft.com/en-us/fabric/onelake/onelake-shortcuts)
- [Use a notebook](https://learn.microsoft.com/en-us/fabric/data-engineering/how-to-use-notebook)
- [Dataflows Gen2](https://learn.microsoft.com/en-us/fabric/data-factory/dataflows-gen2-overview)
- [Activity overview](https://learn.microsoft.com/en-us/fabric/data-factory/activity-overview)
- [Query a Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/query-warehouse)
- [Visual query editor](https://learn.microsoft.com/en-us/fabric/data-warehouse/visual-query-editor)
- [Medallion architecture](https://learn.microsoft.com/en-us/fabric/onelake/onelake-medallion-lakehouse-architecture)
- [Dimensional modeling](https://learn.microsoft.com/en-us/fabric/data-warehouse/dimensional-modeling-overview)
- [Delta optimization and V-Order](https://learn.microsoft.com/en-us/fabric/data-engineering/delta-optimization-and-v-order)
- [Real-Time Intelligence](https://learn.microsoft.com/en-us/fabric/real-time-analytics/overview)
- [Storage modes](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode)
- [Direct Lake overview](https://learn.microsoft.com/en-us/fabric/get-started/direct-lake-overview)
- [How Direct Lake works](https://learn.microsoft.com/en-us/fabric/fundamentals/direct-lake-how-it-works)
- [Develop Direct Lake models](https://learn.microsoft.com/en-us/fabric/fundamentals/direct-lake-develop)
- [DAX overview](https://learn.microsoft.com/en-us/dax/dax-overview)
- [Relationships](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand)
- [Calculation groups](https://learn.microsoft.com/en-us/power-bi/transform-model/calculation-groups)
- [Composite models](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-composite-models)
- [Large semantic models](https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-large-models)
- [Performance Analyzer](https://learn.microsoft.com/en-us/power-bi/create-reports/performance-analyzer)
- [Data agent](https://learn.microsoft.com/en-us/fabric/data-science/concept-data-agent)
- [Workspace roles](https://learn.microsoft.com/en-us/fabric/fundamentals/roles-workspaces)
- [Fabric security overview](https://learn.microsoft.com/en-us/fabric/security/security-overview)
- [RLS with Power BI](https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security)
- [Information protection](https://learn.microsoft.com/en-us/fabric/governance/information-protection)
- [Git integration](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/intro-to-git-integration)
- [Deployment pipelines](https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines)
- [XMLA endpoint](https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-connect-tools)
- [Fabric licenses](https://learn.microsoft.com/en-us/fabric/enterprise/licenses)
- [Lineage](https://learn.microsoft.com/en-us/fabric/governance/lineage)
- [Tenant settings](https://learn.microsoft.com/en-us/fabric/admin/tenant-settings-index)

Community:
- [Microsoft Fabric community](https://community.fabric.microsoft.com/)
- [r/MicrosoftFabric](https://www.reddit.com/r/MicrosoftFabric/)
- [SQLBI CALCULATE](https://www.sqlbi.com/articles/introducing-calculate-in-dax/)

---

## Coverage gaps in the question bank

The local DP-600 bank has **105 items**, **62 gradeable**, **98 verified at high confidence**, **7 unverifiable**, and **0 pending**. The extraction is the **free half** (21/43 pages).

Nodes with no mapped questions are not unimportant; they are places where the bank cannot measure you. The coach must generate variants or ask for a top-up. Current gaps:
- `onelake_catalog`, `direct_lake_sql_endpoint`, `composite_models`, `relationships_cardinality`, `item_permissions`, `sensitivity_labels`, `impact_analysis`, `eventhouse_kql` have few or no mapped questions.
- The bank cannot measure the full eventhouse/KQL, composite-model, and OneLake-security surface well; use the theory and generated variants.
