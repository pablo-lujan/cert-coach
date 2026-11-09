# Domain 2: Model the Data

## Domain Overview & Weighting

**Official Exam Weight: 25–30%**

This domain covers the design and implementation of the semantic model in Power BI Desktop — including data model architecture (star schema), relationships, DAX calculations, Row-Level Security (RLS), and performance optimization. DAX questions dominate this section and require deep understanding of evaluation context, not just syntax memorization.

---

## Bedrock Unconditional Truths

1. **Power BI uses an in-memory columnar storage engine called VertiPaq.** All imported data is compressed and stored column-by-column, enabling extremely fast aggregations. Understanding VertiPaq's behavior explains why high-cardinality columns hurt performance.

2. **A Star Schema is the optimal model design for Power BI.** It consists of one or more central Fact tables (containing numeric, measurable events like sales transactions) surrounded by Dimension tables (containing descriptive attributes like Date, Customer, Product). Filters always flow from Dimension → Fact.

3. **DAX measures are evaluated lazily — they are calculated at query time in response to the current filter context.** Calculated columns are evaluated eagerly at refresh time and stored row-by-row in the model.

4. **`CALCULATE` is the only DAX function that can modify the filter context.** Every advanced DAX pattern (time intelligence, RLS bypass, percent-of-total, running totals) ultimately relies on `CALCULATE`.

5. **Row Context and Filter Context are fundamentally different.** Row Context exists during calculated column computation and inside iterator functions (SUMX, FILTER, MAXX, etc.). Filter Context is created by slicers, report filters, and visual-level filters, and is what measures evaluate against.

6. **A table can only have ONE active relationship between any two tables.** Additional relationships between the same two tables are inactive (displayed as dashed lines). Inactive relationships are only activated inside a measure using `USERELATIONSHIP()` wrapped in `CALCULATE`.

7. **Time intelligence DAX functions (SAMEPERIODLASTYEAR, TOTALYTD, DATEADD, PARALLELPERIOD) require a dedicated, contiguous Date Table marked as a Date Table in Power BI.** The date column must have no gaps, cover all dates referenced by the fact table's date column, and be of data type Date.

8. **Dynamic RLS uses `USERPRINCIPALNAME()` to return the email of the currently signed-in Power BI Service user.** This is matched against a security table's email column to restrict data access dynamically without hardcoding user names into roles.

---

## Architectural Decisions & Trade-Offs

### Calculated Column vs. Measure

| | Calculated Column | Measure |
|---|---|---|
| **Evaluation time** | At data refresh (eager) | At query time (lazy) |
| **Context** | Row context (row-by-row) | Filter context (aggregated) |
| **Storage** | Stored in VertiPaq, increases model size | Not stored — computed on demand |
| **Can be used in** | Slicers, filters, row groupings, columns | Report values, card visuals, KPIs |
| **Performance impact** | Increases model size; high cardinality = higher impact | No storage cost, but complex measures = slower query |
| **Use when** | Need to categorize/slice by row-level logic (e.g., Age Group bins) | Need aggregations (SUM, AVERAGE, COUNT) |

### Relationship Cardinality Options

| Cardinality | Description | Common Use |
|---|---|---|
| **One-to-Many (1:*)** | One unique value on dimension side, many on fact side. Gold standard. | Dimension → Fact table relationships |
| **One-to-One (1:1)** | Both sides have unique values. Often signals denormalized tables that should be merged. | Split dimension tables |
| **Many-to-Many (*:*)** | Both sides have duplicate values. Requires a bridge table or Power BI's Many-to-Many cardinality. | Role-playing bridge tables |

### Cross-Filter Direction

| Setting | Behavior | Recommended? |
|---|---|---|
| **Single** | Filters flow from the "1" side (Dimension) to the "*" side (Fact) only | ✅ Yes — default best practice |
| **Both (Bi-directional)** | Filters flow in both directions simultaneously | ⚠️ Only when needed (e.g., dynamic RLS with bridge tables, certain many-to-many scenarios) |

> [!WARNING] Enabling bi-directional cross-filtering on multiple relationships can create ambiguous filter paths and degrade query performance significantly. Never enable it by default.

### RLS: Static vs. Dynamic

| | Static RLS | Dynamic RLS |
|---|---|---|
| **Definition** | Hardcoded filter in role (e.g., `[Region] = "North"`) | Filter uses `USERPRINCIPALNAME()` matched against a security table |
| **Maintenance** | Must update role per new user or region | Automatically adapts based on the security table |
| **Scalability** | Poor — one role per group | High — one role handles all users |
| **Exam preference** | Appears in basic scenarios | Preferred answer for enterprise questions |

---

## Command Syntax (DAX)

### Core DAX Patterns

```dax
-- Basic Aggregation Measure
Total Sales = SUM(Sales[SalesAmount])

-- CALCULATE: Modify filter context
Sales in 2023 = CALCULATE([Total Sales], FILTER(ALL('Date'), 'Date'[Year] = 2023))

-- ALL: Remove all filters from a table or column
Total Sales All Products = CALCULATE([Total Sales], ALL(Products))

-- Percent of Total (classic pattern)
% of Total = DIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Sales)))

-- USERELATIONSHIP: Activate an inactive relationship
Sales by Ship Date = CALCULATE([Total Sales], USERELATIONSHIP(Sales[ShipDate], 'Date'[Date]))

-- Time Intelligence
Sales LY = CALCULATE([Total Sales], SAMEPERIODLASTYEAR('Date'[Date]))
YTD Sales = TOTALYTD([Total Sales], 'Date'[Date])
Sales MTD = TOTALMTD([Total Sales], 'Date'[Date])

-- Rolling 3-Month Average using DATEADD
Sales Prev 3M = CALCULATE([Total Sales], DATEADD('Date'[Date], -3, MONTH))

-- Iterator: SUMX (row context inside)
Total Profit = SUMX(Sales, Sales[Quantity] * (Sales[UnitPrice] - Sales[UnitCost]))

-- RELATED: Fetch value from Many→One side in calculated column
Product Category = RELATED(Products[Category])

-- RELATEDTABLE: Fetch table from One→Many side
Order Count = COUNTROWS(RELATEDTABLE(Orders))

-- Dynamic RLS on a security/mapping table
-- Applied as a DAX filter on the Employee dimension table:
[Email] = USERPRINCIPALNAME()

-- RANKX
Sales Rank = RANKX(ALL(Products), [Total Sales],, DESC, Dense)

-- SWITCH for conditional logic
Sales Band = SWITCH(TRUE(),
    [Total Sales] >= 100000, "High",
    [Total Sales] >= 50000, "Medium",
    "Low"
)
```

### Date Table Creation (M or DAX)

```dax
-- Mark a table as Date Table (done via right-click in model view)
-- Minimum requirements for a valid Date Table:
--   1. One Date-type column with no gaps (every calendar date present)
--   2. Range must cover all dates referenced by fact tables
--   3. Must be marked as Date Table in Power BI Desktop

-- Common DAX-generated Date Table
DateTable =
ADDCOLUMNS(
    CALENDAR(DATE(2020,1,1), DATE(2025,12,31)),
    "Year", YEAR([Date]),
    "Month", MONTH([Date]),
    "Month Name", FORMAT([Date], "MMMM"),
    "Quarter", "Q" & FORMAT([Date], "Q"),
    "Week Number", WEEKNUM([Date])
)
```

---

## Exam Gotchas & Anti-Patterns

### 🚨 Gotcha 1: Context Transition in Calculated Columns with CALCULATE
When you use `CALCULATE` inside a **Calculated Column**, DAX performs a **Context Transition** — it converts the current row context into an equivalent filter context. This means `CALCULATE([Total Sales])` in a calculated column implicitly filters to just that row's unique key values.

**Exam scenario:** "A developer writes a calculated column using `CALCULATE([Total Sales])`. What does it return?" → The total sales for the exact combination of column values on that row (not the grand total), because context transition applies.

### 🚨 Gotcha 2: Totals Are NOT the Sum of Visible Rows
The grand total row in a matrix is NOT calculated by summing the displayed row values. It is recalculated from scratch under a broader filter context (without the row grouping filter). If your measure uses row-context-dependent logic (like `RANKX` or percentage calculations), the total will likely show an unexpected value.

**Anti-Pattern:** Expecting `[% of Total]` to sum to 100% in the Total row. It won't — it recalculates as 100% for the entire dataset.

### 🚨 Gotcha 3: USERELATIONSHIP Must Be Inside CALCULATE
`USERELATIONSHIP` is a modifier function that only works as an argument to `CALCULATE`. You cannot use it standalone.

```dax
-- WRONG:
Sales by Ship Date = USERELATIONSHIP(Sales[ShipDate], 'Date'[Date])  -- Error

-- CORRECT:
Sales by Ship Date = CALCULATE([Total Sales], USERELATIONSHIP(Sales[ShipDate], 'Date'[Date]))
```

### 🚨 Gotcha 4: Time Intelligence Fails Without a Marked Date Table
If time intelligence functions return BLANK or incorrect values, the most common cause is:
- The date table is not marked as a Date Table (right-click table → "Mark as date table")
- The date column has gaps (e.g., weekends excluded)
- The date range doesn't fully cover the fact table's date range

### 🚨 Gotcha 5: Many-to-Many Relationships and Bi-Directional Filtering
A many-to-many relationship (*:*) in Power BI does not automatically enable bi-directional filtering. If cross-filtering is needed across a many-to-many bridge, you must explicitly set cross-filter direction to "Both" on the relevant relationship — but doing so on all relationships simultaneously can cause "ambiguous relationship" errors.

### 🚨 Gotcha 6: RLS Is Defined in Power BI Desktop but Assigned in Power BI Service
You **create and define** security roles (including the DAX filter expression) in Power BI Desktop under Modeling → Manage Roles. You **assign users or groups** to those roles only in the Power BI Service (workspace → Semantic Model → Security). Testing a role is done in Desktop via "View as Roles" or in Service.

### 🚨 Gotcha 7: Implicit Measures Are Not Best Practice
Dragging a numeric field into a visual and letting Power BI auto-aggregate it creates an **implicit measure**. These cannot be reused, formatted, or easily modified. The exam expects you to write **explicit measures** using DAX.
