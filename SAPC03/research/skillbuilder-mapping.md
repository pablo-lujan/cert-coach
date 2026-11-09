# Skill Builder plans → our DAG (captured 2026-11-05)

Source: the owner's signed-in Skill Builder session, captured to
`research/skillbuilder-plan.md` (48 KB). Four pages were read: the SAP-C03 exam prep
plan, the *Architecting on AWS* class page, and the two Solutions Architect learning
plans that include labs.

No personal data was captured (checked for emails and account names: none present).

---

## What the three artefacts actually are

| Artefact | Contents (from the capture) | What it is **for** |
|---|---|---|
| **SAP-C03 exam prep plan** | 16 trainings: Exam Prep Overview, Official Practice Question Set, then per domain 1–5 a **Review** + **Practice** (+ SimuLearn on some). Two SimuLearn items are SAP-C02 versions retiring 2026-11-17. | **Rehearsal, not teaching.** It assumes the material is already learned. |
| **Solutions Architect learning plan** (36 trainings) | Fundamentals of architecting; security + IAM intro; three-tier web; HA multi-tier; containers (ECS); compliant/secure/governed design; hybrid; serverless/EDA; data-driven (lake, federated queries). Labs: Config compliance, X-Ray + CloudWatch. Many SimuLearn. | **The Associate (SAA-C03) layer** — exactly the prerequisite knowledge missing here. |
| **Solutions Architect Advanced plan** (25 trainings) | Multi-account architecture; VPC via CloudFormation; observability & management; Service Catalog; advanced networking; Network Firewall; egress filtering; hybrid optimisation; operational resilience; backups; migration & modernisation; AI/ML integration; responsible AI. Labs: VPC logging/troubleshooting, HA configuration, DMS migration. | **The senior-design layer** — maps almost 1:1 onto our Phase 1 roots and the weak SAP-C03 nodes. |

**The conclusion that matters:** the SAP-C03 exam prep plan contains **no teaching
content** — only reviews, practice sets and simulations. Everything instructional sits in
the two *Solutions Architect* plans, which are Associate-level. That is precisely the gap
the prerequisites layer was built for, and it is now corroborated by AWS's own material.

---

## Module → node map

### Associate plan → prerequisite sections (our Phase 0)

| Skill Builder module | Our prereq section | Covers node |
|---|---|---|
| Fundamentals of Architecting on AWS | P0.1, P0.2 | arch_cloud_design |
| SimuLearn: Cloud First Steps / Networking Concepts | P0.1, P1.1 | network_arch |
| SimuLearn: Computing Solutions | P1.2 | arch_cloud_design |
| SimuLearn: Databases in Practice | P1.4 | data_storage_db |
| Fundamentals of Security + Core Security Concepts | P0.3, P2.3 | compliance, encryption_kms |
| Introduction to IAM | P1.5, P0.6 | identity_security |
| Designing a Three-Tier Web Architecture | P1.1, P1.2 | arch_cloud_design |
| Architecting Highly Available Multi-Tier Applications | P2.1 | disaster_recovery, business_continuity |
| Designing a Containerized Architecture (+ ECS module) | P1.2 | arch_cloud_design |
| SimuLearn: DNS / Content Delivery Networks | P1.1 | network_arch, network_cost |
| Designing a Compliant, Secure, and Governed Architecture | P2.3, R1 | multiaccount_governance, compliance |
| **Lab — Automate Infrastructure Compliance with AWS Config** | P2.5, R4 | **cost_allocation** (tag vs SCP), iac |
| Designing a Hybrid Architecture | P0.4, P2.4 | hybrid_integration |
| Designing a Serverless Architecture + EDA + SNS/SQS/Lambda module | P2.2 | arch_cloud_design, ai_ml_integration |
| **Lab — Monitoring Micro-Services with X-Ray and CloudWatch** | P2.5 | observability |
| Designing a Data-Driven Architecture (lake, federated queries) | P1.3, P1.4 | data_storage_db, storage_db_cost |

### Advanced plan → Phase 1/2 nodes

| Skill Builder module | Node(s) | Our equivalent |
|---|---|---|
| Designing a Multi-Account Architecture | multiaccount_governance, identity_security | **root R1**, theory §security |
| Creating a VPC with CloudFormation | network_arch, iac | theory §network_arch |
| SimuLearn: Automation with CloudFormation | iac | lab L8 |
| Implementing Observability and Management Controls | observability | theory §observability |
| Service Catalog products (VPC/S3/EC2/RDS) | multiaccount_governance, iac | *not covered by our bank* |
| Designing Advanced Network Architectures | network_arch | theory §network_arch |
| **Lab — VPC Logging and Troubleshooting** | network_arch, observability | Floci can't do this (no real VPC traffic) |
| VPC Peering vs Transit Gateway | network_arch | **root R2**, probe item passed |
| SimuLearn: Inter-Region Peering / Egress Traffic Filtering | network_arch, network_cost | theory only |
| AWS Network Firewall Fundamentals | network_arch, compliance | theory §network_arch |
| Securing Networks and Data | encryption_kms, compliance | theory §encryption_kms |
| Optimizing Hybrid Architectures + Connecting On-Premises | hybrid_integration | **your probe miss (Outposts)** |
| **Lab — Configuring High Availability** | disaster_recovery, business_continuity | theory §disaster_recovery |
| Operational Resilience + Automating Backups with AWS Backup | business_continuity | **your probe miss (backup policies)** |
| SimuLearn: Backing Up Data | business_continuity | lab L4 (S3 Object Lock) |
| Migration and Modernization | migration_strategies | theory §migration |
| **Lab — Migrate on-prem DBs with AWS DMS** | migration_strategies, data_storage_db | Floci supports DMS only at control-plane level |
| Migrating NFS with DataSync + Storage Gateway | migration_strategies, hybrid_integration | theory only |
| Integrating AI/ML Services into Architecture | ai_ml_integration | theory §ai_ml_integration |
| Designing Responsible AI Controls | responsible_ai | **your confident-wrong node** |

### SAP-C03 exam prep plan → final rehearsal

| Module | Use |
|---|---|
| Exam Prep Overview | orientation only |
| Official Practice Question Set | 20 official questions — the only authoritative item source in the plan; our bank is 111 |
| Domain 1–5 **Review** | pass over each domain's tasks; cross-check against `theory.md` sections |
| Domain 1–5 **Practice** | per-domain drills; mirrors `cert_ask mode=practice domain=<id>` |
| Domain *n* SimuLearn | conversational simulation; no local equivalent |

---

## What this changes

1. **Phase 0 now has an external spine.** Work `STUDY_PATH.md` Phase 0 *alongside* the
   Associate learning plan: our `prereqs/` sections are the reading, its SimuLearn and labs
   are the doing. The mapping table above tells you which module pairs with which section.
2. **Phase 1/2 pairs with the Advanced plan.** Multi-account → root R1, peering vs TGW →
   root R2, hybrid → your probe miss, responsible AI → your confident-wrong node.
3. **Three AWS labs cannot be reproduced on Floci** (VPC logging/troubleshooting, HA
   configuration with real traffic, DMS with a real source DB). If you get lab access, do
   those three; our Floci labs L1–L8 cover the rest.
4. **The exam prep plan is a checklist, not a course.** Use it in the last two weeks.

## Honest gaps on our side, exposed by the comparison

- **Service Catalog** (Advanced plan) has no node in our DAG and no items. Out of the
  SAP-C03 blueprint's task list, so this is a plan extra — skip it.
- **SimuLearn** is interactive role-play; nothing local replicates it, and it is not
  required to pass.
- **Official Practice Question Set (20 questions)** is the only AWS-authored item source;
  treat it as a calibration instrument, not a study bank.
- Our labs (Floci) are **untested** on this machine — Docker is stopped, no AWS CLI.

## Profile hygiene

The capture reused a dedicated browser profile at
`C:\Users\<you>\.cache\cert-coach-sb-profile`, which now holds Skill Builder session
tokens. Nothing was copied into the repo. Delete that directory when you no longer want
the session cached (`--fresh` on the capture script does the same).
