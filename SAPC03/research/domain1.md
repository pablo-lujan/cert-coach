# SAP-C03 Domain 1 — Architecture Design and Implementation Built for the Cloud

Deep theory for Content Domain 1 (25% of the exam). Every fact below was verified against `docs.aws.amazon.com` on 2026-11-04; each section cites its official source. Companion questions: `domain1.questions.json`.

---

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
