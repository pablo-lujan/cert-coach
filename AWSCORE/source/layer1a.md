# SAA-C03 Core Building Blocks — Layer 1a (Foundations)

This layer installs the Associate-level primitives the learner is missing before any
SAP-C03 Professional trade-offs can be reasoned about. Every fact below was checked
against official AWS documentation (docs.aws.amazon.com); nothing is from memory of a
dump.

---

## P1.1 vpc-anatomy — VPC, subnets, routing, gateways and endpoints

**Why SAP-C03 needs this:** the `network_arch`, `hybrid_integration`, and `network_cost` nodes all assume you can already read a VPC.

**The idea:** A VPC is a private, isolated IP network you define as a CIDR block (between /16 and /28). You slice it into subnets, and each subnet lives in exactly one Availability Zone. A route table decides where each subnet's traffic goes next. A subnet is **public** only if its route table sends `0.0.0.0/0` to an **internet gateway (IGW)** and the instances have public IPs. A subnet is **private** if it has no IGW route; to reach the internet *outbound-only*, it routes through a **NAT gateway** living in a public subnet — NAT hides the source address and refuses unsolicited inbound connections. Two layers filter traffic: **security groups** (stateful, attached to instances, allow-only, return traffic flows back automatically) and **network ACLs** (stateless, attached to subnets, allow+deny, you must open both directions). For private, internet-free access to AWS services you add **VPC endpoints** — gateway endpoints (S3, DynamoDB) or interface endpoints (PrivateLink) for everything else. VPC-to-VPC uses peering or a Transit Gateway; VPC-to-on-premises uses VPN or Direct Connect.

**Key distinctions:**
- Public subnet = has a route to an IGW; private subnet = no IGW route, outbound-only through a NAT gateway.
- Security group is **stateful** (return traffic auto-allowed) and allow-only; NACL is **stateless** (open both directions) and can deny.
- A NAT gateway sits in a *public* subnet and lets private instances initiate outbound connections but never receive unsolicited inbound ones.
- Gateway endpoints (route-table based) cover **only S3 and DynamoDB**; interface endpoints (PrivateLink, ENI-based) cover every other service.
- VPC peering links two VPCs point-to-point (non-transitive); a Transit Gateway is a hub that fans out to many VPCs/VPNs.
- Site-to-Site VPN runs encrypted over the public internet; Direct Connect is a dedicated private line (consistent throughput, no internet).

**Trap:** "Private subnets can't reach the internet at all." They can't *be reached*, but they *can* reach out through a NAT gateway — and "making a subnet public" also requires a public IP and an IGW route, not just a name change.

Source: [What is Amazon VPC?](https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html)

---

## P1.2 compute-selection — EC2, load balancers, Lambda, containers, serverless

**Why SAP-C03 needs this:** the `arch_cloud_design`, `pricing_models`, and `business_continuity` nodes are built on choosing the right compute and paying for it correctly.

**The idea:** EC2 rents you a slice of a physical host; the **instance type** sets the CPU:memory:storage:network ratio, grouped into families — general purpose (M), compute (C), memory (R), storage (I/D), accelerated (P/G), HPC. You pay by the second, with purchase options: **On-Demand** (full price, no commitment), **Reserved** (commit for a term to get a discount), and **Spot** (steep discount, reclaimable on short notice — fine for interruptible work). An **AMI** is the bootable template; an **instance** is a running copy. For horizontal scaling you wrap instances in an **Auto Scaling group**, which keeps a desired count and replaces failures. In front of it, a **load balancer** spreads traffic: **ALB** (layer 7, host/path-based routing, HTTP/HTTPS) versus **NLB** (layer 4, extreme throughput, static IP, TCP/UDP/TLS). **Lambda** is the serverless fork: run code on events, no servers to manage, pay per invocation. For containers, **ECS** (AWS-native), **EKS** (Kubernetes), and **Fargate** (serverless containers, no host management). Decision rule: event-driven, spiky, or zero-ops → serverless; long-running, fixed-hardware, or OS-level control → EC2/containers.

**Key distinctions:**
- Pick a family by the *bottleneck*: memory (R), CPU (C), storage IOPS (I), balanced (M), GPU (P/G).
- On-Demand = flexible/full price; Reserved = committed discount; Spot = biggest discount but interruptible.
- AMI is the template; instance is the running server.
- ALB routes on HTTP content (layer 7); NLB routes on TCP/UDP (layer 4) for low latency, static IPs, and millions of requests/sec.
- Auto Scaling *maintains count and replaces failures*; it does not load-balance on its own.
- Lambda and Fargate = serverless (no host ops); EC2 and EKS-on-EC2 = you manage hosts.

**Trap:** "Serverless means there are no servers, so Lambda/Fargate is always the right default." It only means *no servers you manage* — a long-running, steady-load process with specific hardware or OS needs is often better (and cheaper) on EC2.

Source: [Amazon EC2 instance types](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-types.html)

---

## P1.3 storage-selection — S3, EBS, EFS/FSx, instance store

**Why SAP-C03 needs this:** the `data_storage_db`, `storage_db_cost`, and `disaster_recovery` nodes depend on the object/block/file split.

**The idea:** There are three storage models. **Object storage (S3):** flat buckets of objects (key + data + metadata), redundant across multiple Availability Zones, reached over an HTTPS API, no filesystem, no single-instance attach. You pick a **storage class** by access frequency (Standard → Infrequent Access → Glacier archives) and automate moves with **lifecycle** rules; versioning and replication protect against loss. **Block storage (EBS):** a raw disk volume you attach to *one* instance in *one* AZ and mount as a filesystem; the **volume type** sets the performance axis — gp3/gp2 (general SSD), io2 (max IOPS/low latency), st1 (max throughput/streaming), sc1 (cheap/cold). Snapshots back it up to S3. **File storage (EFS/FSx):** a shared filesystem many instances mount over the network — EFS for Linux (NFS), FSx for Windows (SMB) or Lustre. **Instance store** is ephemeral local NVMe, gone when the instance stops. Decision rule: many consumers over HTTPS → S3; one instance's raw disk → EBS; many instances sharing the same files → EFS/FSx.

**Key distinctions:**
- Object (S3) = HTTPS API, no filesystem; block (EBS) = one instance/one AZ raw disk; file (EFS/FSx) = shared, mounted, POSIX.
- EBS volume type picks the axis: gp3 (balanced), io2 (max IOPS), st1 (max throughput), sc1 (cheap/cold).
- EBS is AZ-scoped and single-attach; EFS spans AZs and many instances.
- S3 lifecycle rules transition objects between classes automatically as they age.
- EFS = Linux NFS; FSx for Windows = SMB + Active Directory (Windows lift-and-shift).
- Instance store is ephemeral (lost on stop/terminate); EBS is persistent.

**Trap:** "EBS, EFS and S3 are all just 'storage' — pick the cheapest." The access model (block vs file vs object) decides what is even *possible*: you cannot attach one EBS volume to many AZs, and S3 is not a filesystem you mount like a disk.

Source: [What is Amazon Elastic File System?](https://docs.aws.amazon.com/efs/latest/ug/whatisefs.html)

---

## P1.4 database-selection — RDS/Aurora, DynamoDB, ElastiCache, Redshift

**Why SAP-C03 needs this:** the `data_storage_db`, `disaster_recovery`, `business_continuity`, and `storage_db_cost` nodes start from this taxonomy.

**The idea:** Pick the engine by the data's shape and access pattern. **Relational (RDS/Aurora):** rows, tables, SQL joins, transactions (OLTP). **Aurora** is AWS's purpose-built, faster engine with storage replicated across AZs. Two RDS features get confused: **Multi-AZ** = a *synchronous* standby in another AZ for *automatic failover* (high availability) — the standby does **not** serve reads; a **read replica** = an *asynchronous*, read-only copy for *scaling read traffic* (and manual promotion for DR). **Key-value (DynamoDB):** an item is addressed by a **partition key** (hashed to choose its physical partition) plus an optional sort key; query by alternate keys using a **GSI** (any partition key) or an **LSI** (same key, different sort); choose provisioned vs on-demand capacity; **DAX** is an in-memory cache, **Streams** capture changes for triggers. **Cache (ElastiCache):** in-memory Valkey/Redis/Memcached in front of a database. **Warehouse (Redshift):** petabyte-scale columnar SQL for analytics. Decision rule: transactions + joins → relational; simple lookups at massive scale → DynamoDB; analytics over huge data → Redshift; hot data in front of a DB → ElastiCache.

**Key distinctions:**
- Multi-AZ = HA/failover (synchronous standby, no reads); read replica = read scaling (asynchronous, no auto-failover).
- Aurora replicates storage across AZs and scales faster; both Aurora and RDS are managed relational engines.
- DynamoDB: the partition key is hashed to a partition; a GSI may change the partition key, an LSI keeps it and changes only the sort key.
- ElastiCache is an in-memory cache (not a durable store of record); Redshift is a columnar warehouse (analytics, not OLTP).
- Provisioned capacity = fixed throughput; on-demand = pay-per-request, auto-scaling.

**Trap:** "A read replica gives me high availability, and Multi-AZ gives me read scaling." Exactly backwards — Multi-AZ is failover without reads, the read replica is reads without automatic failover.

Source: [Configuring and managing a Multi-AZ deployment for Amazon RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html)

---

## P1.5 identity-access — IAM identities, policies, STS, Identity Center, Cognito

**Why SAP-C03 needs this:** the `identity_security`, `multiaccount_governance`, `encryption_kms`, and `compliance` nodes presume the role/user and identity/resource split.

**The idea:** Everything in AWS is denied unless a policy allows it. There are **identities** and **policies**. Identities: **users** (one person, long-term password/keys), **groups** (bundle users), **roles** (assumable by anyone who needs them — services, other accounts, apps — carrying *temporary* credentials and no long-term keys). Policies have two flavors: **identity-based** (attached to a user/group/role; they grant *that identity* permissions) and **resource-based** (attached to a resource like an S3 bucket; they grant a named *Principal* — possibly in another account — permission on that resource). **STS** issues short-lived credentials when you assume a role or federate. Rule: use a **role** whenever the actor is not a single named human (EC2 instances, Lambda, cross-account access), because roles hold no long-term secrets. Cross-account pattern: account A creates a role with a permissions policy *and* a trust policy naming account B; account B's principal assumes it. **IAM Identity Center** federates your *workforce* (SSO into many accounts); **Cognito** handles *app end-users*: the user pool authenticates (who), the identity pool authorizes (what AWS resources, via temporary credentials).

**Key distinctions:**
- User = long-term credentials for one person; role = temporary credentials, assumable by services/accounts/federated identities.
- Identity-based policy grants to the identity it is attached to; resource-based policy grants to a named Principal (which may be in another account).
- STS = temporary credentials (minutes to hours) — the mechanism behind roles and federation.
- Cross-account role = trust policy (who may assume) + permissions policy (what they get) — two halves.
- Identity Center = workforce SSO across AWS accounts; Cognito = app end-user sign-in and AWS-credential brokering.
- Cognito user pool = authentication (sign-up/sign-in, JWTs); identity pool = authorization (exchange a token for temporary AWS credentials).

**Trap:** "A role is just a user with extra permissions, so I'll make an IAM user for my server and paste in access keys." Roles exist precisely to eliminate long-term embedded keys — anything that is not a single named human should assume a role.

Source: [IAM roles](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html)

---

## P1.6 analytics-and-ml - Analytics and machine learning

**Why SAP-C03 needs this:** data_storage_db, ai_ml_integration, responsible_ai, storage_db_cost.
**The idea:** Analytics services differ by what they do with data and whether you manage a cluster. Athena queries files already in S3 with standard SQL — serverless and pay-per-query, with no load step. Redshift is a petabyte-scale warehouse: you load data in and run fast analytical SQL across it. EMR is a managed cluster for Hadoop and Spark — you get the open-source engines and tune the cluster yourself. Glue is serverless ETL: it discovers, prepares, and moves data and holds a central data catalog, so you run jobs instead of clusters. QuickSight — now Amazon Quick, with BI as Amazon Quick Sight — turns data into dashboards and visualizations. On the ML side, SageMaker AI builds, trains, and deploys your own models; Bedrock gives you ready foundation models from multiple providers to build generative-AI apps without training your own.
**Key distinctions:**
- **Athena** = serverless SQL *directly over S3* (no load step); **Redshift** = a warehouse you *load* data into for fast analytical SQL at scale.
- **EMR** = a *cluster* of Hadoop/Spark you provision and manage; **Glue** = *serverless* ETL plus a data catalog (you run jobs, not a cluster).
- **Glue** prepares and moves data; **Athena** queries it in place; **Redshift** warehouses it; **Amazon Quick Sight** (in Amazon Quick) visualizes it — four stages, not four synonyms.
- **SageMaker AI** = *build, train, deploy your own* model; **Bedrock** = *consume* high-performing foundation models from multiple providers.
- **QuickSight was renamed:** it continues as **Amazon Quick Sight**, a feature of **Amazon Quick**; existing QuickSight APIs, SDKs, and integrations keep working.
**Trap:** "Athena and Redshift are both 'SQL over data,' so either works." Athena reads data where it sits in S3 with no warehouse; Redshift loads data into a dedicated, columnar warehouse for heavier, repeated analytics — picking the wrong one means warehousing data you only query occasionally, or running ad-hoc S3 queries when you needed a warehouse.
Source: [What is Amazon Athena?](https://docs.aws.amazon.com/athena/latest/ug/what-is.html)
Source: [What is AWS Glue?](https://docs.aws.amazon.com/glue/latest/dg/what-is-glue.html)
Source: [What is Amazon Quick?](https://docs.aws.amazon.com/quick/latest/userguide/what-is.html)
Source: [What is Amazon SageMaker AI?](https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html)
Source: [Overview - Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html)

---

## P1.7 migration-tooling - Migration tooling

**Why SAP-C03 needs this:** migration_strategies, hybrid_integration, data_storage_db.
**The idea:** Migration tools divide by what they move and how. Storage Gateway is a hybrid appliance that keeps on-premises apps talking to AWS storage over file, volume, or tape protocols, caching hot data locally. DataSync moves files and objects over the network, quickly and automatically. The Snow Family (Snowball Edge) moves petabytes physically by shipping a device — but this line is being wound down: Snowcone was discontinued in 2024 and Snowball Edge is no longer available to new customers; AWS now points them to DataSync for online transfers and Data Transfer Terminal for physical ones. For databases, DMS migrates the data and keeps replicating ongoing changes, while SCT converts the schema between engines. AWS Transform MGN block-replicates whole servers for a minutes-long cutover. Migration Evaluator is the assessment step: it builds a data-driven business case before any of the above runs.
**Key distinctions:**
- **Snow Family** = *physical/offline* transfer (ship a device); **DataSync** = *online* transfer over the network — same goal, opposite transport.
- **Storage Gateway** = a *staying* hybrid connection (files/volumes/tapes presented on premises, hot data cached); **DataSync** = a *moving* transfer job.
- **DMS** migrates database *data* (with ongoing replication); **SCT** converts the *schema* between engines — a heterogeneous move uses both.
- **Transform MGN** migrates *servers* (block-level replication); **DMS/SCT** migrate *databases*; **DataSync/Snow** move *files/objects* — pick by asset type.
- **Migration Evaluator** assesses and builds a business case *before* migrating; it moves nothing.
**Trap:** "Storage Gateway and DataSync both 'move data to AWS,' so either works." Storage Gateway keeps an on-premises app continuously connected to AWS storage (protocol access, local cache); DataSync performs a migration/transfer. The Snow devices are the third path — physical, for when the network is too slow.
Source: [AWS Storage Gateway Documentation](https://docs.aws.amazon.com/storagegateway/)
Source: [What is AWS DataSync?](https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html)
Source: [What is Snowball Edge?](https://docs.aws.amazon.com/snowball/latest/developer-guide/whatisedge.html)
Source: [What Is AWS Transform MGN?](https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html)
Source: [What is the AWS Schema Conversion Tool?](https://docs.aws.amazon.com/SchemaConversionTool/latest/userguide/CHAP_Welcome.html)
