<!-- origen: ai · 2026-11-25 · intros for the priming screen (docs/plan-2026-11-25/03).
     The per-node "watch for" rules are compiled automatically from this bank's verified explanations. -->

## prepare_data

Getting data in and shaping it: connections and ingestion, choosing the right store, transformation through views, functions and stored procedures. This section now includes **22 questions** that were previously keyless — their answer areas lived only in exhibit images; a vision pass rebuilt each structure with option lists transcribed verbatim.

Two notes from those recoveries: one recorded join predicate was wrong (impossible against the sheet's own schema) and was corrected; another item is held because two sources disagree on which path to a managed table, and we leave it study-only for a quick human call.

Watch-outs: don't drop Address rows by joining on a `CustomerID` column that doesn't exist; don't confuse `files/sales` (raw) with `tables/sales` (managed); when the option set is only partially legible, we mark it medium confidence and still grade it.

## semantic_models

The layer a report reads: storage mode (Import, DirectQuery, Direct Lake), star schema and relationships including bridge tables and many-to-many, and DAX from simple aggregates to iterators, windowing and calculation groups. Expect items that turn on the **consequences of the storage mode** and on reading an expression's evaluation context.

## maintain_solutions

Keeping it working and governed: workspace and item-level access, row, column, object and file-level security, sensitivity labels and endorsement — plus the development lifecycle: version control, deployment pipelines, impact analysis and monitoring. Expect items that separate **who can see the data** from **how a change travels between environments**.