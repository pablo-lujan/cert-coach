# Domain 1: Prepare the Data

## Domain Overview & Weighting

**Official Exam Weight: 25–30%**

This domain covers the full data ingestion and transformation pipeline in Power BI — from connecting to data sources through Power Query, cleaning and shaping data, to loading it efficiently into the semantic model. Expect scenario-based questions requiring you to diagnose performance problems, choose the right transformation approach, and configure gateways and refresh policies correctly.

---

## Bedrock Unconditional Truths

1. **Power Query is the exclusive transformation layer in Power BI Desktop.** All data shaping (filtering, merging, pivoting, type conversion, custom columns) happens in the Power Query Editor before data is loaded into the semantic model. You cannot modify source data after it is loaded.

2. **Query Folding is the mechanism by which Power Query translates transformation steps into the native query language of the data source (e.g., SQL).** When folding is active, the source system executes the transformation — not Power BI — reducing data transferred over the network.

3. **Incremental Refresh requires exactly two Power Query parameters named `RangeStart` and `RangeEnd` (case-sensitive, data type: Date/Time).** These parameters must filter a date/time column in your query. Without them, incremental refresh cannot be configured.

4. **Incremental Refresh requires query folding to be active on the date filter step.** If folding breaks before or at the date filter, Power BI will attempt to download the entire table before filtering in memory, defeating the purpose of incremental refresh and likely causing timeouts or out-of-memory errors.

5. **File-based sources (CSV, Excel, JSON, XML) do not support query folding.** Only relational database connectors (SQL Server, PostgreSQL, Oracle, etc.) and OData/REST sources with native query support can fold transformations back to the source.

6. **An On-Premises Data Gateway is required for any scheduled refresh in the Power BI Service that connects to an on-premises data source.** Cloud-only sources (Azure SQL, SharePoint Online, Salesforce) do not require a gateway for cloud refresh.

7. **Data Privacy Levels (Public, Organizational, Private) control how Power Query combines data from multiple sources.** A Private source will never share its data with another query unless explicitly set to allow it; mismatched privacy levels trigger "Formula.Firewall" errors.

8. **Referencing a query creates a logical dependency on the upstream query's output.** Duplicating a query creates a full independent copy that re-executes the upstream steps from scratch, consuming additional source calls.

---

## Architectural Decisions & Trade-Offs

### Storage Mode Comparison

| Feature | Import Mode | DirectQuery | Dual Mode |
|---|---|---|---|
| **Data location** | Cached in VertiPaq engine (in-memory) | Queries source on every visual interaction | Table can serve as both Import or DirectQuery |
| **Performance** | Fastest — data is pre-compressed in memory | Slower — round trip to source per query | Depends on context |
| **Data freshness** | Only as fresh as last refresh | Real-time / near real-time | Flexible |
| **Dataset size limit** | Up to 1 GB compressed (shared capacity), up to 400 GB (Premium) | No practical size limit | N/A |
| **DAX support** | Full DAX | Subset of DAX supported | Full where imported |
| **Use when** | Performance critical, data fits in memory, acceptable refresh lag | Real-time required, data too large, or sensitivity prevents copying | Mixed large models needing dimension caching |

### Reference vs. Duplicate Query

| | Reference | Duplicate |
|---|---|---|
| **Behavior** | Creates a new query logically chained to the source query's output | Creates an entirely independent copy |
| **Source calls** | Shares the upstream query execution (one source call) | Generates its own source call |
| **Best use** | Building staging layers, creating fact/dimension splits from one source | Starting a new independent transformation path |

---

## Command Syntax (M Language / Power Query)

### Key M Language Patterns

```m
// Filtering rows (supports query folding on relational sources)
= Table.SelectRows(Source, each [OrderDate] >= #datetime(2023, 1, 1, 0, 0, 0))

// Removing columns
= Table.RemoveColumns(Source, {"Column1", "Column2"})

// Renaming columns
= Table.RenameColumns(Source, {{"OldName", "NewName"}})

// Adding a conditional custom column
= Table.AddColumn(Source, "Category", each if [Amount] > 1000 then "High" else "Low")

// Grouping rows (foldable on SQL sources)
= Table.Group(Source, {"Region"}, {{"TotalSales", each List.Sum([SalesAmount]), type number}})

// Unpivoting columns (creates attribute-value structure)
= Table.UnpivotOtherColumns(Source, {"ID", "Name"}, "Attribute", "Value")

// Pivoting a column (turning row values into column headers)
= Table.Pivot(Source, List.Distinct(Source[Quarter]), "Quarter", "Revenue", List.Sum)

// Merging queries (LEFT OUTER JOIN)
= Table.NestedJoin(Orders, {"CustomerID"}, Customers, {"CustomerID"}, "CustomerData", JoinKind.LeftOuter)

// Appending queries (UNION ALL)
= Table.Combine({Table1, Table2})

// Incremental Refresh date filter (RangeStart/RangeEnd)
= Table.SelectRows(Source, each [OrderDate] >= RangeStart and [OrderDate] < RangeEnd)
```

### Checking Query Folding
- Right-click any Applied Step → if **"View Native Query"** is available (not grayed out), that step folds.
- Once folding breaks (e.g., after an unsupported custom column step), ALL subsequent steps also lose folding.

### Data Profiling Tools (View tab in Power Query Editor)
- **Column Quality**: Shows % Valid, Error, Empty for each column.
- **Column Distribution**: Shows distinct vs. unique value counts — useful for identifying high-cardinality columns.
- **Column Profile**: Detailed statistics (min, max, avg, std dev) on the selected column.

> [!NOTE] By default, Power Query profiles only the first 1,000 rows. Change to "Column profiling based on entire dataset" for accurate profiling of large tables.

---

## Exam Gotchas & Anti-Patterns

### 🚨 Gotcha 1: Steps That Break Query Folding
The following operations **always break query folding**, causing all subsequent steps to run in Power BI memory rather than at the source:
- Adding an Index Column
- Using `Table.AddColumn` with complex custom M logic referencing external values
- Merging with a non-foldable source (e.g., merging a SQL table with a CSV file)
- Using `Table.TransformColumnTypes` with `Culture` parameter on some connectors

**Anti-Pattern:** Placing a non-foldable step early in the Applied Steps list, before your row filters. Always filter rows **first** (before any non-foldable transformations) to minimize data pulled from the source.

### 🚨 Gotcha 2: Duplicate vs. Reference Confusion
A common exam trap: a question describes a scenario where a developer creates two queries from the same source (one for a Fact table, one for a Dimension). Using **Duplicate** means the source is queried twice. Using **Reference** means the source is queried once, and the second query derives from the first's output.

**Anti-Pattern:** Using Duplicate when building a staging layer — always use Reference for derived tables sharing the same upstream source.

### 🚨 Gotcha 3: Incremental Refresh Parameter Naming
The parameters `RangeStart` and `RangeEnd` are **case-sensitive** and the names must be exact. Using `rangeStart`, `Range_Start`, or any variation will cause the incremental refresh configuration to fail silently or not recognize the filter.

### 🚨 Gotcha 4: Privacy Level "Formula.Firewall" Errors
When combining data from two sources with different Privacy Levels (e.g., Public database + Private Excel), Power Query throws a Formula.Firewall error. The fix is to either adjust privacy settings on one source or set the query to ignore privacy levels (though the latter is a security risk and not recommended in enterprise scenarios).

### 🚨 Gotcha 5: "Disable Load" vs. "Enable Load"
Staging/helper queries that are only used as intermediate steps should have **"Enable load"** unchecked (disabled). This prevents unnecessary data from being loaded into the semantic model, reducing model size and refresh time. The exam may ask how to reduce model size without deleting transformations — disabling load on staging queries is the correct answer.

### 🚨 Gotcha 6: Gateway Modes (Standard vs. Personal)
- **Standard Gateway**: Enterprise-grade, supports multiple users and shared data sources, used for scheduled refresh in organizational settings.
- **Personal Gateway**: Single-user only, cannot be shared, cannot support DirectQuery for shared semantic models.

**Exam Trap:** A question describes a team scenario where multiple users need scheduled refreshes from an on-premises database. The correct gateway mode is **Standard**, not Personal.
