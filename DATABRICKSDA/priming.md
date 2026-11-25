<!-- origen: ai · 2026-11-25 · compiled source for the priming screen (docs/plan-2026-11-25/03).
     The per-domain intros below are authored from the official skills outline in cert_meta.json;
     the per-node "watch for" rules are compiled automatically from the bank's verified explanations. -->

## platform

The base layer everything else sits on: the lakehouse — workspaces, compute, Unity Catalog as the governance layer, Delta Lake as the storage layer. Expect items that make you tell the pieces apart: all-purpose clusters vs SQL warehouses (which one does which job).

## managing_data

Finding and trusting data once it is in: discover certified datasets in Unity Catalog, read tags and lineage, and clean data with SQL (nulls, duplicates, type issues). Expect "which catalog feature answers this need" items and "which SQL cleans which problem" items.

## importing_data

Getting data in: UI imports, S3, API-driven intake, Marketplace, Delta Sharing, and Auto Loader for files that keep arriving. The recurring discriminator is the source type and whether new files must be picked up automatically.

## executing_queries

The biggest area — a fifth of the exam. SQL warehouses and their settings (type, size, auto-stop), ANSI SQL (select, filter, sort, joins, set operations, aggregations), views vs materialized views vs streaming tables, and Delta time travel. Expect "which construct fits" items; the discriminators are what each construct stores and when it recomputes.

## analyzing_queries

Reading the engine, not just writing SQL: query history, query profile and performance insights, what Photon accelerates, and Liquid Clustering for filtering. Expect "which tool reveals X" and "what makes Y faster" items — each surface shows a different kind of evidence.

## dashboards

AI/BI dashboards end to end: datasets and visualizations, parameters and filters, scheduled refresh and alerts, sharing and permissions. Expect configuration items — which setting refreshes a dashboard, which one parameterizes it, and who can see what.

## genie

AI/BI Genie spaces: configuring agents (datasets, instructions, sample questions), trusted assets and verified answers, Unity Catalog permissions, and tuning with metrics, business rules and feedback. Expect "how do you make Genie more accurate" items — the discriminators are its configuration surfaces.

## data_modeling

Choosing the shape of the data: star vs snowflake vs Data Vault, and the medallion architecture — bronze raw, silver cleaned and validated, gold business-ready. Expect "which layer or schema for which purpose" items; the tells are the intended consumer and how refined the data is.

## securing_data

Unity Catalog governance: privileges (GRANT/REVOKE) and the three-level namespace, ownership rules for managed vs external tables, row filters, column masks and dynamic views for PII, and sharing settings and roles. Expect "who can do what" and "what happens when a table is dropped or shared" items.
