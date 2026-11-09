<!-- DEEP_PASS -->
# Databricks Certified Data Analyst Associate — Theory

A study reference for the **Databricks Certified Data Analyst Associate** exam (45 scored MCQs, 90 min, ANSI SQL).
Official page: https://www.databricks.com/learn/certification/data-analyst-associate

Domains: platform 11% · managing data 8% · importing data 5% · executing queries 20% · analyzing queries 15% · dashboards 16% · Genie 12% · data modeling 5% · securing data 8%.

---

### dbx_platform

Databricks is a **lakehouse**: it stores data as **Delta tables in cloud object storage** (the lake) yet gives warehouse-style SQL, a catalog, and transactions on top. A **workspace** is the environment that hosts notebooks, the SQL editor, dashboards, Genie, and **compute**. Compute comes in two flavours: **all-purpose clusters** (interactive, general Spark/notebooks/Dashboards-as-code) and **SQL warehouses** (optimised for SQL and BI). **Unity Catalog** governs data; **Delta Lake** stores it.

Exam angle: know which layer does what — Delta = storage, Unity Catalog = governance, SQL warehouse = SQL compute.

Lab: open the workspace nav; identify SQL, Notebooks, Catalog, Compute.

### unity_catalog_basics

Unity Catalog is the **governance layer**: one **metastore** with a **three-level namespace** — `catalog.schema.object` where object is a table, view, volume, or function. Privileges are granted at catalog, schema, or object level and inherit downward. Every object has a fully-qualified name; the same table can be referenced from any workspace in the account.

Why it matters: it is the single place that answers "who can see what" and "where is this data." Delta Sharing and Genie both lean on it.

Lab: expand catalog → schema → table in Catalog Explorer and read the three-part name.

### delta_lake_basics

Every Databricks table is **Delta**: **Parquet** data files plus a **`_delta_log`** transaction log. The log gives **ACID** transactions, **schema enforcement/evolution**, **time travel**, and cheap metadata. There is no separate "warehouse format" — the lakehouse *is* Delta.

Exam traps: Delta is not CSV; the log is `_delta_log`; ACID and time travel come from the log.

Lab: `DESCRIBE DETAIL table` — it points at object storage with a `_delta_log` folder.

### jobs_workflows

A **Databricks Job** runs tasks on a schedule or trigger. Tasks form a **DAG**: a task that must wait for another lists it in **Depends On**, so orchestration order (and failure propagation) is *declared*, not coded into the notebooks.

Exam angle: "this task must run only after that task succeeds" → set it in **Depends On**, do not add a sleep or a manual check in code.

Lab: Job with two tasks, `Depends On` on the second; run it and read the run graph.

### git_repos

**Git folders (Repos)** clone a remote repository into the workspace. You edit in a branch, **commit**, **pull** to bring remote changes down, and **push** to send yours up. Credentials are per user (or per folder with a service principal).

Exam traps: **pull** fetches remote changes into your folder; **commit** only records locally; a *merge conflict* blocks the pull until resolved.

Lab: clone a Git folder, edit a notebook, commit, then pull a remote change to sync.

### marketplace

Databricks **Marketplace** is a discovery + sharing surface for datasets, notebooks, and models, delivered with **Delta Sharing**. You can consume provider listings (they appear as shared catalogs/schemas) and also publish your own. It is both a data *source* and a consumer catalog.

Exam angle: Marketplace is an ingestion path and a sharing mechanism, not a storage format.

Lab: open a free listing; note that it installs as a shared catalog.

### catalog_explorer

**Catalog Explorer** is the UI to browse catalogs/schemas/tables, see columns and sample data, preview queries, and check **owner, tags, and lineage**. It is where an analyst discovers governed data and confirms it is the right, certified asset before querying.

Lab: open a table's Data tab, then query it from the SQL editor.

### certified_datasets

A table or schema can be **certified** to signal it is trusted and reviewed. **Tags** add business metadata; **lineage** shows upstream sources and downstream dependents. Prefer the **certified** asset over an uncertified copy — same data, trusted provenance.

Exam angle: certification = trust signal; lineage = dependency graph; both live in Unity Catalog.

Lab: tag a table and open its Lineage tab.

### data_cleaning_sql

Cleaning happens in SQL: handle **nulls** (`IS NULL`, `COALESCE`), remove **duplicates** (`ROW_NUMBER()` + filter, or `DISTINCT`), **trim** strings, fix types with `CAST`, and standardise values. Delta `MERGE` or `CREATE TABLE AS SELECT` persist the cleaned result into silver.

Exam angle: grain first — decide the row grain before deduplicating, or you delete real rows.

Lab: count nulls, then dedupe with `ROW_NUMBER() OVER (PARTITION BY key ORDER BY ts)`.

### ingest_methods

Data entry paths: **UI upload** (small files), **cloud storage** (S3/ADLS/GCS), **API-driven** intake, **Delta Sharing** (external systems), **Auto Loader** (streaming files), and **Marketplace**. Choose by size, frequency, and whether the source is a file drop, a live share, or an API.

Exam angle: match the scenario to the path — "continuously arriving files" → Auto Loader; "another org's data" → Delta Sharing.

Lab: Create table → upload a small CSV in Free Edition.

### auto_loader

**Auto Loader** (`cloudFiles`) incrementally ingests **new files** from cloud storage as a stream. It tracks processed files (checkpoint) so reruns don't double-load, scales to millions of files, and infers schema. It is the default for "files keep landing in storage."

Exam traps: Auto Loader ≠ COPY INTO (batch one-shot); it is incremental and idempotent.

Lab: read a cloud path with `cloudFiles.readStream`, rerun, confirm only new files load.

### delta_sharing

**Delta Sharing** is an open protocol to share **live Delta data** across organisations/workspaces **without copying**. A **provider** shares; a **recipient** queries in place. It underpins Marketplace and external sharing.

Exam angle: live, no copy — distinct from exporting files.

Lab: query a shared catalog from a provider in place.

### sql_warehouses

A **SQL warehouse** is the compute for Databricks SQL. Types: **serverless** (fast startup, fully managed — recommended for BI), **pro** (Photon, moderate startup), **classic** (minutes, limited). Tune **size** (2X-Small–4X-Large), **auto-stop** (idle shutdown, default 10 min), and **scaling** (min/max clusters; ~10 concurrent queries per cluster).

Exam angle: serverless for production dashboards; auto-stop controls cost; size controls parallelism.

Lab: create a serverless warehouse and note auto-stop/size.

### sql_query_basics

The exam is **ANSI SQL**. Clause order: `SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT`. Databricks SQL adds Delta extensions (e.g. time travel `VERSION AS OF`). Know filtering, sorting, and null semantics.

Exam angle: ANSI SQL portable reasoning beats engine tricks.

Lab: write SELECT/WHERE/ORDER BY/LIMIT on a sample table.

### sql_joins_sets

**Joins**: inner (matches), left/right/full outer (keep unmatched side), semi (keep left rows with a match), anti (left rows with no match), cross (cartesian). **Set ops**: `UNION` (dedup) vs `UNION ALL` (keeps duplicates), `INTERSECT`, `EXCEPT`/`MINUS`.

Exam trap: joins multiply rows when keys aren't unique — check grain; `UNION ALL` is cheaper than `UNION`.

Lab: compare `UNION` vs `UNION ALL` row counts.

### sql_aggregations

Aggregates (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) collapse rows with `GROUP BY`; `HAVING` filters groups. **Window functions** (`ROW_NUMBER`, `RANK`, `SUM(...) OVER (PARTITION BY ... ORDER BY ...)`, `LAG`/`LEAD`) compute across rows while keeping detail — the tool for running totals, rankings, latest-row logic.

Exam angle: "per group but keep detail" → window function, not GROUP BY.

Lab: running total with `SUM(x) OVER (PARTITION BY … ORDER BY …)`.

### descriptive_statistics

**Descriptive statistics** summarize a column: **mean** and **median** (center), min/max/percentiles (spread), counts, and null counts. **Mean and median diverge exactly when the distribution is skewed** — the mean is dragged by outliers, the median is not.

Exam angle: "mean and median differ meaningfully" → the data is **skewed** / has **outliers** (e.g. income, spend). With a symmetric distribution the two nearly coincide.

Lab: compare `AVG` vs `MEDIAN` on a skewed column and explain the gap.

### sql_views_tables

A **view** is a saved query with no stored data. A **materialized view** stores precomputed results for frequent, complex queries over mostly static data. A **streaming table** handles continuously arriving data. **`CREATE OR REPLACE TABLE`** recreates the table while **retaining privileges and history** — unlike `DROP` + `CREATE`, which loses them.

Exam trap: streaming table for live ingest vs materialized view for repeated heavy reads.

Lab: create a view, then a materialized view over the same query.

### delta_time_travel

Time travel queries a table **as of** a **version** or **timestamp**, reading the Delta log. **VACUUM** deletes old unreferenced data files past the retention threshold — the classic reason an old time-travel query fails ("file not found"). It is not a permissions or rename problem.

Exam angle: time travel = Delta log; VACUUM breaks old versions.

Lab: update a table, then `SELECT … VERSION AS OF n`.

### query_history

**Query History** lists past runs across warehouses: duration, status, user, and resources. It is where you find a **slow or failed** query, then drill into its **Query Profile**.

Lab: run a query, find it in Query History with its duration.

### query_profile

**Query Profile** shows the **execution plan**: operators, time, rows, and the **bottleneck** (e.g. a scan or shuffle). **Query performance insights** adds automatic recommendations for inefficient queries. Use it to explain *why* a query is slow.

Exam angle: profile finds the bottleneck; history finds the query.

Lab: open a slow query's profile and identify the most expensive operator.

### photon

**Photon** is Databricks' **vectorised, native (C++) query engine** that accelerates SQL/DataFrame scans, joins, and aggregations on supported compute. It is an **engine**, not a storage mode, and not a guarantee for every query shape.

Exam trap: Photon ≠ Delta, ≠ caching, ≠ a warehouse type.

Lab: note the Photon toggle in a warehouse/cluster and which workloads it helps.

### liquid_clustering

**Liquid Clustering** lays out Delta data by chosen **clustering columns** incrementally and **adapts** as data grows, improving **file skipping** for filters without a fixed partition scheme or Z-ORDER. It is the modern replacement for manual partitioning on many tables.

Exam angle: better filtering on large tables → Liquid Clustering (not VACUUM, not Photon).

Lab: create a table `CLUSTER BY (col)`.

### ai_bi_dashboards

An **AI/BI dashboard** is built from **datasets** (SQL definitions) and **visualizations** on a **canvas**, with AI-assisted authoring and multiple pages/tabs. Datasets are reused across visuals; a dashboard is not a notebook.

Exam angle: dataset = query layer; visual = presentation layer.

Lab: add a dataset (SQL), a chart, and a second page.

### dashboard_parameters

**Parameters** and **filter widgets** let viewers change what the dashboard shows. A **date-range parameter** usually feeds a `WHERE` clause in the **dataset**, not just a chart label — otherwise it doesn't filter the data.

Exam trap: parameter must be wired into the query, not only the visual.

Lab: add a date-range parameter, wire it into the dataset's WHERE.

### dashboard_sharing

Dashboards share with **workspace users/groups**, **external links**, or **embedding**. **Can Run** lets viewers use filters without seeing SQL; **Can Edit** allows changes. Viewers still need **SELECT** on the underlying tables (or queries run with the owner's credentials where configured).

Exam angle: sharing the dashboard ≠ granting table access.

Lab: share "Can Run" and confirm viewers' table SELECT.

### dashboard_refresh_alerts

**Scheduled refresh** keeps a dashboard current. **Alerts** monitor a query result against a **condition/threshold** and **notify** a destination (email/Slack/webhook) when it fires. Both are automation on top of a query.

Exam angle: alert = condition on query result; refresh = schedule for parameters/data.

Lab: schedule a refresh and create a threshold alert.

### genie_agents

A **Genie Agent** (formerly "Genie space") is a configured natural-language environment: chosen **datasets**, **instructions**, and **sample questions**, backed by a **SQL warehouse**. **Genie One** is the business-user chat that answers from those governed assets; answers are grounded in Unity Catalog data.

Exam angle: Genie = natural-language SQL over curated, governed assets.

Lab: create a Genie Agent over 1–2 tables and ask a question.

### genie_trusted_assets

**Trusted assets** (curated tables/metrics), **verified/curated answers**, **business rules**, and **sample questions** raise Genie's **accuracy** for frequent questions. Tuning quality is ongoing curation, not a one-time setup.

Exam angle: accuracy problems → add verified answers / trusted assets / rules.

Lab: add a verified answer for a common question and re-ask it.

### genie_governance

Because answers are grounded in **Unity Catalog**, Genie respects **permissions**: a user without `SELECT` on a table gets **no data** from it. Admins control which assets are exposed; Genie cannot bypass row/column security.

Exam angle: Genie security = Unity Catalog security; it never widens access.

Lab: verify a user lacking SELECT sees no rows from that table via Genie.

### star_schema

A **star schema** centres on a **fact** table joined to **denormalised dimensions**; a **snowflake** normalises dimensions further; **Data Vault** (hubs/links/satellites) suits audit-heavy integration. **Star** is the default for analytic performance in Databricks SQL.

Exam angle: analytics/BI → star; strict normalisation → snowflake; auditable integration → Data Vault.

Lab: sketch one fact + two dims for a sample dataset.

### medallion

**Medallion** layers data: **bronze** (raw ingest), **silver** (cleansed, conformed detail), **gold** (business-level aggregates served to BI). Each layer raises quality and exposes progressively curated tables.

Exam angle: bronze raw → silver clean detail → gold aggregates.

Lab: sketch bronze/silver/gold for one source.

### uc_privileges

Access is granted with **`GRANT`/`REVOKE`** on the three-level namespace: `SELECT`, `USE CATALOG`, `USE SCHEMA`, `MODIFY`, `CREATE`, etc. Privileges **inherit** down catalogs → schemas → objects. **Ownership** carries rights on the object. Prefer **groups** over individuals.

Exam angle: least privilege; grant at the narrowest level that works.

Lab: `GRANT USE CATALOG, USE SCHEMA, SELECT` to a group and test.

### managed_vs_external

A **managed** table's data is managed by the catalog: **`DROP` deletes the data files**. An **external** table points at a **location you own**: `DROP` removes only **metadata**, not the data. Ownership defines who can drop and who owns the files.

Exam trap: "deleting a managed table removes the files; deleting an external table does not" — a recurring question.

Lab: create one managed and one external table; reason about DROP.

### row_column_security

**Row filters** (or **dynamic views** using `CURRENT_USER()`) show each user only their rows; **column masks** hide/transform column values. Together they protect PII while users still query the table — enforced by Unity Catalog, not app code.

Exam angle: hide rows → row filter/dynamic view; hide values → column mask.

Lab: add a `CURRENT_USER()` row filter and verify rows are hidden.

### data_sharing_security

Sharing settings and **roles** decide who consumes data: workspace roles, object grants, and Delta Sharing **recipients**. Share the **minimum scope**, prefer **groups** over individuals, and prefer **certified** data over copies.

Exam angle: least-privilege sharing; a recipient only gets what is explicitly shared.

Lab: review a share/recipient and note the minimum grant.

---

## Provenance

- Official exam page and weights: https://www.databricks.com/learn/certification/data-analyst-associate (checked 2026-10-26).
- Databricks SQL / warehousing: https://docs.databricks.com/aws/en/sql/
- Genie: https://docs.databricks.com/aws/en/genie/
- Free practice workspace: https://docs.databricks.com/getting-started/free-edition

Databricks restructured its docs to `docs.databricks.com/aws/en/...`; per-node links point at the relevant docs area. Spot-check a link if it 404s.
