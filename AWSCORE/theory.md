<!-- DEEP_PASS -->
# AWS foundation course — the knowledge the Professional exams assume

> **Internal course, not an AWS certification.** These 21 sections are the Practitioner + Associate body of knowledge that SAP-C03 (and every AWS Professional exam) assumes you already have. Every section cites an official AWS page; every question carries a verbatim quote.

- **Sources:** [SAA-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html) · [CLF-C02 exam guide](https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html)
- **Weights:** 33% cloud fundamentals · 33% core building blocks · 34% design patterns. These are ours, not AWS's — there is no blueprint for this material.
- **How to study it:** read a section, answer its three questions, then say its trap out loud. Do not move on until the trap is explainable.

---

## Cloud fundamentals (33%)

### p0_1
**Why SAP-C03 needs this:** arch_cloud_design, network_arch, hybrid_integration, disaster_recovery, business_continuity.
**The idea:** Cloud computing means renting someone else's data centers and paying only for what you use, instead of buying servers up front. AWS's physical footprint is layered for fault isolation. Regions are separate geographic areas. Inside each Region, multiple Availability Zones are isolated clusters of data centers, so a failure in one building does not take you down. Around the world, edge locations cache copies of content near viewers. Local Zones push compute and storage into a nearby metro for lower latency; Wavelength embeds compute inside 5G carrier networks for ultra-low latency to mobile devices; Outposts places AWS hardware in your own data center. Elasticity is the payoff: capacity tracks demand, so you trade a fixed upfront cost (CapEx) for a variable bill (OpEx).
**Key distinctions:**
- **Region** = a separate geographic area; resources are *not* automatically replicated across Regions — you choose where to deploy (latency, data-residency law).
- **Availability Zone** = an isolated location *within* a Region; spread copies across AZs to survive a single data-center or power failure.
- **Edge location** = a CloudFront cache point near viewers; it delivers content fast — it does not run your production servers.
- **Local Zone** = an extension of a Region into a nearby metro, for latency-sensitive apps (gaming, live media).
- **Wavelength** = compute at the edge of 5G carrier networks (ultra-low latency to mobile devices); **Outposts** = AWS hardware on *your* premises (local data processing, regulatory needs).
**Trap:** "A Region and an Availability Zone are the same thing at different sizes." They are different layers of fault isolation: an AZ failure is routine and survivable with a multi-AZ design; a Region is meant to be fully isolated, and going multi-Region is a much bigger disaster-recovery commitment.
Source: [Regions and Zones (Amazon EC2 User Guide)](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-regions-availability-zones.html)
Source: [What is Amazon CloudFront?](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html)

### p0_2
**Why SAP-C03 needs this:** arch_cloud_design, disaster_recovery, business_continuity, pricing_models, cost_allocation, operational_automation, observability.
**The idea:** The Well-Architected Framework is a lens for reviewing designs, not a list of "right answers." It names six pillars — operational excellence, security, reliability, performance efficiency, cost optimization, and sustainability — and a well-architected system balances all of them. Because almost every design choice helps one pillar while hurting another (adding redundancy improves reliability but raises cost), the framework is explicitly about understanding the pros and cons of each decision. That is why SAP-C03 questions read as trade-offs: they rarely ask for the objectively best service, but for the option that best satisfies the stated requirement while accepting a trade. The review itself is a constructive conversation, not an audit.
**Key distinctions:**
- **Operational excellence** = run, monitor, and improve operations; **Security** = protect data and systems.
- **Reliability** = recover from failure and meet demand; **Performance efficiency** = use resources well as demand and technology change.
- **Cost optimization** = avoid unnecessary spend; **Sustainability** = minimize environmental impact (the sixth, easily-forgotten pillar).
- **Trade-offs are explicit:** improving reliability usually costs money; improving performance can add complexity.
- The **AWS Well-Architected Tool** is the free service for measuring a workload against the pillars — distinct from Trusted Advisor, which gives operational cost/security/availability recommendations.
**Trap:** "There is a single 'best architecture,' and the pillars are a scorecard where more is always better." In reality the exam wants the option that best satisfies the stated trade-off — often "cheapest that still meets the requirement" or "simplest that meets the reliability bar."
Source: [AWS Well-Architected Framework — On architecture](https://docs.aws.amazon.com/wellarchitected/latest/framework/architecture.html)
Source: [The pillars of the framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/the-pillars-of-the-framework.html)

### p0_3
**Why SAP-C03 needs this:** compliance, identity_security, encryption_kms, multiaccount_governance.
**The idea:** Security and compliance are split between AWS and the customer. AWS is responsible for security **of** the cloud: the physical facilities, hardware, networking, and the host operating system and virtualization layer. You are responsible for security **in** the cloud: everything you put on top of that — the guest OS and its patches, your application code, your data, and the configuration of AWS-provided controls such as security groups. The dividing line moves with the service type: on EC2 you manage the guest OS and everything above it; on abstracted services like S3 and DynamoDB, AWS runs the infrastructure, OS, and platform, leaving you your data (encryption, classification) and IAM permissions. The compliance reports proving AWS's side come from AWS Artifact.
**Key distinctions:**
- **Security OF the cloud** = AWS's job (hardware, software, networking, and facilities that run the services).
- **Security IN the cloud** = your job (guest OS, applications, data, security-group configuration).
- **IaaS (EC2)** → you patch the guest OS; **abstracted/managed (S3, DynamoDB)** → AWS patches everything, you manage data + permissions.
- **AWS Artifact** = the download portal for ISO/PCI/SOC reports you hand to auditors.
**Trap:** "I outsourced security to AWS." Beginners assume using AWS means AWS secures everything. The model explicitly hands you the guest OS, your data, and your access controls — a misconfigured security group or an unpatched instance is *your* breach.
Source: [Shared Responsibility Model](https://aws.amazon.com/compliance/shared-responsibility-model/)
Source: [What is AWS Artifact?](https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html)

### p0_4
**Why SAP-C03 needs this:** arch_cloud_design, data_storage_db, network_arch, identity_security, storage_db_cost.
**The idea:** AWS has over 200 services, but they fall into a few families, and SAP-C03 mostly tests that you can pick the right family. Compute runs code: EC2 virtual servers, Lambda serverless functions, ECS/EKS containers. Storage holds bytes: S3 objects, EBS block volumes, EFS file systems. Databases store structured, queryable data: RDS/Aurora relational, DynamoDB NoSQL. Networking connects things: VPC isolated networks, Route 53 DNS, CloudFront CDN. Identity controls who: IAM. Integration moves messages: SQS, SNS, EventBridge, Step Functions. Management/governance observes and audits: CloudWatch, CloudTrail, Config. Security protects: KMS, WAF, Shield. "Serverless code" means Lambda; "object storage" means S3; "DNS" means Route 53; "audit trail" means CloudTrail.
**Key distinctions:**
- **Compute:** EC2 = virtual servers you manage; Lambda = run code, no servers; ECS/EKS = run containers.
- **Storage:** S3 = objects over HTTP; EBS = a disk attached to one instance; EFS = shared file system.
- **Database:** RDS/Aurora = managed relational (SQL); DynamoDB = NoSQL key-value.
- **Networking:** VPC = your isolated network; Route 53 = DNS; CloudFront = CDN cache.
- **Identity / integration / management / security:** IAM = permissions; SQS/SNS/EventBridge = messaging; CloudWatch/CloudTrail/Config = observe/audit/comply; KMS = encryption keys.
**Trap:** "S3, EBS, and EFS are interchangeable 'storage.'" They are different models (object vs block vs file) with different use cases, and many SAP-C03 answers hinge on that difference.
Source: [Overview of Amazon Web Services](https://docs.aws.amazon.com/whitepapers/latest/aws-overview/introduction.html)

### p0_5
**Why SAP-C03 needs this:** pricing_models, network_cost, cost_allocation, storage_db_cost.
**The idea:** AWS is pay-as-you-go: no upfront cost, and you pay for what you consume. The main lever is commitment. On-Demand pays by the second with no commitment. Reserved Instances commit to a specific instance configuration for 1 or 3 years. Savings Plans commit to a spend in USD per hour for 1 or 3 years but stay flexible across instance family, size, and Region. Spot Instances use spare capacity at a large discount but can be interrupted. Separately, data transfer is the classic surprise bill: data into AWS is free, while data out to the internet (egress) is billed, so a busy public application's egress dominates. Trusted Advisor inspects your account for cost, availability, and security recommendations. Support is tiered, with a free Basic plan included.
**Key distinctions:**
- **On-Demand** = no commitment; **Savings Plans** = $/hour commitment (flexible); **Reserved Instances** = specific instance-type commitment; **Spot** = no commitment, interruptible, cheapest.
- **Egress** (data OUT to the internet) is billed; **ingress** (data IN) is free.
- **Trusted Advisor** = recommendations to save money, improve availability/performance, and close security gaps.
- **Basic Support** is free and included with every account; paid tiers add faster response times, the full Trusted Advisor check set, and (at the top tier) a Technical Account Manager.
**Trap:** "Savings Plans and Reserved Instances are the same thing." Savings Plans commit dollars per hour; Reserved Instances commit a specific instance type and Region. Also: "a serverless app can't have a big network bill" — egress still applies.
Source: [Amazon EC2 billing and purchasing options](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-purchasing-options.html)
Source: [AWS Trusted Advisor](https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html)
Source: [AWS Global Network FAQs](https://aws.amazon.com/about-aws/global-infrastructure/global-network/faqs/)

### p0_6
**Why SAP-C03 needs this:** identity_security, multiaccount_governance, iac, encryption_kms, cicd_devsecops.
**The idea:** An AWS account is an isolation boundary: its permissions, costs, and resources are separate from every other account. Creating an account gives you one root user with complete access; use it only for the rare tasks that require it. For everything else you create IAM identities. An IAM user is a named person or service with long-term credentials; an IAM role is assumable and issues only temporary credentials, so there is nothing long-lived to leak. A policy is a JSON document that grants or denies actions on resources. The rule that matters: prefer roles over long-term access keys. When you run many accounts, AWS Organizations groups them, applies guardrail policies (SCPs), and produces one consolidated bill — the multi-account baseline that Professional designs assume.
**Key distinctions:**
- **Root user** = the account's initial identity with complete access; don't use it for daily work.
- **IAM user** = long-term identity (password/access keys); **IAM role** = assumable, temporary credentials only.
- **A policy** = a JSON statement of allowed or denied actions on resources.
- **Roles beat long-term keys:** temporary credentials expire, so a leaked credential self-heals.
- **AWS Organizations** = manage many accounts, apply SCPs, and consolidate billing under a management account.
**Trap:** "One big account with everything in it is simplest, so it's fine." Professional designs assume multiple accounts as blast-radius boundaries, governed by Organizations.
Source: [IAM roles](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html)
Source: [What is AWS Organizations?](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html)

### p0_7
**Why SAP-C03 needs this:** network_arch, hybrid_integration, network_cost.
**The idea:** When a user is far from your Region, AWS offers four ways to close the distance, each at a different layer. Route 53 answers the DNS question — which IP does this name resolve to — using a routing policy (simple, weighted, latency, failover, geolocation, geoproximity) and a hosted zone that holds your records. CloudFront caches copies of your content in edge locations so viewers download from a nearby cache instead of your origin. Global Accelerator is different: it hands you two static anycast IPs and carries TCP/UDP traffic over the AWS backbone to the nearest healthy regional endpoint. When the public edge is not enough, AWS moves the infrastructure closer: Local Zones place compute and storage in a metro near big population centers, Wavelength puts it inside 5G carrier networks, and Outposts installs AWS-operated racks in your own building.
**Key distinctions:**
- **Route 53** = DNS — it answers "which IP?" and routes names by policy; **CloudFront** = a CDN that caches content at the edge — it delivers bytes, it does not resolve your domain.
- **Global Accelerator** = two static anycast IPs + the AWS backbone to the nearest healthy endpoint (TCP/UDP, no caching); **CloudFront** = content cached at edge locations (HTTP, no static-IP guarantee).
- **Local Zones** = a Region extended into a nearby *metro*; **Wavelength** = compute inside *5G carrier* networks (mobile edge); **Outposts** = AWS racks in *your own building* (residency / on-premises processing).
- **Outposts** is AWS-managed hardware you host on premises, an extension of an Availability Zone; **Local Zones / Wavelength** are AWS-owned locations you do not host.
- Each is "closer to the user" in a different sense: DNS route (Route 53), cache (CloudFront), backbone route (Global Accelerator), metro compute (Local Zones), carrier compute (Wavelength), on-premises compute (Outposts).
**Trap:** "CloudFront, Global Accelerator, and Route 53 are interchangeable ways to speed up my app." They act at different layers — name resolution, content caching, and connection routing — and none of them puts compute on your premises the way Outposts does.
Source: [What is AWS Global Accelerator?](https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html)
Source: [What is AWS Local Zones?](https://docs.aws.amazon.com/local-zones/latest/ug/what-is-aws-local-zones.html)
Source: [What is AWS Wavelength?](https://docs.aws.amazon.com/wavelength/latest/developerguide/what-is-wavelength.html)
Source: [What is AWS Outposts?](https://docs.aws.amazon.com/outposts/latest/userguide/what-is-outposts.html)
Source: [Choosing a routing policy - Amazon Route 53](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html)

## Core building blocks (33%)

### p1_1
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

### p1_2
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

### p1_3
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

### p1_4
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

### p1_5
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

### p1_6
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

### p1_7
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

## Design patterns (34%)

### p2_1
**Why SAP-C03 needs this:** the `disaster_recovery`, `business_continuity`, and `arch_cloud_design` nodes all pivot on matching a failure's blast radius to the right recovery mechanism.

**The idea:** Availability is layered by how big a failure you must survive. High availability keeps a workload up through routine failures — a dead instance, a lost disk — by spreading copies across multiple Availability Zones in one Region; if one AZ fails, another keeps serving with no human step. Fault tolerance is the stronger promise of zero service interruption when a component fails, usually by running redundant components that absorb the loss invisibly. Disaster recovery is different in kind: it is the plan for a rare, large event (a whole Region, or a data-destroying incident) and is measured by RTO (how long you are down) and RPO (how much data you lose). Across Regions, DR strategies form a cost ladder — backup & restore (cheapest, slowest), pilot light (core services always on, app servers off), warm standby (scaled-down but serving), multi-site active/active (most expensive, near-zero recovery). Vertical scaling (one bigger instance) has a hard ceiling at the largest instance size, so real growth is horizontal — add more copies.

**Key distinctions:**
- **Availability** targets routine, smaller disruptions measured as an average over time (MTBF/MTTR); **disaster recovery** targets rare one-time events and is measured by RTO/RPO.
- **RTO** = acceptable downtime (time to recover); **RPO** = acceptable data loss (point you can restore to). They are independent targets.
- **Multi-AZ** survives the loss of one data center; a **Region-wide** disaster needs a multi-Region DR strategy (pilot light, warm standby, or multi-site).
- The four DR strategies trade cost against recovery: backup & restore → pilot light → warm standby → multi-site active/active, in order of decreasing RTO/RPO and increasing cost/complexity.
- **Pilot light** cannot serve traffic until you turn servers on and scale; **warm standby** is already running and serves at reduced capacity immediately.
- **Vertical scaling has a ceiling** (the largest instance size); horizontal scaling (more instances) is the only unbounded direction.

**Trap:** "High availability and disaster recovery are the same thing, so a multi-AZ setup also protects me from a Region outage." They answer different questions — multi-AZ absorbs small, frequent failures with no drama, while a Region outage is a DR event that multi-AZ alone cannot cover.

Source: [Disaster recovery options in the cloud](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)
Source: [Introduction — Disaster Recovery of Workloads on AWS](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/introduction.html)

---

### p2_2
**Why SAP-C03 needs this:** the `arch_cloud_design`, `ai_ml_integration`, and `operational_automation` nodes assume you can pick queue vs topic vs bus and design for duplicates and retries.

**The idea:** Decoupling means components talk through messages instead of direct calls, so a slow or failed consumer cannot take down its producer. Three primitives differ by fan-out and routing. **SQS is a queue**: one message goes to one consumer (with competing workers for scale), delivered at-least-once (standard) or exactly-once in order (FIFO). **SNS is a topic**: publish once and fan identical copies out to many subscribers (queues, Lambda, email, SMS). **EventBridge is an event bus**: route events from many sources to many targets using content rules, with transformation and replay. Because at-least-once delivery can duplicate, consumers must be **idempotent** — safe to run twice. A **dead-letter queue** catches messages that exhausted their retries so they are not silently lost; retries use **exponential backoff with jitter** so a thundering herd does not re-overload the service. For multi-step work, **orchestration** (a central Step Functions workflow calls each step) is easier to reason about than **choreography** (each service reacts to events on its own); a **saga** coordinates compensating steps when one step fails.

**Key distinctions:**
- **Queue (SQS)** = one message, one consumer, buffered work — use when work must be *processed once* by a worker pool.
- **Topic (SNS)** = publish once, fan out identical copies to many subscribers — use when *several* systems need the same event.
- **Event bus (EventBridge)** = route many sources to many targets *by content rules* — use for cross-service, cross-account routing with filtering/transformation.
- **Standard SQS** is at-least-once and may duplicate/reorder; **FIFO SQS** is exactly-once and ordered but throughput-limited.
- A **DLQ** holds poison messages after max receive attempts; it does not deduplicate or fix them.
- **Orchestration** centralizes control in one workflow; **choreography** distributes it across reacting services — orchestration is easier to debug.

**Trap:** "A queue and a topic are interchangeable — I'll use SQS to notify three different services." One SQS message is consumed by a single consumer; to deliver the same event to three services you publish to an SNS topic (or an EventBridge bus), not to one queue.

Source: [What is Amazon SNS?](https://docs.aws.amazon.com/sns/latest/dg/welcome.html)
Source: [Amazon SQS FIFO queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-fifo-queues.html)
Source: [What Is Amazon EventBridge?](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html)

---

### p2_3
**Why SAP-C03 needs this:** the `encryption_kms`, `identity_security`, `compliance`, and `network_arch` nodes all assume the preventive/detective split and the KMS key hierarchy.

**The idea:** Security controls split into two jobs. **Preventive** controls stop bad things before they happen: encryption at rest and in transit (KMS; TLS with ACM certificates), plus network filters — security groups (stateful, per-instance), NACLs (stateless, per-subnet), AWS WAF (layer-7 web rules), Shield (DDoS mitigation), and Network Firewall (VPC-level inspection). **Detective** controls find what already happened or is happening: CloudTrail records API calls, Config evaluates compliance, GuardDuty detects threats, Inspector scans for vulnerabilities. KMS exists because you cannot safely encrypt bulk data with one master key; instead **envelope encryption** encrypts data with a data key, then encrypts that data key under a KMS key that never leaves KMS unencrypted. KMS key types differ by control: **customer managed** keys are yours to rotate and audit (you pay a monthly fee), **AWS managed** keys auto-rotate yearly on a schedule you cannot change, and **AWS owned** keys are invisible and free. **ACM** issues and renews TLS certificates. **Least privilege** — grant only what a task needs — is the constraint tying it together.

**Key distinctions:**
- **Encryption at rest** protects stored data (KMS); **encryption in transit** protects data moving over a network (TLS, terminated with an ACM certificate).
- **Envelope encryption** = data key encrypts the data, a KMS key encrypts the data key; the KMS key never leaves KMS unencrypted.
- **Customer managed** key = you control rotation/policy/audit (and pay for it); **AWS managed** key = auto-rotated yearly, schedule not changeable; **AWS owned** key = invisible, free, not auditable.
- **Security group** is stateful and instance-level; **NACL** is stateless and subnet-level; **Network Firewall** is a stateful inspection appliance for the whole VPC.
- **WAF** filters layer-7 HTTP requests; **Shield** mitigates DDoS at layers 3/4/7 (Standard is free and automatic).
- **Preventive** = block before impact (SG, WAF, Shield, IAM deny); **detective** = find and report (GuardDuty, CloudTrail, Config, Inspector).

**Trap:** "GuardDuty protects me by blocking attacks, and CloudTrail prevents bad API calls." Both are detective: GuardDuty *detects and reports* suspicious activity for you to remediate, and CloudTrail *records* calls it cannot stop — prevention comes from the deny controls (IAM, SCPs, security groups, WAF), not from the things that watch.

Source: [AWS KMS keys](https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html)
Source: [What is Amazon GuardDuty?](https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html)
Source: [Detection — Security Pillar](https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/detection.html)

---

### p2_4
**Why SAP-C03 needs this:** the `migration_strategies`, `hybrid_integration`, and `data_storage_db` nodes assume you can classify a workload into one of the 7 Rs and name the matching tool.

**The idea:** Migration picks, per application, one of the **7 Rs**. **Rehost** ("lift and shift") moves servers as-is — fast, low risk. **Replatform** ("lift and reshape") makes a small change for cloud benefit, like moving a self-managed database to RDS. **Refactor** ("re-architect") rewrites for cloud-native services — highest cost and payoff. **Relocate** moves already-virtualized servers wholesale. **Repurchase** swaps to SaaS. **Retain** keeps it on-premises. **Retire** decommissions it. The work starts with **discovery** — inventory servers and map dependencies so you migrate whole applications, not stray machines. Tools are specialized: **MGN** (Application Migration Service) block-replicates whole servers for a low-downtime cutover, **DMS** (with schema conversion) migrates databases and keeps replicating ongoing changes, and **DataSync** moves files and objects fast. **Cutover** is planned by keeping source and target in sync with continuous replication, then switching traffic in a short window. "Lift and shift, then optimize" is legitimate: get into AWS quickly, then modernize where it pays — rehosting is a first step, not a dead end.

**Key distinctions:**
- **Rehost** = no change (self-managed on EC2); **replatform** = a small managed-service change (to RDS); **refactor** = re-architect for cloud-native (change the engine/app).
- **Repurchase** = buy SaaS instead; **retain** = leave it; **retire** = delete it; **relocate** = move VMs/containers wholesale without re-installing.
- **MGN** migrates *servers* (block-level replication); **DMS** migrates *databases* (including ongoing change replication); **DataSync** migrates *files/objects*.
- **Discovery and dependency mapping** decide what moves together, so a cutover does not strand a dependent system.
- **Replication** keeps source and target in sync so the final cutover window is minutes, not a full re-copy.

**Trap:** "Rehosting into AWS is the same as replatforming, since either way the app ends up running on AWS." Rehost keeps *you* managing the OS/database on EC2; replatform hands the engine to a managed service like RDS — the same app, less undifferentiated work, and the distinction is exactly what SAP-C03 questions probe.

Source: [About the migration strategies — AWS Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html)
Source: [What Is AWS Transform MGN?](https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html)
Source: [What is AWS Database Migration Service?](https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html)

---

### p2_5
**Why SAP-C03 needs this:** the `iac`, `cicd_devsecops`, `observability`, `cost_allocation`, `pricing_models`, and `operational_automation` nodes all start from these four tooling maps.

**The idea:** Three disciplines run a cloud estate at scale. **Infrastructure as code** defines resources in files so environments are reproducible. **Declarative** IaC (CloudFormation/CDK — you state the desired end state and AWS makes it so) beats **imperative** scripts (you write each step) because it converges to the declared state and can detect **drift**: changes made outside the template. **CI/CD** automates the path from code to production as a pipeline — build, test, deploy, then verify — so every change stays small and reversible. **Observability** rests on three signals: **metrics** are aggregate numbers over time (is latency rising?), **logs** are discrete event records (what did this request do?), and **traces** are the correlated path of one request across services (where exactly is the slowdown?) — each is blind to what the others see. For **cost**, the tooling forms a chain: **tags** label resources, **Cost Explorer** shows interactive trends and a forecast, **CUR** is the raw line-item data for Athena/SQL, **Budgets** alert at thresholds, and **Anomaly Detection** flags unusual spend with machine learning.

**Key distinctions:**
- **Declarative IaC** states the end state (and converges to it); **imperative** scripts state the steps. Drift = reality diverged from the declared state.
- **CI/CD** is a pipeline of build → test → deploy → verify; it is not just "deploy automatically."
- **Metrics** = aggregate numbers (trends, no per-request detail); **logs** = discrete events (detail, no correlation); **traces** = one request's path across services (correlation, no aggregate).
- **Tags → Cost Explorer → CUR → Budgets → Anomaly Detection**: from labels, to interactive trends + forecast, to raw line items, to threshold alerts, to ML anomaly alerts.
- **Cost Explorer** aggregates and forecasts; **CUR** is the full granular record (hourly, per-resource, per-tag) you query with Athena; **Budgets** act on thresholds.

**Trap:** "Cost Explorer is my source of truth for every line item, and a trace is just a fancy log." Cost Explorer is a *visualization/forecast* over aggregated data, while CUR holds the raw line items you can query; and a trace is not a log — it links one request's hops into a single view that neither logs (uncorrelated) nor metrics (aggregate) can provide.

Source: [What are AWS Cost and Usage Reports?](https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html)
Source: [Detect unmanaged configuration changes to stacks and resources with drift detection](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-stack-drift.html)
Source: [What is AWS X-Ray?](https://docs.aws.amazon.com/xray/latest/devguide/aws-xray.html)

---

### p2_6
**Why SAP-C03 needs this:** multiaccount_governance, compliance, operational_automation, cost_allocation.
**The idea:** Governance services keep the estate within guardrails, but each acts at a different level. Control Tower sets up and governs a multi-account landing zone, applying guardrails across accounts. Service Catalog curates an approved catalogue of products so users self-serve only what is allowed. Config records resource configurations over time and evaluates them against rules, flagging noncompliant resources. Trusted Advisor inspects the live environment and recommends savings, availability, and security fixes. Compute Optimizer analyzes utilization to recommend rightsizing and idle-resource cleanup. Health Dashboard reports AWS service and resource health events such as outages and maintenance. Fault Injection Service runs controlled chaos experiments to prove resiliency. Marketplace is the curated catalogue of third-party software. Support plans tier how fast AWS responds when something breaks.
**Key distinctions:**
- **Control Tower** = *guardrails* (preventive/detective controls) over a multi-account landing zone; **Service Catalog** = a *curated product catalogue* users self-serve from.
- **Config** = *detect* rule violations and keep history; **Trusted Advisor** = *recommend* (savings, availability, security); **Compute Optimizer** = *recommend rightsizing* from utilization.
- **Health Dashboard** = *AWS-side* events (outages, scheduled maintenance) for your account; **Config / Trusted Advisor** = *your-side* findings about your own resources.
- **Fault Injection Service** = run *chaos experiments* to observe how the system fails; **Config / Trusted Advisor** = observe and recommend passively.
- **Marketplace** = buy *third-party* software (billed on your AWS bill); **Service Catalog** = launch *your organization's own* approved products.
- **Support plans** tier response: Basic is free and included; Developer, Business, and Enterprise On-Ramp are being discontinued January 1, 2027 in favor of **Business Support+** (and Enterprise Support / Unified Operations).
**Trap:** "Config, Trusted Advisor, and Compute Optimizer all 'watch my account,' so they overlap." Config detects violations of rules *you define* and keeps history; Trusted Advisor gives *best-practice recommendations*; Compute Optimizer gives *rightsizing* recommendations from utilization — detection vs recommendation vs rightsizing.
Source: [What Is AWS Control Tower?](https://docs.aws.amazon.com/controltower/latest/userguide/what-is-control-tower.html)
Source: [What Is Service Catalog?](https://docs.aws.amazon.com/servicecatalog/latest/adminguide/introduction.html)
Source: [What Is AWS Config?](https://docs.aws.amazon.com/config/latest/developerguide/WhatIsConfig.html)
Source: [AWS Trusted Advisor](https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html)
Source: [What is AWS Health?](https://docs.aws.amazon.com/health/latest/ug/what-is-aws-health.html)
Source: [What is AWS Fault Injection Service?](https://docs.aws.amazon.com/fis/latest/userguide/what-is.html)
Source: [Getting started with AWS Support](https://docs.aws.amazon.com/awssupport/latest/user/getting-started.html)

---

### p2_7
**Why SAP-C03 needs this:** identity_security, multiaccount_governance, compliance.
**The idea:** Beyond IAM users and roles, AWS separates identity by whose users they are. IAM Identity Center is workforce SSO: one place to connect your corporate directory and manage access to many AWS accounts and applications — formerly AWS Single Sign-On. Directory Service gives workloads a Microsoft Active Directory: AWS Managed Microsoft AD is a real AD run by AWS in the cloud, AD Connector is a proxy to your existing on-premises AD, and Simple AD is a small Samba-based standalone directory. Cognito handles app end-users: the user pool authenticates (who is this user?), the identity pool authorizes (which AWS resources, via temporary credentials) — and the two are independent. Verified Permissions adds fine-grained, app-level authorization decisions with the Cedar policy language. RAM shares resources across accounts without duplicating them.
**Key distinctions:**
- **IAM Identity Center** = *workforce* SSO into AWS accounts and apps; **Cognito** = *application end-user* sign-in and AWS-credential brokering — different people.
- **AWS Managed Microsoft AD** = a real Microsoft AD *managed by AWS*; **AD Connector** = a *proxy* that forwards sign-ins to your on-premises AD (no directory copy in AWS); **Simple AD** = a small Samba-based standalone directory.
- **Cognito user pool** = authentication (JWTs, "who is this user?"); **identity pool** = authorization (temporary AWS credentials, "what may they reach?"); used together or separately.
- **Verified Permissions** = authorization *decisions for your own app* (Cedar, "is this principal allowed this action on this resource?"); it does not authenticate — that is another service's job.
- **RAM** = share a resource *you own* across accounts/OUs without copying it; a resource-based policy also shares, but RAM adds OU-wide sharing and console visibility.
**Trap:** "A user pool and an identity pool are two halves of one thing, and Verified Permissions is just IAM again." Cognito's two pools answer different questions and are independent; Verified Permissions makes app-level authorization decisions with Cedar, not the AWS-account permission model IAM gives you.
Source: [What is IAM Identity Center?](https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html)
Source: [What is AWS Directory Service?](https://docs.aws.amazon.com/directoryservice/latest/admin-guide/what_is.html)
Source: [What is Amazon Cognito?](https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html)
Source: [What is Amazon Verified Permissions?](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/what-is-avp.html)
Source: [What is AWS Resource Access Manager?](https://docs.aws.amazon.com/ram/latest/userguide/what-is.html)
