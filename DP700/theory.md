<!-- DEEP_PASS -->
# DP-700 — Microsoft Certified: Fabric Data Engineer Associate

> Deep theory reference. The `###` headings are the anchors the coach uses to teach into a gap; they match `dag.json`. Official documentation is the source of truth; nothing here is asserted that was not read on a Microsoft Learn page.

- **Blueprint:** [Study guide for DP-700](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-700)
- **Exam page:** [Fabric Data Engineer Associate](https://learn.microsoft.com/en-us/credentials/certifications/fabric-data-engineer-associate/)
- **Exam:** three domains at 30–35% each · passing 700/1000 (scaled) · 100 minutes · Microsoft publishes no question count and does not enumerate formats.
- **Domains:** Implement and manage an analytics solution 30–35% · Ingest and transform data 30–35% · Monitor and optimize an analytics solution 30–35%.
- **Bank note:** the local bank holds **75 items, 47 gradeable**, all still `pending` verification — nothing may be graded as truth yet.

---

## Domain: Implement and manage an analytics solution (30–35%)

The four settings nodes decide what every later task inherits; the lifecycle, security, and orchestration nodes are the control plane. The recurring trap across this domain is conflating a broad workspace-level control with a narrow in-item one.

### workspace_settings

**Unconditional truth:** A Fabric workspace is the container every item lives in, and its settings — general, Spark, domain, OneLake, and data-workflow — are inherited by everything created inside it.

- The workspace holds items (lakehouse, warehouse, eventstream, report). Four roles — **Admin, Member, Contributor, Viewer** — gate what you can do. The discriminator that bites: **Viewer can run SQL/DAX/MDX queries but has no OneLake access and cannot run a notebook**; Admin/Member/Contributor get OneLake access. A workspace role is broad; item sharing and RLS/CLS/OLS narrow it later.
- **General settings** cover name, contact list, the Microsoft 365/SharePoint library, workspace type/capacity, Azure connections (dataflow storage to ADLS Gen2 and Log Analytics), and system storage.
- **Spark settings** pick the pool: the **starter pool** gives ~5–10 s session starts; a **custom pool** lets you size nodes and autoscale. Workspace admins decide whether an **Environment** may override runtime, libraries, and driver/executor size per item (the "Customize compute configurations for items" toggle). Interactive session expiry defaults to 20 minutes.
- **Domain settings** associate the workspace with a business domain; a domain contributor must also be a workspace admin, and domain assignment changes discovery — never visibility or access.
- **OneLake/identity settings** let a workspace identity reach firewall-enabled ADLS Gen2 (trusted workspace access; requires an F SKU).
- **Data-workflow settings** (Apache Airflow) choose a starter pool (instant, auto-off after 20 min idle) or a custom pool (always-on, autoscale, +3 workers per extra node).

**Trap:** "Workspace role = data access" — the role gates OneLake access, but row/column/object limits live inside items, and a domain is a grouping, not a permission.

Sources: [Workspaces in Microsoft Fabric and Power BI](https://learn.microsoft.com/en-us/fabric/get-started/workspaces) · [Security in Microsoft Fabric](https://learn.microsoft.com/en-us/fabric/security/security-overview) · [Data Engineering workspace administration settings](https://learn.microsoft.com/en-us/fabric/data-engineering/workspace-admin-settings) · [Fabric domains](https://learn.microsoft.com/en-us/fabric/governance/domains) · [Apache Airflow Job workspace settings](https://learn.microsoft.com/en-us/fabric/data-factory/apache-airflow-jobs-workspace-settings)

### lifecycle_version_control

**Unconditional truth:** Git integration versions a workspace, SQL database projects source-control a database schema, and deployment pipelines promote finished content between stages — three different jobs the exam trades on.

- **Git integration** connects a workspace to Azure DevOps or GitHub (cloud-only providers) to back up, version, revert, and branch items. The workspace folder structure is preserved; unsupported item types are ignored, not deleted.
- **SQL database projects** store a database schema as declarative T-SQL — one file per object. Building produces a `.dacpac`; publishing it computes the difference against the target and emits `ALTER` statements instead of recreating objects. It is the single source of truth for schema and the bridge into CI/CD.
- **Deployment pipelines** clone content across stages (2–10, default Dev → Test → Prod), each stage a workspace. **Pairing** decides what a deploy does: paired items overwrite, unpaired items are **duplicated, not overwritten**. Deployment rules substitute environment-specific values (data sources, parameters) per stage.

Decision rule: need versioning/collaboration → Git; need schema-as-code with a deployable artifact → database project; need to promote tested content across environments → deployment pipeline.

**Trap:** "The deployment pipeline is Git" is false — Git tracks versions, the pipeline moves content across stages; neither replaces the other.

Sources: [Overview of Fabric Git integration](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/intro-to-git-integration) · [What are SQL database projects?](https://learn.microsoft.com/en-us/sql/tools/sql-database-projects/sql-database-projects) · [Overview of Fabric deployment pipelines](https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines)

### security_governance

**Unconditional truth:** Fabric security is layered — workspace role, then item share, then in-data RLS/CLS/OLS and masking — while sensitivity labels and endorsement are classification and trust signals, not access controls.

- **Workspace role vs item share:** a role covers the whole workspace; sharing an item grants access to that one item without any workspace role.
- **RLS/CLS/OLS** limit rows/columns/objects inside the data. When SQL RLS is defined, a Direct Lake model **falls back to DirectQuery** for the affected tables.
- **Dynamic data masking** obfuscates values in query results without changing stored data, using default, email, random, and custom-partial masks. Only `UNMASK`/`CONTROL` holders see real values; workspace Admin/Member/Contributor hold `CONTROL`, so they see unmasked data by default. DDM does not stop an inferential query (`WHERE Salary > 99999`) from leaking a range — pair it with CLS/RLS.
- **Sensitivity labels** (Microsoft Purview) classify and protect items and follow the data on export.
- **Endorsement:** Promoted (any writer), Certified (authorized reviewer), Master data (admin-designated source of truth). A badge signals trust; it grants nothing.

**Trap:** "Certified = secure" and "DDM = encryption" are both wrong. Masking is presentation-layer, not encryption; endorsement is a label, not a permission.

Sources: [Security in Microsoft Fabric](https://learn.microsoft.com/en-us/fabric/security/security-overview) · [Dynamic data masking in Fabric Data Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/dynamic-data-masking) · [Endorsement overview](https://learn.microsoft.com/en-us/fabric/governance/endorsement-overview)

### orchestration

**Unconditional truth:** A pipeline is the control plane — scheduling, retries, activity runs — and a notebook is compute that runs code; the discriminator is whether the requirement is about when/how work runs, or about the transformation code itself.

- Data Factory connects to 170+ sources and supports ETL (transform before load, e.g. Dataflow Gen2) and ELT (load raw, transform in OneLake with Spark or SQL).
- **Pipeline vs notebook:** pipelines orchestrate and show a run per activity; notebooks hold PySpark/Scala/SQL. The two combine when a pipeline's Notebook activity runs the notebook on a schedule.
- **Schedules:** a fixed schedule requires both a start and an end date (there is no open-ended schedule); interval-based schedules add `Window start`/`Window end` trigger parameters. Schedule parameter names must match the pipeline's parameter names or they are ignored at runtime.
- **Triggers:** on-demand (Run), scheduled, or event-based. Event-based triggers react to file/job/workspace events and store a **Reflex** item; file name and folder arrive as trigger parameters (`@pipeline()?.TriggerEvent?.FileName`).
- **Parameters and dynamic expressions** pass values in at schedule time; a variable library centralizes values across environments.

**Trap:** "A schedule can be left open-ended" is false; and an event trigger fires on an event (a file arriving), not on a clock.

Sources: [What is Data Factory in Microsoft Fabric?](https://learn.microsoft.com/en-us/fabric/data-factory/data-factory-overview) · [Run, schedule, or use events to trigger a pipeline](https://learn.microsoft.com/en-us/fabric/data-factory/pipeline-runs)

---

## Domain: Ingest and transform data (30–35%)

This domain is decision-heavy: which store, which tool, which engine, which loading pattern. The discriminators below are the ones the exam leans on.

### loading_patterns

**Unconditional truth:** How data lands — full versus incremental, and whether it must feed a dimensional model or a stream — decides the downstream table design, and incremental loading lives or dies on a reliable watermark.

- **Full vs incremental:** a full load reloads everything; an incremental load moves only changed rows. Incremental requires a watermark (a monotonically advancing value such as a last-modified timestamp or change key) and idempotent writes so a re-run never double-counts. Fabric's Copy job natively supports bulk copy, incremental copy, and CDC replication; mirroring is the alternative that continuously replicates the source so you do not build that ETL at all.
- **Dimensional preparation:** a star schema puts fact tables (measures + dimension keys) at the centre and dimension tables (descriptive attributes) around them. Building it in a Fabric Warehouse with periodic ETL is what lets you manage historical change (slowly-changing dimensions); a Power Query model can shape a quasi-dimensional model but **cannot manage historical change**.
- **Streaming load:** a streaming pattern lands events continuously; an eventstream's Lakehouse destination converts them to Delta tables as they arrive.

**Trap:** "Incremental just means filtering by date once" ignores idempotency — a re-run over the same watermark window must not insert duplicates. "Full load every time is simpler" is the pattern that stops scaling.

Sources: [What is a lakehouse?](https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-overview) · [What is Data Factory in Microsoft Fabric?](https://learn.microsoft.com/en-us/fabric/data-factory/data-factory-overview) · [What is Mirroring in Fabric?](https://learn.microsoft.com/en-us/fabric/mirroring/overview) · [Dimensional modeling in Fabric Data Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/dimensional-modeling-overview)

### batch_ingest_transform

**Unconditional truth:** For batch work the answer is one tool per job — Copy for movement, dataflow for Power Query, notebook for Spark, T-SQL for the warehouse — and shortcuts and mirroring exist precisely to avoid copying at all.

- **Shortcut vs copy:** a shortcut is a pointer; reading through it reads the source, so there is no duplication and no staleness. Shortcuts in the **Tables** section must be top-level and auto-register Delta targets as queryable tables; **Files** shortcuts can sit anywhere and are not auto-registered. Internal shortcuts use the calling user's identity; external ones use stored cloud-connection credentials.
- **Mirroring** replicates an operational database into OneLake near-real-time (Delta tables + a SQL analytics endpoint) — it is a replica, not a pointer.
- **Dataflow Gen2** is Power Query with 300+ transformations writing to many destinations; a **notebook** is Spark code; **T-SQL** (Warehouse) is DDL/DML such as CTAS, `COPY INTO`, and MERGE.

Decision rule: transform data as it moves with M → dataflow; transform at scale with Spark → notebook; move bytes untouched → Copy activity; need an always-fresh replica → mirroring; need live access without a copy → shortcut.

**Trap:** "Create a shortcut to copy the data" and "mirroring is just a shortcut" are both wrong — a shortcut avoids the copy, mirroring maintains a copy.

Sources: [Shortcuts in a lakehouse](https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-shortcuts) · [What is Mirroring in Fabric?](https://learn.microsoft.com/en-us/fabric/mirroring/overview) · [What is Dataflow Gen2?](https://learn.microsoft.com/en-us/fabric/data-factory/dataflows-gen2-overview) · [What is a lakehouse?](https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-overview)

### streaming

**Unconditional truth:** Real-time work has three engines — eventstreams route without code, Spark structured streaming transforms with code and checkpoints, and KQL processes at query time after the data lands — and the discriminator is where the processing happens.

- **Eventstreams** bring events into Fabric with source connectors and transform them on a no-code canvas (Filter, Manage fields, Aggregate, Group by with time windows, Union, Expand, Join), then route to destinations — Eventhouse, Lakehouse (converted to Delta), Notebook, custom endpoint, Activator. Delivery is at-least-once; the page lists a 1 MB message cap, 90-day retention, and an F4 capacity minimum.
- **Spark structured streaming** uses a micro-batch model: each query needs its own `checkpointLocation`; `foreachBatch` gives at-least-once fan-out that you make idempotent with Delta transaction IDs; `awaitTermination()` keeps a triggered job alive. Updates/deletes downstream need the change data feed.
- **KQL/eventhouse** does windowing at query time — `summarize … by bin(Timestamp, 1h)` buckets rows into fixed, non-overlapping intervals and aggregates each bucket.

**Trap:** "Eventstream, Spark streaming, and KQL are interchangeable" — eventstream is pre-landing routing, Spark streaming is code-shaped processing with restart state, KQL is post-landing query.

Sources: [Overview of Microsoft Fabric eventstreams](https://learn.microsoft.com/en-us/fabric/real-time-intelligence/event-streams/overview) · [Common Structured Streaming patterns](https://learn.microsoft.com/en-us/fabric/data-engineering/structured-streaming-common-patterns) · [KQL quick reference](https://learn.microsoft.com/en-us/kusto/query/kql-quick-reference)

---

## Domain: Monitor and optimize an analytics solution (30–35%)

Monitoring asks "did it run and how long did it take"; error resolution asks "where did it break and why"; optimization asks "how do I make the engine do less work". The three nodes are one chain: observe → diagnose → fix.

### monitoring

**Unconditional truth:** Monitoring answers "did it run and how long did it take," and the tool differs by item type — pipeline runs, activity runs, dataflow/notebook runs, semantic-model refresh, and eventhouse metrics, wired to alerts.

- Pipeline monitoring surfaces: the **Monitoring hub** (new or legacy) for run history and activity runs; **workspace monitoring** stores pipeline/activity execution logs in an eventhouse for KQL querying; **pipeline run alerts** notify on pipeline/activity events; the **operations agent** watches pipeline health in Teams; the **Capacity Metrics app** reports CU consumption.
- **Failure notifications** email users only when a **scheduled** run fails — on-demand runs do not send them.
- A pipeline run is a sequence of activity runs; a green check on an activity and a `Succeeded` pipeline status are the success signals.
- For the warehouse/SQL endpoint, **query insights** expose `queryinsights.exec_requests_history`, `long_running_queries`, and `frequently_run_queries` for 30 days of historical query data.

**Trap:** "One dashboard shows everything" — run history is per item/workspace, query insights is warehouse-only, and capacity consumption is a separate app. Know which surface answers the question before you go looking.

Sources: [Choose how to monitor pipeline runs](https://learn.microsoft.com/en-us/fabric/data-factory/monitor-pipeline-runs) · [Run, schedule, or use events to trigger a pipeline](https://learn.microsoft.com/en-us/fabric/data-factory/pipeline-runs) · [Query Insights in Fabric Data Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/query-insights)

### error_resolution

**Unconditional truth:** Resolving an error is a reading exercise — first locate the surface where it surfaced (pipeline activity, dataflow, notebook cell, eventstream destination, T-SQL), then fix the cause, which is usually upstream of the symptom.

- **Pipeline activity errors** are handled by retry: enable retries, set a retry count (default 1) and interval (default 30 s), plus a timeout (default 12 h, maximum 7 days). Retries exist for transient failures — network blips, temporary unavailability.
- **Where to look:** the Monitoring hub "investigate failures"; the operations agent gives AI-assisted analysis of a failed run; Copilot explains errors and suggests fixes.
- **Deactivation as control:** an inactive activity does not run and is excluded from validation; its "Mark activity as" setting (Succeeded/Failed/Skipped) chooses whether the success, failure, or skip branch fires.
- The general method: distinguish the failing activity's *own* error from a downstream cascade — a Notebook activity failing because its SQL source was missing is a data cause, not a notebook-code cause.

**Trap:** "Add a retry and the error is resolved" — retries only mask transient failures; a deterministic error retries N times and still fails. Read the error, find the cause, fix upstream.

Sources: [Activity overview](https://learn.microsoft.com/en-us/fabric/data-factory/activity-overview) · [Choose how to monitor pipeline runs](https://learn.microsoft.com/en-us/fabric/data-factory/monitor-pipeline-runs) · [Run, schedule, or use events to trigger a pipeline](https://learn.microsoft.com/en-us/fabric/data-factory/pipeline-runs)

### performance_optimization

**Unconditional truth:** Optimization is always "reduce the work the engine does" — and the trade-off is layout (V-Order, compaction, partitioning) versus the write cost of producing that layout.

- **Lakehouse tables:** V-Order is a write-time Parquet layout that speeds read-heavy workloads at a write cost (about 15%); it is **off by default** in new workspaces (`spark.sql.parquet.vorder.default=false`) and controllable at session, table-property, or write level. Compaction (`OPTIMIZE`) merges many small files; `VACUUM` and time travel stay compatible.
- **Warehouse:** avoid trickle `INSERT`/`UPDATE`/`DELETE` — each row-level change writes a new Parquet file and fragments row groups; batch writes and use `COPY INTO` with files in the 100 MB–1 GB range. V-Order is **on by default** in warehouses, and (unlike Spark) disabling it is not reversible. Before blaming a slow first run, check `data_scanned_remote_storage_mb` for a cold-start effect.
- **Query:** filter before joining, limit returned columns, and keep data types matched in joins.
- **Eventstreams/eventhouse:** pick direct ingestion versus event-processing-before-ingestion by latency need.

**Trap:** "V-Order is a compression format" and "compaction replaces partitioning" — V-Order is layout ordering in open Parquet, compaction merges files, and partitioning is a separate file-placement decision.

Sources: [Optimize Delta Lake tables with V-Order](https://learn.microsoft.com/en-us/fabric/data-engineering/delta-optimization-and-v-order) · [Performance guidelines in Fabric Data Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/guidelines-warehouse-performance) · [Query Insights in Fabric Data Warehouse](https://learn.microsoft.com/en-us/fabric/data-warehouse/query-insights)
