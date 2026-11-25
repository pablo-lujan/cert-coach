<!-- origen: ai · 2026-11-25 · intros for the priming screen (docs/plan-2026-11-25/03).
     The per-node "watch for" rules are compiled automatically from this bank's verified explanations. -->

## prepare_data

Getting data in and shaping it: connections and ingestion, choosing the right store, transformation through views, functions and stored procedures, and the modelling moves a lakehouse or warehouse needs (star schema, denormalisation, aggregation, joins, duplicate resolution). Expect items that ask **where** a transformation belongs and which engine can do it.

## semantic_models

The layer a report reads: storage mode (Import, DirectQuery, Direct Lake), star schema and relationships including bridge tables and many-to-many, and DAX from simple aggregates to iterators, windowing and calculation groups. Expect items that turn on the **consequences of the storage mode** and on reading an expression's evaluation context.

## maintain_solutions

Keeping it working and governed: workspace and item-level access, row, column, object and file-level security, sensitivity labels and endorsement — plus the development lifecycle: version control, deployment pipelines, impact analysis and monitoring. Expect items that separate **who can see the data** from **how a change travels between environments**.
