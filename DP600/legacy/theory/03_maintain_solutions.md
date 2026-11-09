# DP-600 Domain 3: Maintain a Data Analytics Solution (25–30%)

## 1. Domain Overview
This domain evaluates governance, security, enterprise DevOps (CI/CD), and operational monitoring. You will be tested on workspace access roles, row/column-level security (RLS/CLS), Git integration, deployment pipelines, and managing Fabric capacity utilization.

---

## 2. Fabric Security: The 3-Tier Hierarchy

Fabric separates security into three independent boundaries:

```
1. Workspace Roles  ➔  2. Item Permissions  ➔  3. Data-Level Security (RLS/CLS/OLS)
```

### Tier 1: Workspace Roles
| Role | Manage Workspace | Publish / Edit Content | Read / Run Content | View Content Only |
| :--- | :---: | :---: | :---: | :---: |
| **Admin** | Yes (Add/remove members, delete workspace) | Yes | Yes | Yes |
| **Member** | Yes (Add users with lower roles) | Yes | Yes | Yes |
| **Contributor** | No | Yes | Yes | Yes |
| **Viewer** | No | No | Yes (Read-only) | Yes |

### Tier 2: Item-Level Permissions
- **Read**: View metadata and open the item.
- **ReadData**: Run queries against the underlying data (via SQL or Spark).
- **Build**: Create new downstream reports or composite semantic models against this model.
- **Execute**: Run pipelines, notebooks, or dataflows.

### Tier 3: Data-Level Security
- **Row-Level Security (RLS)**: Filters rows based on user identity via `USERPRINCIPALNAME()`.
- **Column-Level Security (CLS)**: Prevents unauthorized users from querying sensitive columns.
- **Object-Level Security (OLS)**: Hides entire tables or columns from model discovery.

---

## 3. DevOps & CI/CD Lifecycle Management

### Git Integration (Source Control):
- Microsoft Fabric natively connects workspaces to **Azure DevOps Git** or **GitHub**.
- Synchronizes item definitions in human-readable code:
  - Semantic Models: **TMDL** (Tabular Model Definition Language).
  - Reports: **PBIR** (Power BI Report format).
  - Notebooks: Standard `.ipynb` / `.py` code.
- Branching workflow: Developers work in feature branches, commit changes to Git, and create pull requests to merge into `main`.

### Deployment Pipelines:
- Manages promotions across environments:
  `Development ➔ Test ➔ Production`
- Supports parameter rules (e.g., swapping Lakehouse connections or server names automatically during deployment).

---

## 4. Fabric Capacity Monitoring & Throttling

- **Capacity Units (CUs)**: Fabric compute is measured in CUs across F-SKUs (F2 through F2048).
- **Interactive vs. Background Operations**:
  - *Interactive*: Power BI visual rendering, on-demand SQL queries. Prioritized over background tasks.
  - *Background*: Scheduled dataflow refreshes, pipeline runs, Spark jobs.
- **Smoothing**: Fabric averages spike workloads over time (24 hours for background, 5 minutes for interactive) to avoid premature throttling.
- **Throttling Stages**:
  1. *Carryforward*: Minor overages carried to subsequent intervals.
  2. *Interactive Delay*: Non-critical visual queries delayed.
  3. *Rejection*: Operations rejected until capacity usage normalizes.
