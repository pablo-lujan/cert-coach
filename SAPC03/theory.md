<!-- DEEP_PASS -->
# AWS Certified Solutions Architect – Professional (SAP-C03)

> Deep theory reference, authored from official AWS documentation and verified 2026-11-09. The `###` headings are the anchors the coach teaches into; they match `dag.json` one-to-one. Every section states an unconditional truth, the decision rules that pick a service, the traps, and its source.

- **Exam guide:** [SAP-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html) (verified 2026-11-04)
- **Exam:** 180 minutes · 75 questions delivered (65 scored + 10 unscored) · pass **750**/1000 (AWS raised it from 720 between 2026-11-09 and 2026-12-07; verified 2026-12-28) · multiple-choice, multiple-response
- **Domains:** Architecture Design and Implementation Built for the Cloud 25% · Security 25% · Cost-Optimized Architecture Design 15% · Resilience 15% · Operational Excellence and Automation 20%
- **Bank:** 111 items — every answer confirmed against an official page; no unverified item is gradeable.

---

## Architecture Design and Implementation Built for the Cloud (25%)

### arch_cloud_design
**Unconditional truth:** Cloud resources are elastic, disposable, and may redeliver or reorder work, so durable correctness comes from externalizing state and making every consumer idempotent—never from the instance that handled the request.

- **Ordering & delivery (1.1.1):** [SQS FIFO](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-fifo-queues.html) preserves order **within a message group** and gives exactly-once; SQS standard is at-least-once with no ordering. SNS fans out to many subscribers; EventBridge routes across accounts/Regions; Kinesis partitions order a stream.
- **Stateless (1.1.2):** session/token state goes in DynamoDB, ElastiCache, or S3—never the host.
- **Pipelines (1.1.3):** Kinesis Data Streams → Lambda/Glue → Athena.
- **Durable workflows (1.1.4):** [Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html) Standard = exactly-once, up to one year, human approval via task token; Express = high-rate, at-least-once, 5 min.
- **Cross-account events (1.1.5):** EventBridge bus + resource-based policy + IAM role.
- **Containers (1.1.6):** EKS (Kubernetes) vs ECS (AWS-native) vs Fargate (serverless compute). **Mesh (1.1.7):** VPC Lattice (cross-account) vs ECS Service Connect (intra-cluster). **Images (1.1.8):** ECR scanning + lifecycle policies. **Scaling (1.1.9):** Lambda concurrency, HPA/Cluster Autoscaler, ECS service auto scaling, Application Auto Scaling.
- **Ingress (1.1.10):** ALB (L7) vs NLB (L4, static IP) vs API Gateway (HTTP/REST) vs Load Balancer Controller (EKS).
- **Edge (1.1.11):** [CloudFront Functions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/edge-functions-choosing.html) = sub-millisecond, no network access; Lambda@Edge = Node/Python, network + SDK, up to 30 s.
- **Real-time (1.1.12):** API Gateway WebSocket vs SNS pub-sub. **Multi-tenant (1.1.13):** siloed vs pooled; Cognito tenant context, row-level security, tenant-specific encryption.

**Traps:** (1) assuming a standard queue preserves order — it does not; (2) assuming CloudFront Functions can call external services — they have no network access.

Source: [Amazon SQS FIFO queues — AWS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-fifo-queues.html)

---

**Unconditional truth:** Elastic Beanstalk is AWS's application-platform abstraction — you hand it code, and it provisions and manages the compute, load balancing, scaling, and health monitoring that run it.

Elastic Beanstalk deploys web applications on supported platforms (Java, .NET, Node.js, Python, Ruby, PHP, Go, and Docker). You upload a source bundle; Beanstalk provisions EC2 instances (or an EKS cluster in Cluster mode), configures load balancing, sets up health monitoring, and dynamically scales the environment. There is no additional charge — you pay only for the underlying resources. The decision rule: choose Beanstalk when the team wants to manage application code, not infrastructure; choose CloudFormation/CDK when you need infrastructure-as-code with full control over every resource; choose ECS/EKS when you want to operate container orchestration yourself. Traps: (1) Beanstalk is not serverless — it runs EC2 instances under the hood, and you retain access to (and pay for) those resources; (2) "no additional charge" does not mean "free" — the underlying EC2, load balancer, and Auto Scaling costs are still yours.

Source: [What is AWS Elastic Beanstalk? — AWS](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/Welcome.html)

---

### ai_ml_integration
**Unconditional truth:** Foundation-model inference in AWS has exactly two planes—serverless managed models (Bedrock) and self-hosted endpoints (SageMaker AI)—and the one discriminator is whether you consume a managed model or must control the model and its hardware.

[Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html) is a fully managed service for foundation models (Amazon Nova, Anthropic Claude, Meta Llama, Mistral, Cohere, and others). **Inference profiles** run [cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html): *geographic* profiles keep data inside a geography (data-residency) while *global* profiles route anywhere for ~10% savings; traffic stays on the AWS network, encrypted in transit, and profiles do not support Provisioned Throughput.

| Capability | Decision rule |
|---|---|
| **Knowledge Bases (RAG)** | *Managed*: Bedrock handles ingestion, indexing, storage, retrieval, embeddings, re-ranking. *Customer-managed*: you run the vector store (OpenSearch Serverless, Aurora, Neptune) and the whole pipeline — choose when you need full control. |
| **Guardrails** | Content filters (hate/insults/sexual/violence/misconduct/prompt-attack), denied topics, word filters, sensitive-info (PII block/mask), contextual-grounding (hallucination) and automated-reasoning checks on inputs and outputs. |
| **Agents / AgentCore** | Agents Classic orchestrates action groups + knowledge bases. AgentCore is the runtime for code-defined agents (Strands SDK): session-isolated compute, Gateway exposing APIs/Lambda/Managed KB as MCP tools, Memory, Identity. |
| **SageMaker AI endpoints** | [Real-time inference](https://docs.aws.amazon.com/sagemaker/latest/dg/realtime-endpoints.html) for your own model — instance-type/GPU control + autoscaling. |

**RAG pipeline:** ingest (parse → chunk → embed into the vector store) then retrieve (semantic search, re-ranking) and generate with citations. **Traps:** (1) Guardrails content filters do *not* redact PII — that is the sensitive-information filter; (2) a RAG system is not automatic grounding — only contextual-grounding checks detect ungrounded answers.

Source: [Retrieve data and generate AI responses with Amazon Bedrock Knowledge Bases — AWS](https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html)

---

### hybrid_integration
**Unconditional truth:** Hybrid design extends one AWS primitive—network, data, DNS, or compute—across the on-premises boundary, and every pattern is a decision about which primitive to extend and how redundantly.

- **Connectivity (1.3.1):** [Direct Connect](https://docs.aws.amazon.com/directconnect/latest/UserGuide/resiliency_toolkit.html) = dedicated private link; **maximum resiliency** = separate connections on separate devices in *more than one location* (survives device, fiber, and location failure). VPN = encrypted backup over the internet; Transit Gateway = hub for both.
- **Data sync (1.3.2):** [DataSync](https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html) moves data (migration/replication); Storage Gateway keeps a local cache with ongoing low-latency access; Transfer Family = managed SFTP/FTPS/FTP for file *access*.
- **Legacy integration (1.3.3):** API Gateway + Lambda transform protocols/data; Amazon MQ hosts AMQP/MQTT brokers (ActiveMQ/RabbitMQ) for message-oriented legacy systems.
- **Hybrid DNS (1.3.4):** [Route 53 Resolver](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resolver.html) **inbound** endpoints answer on-prem → VPC queries; **outbound** endpoints + forwarding rules answer VPC → on-prem; split-horizon serves different answers per network.
- **Compute (1.3.5):** [Outposts](https://docs.aws.amazon.com/outposts/latest/userguide/what-is-outposts.html) = AWS-managed racks *on premises* (EC2/EBS/RDS locally); Local Zones = AWS edge in a metro; EKS/ECS Anywhere = self-managed Kubernetes only (no AWS-managed compute).

**Traps:** (1) inbound vs outbound resolver endpoints are mirror images — pick the wrong one and queries flow the wrong way; (2) "Anywhere" variants give you Kubernetes, not AWS-managed infrastructure, so they do not satisfy a data-residency + managed-hardware requirement.

Source: [AWS Direct Connect Resiliency Toolkit — AWS](https://docs.aws.amazon.com/directconnect/latest/UserGuide/resiliency_toolkit.html)

---

### network_arch
**Unconditional truth:** Every packet between a VPC and anything else crosses an attachable filter, so a network architecture is defined by where you centralize routing (a transit hub) and where you place inspection relative to that hub.

- **Multi-VPC (1.4.1):** [Transit Gateway](https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html) is a hub-and-spoke transit hub (VPCs + DX + VPN + peering); VPC peering is point-to-point and does not scale; PrivateLink is one-way service consumption over interface endpoints.
- **Subnets/IPAM (1.4.2):** [IPAM](https://docs.aws.amazon.com/vpc/latest/ipam/what-it-is-ipam.html) plans/tracks/auto-allocates CIDRs org-wide; public vs private subnets segment exposure.
- **Security (1.4.3):** [Network Firewall](https://docs.aws.amazon.com/network-firewall/latest/developerguide/what-is-aws-network-firewall.html) = stateful IPS (Suricata) + domain filtering at the VPC perimeter, for north-south *and* east-west; WAF = Layer-7 HTTP only; security groups = stateful allow-list per resource; NACLs = stateless subnet gate; VPC Flow Logs = visibility.
- **IPv6 (1.4.4):** dual-stack subnets run IPv4 and IPv6 side by side; migrate by adding IPv6 CIDRs and dual-stack load balancers/endpoints.
- **Global routing (1.4.5):** [Global Accelerator](https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html) = anycast static IPs + sub-second failover over the AWS backbone (TCP/UDP); Route 53 = DNS-based, TTL-limited failover.

**Traps:** (1) WAF does not inspect non-HTTP or east-west traffic — only Network Firewall does stateful IPS on all VPC traffic; (2) IPAM allocates and tracks CIDRs, it does *not* route traffic.

Source: [What is AWS Transit Gateway for Amazon VPC? — AWS](https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html)

---

### data_storage_db
**Unconditional truth:** Storage and database services differ on one axis that dominates all others—access pattern (read vs write, latency, consistency, and whether writes must span Regions)—so the correct service is the one whose replication and caching model matches that pattern.

- **Lake/lakehouse (1.5.1):** S3 (cheap object store) + Glue Data Catalog + Lake Formation permissions; Redshift Spectrum queries S3 directly; Apache Iceberg gives transactional table format.
- **Analytics (1.5.2):** EMR (big-data batch), Redshift (warehouse), MSK (Kafka streaming), AppFlow (SaaS ingest).
- **DB selection (1.5.3):** RDS/Aurora = relational, joins, transactions; DynamoDB = key-value, single-digit-ms, serverless scale; Redshift = columnar analytics.
- **HA/scale (1.5.4):** [Aurora Global Database](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html) = one writer, up to 10 read-only secondary Regions, sub-second replication, fast Region failover; [DynamoDB global tables](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GlobalTables.html) = multi-active, any replica reads *and* writes; RDS Multi-AZ = same-Region HA; cross-Region read replicas = read-only DR.
- **Storage (1.5.5):** S3 (objects), EBS (block, single-AZ), EFS (shared POSIX file), FSx (Windows/Lustre/NetApp/OpenZFS).
- **Caching (1.5.6):** [DAX](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DAX.html) = DynamoDB-API-compatible, microsecond, **eventually-consistent** reads; ElastiCache = Redis/Memcached (app code changes).
- **Catalog & sharing (1.5.7):** [Lake Formation](https://docs.aws.amazon.com/lake-formation/latest/dg/what-is-lake-formation.html) = fine-grained row/column/cell permissions + cross-account sharing on the Data Catalog; AWS Clean Rooms = governed cross-org analysis.

**Traps:** (1) DAX serves *eventually consistent* reads only — it is wrong for strongly-consistent reads; (2) Aurora Global is single-writer — a "multi-active writes in every Region" requirement is DynamoDB global tables, not Aurora.

Source: [Using Amazon Aurora Global Database — AWS](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html)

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

## Security, Compliance, and Governance (25%)

### identity_security
**Unconditional truth:** Every AWS request is authorized by the effective permissions of the IAM principal making it, so identity architecture is always about *how a principal's identity is proven* and *how its permissions are bounded* — federation never bypasses IAM.

- **Workforce SSO → IAM Identity Center.** Federate once against your SAML 2.0 IdP (one certificate), then assign access to accounts and apps. SAML authenticates; [SCIM v2.0](https://docs.aws.amazon.com/singlesignon/latest/userguide/scim-profile-saml.html) provisions, updates, and deprovisions users in sync. Only an **organization instance** manages account access.
- **App auth → Cognito.** A **user pool** authenticates (issues JWTs); an **identity pool** authorizes (exchanges a trusted token for temporary AWS credentials). Use both only when an app signs users in *and* needs direct AWS access.
- **Workload identity → EKS Pod Identity** binds an IAM role to a service account without OIDC providers.
- **Least privilege.** A **permissions boundary** is the *maximum* an identity-based policy can grant; a **session policy** caps one temporary session; **ABAC** keys permissions off tags; an **external ID** defeats the confused-deputy problem.
- **Data perimeter.** IAM Access Analyzer finds resources shared externally; a [VPC endpoint policy](https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-access.html) controls which principals may use an endpoint to reach a service; [AWS Verified Access](https://docs.aws.amazon.com/verified-access/latest/ug/what-is-verified-access.html) grants per-request application access without a VPN; IAM Roles Anywhere issues temp credentials to non-AWS workloads via X.509.

**Trap 1:** treating a user pool as the way to grant AWS credentials — that is the identity pool's job. **Trap 2:** believing a permissions boundary *grants* access; it only intersects/caps.

Source: [What is IAM Identity Center?](https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html)

**Unconditional truth:** AWS Directory Service hosts or proxies a Microsoft Active Directory — a directory of users, groups, and devices — and it is chosen when the requirement is a real AD (domain join, Group Policy, Kerberos/LDAP), not single sign-on.

Directory Service offers three ways to use Microsoft AD in AWS: AWS Managed Microsoft AD (an actual Windows Server AD managed by AWS), AD Connector (a proxy that forwards sign-in requests to an existing on-premises AD), and Simple AD (a low-cost Samba 4 directory). Managed AD supports domain-joining EC2 instances, Group Policy, Kerberos/LDAP, and AD-aware applications such as SQL Server Always On. The decision rule: choose Directory Service when you need a directory — domain join, Group Policy, LDAP, or AD-aware apps; choose IAM Identity Center when you need SSO and centralised access to AWS accounts and SaaS applications (it can connect to AD, but it does not host one). Traps: (1) IAM Identity Center is a federation/SSO service, not a directory — it cannot domain-join an EC2 instance or provide Group Policy; (2) Simple AD lacks MFA, trust relationships, and LDAPS — use Managed AD for anything production-grade.

Source: [What is AWS Directory Service? — AWS](https://docs.aws.amazon.com/directoryservice/latest/admin-guide/what_is.html)

### encryption_kms
**Unconditional truth:** AWS KMS never lets a KMS key's cryptographic material leave the service unencrypted, and the KMS / ACM / Private CA / CloudHSM choice reduces to one discriminator — *who owns and controls the private key material.*

- **Encryption at rest → KMS customer managed keys.** [Automatic rotation](https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html) applies only to symmetric encryption keys with AWS-generated material (`AWS_KMS` origin) and defaults to yearly; asymmetric, HMAC, and custom-key-store keys rotate only manually. Rotation swaps key material, not the logical key, so apps need no changes.
- **Certificates → ACM vs Private CA.** [ACM](https://docs.aws.amazon.com/acm/latest/userguide/acm-overview.html) manages and auto-renews public/private TLS certs for integrated services (ELB, CloudFront, API Gateway). [AWS Private CA](https://docs.aws.amazon.com/privateca/latest/userguide/PcaWelcome.html) builds your own private root/subordinate CA hierarchy to issue end-entity certs to anything (servers, devices, IoT) — needed when you must be your own trust anchor.
- **Dedicated hardware → CloudHSM.** Single-tenant HSMs, FIPS 140-3 level-3, keys invisible to AWS; you control users outside IAM and bear the operational burden. Use it when regulation mandates *dedicated* HSMs, not KMS's shared managed HSMs.
- **Post-quantum.** [KMS now offers](https://docs.aws.amazon.com/kms/latest/developerguide/pqkeys.html) **ML-DSA** keys (FIPS 204, signing) and **ML-KEM** keys (FIPS 203, key establishment), plus [hybrid ML-KEM TLS](https://docs.aws.amazon.com/kms/latest/developerguide/pqtls.html) for transport.

**Trap 1:** reaching for CloudHSM when a managed KMS key satisfies the requirement — CloudHSM's control is a *cost*, not a default. **Trap 2:** assuming rotation re-encrypts data — it never re-encrypts protected ciphertext.

Source: [Rotate AWS KMS keys](https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html)

### multiaccount_governance
**Unconditional truth:** In an organization, a member-account request succeeds only where the SCP (or the RCP, for a resource) and the principal's own policies all permit it, and every governance tool — Control Tower, landing zone, Account Factory — is an orchestration *on top of* Organizations, not a substitute for it.

- **Structure.** [Organizations](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html) gives accounts, OUs, billing, and policy attachment. [Control Tower](https://docs.aws.amazon.com/controltower/latest/userguide/what-is-control-tower.html) orchestrates Organizations + Service Catalog + Identity Center into a landing zone with preventive/detective/proactive guardrails and an **Account Factory**.
- **Enforcement.** [SCP vs RCP](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_rcps.html) is directional: an **SCP** caps what *principals inside* member accounts may do; an **RCP** caps what *external principals* may do to *resources inside* member accounts. Neither grants — both are intersections; neither touches the management account.
- **Logging/config.** A [CloudTrail organization trail](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/creating-trail-organization.html) logs every account and members cannot modify it; a [Config aggregator](https://docs.aws.amazon.com/config/latest/developerguide/aggregate-data.html) gives a read-only cross-account/cross-Region compliance view; [Security Lake](https://docs.aws.amazon.com/security-lake/latest/userguide/what-is-security-lake.html) normalizes logs into OCSF in a customer-owned S3 lake.
- **Sharing → [AWS RAM](https://docs.aws.amazon.com/ram/latest/userguide/what-is.html)** shares with OUs without enumerating account IDs, and resources appear native in the consumer's console.
- **Scan/patch/CSPM.** Inspector scans continuously; Patch Manager (Quick Setup patch policy) patches across accounts/Regions; Security Hub CSPM checks FSBP/CIS/PCI/NIST and aggregates GuardDuty, Inspector, and Macie findings.

**Trap 1:** using an SCP to fence *external* principals (it can't — SCPs don't affect accounts outside the org). **Trap 2:** expecting SCPs/RCPs to grant access when they only limit it.

Source: [What is AWS Organizations?](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html)

### compliance
**Unconditional truth:** Compliance is a shared responsibility, so your evidence is always two-sided — AWS's attestations (proven via AWS Artifact) plus your own audit trail of configuration, data placement, and API activity — and no single tool supplies both halves.

- **Data protection** (2.4.1) is the recursive composition of the prior nodes: KMS at rest, TLS in transit, least-privilege IAM, and CloudTrail audit logging.
- **Sovereignty / residency.** [AWS does not move customer data between Regions](https://docs.aws.amazon.com/whitepapers/latest/hybrid-architectures-to-address-personal-data-processing-requirements/actions-recommendations-and-best-practices.html); only a customer-initiated action (e.g. S3 CRR) moves it. Region-specific deployment + SCP/deny conditions that block cross-Region copy actions realize residency.
- **Audit trail for regulated/AI workloads.** CloudTrail records every Bedrock API call; guardrail evaluations are captured as `ApplyGuardrail` **data events** — so enable advanced event selectors for `AWS::Bedrock::Guardrail`, `AgentAlias`, and `KnowledgeBase`, not just default management events.
- **Evidence → [AWS Artifact](https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html)** downloads ISO/PCI/SOC reports and lets you review/accept AWS agreements; it proves the *AWS* side only.
- **Risk assessment → threat modeling** ([SEC01-BP07](https://docs.aws.amazon.com/wellarchitected/2025-02-25/framework/sec_securely_operate_threat_model.html)): enumerate threats and mitigations *early* in the lifecycle, because early fixes are far cheaper — shift-left, using STRIDE/OWASP as catalogs.

**Trap 1:** handing an auditor only AWS Artifact and believing the *customer* side is covered. **Trap 2:** assuming CloudTrail's default management events include high-volume Bedrock data-plane activity — model/agent/guardrail data events are opt-in.

Source: [What is AWS Artifact?](https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html)

### responsible_ai
**Unconditional truth:** Responsible-AI controls are applied at inference time by a separate control plane — Guardrails filters content, AgentCore Identity manages agent credentials, Step Functions holds a workflow open for a human — so none of them requires retraining the foundation model.

- **Content filtering → [Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html).** Configurable filters: **content filters** (hate, insults, sexual, violence, misconduct, prompt attack), **denied topics**, **word filters**, **sensitive-information filters** (PII block/mask, custom regex), **contextual grounding checks** (detect hallucination in RAG), and **Automated Reasoning checks** (validate against logical rules). A guardrail is versioned and applied at invocation via the guardrail ID.
- **Agent access → [AgentCore Identity](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/identity.html).** A credential-management service purpose-built for agents: it stores users' OAuth tokens and API keys in a secure vault so an agent can act on a user's behalf with audit trails — inbound (JWT authorizer validating who may call the agent) and outbound (credential providers to reach AWS/third-party services).
- **Human oversight → Step Functions.** The `.waitForTaskToken` callback pattern pauses a workflow until a human returns the task token via `SendTaskSuccess`/`SendTaskFailure` — the canonical approval gate for high-value AI operations (Express Workflows can't do this; they only support Request Response).

**Trap 1:** using GuardDuty, WAF, or Macie to filter *model output* — they protect networks/data lakes, not LLM content. **Trap 2:** assuming an agent stores credentials itself; AgentCore Identity vaults them so the agent's code never holds the secret.

Source: [Detect and filter harmful content by using Amazon Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html)

## Cost-Optimized Architecture Design (15%)

### pricing_models
**Unconditional truth:** Compute pricing is a flexibility–discount trade — every discount (Savings Plan, Reserved Instance) is bought by committing to usage or to an instance configuration, while On-Demand and Spot buy no commitment at the cost of a higher, or interruptible, rate.

- **Commitment-based vs capacity-based.** Compute Savings Plans commit a $/hr usage amount for 1–3 years — up to 66% off across any EC2 family/size/AZ/Region/OS plus Fargate/Lambda. EC2 Instance Savings Plans commit to a family in a Region (up to 72%). Reserved Instances commit to an instance type + Region and also reserve capacity.
- **Discriminator:** commit to dollars (Savings Plan), an instance configuration (RI), or nothing (On-Demand). Capacity guarantee → RI/Capacity Reservation; interruptible fault-tolerant work → Spot.
- **Graviton:** up to 20% less than comparable x86, no commitment.
- **Step Functions:** Standard bills per state transition; Express bills per request + duration (64 MB chunks) — high-volume short runs → Express.
- **Rightsize first:** Compute Optimizer flags over-provisioned/idle resources before committing; then target-tracking/scheduled scaling or Fargate Spot.
- **AI levers:** Bedrock Standard/Flex/Priority/Reserved tiers; batch ≈50% lower; prompt caching ≈75% cheaper reads; Provisioned Throughput for committed throughput; cross-Region inference (Global ≈10% savings, no routing cost).
- **Traps:** (1) "RI = Savings Plan" — RI locks config, SP locks $/hr; (2) committing before rightsizing locks in waste.

Source: [Amazon EC2 billing and purchasing options](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-purchasing-options.html) · [Compute Savings Plans](https://aws.amazon.com/savingsplans/compute-pricing/) · [AWS Step Functions pricing](https://aws.amazon.com/step-functions/pricing/) · [AWS Graviton](https://aws.amazon.com/ec2/graviton/) · [What is AWS Compute Optimizer?](https://docs.aws.amazon.com/compute-optimizer/latest/ug/what-is-compute-optimizer.html) · [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/)

---

### network_cost
**Unconditional truth:** On AWS you pay for bytes that cross a boundary — the cheapest path keeps traffic private and in the same Availability Zone or Region.

- **Content delivery.** CloudFront serves from edge caches; origin data transfer "is automatically waived." Origin Shield adds a caching layer that consolidates requests ("as few as one request going to your origin") to cut origin cost, for an incremental per-request charge.
- **NAT gateway vs VPC endpoint.** NAT bills hourly + per-GB processed; a gateway endpoint (S3/DynamoDB) has "no data processing or hourly charges" — route those services through it.
- **AZ-aware architecture.** Cross-AZ traffic within a Region is charged (VPC peering: $0.01/GB each direction); keep chatty tiers in one AZ.
- **Cross-Region replication.** S3 CRR = one-way async copy (destination storage + PUTs + inter-Region transfer OUT). DynamoDB global tables = multi-active (replicated write units + per-replica storage + transfer both ways).
- **TGW / PrivateLink.** TGW bills per-attachment hourly + per-GB processed (peering processing free). PrivateLink bills the endpoint per AZ hourly + per-GB processed; no cross-Region premium.
- **AI routing.** Cross-Region inference adds no routing cost; the Global profile gives ≈10% savings.
- **Trap:** only gateway endpoints are free; interface (PrivateLink) endpoints bill hourly + per-GB.

Source: [Use Amazon CloudFront Origin Shield](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/origin-shield.html) · [Amazon CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/) · [Amazon VPC pricing](https://aws.amazon.com/vpc/pricing/) · [AWS Transit Gateway pricing](https://aws.amazon.com/transit-gateway/pricing/) · [AWS PrivateLink pricing](https://aws.amazon.com/privatelink/pricing/) · [S3 replication](https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication.html) · [Cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html)

---

### cost_allocation
**Unconditional truth:** You can only allocate what you can see — cost allocation tags and cost categories are the two rule-based mechanisms that turn raw usage into a business-unit view, and both must be explicitly enabled.

- **Tagging strategy.** Tags appear in reports only after activation: "You must activate both types of tags separately before they can appear in Cost Explorer or on a cost allocation report." Two types: user-defined (`user:`) and AWS-generated (`aws:`). Key on business unit, project, environment.
- **Enforcement.** Tag policies (Organizations) standardize keys/values and can prevent noncompliant tagging requests; SCPs gate API actions; AWS Config reports noncompliance after the fact.
- **Reporting.** Cost Explorer = visuals/filter/forecast. CUR = "the most comprehensive set of cost and usage data available," published to S3, hourly, queryable with Athena.
- **Chargeback/showback.** Cost categories = rule-based groupings with "split charge rules to allocate shared costs"; split cost allocation covers shared ECS resources; Bedrock token-usage monitoring attributes AI spend.
- **Alerting.** Budgets = threshold alerts (and the fallback for Marketplace spend). Cost Anomaly Detection = "machine learning models to detect and alert on anomalous spend," ~3×/day, up to 24 h lag; it skips Marketplace except Bedrock FMs.
- **Traps:** (1) expecting tags to appear without activation; (2) treating Budgets as anomaly detection — it is threshold-based, not pattern-based.

Source: [Organizing and tracking costs using AWS cost allocation tags](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/cost-alloc-tags.html) · [Tag policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_tag-policies.html) · [What are AWS Cost and Usage Reports?](https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html) · [Cost categories](https://docs.aws.amazon.com/cost-management/latest/userguide/manage-cost-categories.html) · [Detecting unusual spend with AWS Cost Anomaly Detection](https://docs.aws.amazon.com/cost-management/latest/userguide/manage-ad.html)

---

### storage_db_cost
**Unconditional truth:** Storage and database cost optimizes on one axis — whether access is predictable: predictable access → commit or tier manually; unpredictable access → automatic tiering.

- **S3 tiering.** Intelligent-Tiering suits "data with unknown or changing access patterns"; "no retrieval charges, and no additional tiering charges... between access tiers" (per-object fee). Lifecycle rules move predictable data to IA (30-day min) or Glacier (90-/180-day min). EFS lifecycle: IA (30 days) and Archive (90 days).
- **EBS.** gp3 includes a free 3,000 IOPS / 125 MB/s baseline with IOPS independent of size — cheapest general-purpose. gp2 ties IOPS to size; io1/io2 bill provisioned IOPS for sustained high-IOPS.
- **Databases.** DynamoDB on-demand = pay-per-request (spiky); provisioned + reserved = up to 77% off (3-yr, steady). RDS/Aurora RIs: up to 45% (1-yr) / 66% (3-yr). Aurora Serverless bills ACUs (scales to 0). Aurora I/O-Optimized: I/O >25% of spend → "save up to 40%... zero charges for read and write I/O." Database Savings Plans = 1-yr $/hr across DB services.
- **Backup/observability.** DLM automates snapshot retention "at no additional cost"; AWS Backup adds a cold tier. Filter logs before ingestion, use IA log class/retention, control metric cardinality ("each unique combination of dimensions [is] a separate metric").
- **Traps:** (1) Lifecycle rules for unpredictable data (retrieval + minimum-duration charges); (2) paying per-request I/O on an I/O-heavy Aurora.

Source: [S3 pricing](https://aws.amazon.com/s3/pricing/) · [Amazon EBS pricing](https://aws.amazon.com/ebs/pricing/) · [Amazon DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/) · [Amazon Aurora pricing](https://aws.amazon.com/rds/aurora/pricing/) · [Amazon Data Lifecycle Manager](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/snapshot-lifecycle.html) · [EFS lifecycle management](https://docs.aws.amazon.com/efs/latest/ug/lifecycle-management-efs.html) · [Amazon CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/)

## Resilience, Migration, and Business Continuity (15%)

### migration_strategies
**Unconditional truth:** Every migration is a pick from the 7-Rs spectrum, and the single discriminator is how much change the business will accept to trade migration speed and risk against long-term operational savings.

**7 Rs** — Rehost (lift-and-shift, no changes, fastest, lowest ROI) · Relocate (hypervisor move) · Replatform (lift-and-reshape: some optimization) · Repurchase (move to SaaS) · Refactor/re-architect (rebuild cloud-native) · Retain (leave for later) · Retire (decommission). Discriminator: rehost for speed, replatform for managed services, refactor for long-term agility.

**Discovery & waves** — map dependencies, then group into waves. [DMS Fleet Advisor](https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html) inventories on-prem databases/schemas; [Migration Hub](https://docs.aws.amazon.com/application-discovery/latest/userguide/what-is-appdiscovery.html) groups discovered servers into applications; [Transform MGN](https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html) groups servers → applications → waves. (Application Discovery Service is closed to new customers.)

**Rehost** — [Transform MGN](https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html): continuous block-level replication, cutover windows of minutes.

**Data vs replatform** — [DMS](https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html) migrates relational/warehouse/NoSQL databases; [DataSync](https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html) moves NFS/SMB/object file data. Moving a self-managed DB to RDS/Aurora (no patching/backups) is replatform.

**Refactor** — the [strangler fig](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/strangler-fig.html) wraps the monolith in a proxy and extracts features into microservices one at a time.

**Mainframe** — [Mainframe Modernization](https://docs.aws.amazon.com/m2/latest/userguide/what-is-m2.html) = automated refactor (COBOL/PL/I → Java) or replatform (recompile on a Micro Focus runtime). Closed to new customers.

**Traps:** (1) rehost ≠ replatform — only replatform cuts operational overhead; (2) DMS is for databases, DataSync for files — never swap.

Source: [Paths to the cloud — AWS Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/migration-microsoft-workloads-aws/cloud-paths.html)

---

### disaster_recovery
**Unconditional truth:** Disaster recovery is a cost-versus-time spectrum of four strategies (backup and restore, pilot light, warm standby, multi-site active/active), and the correct choice is always the cheapest option whose recovery time meets the RTO.

Four strategies, cheapest → costliest: **backup and restore** (redeploy via IaC + restore data) · **pilot light** (data + core infra on, app servers off) · **warm standby** (running; serves reduced traffic immediately) · **multi-site active/active** (all Regions serve traffic, near-zero RTO). Discriminator: RPO sets replication frequency, RTO sets what is pre-provisioned — pick the cheapest that meets both.

**Pilot light vs warm standby** — pilot light can't serve requests until switched on and scaled up; warm standby only scales up.

**[Elastic Disaster Recovery](https://docs.aws.amazon.com/drs/latest/userguide/what-is-drs.html)** — continuous block-level replication to a staging-area subnet, point-in-time recovery, minute launch.

**Failover routing** — use data-plane operations. [Route 53 health checks](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover.html) auto DNS failover; [Global Accelerator](https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html) anycast static IPs; [ARC](https://docs.aws.amazon.com/r53recovery/latest/dg/routing-control.html) routing controls (on/off switches) are data plane — weight changes and traffic dials are control plane.

**Assess & recover** — [Resilience Hub](https://docs.aws.amazon.com/resilience-hub/latest/userguide/what-is.html) validates RTO/RPO; [SSM Automation runbooks](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html) execute recovery.

**Testing & multi-cluster** — test regularly, non-disruptively; EKS/ECS across clusters/Regions with GitOps + Route 53/Global Accelerator failover.

**Traps:** (1) pilot light can't serve traffic until switched on — warm standby already can; (2) control-plane failover is less resilient than ARC.

Source: [Disaster recovery options in the cloud — Disaster Recovery of Workloads on AWS](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)

---

### business_continuity
**Unconditional truth:** Business continuity separates two different defenses — surviving availability loss (redundancy and self-healing) versus surviving data destruction (immutable backups) — and the discriminator is whether the threat is a failure or an attacker/accident.

**Centralized governance** — [AWS Backup](https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html) centralizes plans and vaults, tag-based assignment, [cross-account backup policies](https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html) via AWS Organizations (fan-in/fan-out), cross-Region copies, Audit Manager evidence.

**Ransomware / accidental deletion (WORM)** — three locks, each with compliance (immutable) vs governance (IAM-overridable) modes:
- [S3 Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html): compliance mode blocks delete/overwrite even by root; governance needs `s3:BypassGovernanceRetention`. Legal holds have no expiry.
- [EBS snapshot lock](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-snapshot-lock.html): a locked snapshot can't be deleted regardless of IAM.
- [Backup Vault Lock](https://docs.aws.amazon.com/aws-backup/latest/devguide/vault-lock.html): WORM on the vault; compliance mode immutable after grace (≥ 3 days).

**Redundancy & self-healing** — multi-AZ plus [EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html) replaces impaired instances and balances across AZs; ELB/Route 53 health checks route only to healthy endpoints.

**Fault injection & failover tests** — [AWS FIS](https://docs.aws.amazon.com/fis/latest/userguide/what-is.html) runs real fault actions to measure recovery times.

**Chaos engineering** — steady-state hypothesis: define expected behavior, inject a controlled failure, observe the deviation; FIS experiment templates (actions/targets/stop conditions) with CloudWatch-alarm stop conditions as the guardrail.

**Traps:** (1) compliance mode has no override, even for root — governance is the bypassable one; (2) continuous replication protects against outage, not corruption.

Source: [What is AWS Backup? — AWS](https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html)

## Operational Excellence and Automation (20%)

### iac
**Unconditional truth:** Infrastructure as code makes deployments repeatable because every resource is defined in a version-controlled template, and the single discriminator between the two main tools is whether you want to declare resources directly (CloudFormation) or express them with programming logic that synthesizes into CloudFormation (CDK).

**CloudFormation vs CDK.** CloudFormation is a declarative JSON/YAML template of the end state; it resolves ordering and rolls back on error. The [AWS CDK](https://docs.aws.amazon.com/cdk/v2/guide/home.html) lets you define the same resources in TypeScript/Python/Java with parameters, conditionals, loops, composition, and inheritance, then *synthesizes* a CloudFormation template and deploys through CloudFormation — so CDK is imperative code producing a declarative template, and both share one deployment engine. Discriminator: need loops/abstraction → CDK; need a raw template other tools consume → CloudFormation.

**Policy as code.** [CloudFormation Hooks](https://docs.aws.amazon.com/cloudformation-cli/latest/hooks-userguide/what-is-cloudformation-hooks.html) inspect resource configuration *before* provisioning (fail or warn); CDK aspects apply cross-cutting validation/mutation to constructs; Config rules and SCPs enforce reactively/at the account boundary. [Drift detection](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-stack-drift.html) finds resources changed outside CloudFormation; remediate by re-syncing or importing.

**Secrets.** Secrets Manager: automatic rotation + cross-region replication. Parameter Store: configuration values (free standard tier), no rotation.

**Multi-account/Region.** [StackSets](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/what-is-cfnstacksets.html) deploy one template across accounts and Regions in a single operation (self-managed or Organizations service-managed).

**Traps:** (1) CDK still deploys through CloudFormation — it is not a separate engine; (2) Parameter Store cannot rotate secrets.

Source: [What is the AWS CDK?](https://docs.aws.amazon.com/cdk/v2/guide/home.html)

---

### cicd_devsecops
**Unconditional truth:** A delivery pipeline is a chain of stages where each stage produces a scannable, signed artifact that only the next stage can consume, and the single discriminator between deployment strategies is how much traffic a new version sees before you can roll it back.

**Orchestration.** [CodePipeline](https://docs.aws.amazon.com/codepipeline/latest/userguide/welcome.html) models/automates Source → Build → Deploy stages; CodeBuild compiles and tests; [CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/welcome.html) deploys to EC2/Lambda/ECS; CodeCommit is the source repository.

**DevSecOps.** [Amazon Inspector](https://docs.aws.amazon.com/inspector/latest/user/what-is-inspector.html) continually scans EC2, ECR images, and Lambda; [ECR Enhanced scanning](https://docs.aws.amazon.com/AmazonECR/latest/userguide/image-scanning.html) integrates with Inspector for continuous OS *and* language-package vulnerabilities. Sign artifacts in the pipeline.

**Cross-account.** Role delegation: the pipeline's service role assumes a role in the target account (trust policy) scoped to the needed deploy/S3/KMS permissions; artifacts are encrypted with a customer-managed KMS key and promoted across stages/accounts.

**AI validation.** [Amazon Bedrock Evaluations](https://docs.aws.amazon.com/bedrock/latest/userguide/evaluation.html): automatic metrics, human review, or an LLM-as-judge that scores responses.

**Deploy strategies.** In-place rolling (min healthy hosts) · blue/green (replacement environment, reroute traffic, roll back by routing back) · canary/linear/all-at-once traffic shifts. CodeDeploy rolls back automatically or manually on error.

**Traps:** (1) ECR Basic scanning is OS-only and on-push; Enhanced/Inspector is continuous and covers language packages; (2) blue/green rollback reroutes traffic, in-place rollback redeploys the old version.

Source: [What is CodeDeploy?](https://docs.aws.amazon.com/codedeploy/latest/userguide/welcome.html)

---

### observability
**Unconditional truth:** Observability is three independent signals — metrics, logs, and traces — and the single discriminator that picks the tool is which signal answers your question: X-Ray for a request's path across services, CloudWatch for aggregate metrics/logs, and OpenTelemetry/ADOT for vendor-neutral instrumentation.

**Signals.** [CloudWatch](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html) for metrics, alarms, dashboards, logs; [X-Ray](https://docs.aws.amazon.com/xray/latest/devguide/aws-xray.html) for traces and the trace map; CloudWatch has native OTLP endpoints, so ADOT/OpenTelemetry sends one instrumentation format.

**Containers.** [Container Insights](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/ContainerInsights.html) aggregates metrics/logs for ECS, EKS, ROSA, and self-managed Kubernetes.

**Multi-account logs.** [Cross-account subscriptions](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CrossAccountSubscriptions.html) stream to Kinesis/Firehose; S3 lifecycle tiers to Glacier for cheap archival.

**Alerting.** Alarms act by SNS notification or a Systems Manager OpsItem/incident.

**AI/ML.** Model/data drift (SageMaker Model Monitor — now closed to new customers); agent response quality via CloudWatch Omni evaluators; inference latency as CloudWatch metrics.

**UX.** Synthetics (canaries, proactive) vs RUM (real user sessions).

**SLOs.** Application Signals auto-collects Latency/Availability → SLOs with error budgets and burn-rate alarms.

**Traps:** (1) Synthetics is proactive scripts, RUM is real user data — never swap; (2) X-Ray shows the request path, logs show the message — not the reverse.

Source: [What is Amazon CloudWatch?](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html)

---

### operational_automation
**Unconditional truth:** Resilient operations come from giving a system explicit safety limits plus automated responses, and the single discriminator between the four failure defenses is what each isolates: a circuit breaker isolates a failing dependency, a rate limit isolates a noisy caller, a bulkhead isolates a failure's blast radius, and backoff isolates retry storms.

**Capacity & response.** CloudWatch alarms → [EventBridge](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html) rules → [SSM Automation](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html) runbooks; [Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html) to monitor utilization and request increases before hitting limits.

**Resilience patterns.** Circuit breaker = fail fast (SDK retry quota returns errors when tokens exhaust); rate limit = client-side rate limiter/adaptive mode, API Gateway throttling; [bulkhead](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_fault_isolation_use_bulkhead.html) = cell-based isolation (REL10-BP03); retry = exponential backoff with full jitter.

**Scaling.** Target tracking (metric → target value; Auto Scaling manages the alarms) vs predictive (forecasts daily/weekly patterns, adds capacity in advance) vs scheduled.

**Failure recovery.** Auto Scaling health checks replace impaired instances; ECS task replacement; Lambda async retries (up to two) + DLQ.

**Runbooks.** SSM Automation: predefined/custom runbooks, EventBridge triggers, approvals, rate controls, multi-account/multi-Region.

**Traps:** (1) dynamic scaling is reactive — only predictive scaling adds capacity in advance; (2) retry without jitter causes the thundering herd.

Source: [AWS Systems Manager Automation](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html)

---

## Foundations — the five roots (unconditional truths)

Every task node above hangs from one or more of these five axioms. They are taught first, one reasoning step at a time, and each is checked before anything is built on it. They are the owner's own words from `STUDY_PATH.md` and are typed as unconditional truths in `dag.json` (`role: "root"`).

### root_effective_permission
**Unconditional truth:** The permission that actually applies to a request is the intersection of the organization service control policy, the identity policy, the permission boundary and the session policy. Service control policies only subtract; they never grant or perform an action.

- An explicit **Deny** at any layer wins outright.
- To prove a request is allowed, every layer must allow it; to prove it is denied, one layer refusing is enough.
- Collapses: `identity_security`, `encryption_kms`, `multiaccount_governance`.

Source: composed from the domain sections above; no single AWS page states the intersection.

### root_placement
**Unconditional truth:** Where a workload runs, and where its data lives, follows two facts — the physical or regulatory location the data must stay in, and who owns the hardware underneath. Latency, cost and service choice are negotiated around those two.

- Collapses: `network_arch`, `hybrid_integration`, `migration_strategies`, `disaster_recovery`, `network_cost`, `arch_cloud_design`.

Source: composed from the domain sections above; no single AWS page states it.

### root_cache_choice
**Unconditional truth:** When a cache is introduced, the deciding question is whether it speaks the API the client already uses (Redis, Memcached, a relational engine). Latency and cost are tuned only after the protocol matches.

- Collapses: `data_storage_db`, `storage_db_cost`.

Source: composed from the domain sections above; no single AWS page states it.

### root_governance_policy
**Unconditional truth:** A rule that must hold everywhere is written once, at the organization root, and inherited. Repeating it account by account does not scale and drifts the moment one account is missed.

- Collapses: `multiaccount_governance`, `cost_allocation`, `business_continuity`, `iac`, `pricing_models`, `compliance`, `observability`.

Source: composed from the domain sections above; no single AWS page states it.

### root_agent_identity
**Unconditional truth:** A workload acting on a user's behalf holds a delegated, scoped and revocable identity. Storing a long-lived secret to act as a human or a service is the failure mode, not the pattern.

- Collapses: `responsible_ai`, `ai_ml_integration`, `identity_security`.

Source: composed from the domain sections above; no single AWS page states it.
