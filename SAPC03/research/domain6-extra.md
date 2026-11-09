# SAP-C03 — Six in-scope services not yet covered

These six services are named on the official SAP-C03 in-scope list (`research/in-scope-services.md`) but appear nowhere in `theory.md` or `bank.json`. Every claim below was verified against `docs.aws.amazon.com` on 2026-11-09; each block cites its source. Companion questions: `domain6-extra.questions.json`.

Two naming/deprecation changes surfaced during verification and are flagged inline: **Amazon QuickSight** has evolved into **Amazon Quick**, where QuickSight continues as "Amazon Quick Sight"; and **Amazon Timestream for LiveAnalytics** is being wound down in favour of **Amazon Timestream for InfluxDB**. The exam still names the older terms, so the blocks below teach the exam-era discriminator and state the current reality plainly.

---

### data_storage_db

**Amazon QuickSight — Unconditional truth:** Amazon QuickSight is the AWS business-intelligence layer whose job is turning queried data into interactive dashboards, and it is the only in-scope service that visualises data for business users rather than querying or storing it.

QuickSight is a serverless BI service for interactive dashboards and embedded analytics. It connects to S3, Redshift, RDS, and Athena, builds analyses, and embeds dashboards in applications. Its SPICE in-memory engine serves dashboard data without re-querying the source on every render. Naming: QuickSight has evolved into Amazon Quick, where QuickSight continues as "Amazon Quick Sight"; the exam still says "Amazon QuickSight". The decision rule: choose QuickSight when the requirement is interactive dashboards, sharing, or embedded visuals for business users; choose Athena when the requirement is ad-hoc SQL over data in S3 whose output is a result set, not a dashboard. The manual rival "query in Athena, chart in Excel" has no managed dashboards, no SPICE cache, no sharing model. Traps: (1) Athena is a query engine, not a BI tool — no dashboarding layer, so a reporting requirement is not solved by Athena alone; (2) SPICE is a cache, not a second copy of truth — a dashboard goes stale until its dataset refreshes.

Source: [What is Amazon Quick? — AWS](https://docs.aws.amazon.com/quick/latest/userguide/what-is.html)

**Amazon DocumentDB — Unconditional truth:** Amazon DocumentDB is AWS's managed document database that speaks the MongoDB protocol, so it is chosen over DynamoDB or RDS for exactly one reason — MongoDB compatibility that lets existing application code and drivers run unchanged.

DocumentDB (with MongoDB compatibility) is a fast, fully managed document database. It stores JSON-like documents, runs the same drivers and tools as MongoDB, and separates storage from compute, replicating six copies of data across three Availability Zones. The decision rule: choose DocumentDB when the application is already written against MongoDB (document model plus MongoDB query API) and you want a managed service; choose DynamoDB when you need a key-value store with single-digit-millisecond latency at any scale and will use its own API; choose RDS/Aurora when the data is relational with joins and transactions. Traps: (1) DynamoDB is NoSQL but not MongoDB-compatible — moving a MongoDB app to DynamoDB is a rewrite, not a lift-and-shift; (2) "document" means a JSON document data model, not file storage — S3 remains the object store for files.

Source: [What is Amazon DocumentDB (with MongoDB compatibility) — AWS](https://docs.aws.amazon.com/documentdb/latest/devguide/what-is.html)

**Amazon Timestream — Unconditional truth:** Amazon Timestream is AWS's purpose-built time-series database, and its defining trait versus a general-purpose database is automatic lifecycle tiering — a memory store for recent data and a magnetic store for historical data.

Timestream for LiveAnalytics is a serverless, fully managed time-series database for IoT, telemetry, and operational metrics. It tiers storage automatically — a memory store for recent data and a magnetic store for historical data — and one SQL query engine reads both tiers together, with built-in time-series functions for smoothing, approximation, and interpolation. The decision rule: choose Timestream when the workload is time-series analytics — append-only, timestamped, queried as time-window aggregations; choose DynamoDB when access is key-value item lookups rather than time-range analytics. Honest status: AWS is winding LiveAnalytics down — it no longer accepts new customers, and the docs now direct new time-series work to Timestream for InfluxDB (InfluxDB 2 or 3). The exam still names "Amazon Timestream" and tests the tiering concept. Traps: (1) DynamoDB TTL deletes expired items — it neither tiers data nor runs time-series SQL analytics; (2) "serverless LiveAnalytics" is not the current recommended target for new deployments.

Source: [What is Amazon Timestream for LiveAnalytics? — AWS](https://docs.aws.amazon.com/timestream/latest/developerguide/what-is-timestream.html)

**Amazon OpenSearch Service — Unconditional truth:** Amazon OpenSearch Service is AWS's managed search-and-log-analytics engine, and it is the only in-scope service that indexes data for full-text search and relevance rather than merely storing logs or running SQL over them.

OpenSearch Service deploys and operates OpenSearch (and legacy Elasticsearch OSS) clusters. OpenSearch is an open-source search and analytics engine for log analytics, real-time application monitoring, and clickstream analysis, with OpenSearch Dashboards for visualisation and full-text search features such as relevance ranking, aggregations, and fuzzy matching. The decision rule: choose OpenSearch when you need full-text search, relevance, or rich log analytics with dashboards; choose CloudWatch Logs to collect and store logs and run simple Insights queries; choose Athena to run SQL over logs already in S3. Traps: (1) CloudWatch Logs is a log store with a query interface, not a search engine — no relevance ranking or fuzzy full-text search; (2) Athena queries S3 data with SQL but does not index for search relevance. CloudWatch Logs and S3 can both feed OpenSearch, but neither replaces it.

Source: [What is Amazon OpenSearch Service? — AWS](https://docs.aws.amazon.com/opensearch-service/latest/developerguide/what-is.html)

---

### arch_cloud_design

**Unconditional truth:** Elastic Beanstalk is AWS's application-platform abstraction — you hand it code, and it provisions and manages the compute, load balancing, scaling, and health monitoring that run it.

Elastic Beanstalk deploys web applications on supported platforms (Java, .NET, Node.js, Python, Ruby, PHP, Go, and Docker). You upload a source bundle; Beanstalk provisions EC2 instances (or an EKS cluster in Cluster mode), configures load balancing, sets up health monitoring, and dynamically scales the environment. There is no additional charge — you pay only for the underlying resources. The decision rule: choose Beanstalk when the team wants to manage application code, not infrastructure; choose CloudFormation/CDK when you need infrastructure-as-code with full control over every resource; choose ECS/EKS when you want to operate container orchestration yourself. Traps: (1) Beanstalk is not serverless — it runs EC2 instances under the hood, and you retain access to (and pay for) those resources; (2) "no additional charge" does not mean "free" — the underlying EC2, load balancer, and Auto Scaling costs are still yours.

Source: [What is AWS Elastic Beanstalk? — AWS](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/Welcome.html)

---

### identity_security

**Unconditional truth:** AWS Directory Service hosts or proxies a Microsoft Active Directory — a directory of users, groups, and devices — and it is chosen when the requirement is a real AD (domain join, Group Policy, Kerberos/LDAP), not single sign-on.

Directory Service offers three ways to use Microsoft AD in AWS: AWS Managed Microsoft AD (an actual Windows Server AD managed by AWS), AD Connector (a proxy that forwards sign-in requests to an existing on-premises AD), and Simple AD (a low-cost Samba 4 directory). Managed AD supports domain-joining EC2 instances, Group Policy, Kerberos/LDAP, and AD-aware applications such as SQL Server Always On. The decision rule: choose Directory Service when you need a directory — domain join, Group Policy, LDAP, or AD-aware apps; choose IAM Identity Center when you need SSO and centralised access to AWS accounts and SaaS applications (it can connect to AD, but it does not host one). Traps: (1) IAM Identity Center is a federation/SSO service, not a directory — it cannot domain-join an EC2 instance or provide Group Policy; (2) Simple AD lacks MFA, trust relationships, and LDAPS — use Managed AD for anything production-grade.

Source: [What is AWS Directory Service? — AWS](https://docs.aws.amazon.com/directoryservice/latest/admin-guide/what_is.html)
