# Domain 3: Visualize and Analyze the Data

## Domain Overview & Weighting

**Official Exam Weight: 45–50%** *(largest domain on the exam)*

This is the highest-weighted domain and covers the full spectrum of report creation, visual selection, interactivity configuration, AI-powered insights, Power BI Service features (dashboards, apps, subscriptions), and governance within reports. The exam heavily uses scenario-based questions where you must choose the right visual or feature for a specific business requirement.

---

## Bedrock Unconditional Truths

1. **A Power BI Report is a multi-page, interactive document connected to a single semantic model.** Users can interact with it through slicers, filters, and drill features. Reports live in workspaces and can be published to apps.

2. **A Power BI Dashboard is a single-page canvas of pinned tiles.** It aggregates visuals from multiple reports or datasets. Dashboards are read-only and do not support interactive filters in the same way reports do; clicking a tile navigates to the underlying report.

3. **Cross-filtering and cross-highlighting are different behaviors.** Cross-highlighting dims unrelated data in other visuals (the default). Cross-filtering completely removes unrelated rows from other visuals. You configure this per visual pair via Edit Interactions (Format tab).

4. **Drill-down navigates within the same visual using a pre-defined hierarchy.** Drill-through navigates to a separate, dedicated detail report page, passing context filters from the source visual.

5. **Bookmarks capture the complete state of a report page at a point in time** — including filter selections, slicer values, visual visibility, and sort orders. They are the foundational building block for creating interactive navigation, toggle panels, and storytelling in reports.

6. **The Decomposition Tree visual is the designated tool for dynamic, multi-path root-cause analysis.** It allows users to break down a measure across any dimension in any order, with the AI icon available to automatically suggest the "High Value" or "Low Value" next split.

7. **Row-Level Security (RLS) enforced in the semantic model applies to ALL reports built on top of that model.** There is no report-level RLS; security is always enforced at the model layer and inherited by every consuming report.

8. **Power BI Apps are the recommended distribution mechanism for end-user (consumer) content.** Workspaces are for collaboration (creators/developers). An App publishes a curated subset of workspace content to consumers who have the App access.

---

## Architectural Decisions & Trade-Offs

### Report vs. Dashboard

| Feature | Report | Dashboard |
|---|---|---|
| **Pages** | Multiple pages | Single canvas |
| **Data sources** | Single semantic model | Multiple reports/datasets |
| **Interactivity** | Full (slicers, filters, drill) | Limited (tiles navigate to reports) |
| **Real-time data** | Via DirectQuery or scheduled refresh | Supports streaming datasets |
| **Subscriptions** | Supported | Supported |
| **Alerts** | Not directly supported | Supported on numeric tiles |
| **When to use** | Analysis and exploration | At-a-glance executive monitoring |

### Filter Types (Scope Hierarchy)

| Filter Level | Scope | Location |
|---|---|---|
| **Visual-level** | Affects only one visual | Filter pane, Visual filters section |
| **Page-level** | Affects all visuals on current page | Filter pane, Page filters section |
| **Report-level** | Affects all visuals on all pages | Filter pane, Report filters section |
| **Drillthrough** | Passed context filter to a target page | Drillthrough bucket on target page |
| **Slicer** | User-interactive filter on current or synced pages | Slicer visual on canvas |

### Visual Selection Guide (Key for the Exam)

| Business Requirement | Recommended Visual |
|---|---|
| Compare categories | Bar/Column chart |
| Show trend over time | Line chart |
| Part-to-whole relationship | Pie chart / Donut chart / Stacked bar |
| Relationship between two numeric measures | Scatter chart |
| Geographic distribution | Map / Filled Map / Azure Maps |
| Summarize tabular data with subtotals | Matrix |
| Display a single KPI number | Card |
| Track progress toward a goal | Gauge |
| Explore hierarchical data dynamically | Decomposition Tree |
| Natural language querying | Q&A visual |
| Automatically generated text insight | Smart Narrative |
| Detect anomalies and forecast | Line chart with Analytics pane |
| Understand what drives a metric | Key Influencers |
| Paginated output for printing/export | Paginated Report (SSRS-based) |

### AI Visuals Reference

| Visual | Purpose | Exam Key Point |
|---|---|---|
| **Key Influencers** | Finds what factors drive a selected metric up or down | Requires a metric and explanatory fields; outputs top factors |
| **Decomposition Tree** | Multi-level drill into any dimension path | "AI splits" automatically find highest/lowest contributor at each level |
| **Q&A Visual** | Natural language queries rendered as visuals | Can be trained with synonyms; produces results dynamically |
| **Smart Narrative** | Auto-generated text summary of a visual | Updates dynamically as filters change |
| **Anomaly Detection** | Identifies outliers in time-series line charts | Configured in the Analytics pane of a line chart |

---

## Command Syntax & Configuration Steps

### Bookmarks: Creating a Show/Hide Toggle Panel
1. Open **Selection Pane** (View → Selection)
2. Create two states: one with filter panel visible, one hidden (toggle the 👁 icon)
3. Capture each state as a **Bookmark** (View → Bookmarks → Add)
4. Assign each bookmark to a **Button** (Insert → Button) using the Action property

### Configuring Drill-Through
1. On the **target detail page**, drag the field you want to drill through by (e.g., `Product[Category]`) into the **Drill through** field well
2. On the **source summary page**, right-click a data point → Drill through → [target page name]
3. The target page automatically receives the selected context as a filter

### Configuring Sync Slicers
1. Select a slicer on a page
2. Go to **View → Sync Slicers**
3. The Sync Slicers pane shows all pages — check the Sync checkbox for pages where the slicer should apply, and the Visible checkbox for pages where it should appear

### Configuring Scheduled Refresh (Power BI Service)
1. Go to workspace → Semantic Model settings
2. Under **Scheduled refresh**, toggle on
3. Set frequency (daily/weekly) and time slots (up to 8 per day on shared, 48 on Premium)
4. Ensure a gateway connection is configured if using on-premises data sources

### Configuring Row-Level Security (Full Workflow)
1. **Power BI Desktop → Modeling → Manage Roles** → Create role → Write DAX filter on the appropriate dimension table
2. **Test**: Modeling → View as Roles → select role and verify data restriction
3. **Publish** report to Power BI Service
4. **Power BI Service → Workspace → Semantic Model → Security** → Assign Azure AD users/groups to role

---

## Exam Gotchas & Anti-Patterns

### 🚨 Gotcha 1: Drill-Down vs. Drill-Through Confusion
- **Drill-down**: Stays in the **same visual**, navigates down a predefined hierarchy (e.g., Year → Quarter → Month). Toggle with the drill arrows on the visual.
- **Drill-through**: Navigates to a **separate report page**, passing context from a selected data point.

**Anti-Pattern:** A question describes "allowing users to click a product in a bar chart and see transaction-level detail on a separate page." The answer is **drill-through**, not drill-down. Drill-down would just go from Product Category → Sub-category on the same chart.

### 🚨 Gotcha 2: Cross-Filtering vs. Cross-Highlighting
The default behavior when clicking a data point is **cross-highlighting** (other visuals dim unrelated data but still show it). **Cross-filtering** completely removes unrelated rows.

**Exam scenario:** "Users click a bar in Chart A and want Chart B to show only the filtered rows, removing all other bars." → Answer: Configure Edit Interactions on Chart A → select Chart B → choose the **Filter** icon (not the Highlight icon).

### 🚨 Gotcha 3: Bookmarks Capture Everything — Including Hidden Visuals
When a bookmark is created, it captures the visibility state of all objects on the page. If a visual is hidden when you create a bookmark, that bookmark will always hide it when applied.

**Anti-Pattern:** Creating a "Reset filters" bookmark while a panel is hidden — the reset bookmark will also hide the panel. The fix: always create bookmarks in a known, intentional visibility state.

### 🚨 Gotcha 4: Sensitivity Labels Are Classification — Not Access Control
Sensitivity labels (Confidential, Highly Confidential, etc.) classify content for governance purposes. They do NOT restrict who can open or view a report — that is controlled by workspace roles and RLS. Sensitivity labels protect data in **downstream exports** (Excel files, PowerPoint exports inherit the label).

**Anti-Pattern:** A question asks how to prevent a specific user from seeing certain rows of data. The answer is **RLS**, not Sensitivity Labels.

### 🚨 Gotcha 5: Apps vs. Workspaces for Distribution
Workspaces give users edit access (Contributor/Member/Admin roles). If you want to share content **read-only** with business consumers without giving them edit access, you **publish an App** from the workspace. The App provides a curated, read-only interface.

**Exam scenario:** "A developer needs to share a finalized report with 200 business users who should not be able to edit it." → Answer: **Publish a Power BI App**, not share the workspace directly.

### 🚨 Gotcha 6: Dashboard Alerts vs. Report Subscriptions
- **Alerts** (dashboards only): Notify a user when a **single numeric tile** crosses a threshold (e.g., Sales > 1,000,000). Set in the dashboard tile menu.
- **Subscriptions** (reports & dashboards): Send a **scheduled email snapshot** of a report page or dashboard at set times. Not triggered by thresholds.

**Anti-Pattern:** Using subscriptions when the business requirement is threshold-based notification — use Alerts. Using Alerts when the requirement is a daily email digest — use Subscriptions.

### 🚨 Gotcha 7: Paginated Reports Are Not the Same as Regular Reports
Paginated reports (built with Power BI Report Builder, formerly SSRS) are designed for **pixel-perfect, printable output** (invoices, regulatory filings, tabular summaries across hundreds of pages). They do not support interactive Power BI visuals and require a **Power BI Premium** capacity or Fabric workspace to publish.

Regular Power BI reports are interactive. If an exam question mentions printing, exporting to PDF with precise formatting, or generating invoices from transactional data, the answer is a **Paginated Report**.
