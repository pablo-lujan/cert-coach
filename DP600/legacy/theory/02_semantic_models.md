# DP-600 Domain 2: Implement and Manage Semantic Models (25–30%)

## 1. Domain Overview
This domain evaluates your ability to design robust star schemas, choose the optimal storage mode (with deep focus on **Direct Lake**), author advanced DAX measures, manage calculation groups, and optimize query latency for enterprise reports.

---

## 2. Storage Modes: The Core Architectural Triad

| Storage Mode | Mechanism | Latency / Freshness | Memory Cost | Fallback Risk |
| :--- | :--- | :--- | :--- | :--- |
| **Import Mode** | Copies data from source into compressed in-memory VertiPaq files. | Snapshot fresh; requires scheduled refresh. | High (stores duplicate copy in Power BI memory). | None (always VertiPaq). |
| **DirectQuery** | Converts DAX queries on-the-fly into native SQL queries sent to the source. | Real-time; live source query per visual. | Minimal in Power BI (heavy on source compute). | Vulnerable to SQL engine bottlenecks. |
| **Direct Lake** | **Pointers to Delta Parquet**: VertiPaq loads data directly from OneLake storage into memory on demand without copying or SQL conversion. | **Near real-time**: Queries read Delta transaction log directly. | Optimized (loads only columns requested by active visuals). | Falls back to DirectQuery if guardrails are violated. |

---

## 3. Direct Lake Guardrails & Fallbacks

Direct Lake is the signature architectural feature tested in DP-600.

### Fallback Triggers:
When a query exceeds Direct Lake limits, Power BI silently falls back to **DirectQuery** mode (querying the SQL Analytics Endpoint):
1. **Memory Ceiling**: Visual queries require more memory than allowed by the workspace's Fabric capacity SKU.
2. **Unsupported Objects**: The semantic model points to a SQL View instead of a physical Delta Lake table.
3. **Advanced DAX & Security**: Certain complex relationships, many-to-many bi-directional cross-filtering, or RLS applied on the SQL level trigger fallback.

### Controlling Fallback (`DirectLakeBehavior`):
- `Automatic` (Default): Uses Direct Lake if possible; falls back to DirectQuery if limits are breached.
- `DirectLakeOnly`: Hard fails if Direct Lake cannot satisfy the query. This prevents unexpected, expensive load spikes on the SQL analytics endpoint.

---

## 4. Star Schema Design Principles

1. **Fact vs. Dimension**:
   - Fact tables store additive numeric measures (Sales, Clicks, Transactions).
   - Dimension tables store context attributes (Customer, Date, Store, Product).
2. **Cardinality & Direction**:
   - Optimal: 1-to-many (`1:*`), single-direction cross-filtering (`Dimensions -> Facts`).
   - Avoid bi-directional cross-filtering on high-cardinality relationships due to severe VertiPaq memory bloat.
3. **Date Dimensions**:
   - Always mark the date table as an official Date Table (`Mark as Date Table`).
   - Ensure the date column is contiguous and contains no missing values or timestamps.

---

## 5. Calculation Groups & Advanced DAX

- **Calculation Groups**:
  - Solves measure explosion (e.g., eliminating the need for `Sales YTD`, `Cost YTD`, `Profit YTD`).
  - Implemented using Tabular Editor or Fabric Model View via `SELECTEDMEASURE()`.
- **DAX Performance Optimization**:
  - Replace `CALCULATE(..., FILTER(Table, ...))` with `CALCULATE(..., Table[Column] = Value)` to allow VertiPaq engine filtering rather than row-by-row scanning.
  - Use `DIVIDE(A, B, 0)` instead of `A / B` to eliminate division-by-zero errors without triggering query-level error handling.
