# SAPC03 — the gap map

**What this file is:** the context a new session needs to run SAP-C03 probes without the
learner feeling lost. Two lists: the services your foundation never introduced, and the
decision rules the self-assessment asserts. Print this in full when the learner asks for it;
do not make him open a browser to read it.

**Provenance / `origen`:** `ai` for this compilation and its one-line descriptions.
The two lists themselves are `external` — they are taken verbatim from the learner's Udemy
*AWS Certified Solutions Architect – Professional* self-assessment, recorded in
`CONTEXT.md` §5d. They are a **signal, not a key**: where a rule here is factually wrong
against official AWS docs, the doc wins and the conflict gets a numbered `CHANGELOG.md` entry.

Last written: 2026-11-23.

---

## A. Services the self-assessment named that AWSCORE never introduces

The sheet listed 19 items outside the foundation. One of them — **ExpressRoute — is Microsoft
Azure**, not AWS, so there are **18 real AWS services** here.

| # | Service | One line | Met? |
|---|---|---|---|
| 1 | **Aurora Global Database** | Cross-Region read replicas of Aurora, ~1s replication lag | ✅ probe 23 |
| 2 | **Aurora Multi-Master** | **Retired feature, not a selectable service.** Multiple Aurora MySQL nodes accepting writes in one cluster; AWS's own What's New note on the 2019 GA announcement reads *"9/8/23: Multi-Master is no longer available as of Feb 28, 2023"* — it only ever ran on Aurora MySQL 5.6, which reached end of life the same day. Modern equivalents: **Aurora DSQL** (active-active, multi-Region) or **Aurora Global Database with write forwarding**. Concept only — never probe again | ⛔ retired 2026-11-24 |
| 3 | **Aurora Serverless** | Aurora capacity that scales automatically with demand (billed per capacity unit) | ✅ probe 27 |
| 4 | **Neptune** | Managed **graph** database (nodes/edges, not tables) | ✅ probe 17 |
| 5 | **S3 Access Points** | Named network endpoints + their own policies for shared S3 | ✅ probe 19 |
| 6 | **VPC Flow Logs** | IP traffic records for a VPC, subnet or ENI | ✅ probe 22 |
| 7 | **Fault Injection Service** | Chaos engineering — inject faults on purpose to prove resilience | ✅ probe 10 |
| 8 | **Firewall Manager** | Central WAF / Shield / security-group policy across org accounts | ↻ probe 25 (re-probe) |
| 9 | **Security Hub** | Aggregates security findings and runs security standards checks | ✅ probe 13 |
| 10 | **AWS Budgets** | Cost and usage **budgets** that raise alerts at thresholds | ✅ probe 30 |
| 11 | **Migration Hub** | One place to track migrations across the migration tools | ✅ probe 28 |
| 12 | **AppFlow** | Managed data sync between AWS and SaaS apps (Salesforce, etc.) | ✅ probe 18 |
| 13 | **Patch Manager** (SSM) | Automated OS patching across instances on a schedule | ✅ probe 31 |
| 14 | **Nitro System** | EC2's underlying virtualization / hardware platform | ✅ probe 34 (taught — it is the substrate under Dedicated Hosts/.metal, not a selectable service) |
| 15 | **AppSync** | Managed **GraphQL** API layer | ✅ probe 26 |
| 16 | **Cloud Map** | Service discovery for your own services | ↻ probe 29 (re-probe — answered by elimination, service unknown) |
| 17 | **Lake Formation** | Fine-grained permissions + governance over an S3 data lake | ✅ probe 24 |
| 18 | **capacity providers** | ECS grouping of capacity — enables **Fargate Spot + On-Demand** mix | ✅ probe 32 |

*(ExpressRoute — #19 on the sheet — is Azure private-connect. A distractor, not AWS.)*

## B. The 30 decision rules the self-assessment asserts

Each is a candidate SAPC03 probe. A wrong answer on one the sheet already tested is a **real**
gap and takes the full teach-back; the rest are normal coverage.

| # | Prompt | Correct move |
|---|---|---|
| 1 | Federate a 3rd-party IdP without duplicating IAM users | **IAM Identity Center + SAML** (not Cognito User Pools) |
| 2 | Historical audit **and** real-time reaction | CloudTrail = history; **EventBridge** = real time |
| 3 | Global low-latency real-time app | pick low-latency Regions + multi-AZ |
| 4 | Cost for unpredictable traffic | **Fargate Spot + On-Demand** via capacity providers |
| 5 | Fastest network troubleshooting | **VPC Flow Logs + CloudWatch Logs Insights** |
| 6 | Isolate business units, limit blast radius | **Organizations, OU per BU, SCPs at the OU** |
| 7 | Encrypt at rest **and** in transit | **SSE-KMS** on S3 + **ACM** certs on EC2 |
| 8 | Variable demand, low cost | **Lambda + Aurora Serverless** |
| 9 | PCI / regulatory | **KMS + RDS encryption** (rest) + **ACM + ALB** (transit) |
| 10 | Right-size EC2 spend | **Cost Explorer + Compute Optimizer + Trusted Advisor** |
| 11 | Prove the app survives failure | **Fault Injection Service** |
| 12 | Application-layer threat | **WAF custom ACLs** (Shield Advanced = DDoS only) |
| 13 | Startup, minimal downtime, cheap | **S3 + Lambda + RDS Multi-AZ** |
| 14 | Global HA/DR | **Multi-AZ EC2 + Aurora Global DB + S3 CRR** |
| 15 | Cheapest private connectivity | **PrivateLink / VPC endpoint** (TGW costs more) |
| 16 | Resilient AI/ML store | **SageMaker + Multi-AZ Neptune** |
| 17 | Cost-effective DR | **Pilot Light** |
| 18 | Patch within a window | **SSM Patch Manager + EventBridge** |
| 19 | CUR analysis pipeline | **CUR → S3 → Athena → QuickSight** |
| 20 | Central secure logging | **CloudWatch Logs + KMS + cross-account subscription filters** |
| 21 | Cost visibility with tags | **CUR + cost allocation tags → S3 → Athena** |
| 22 | Auto-remediate a vulnerability | **Security Hub → EventBridge → Lambda** |
| 23 | Find unused resources | **Trusted Advisor + Config** |
| 24 | Multinational config governance | **SSM + Organizations SCPs** |
| 25 | Database migration, minimal downtime | **DMS with continuous replication** |
| 26 | Central migration governance | **Migration Hub + Organizations + SCPs** |
| 27 | Sync AWS ↔ SaaS | **AppFlow** |
| 28 | Scale relational e-commerce | **Aurora multi-Region** (Redshift is OLAP, not OLTP) |
| 29 | Physical isolation, sensitive data | **EC2 Dedicated Hosts + Nitro** |
| 30 | Variable DB cost, startup | **Aurora Serverless** (not Neptune) |

## The mental model

AWSCORE teaches **what each service is**. SAP-C03 tests **which one to pick, and how to
combine them**, under constraints — cost, latency, compliance, blast radius. The probes are
decisions, not definitions, which is why they read differently from the foundation course.
