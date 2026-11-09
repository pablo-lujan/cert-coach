# DP-600 Domain 1: Prepare Data (45–50%)

## 1. Domain Overview
The **Prepare Data** domain is the largest section of the DP-600 exam, representing nearly half of the total questions. It evaluates your ability to ingest, transform, clean, and store data in Microsoft Fabric using OneLake, Lakehouses, Warehouses, Spark notebooks, Dataflows Gen2, and Data Pipelines.

---

## 2. Bedrock Unconditional Truths

1. **OneLake is Single and Open**:
   - OneLake is a single, hierarchical SaaS data lake for your entire tenant, built on Azure Data Lake Storage (ADLS) Gen2.
   - There is only ONE OneLake per tenant; workspaces represent containers within it.
2. **Delta Lake is the Storage Standard**:
   - All structured tables in Microsoft Fabric (both Lakehouse tables and Warehouse tables) are stored as open **Delta Lake format** (Apache Parquet files + `_delta_log/` transaction log).
3. **Shortcuts Do Not Copy Data**:
   - A OneLake shortcut is purely a metadata pointer. Reading from an ADLS Gen2, AWS S3, or Dataverse shortcut incurs zero data duplication or replication delay.

---

## 3. Lakehouse vs. Warehouse Decision Matrix

| Dimension | Lakehouse | Warehouse |
| :--- | :--- | :--- |
| **Primary Persona** | Data Engineers, Data Scientists | SQL Developers, Enterprise Data Warehouse Architects |
| **Compute Engines** | Apache Spark (PySpark, Scala, Spark SQL) + SQL Analytics Endpoint (read-only) | T-SQL Query Engine (Full DDL/DML, Read/Write) |
| **Data Types** | Structured, Semi-structured (JSON, Parquet), and Unstructured (images, text) | Relational Structured Data |
| **Transactions & Constraints** | ACID via Delta Lake, no enforced primary/foreign keys | Full multi-table ACID transactions, primary/foreign keys (enforced as metadata for optimizer) |
| **Direct Lake Support** | Yes (via Lakehouse Delta tables) | Yes (via Warehouse Delta tables) |
| **File Access** | Direct access to underlying `/Files` directory | No direct file-level access |

---

## 4. Ingestion Strategies: Dataflows Gen2 vs. Data Pipelines

- **Dataflows Gen2**:
  - *Best for*: Low-code, visual data transformation using Power Query Online.
  - *Compute*: Runs on a managed Fabric Spark/Dataflow compute; automatically stages transformations before writing to destination.
  - *Destinations*: Directly supports outputting to Lakehouse, Warehouse, Azure SQL, or KQL Database.
- **Data Pipelines**:
  - *Best for*: Large-scale data movement (Copy Activity), orchestration, parameter passing, failure handling, and multi-step workflows.
  - *Integration*: Can trigger Dataflows Gen2, Spark Notebooks, and Stored Procedures as upstream/downstream activities.

---

## 5. Spark & Delta Performance Optimizations

1. **V-Order (Parquet Sorting)**:
   - Microsoft Fabric applies **V-Order** write-time sorting to Parquet files by default.
   - V-Order organizes data for lightning-fast dictionary encoding and columnar reads in Power BI VertiPaq and the SQL engine.
2. **OPTIMIZE**:
   - Compaction: Combines small Parquet files into optimal ~1GB files to eliminate the small-file read penalty.
3. **VACUUM**:
   - Removes obsolete Delta data files no longer referenced in the transaction log and older than the retention threshold (default: 7 days).
   - Running `VACUUM` with retention `< 7 days` requires explicitly setting `spark.databricks.delta.vacuum.parallelDelete.enabled` or overriding check thresholds.

---

## 6. High-Frequency Exam Traps & Gotchas

> [!WARNING]
> - **SQL Analytics Endpoint is READ-ONLY**: You cannot run `INSERT`, `UPDATE`, or `DELETE` through the Lakehouse SQL Analytics Endpoint. Modifications must be done via Spark or by creating a Warehouse.
> - **Unenforced Constraints**: While you can declare `PRIMARY KEY` and `FOREIGN KEY` in a Fabric Warehouse, they are **NOT enforced** upon write. They exist solely as hints to help the query optimizer produce better execution plans.
> - **Schema Drift in Ingestion**: When reading JSON with changing schemas, Spark requires explicit schema evolution flags (`.option("mergeSchema", "true")`).
