# SAP-C03 Design Patterns — Layer 1b (Associate-level reasoning)

This layer installs the Associate-level *patterns* the learner is expected to already
reason with before SAP-C03 Professional trade-offs. Every fact was checked against official
AWS documentation (docs.aws.amazon.com); nothing is from memory of a dump.

---

## P2.1 availability-patterns — Multi-AZ, multi-Region, HA vs fault tolerance vs DR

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

## P2.2 decoupling-integration — Loose coupling: queues, topics, event buses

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

## P2.3 security-controls — Encryption, KMS, certificates, network and detective vs preventive controls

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

## P2.4 migration-basics — The 7 Rs, discovery, and the right tool per asset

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

## P2.5 ops-and-cost-tooling — IaC, CI/CD, observability signals, and the cost-tooling map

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

## P2.6 governance-and-support - Governance and support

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

## P2.7 advanced-identity - Advanced identity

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
