# Udemy course → SAP-C03 node map, and where the course is silent

**Course:** Ultimate AWS Certified Solutions Architect Professional 2026 — 220 items, 984 min of video, 197 per-lecture AI summaries.
**Captured:** 2026-11-16T19:20:01. Source: https://www.udemy.com/course/aws-solutions-architect-professional/ (public landing page HTML fetched 2026-11-16T17:19Z; Udemy Business mirror is nter.udemy.com, same slug)
**Written for:** SAP-C02 — see `exam_version_written_for` in `udemy/curriculum.json`.

**Status of this map: inference from lecture titles and Udemy's own AI summaries**, not from transcripts.
It becomes measured when `udemy_capture.mjs` lands transcripts. Every assignment is a numbered lecture so it can be checked.

## Coverage by blueprint domain

| Domain | Weight | Nodes | Lectures | Minutes | Verdict |
|---|---:|---:|---:|---:|---|
| Architecture Design and Implementation Built for the Cloud | 25% | 5 | 95 | 521 | dense |
| Security, Compliance, and Governance | 25% | 5 | 39 | 202 | dense |
| Cost-Optimized Architecture Design | 15% | 4 | 11 | 32 | **hollow** |
| Resilience, Migration, and Business Continuity | 15% | 3 | 12 | 64 | thin |
| Operational Excellence and Automation | 20% | 4 | 14 | 75 | thin |

## Coverage by node

One owner per lecture, except lecture 155 (Disaster Recovery), counted for both `disaster_recovery` and `business_continuity`.
Thresholds: **none** = no lecture · hollow <10 min · thin <25 min.

| Node | Domain | Lectures | Minutes | Course status |
|---|---|---:|---:|---|
| `arch_cloud_design` | arch_cloud | 46, 47, 48, 49, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 62, 67, 86, 87, 88, 89, 90, 91, 99, 100, 101, 102, 103, 104, 189 | 196 | covered |
| `ai_ml_integration` | arch_cloud | 174, 182, 175, 176, 177, 178, 179, 180, 181, 183, 184, 185, 186 | 30 | covered |
| `hybrid_integration` | arch_cloud | 55, 68, 69, 70 | 13 | thin (<25 min) |
| `network_arch` | arch_cloud | 63, 64, 65, 66, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172 | 109 | covered |
| `data_storage_db` | arch_cloud | 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 93, 94, 95, 96, 97, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120 | 173 | covered |
| `identity_security` | security_gov | 6, 7, 8, 9, 10, 16, 18, 19, 20, 22, 23, 24, 29, 30, 31, 32, 41, 42 | 104 | covered |
| `encryption_kms` | security_gov | 21, 25, 26, 27, 28 | 28 | covered |
| `multiaccount_governance` | security_gov | 11, 12, 13, 14, 15 | 33 | covered |
| `compliance` | security_gov | 33, 34, 35, 36, 37, 38, 39, 40, 43, 44, 195 | 37 | covered |
| `responsible_ai` | security_gov | — | 0 | **none** |
| `pricing_models` | cost_optimized | 139, 140, 141, 144, 145, 146 | 17 | thin (<25 min) |
| `network_cost` | cost_optimized | — | 0 | **none** |
| `cost_allocation` | cost_optimized | 137, 138 | 2 | hollow (<10 min) |
| `storage_db_cost` | cost_optimized | 84, 142, 143 | 13 | thin (<25 min) |
| `migration_strategies` | resilience_migration | 148, 149, 150, 151, 152, 153, 157, 158 | 36 | covered |
| `disaster_recovery` | resilience_migration | 155, 156, 159 | 17 | thin (<25 min) |
| `business_continuity` | resilience_migration | 155 | 12 | thin (<25 min) |
| `iac` | ops_automation | 130, 131, 132, 133 | 16 | thin (<25 min) |
| `cicd_devsecops` | ops_automation | 129, 128, 198 | 20 | thin (<25 min) |
| `observability` | ops_automation | 122, 123, 124, 125, 126 | 29 | covered |
| `operational_automation` | ops_automation | 134, 135 | 10 | hollow (<10 min) |

> **`ai_ml_integration` is not 'covered' by volume.** 21 of its 30 minutes are legacy service overviews
> (Rekognition, Polly, Transcribe, Comprehend, Lex, Kendra…), most of them outside the C03 in-scope list.
> Bedrock gets 3 minutes (174), SageMaker 3 (182). AgentCore, Knowledge Bases, RAG and Guardrails get none.

## The SAP-C03 additions this course does not teach

Every row is a task-statement addition in the official C02→C03 comparison with no matching lecture.

| C03 addition | Course lecture | Where to get it instead |
|---|---|---|
| Multi-tenant isolation (siloed vs pooled, Cognito tenant context, row-level security, tenant-specific keys) | — | docs: Well-Architected SaaS Lens; node `arch_cloud_design` |
| Bedrock AgentCore + Knowledge Bases (agents that call tools) | — | docs: Bedrock AgentCore UG; node `ai_ml_integration` |
| RAG architectures: ingestion and retrieval, vector stores | — | docs: Bedrock Knowledge Bases; node `ai_ml_integration` |
| Bedrock Guardrails (content filtering, denied topics) | — | docs; node `responsible_ai` |
| AgentCore Identity / access control for agentic AI | — | docs; node `responsible_ai` |
| Post-quantum cryptography: KMS with ML-DSA / ML-KEM | — | docs: KMS post-quantum; node `encryption_kms` |
| VPC Lattice / ECS Service Connect (service mesh) | — | docs: VPC Lattice; node `arch_cloud_design` |
| IPv6 dual-stack adoption and migration | — | docs: VPC IPv6; node `network_arch` |
| Lakehouse: S3 + Lake Formation + Iceberg; cross-account sharing; Clean Rooms | — | docs; node `data_storage_db` |
| IAM Roles Anywhere (workload identity, hybrid / multi-cloud) | — | docs; node `identity_security` |
| AWS Artifact evidence collection; data-residency controls; threat modelling | — | docs; node `compliance` |
| AI/ML cost optimisation: service tiers, batching, caching; cross-Region inference routing | — | docs; nodes `pricing_models`, `network_cost` |
| Cost-effective observability: log filtering, metric aggregation, retention | 122, 123 (partial) | docs; nodes `storage_db_cost`, `observability` |
| CloudWatch Synthetics and CloudWatch RUM | — | docs; node `observability` |
| Container Insights for ECS/EKS | — | docs; node `observability` |
| AI/ML and agent monitoring: inference latency, model drift | — | docs; node `observability` |
| Bedrock Evaluations (validating AI output) | — | docs; node `cicd_devsecops` |
| Pipeline security scanning and artifact signing (Inspector, ECR scan) | 37, 53 (partial) | docs; node `cicd_devsecops` |
| Multi-cluster container DR (EKS/ECS) | 54 (partial) | docs; node `disaster_recovery` |
| Controlled remediation: circuit breakers, rate limits, bulkhead, backoff | 91 (partial) | docs; node `operational_automation` |
| Automated runbooks and incident response for patching / remediation / scaling | 134 (partial) | docs; node `operational_automation` |

## What the course is genuinely good for

Dense, exam-shaped blocks, by lecture number:

- **VPC and hybrid networking** (161–172, 81 min) — the strongest block, and the area with real hands-on experience.
- **Security plumbing** (18–44, 114 min): KMS, ACM, CloudHSM, S3 security, Shield/WAF, Config, GuardDuty.
- **Compute trade-offs** (46–70, 158 min): ECS vs EKS vs Lambda, load-balancer choice, Route 53 routing, and lecture 67 'Comparison of Solutions Architecture'.
- **Migration and DR** (148–159): the 7 Rs, Storage Gateway, DMS, DMS/DR patterns.
- **Cost control** (137–146, 28 min) — short, but the 15% domain is largely vocabulary that lands fast here.

The weak half is precisely the newer half of the two 25% domains: AI/ML integration, and responsible-AI/compliance controls.

## Unmapped items (review after each course update)

Items with no node: 17, 45, 71, 85, 92, 98, 105, 121, 127, 136, 147, 154, 160, 173, 187, 188, 190, 191, 192, 193, 194, 196, 197, 199, 200, 201. Meta items (intro, quizzes, exam prep, outro): 24.
