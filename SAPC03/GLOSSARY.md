# SAP-C03 — plain-English glossary

Every code that appears in this workspace, what it means, and where it lives.
Read this before reading any other SAP-C03 file: the study files use short codes in
headings, and nothing here should require you to guess.

---

## Where the codes come from

| Code | Meaning | Example | Defined in |
|---|---|---|---|
| `P0.1` – `P0.7`, `P1.1` – `P1.7`, `P2.1` – `P2.7` | **Prerequisite sections of the separate AWS-CORE course**, 21 in total (0 = cloud fundamentals, 1 = building blocks, 2 = design patterns). In that workspace they become nodes named `p0_1`, `p1_1` … | `P0.1` = "Cloud computing and the AWS global infrastructure" | `AWSCORE/theory.md` |
| `R1` – `R5` | **The five roots** — one-sentence truths that unlock whole groups of exam topics. "R" = root. | `R1` = "effective permission is an intersection, never a grant" | `STUDY_PATH.md` |
| `L0` – `L8` | **Lab numbers** in the local practice track. `L0` is a smoke test. | `L1` = "role vs user, and cross-account AssumeRole" | `labs/FLOCI_LABS.md` |
| `Q` + a number | Question source label used inside `research/*.questions.json` batches. Not a study code. | — | research files |
| `box 1`, `box 2`, `box 3` | **Spaced-repetition buckets** the coach keeps for you: box 1 = missed, re-drill tomorrow; box 2 = correct once, review in 3 days; box 3 = mastered, review in 14–30 days. | "box 1 · due 2026-11-06" | `progress.json` (owner: the coach) |
| `readiness`, `coverage` | **Readiness** = blueprint-weighted share of attempted items answered correctly. **Coverage** = attempted items ÷ gradeable items. A readiness number under 80% coverage is a floor, not a forecast. | 48.8% readiness at 13% coverage | `cert_status` |
| `confirmed`, `corrected`, `unverifiable`, `pending` | **Verification status** of a question's answer. Only `confirmed` and `corrected` may be graded. `unverifiable` = study material only. | 110 confirmed · 1 unverifiable | `bank.json` |

## Tool names you will see me say

| Name | What it does |
|---|---|
| `cert_status` | Shows your state: readiness, coverage, which boxes are due, weakest topic |
| `cert_ask` | Asks you **one** question in the terminal, grades it, saves the result |
| `cert_theory` | Reads the theory section for one concept, without revealing any answer |
| `cert_verify` | Records that an answer was checked against an official doc |
| `quiz` | A concept check I write myself, used when the bank has no suitable item |

## The 21 concept nodes, in plain language

These machine names appear in files and in question labels ("model_data · date_table"
style). Left column is the code; middle is what it means; right is the exam domain.

| Code | Plain meaning | Domain |
|---|---|---|
| `arch_cloud_design` | Designing systems built for the cloud (messaging, serverless, containers, ingress, multi-tenancy) | 1 · Architecture (25%) |
| `ai_ml_integration` | Wiring Bedrock / SageMaker AI / RAG into an architecture | 1 · Architecture |
| `hybrid_integration` | Connecting on-premises to AWS (Direct Connect, VPN, Outposts, data sync, DNS) | 1 · Architecture |
| `network_arch` | VPC design, Transit Gateway, IPv6, inspection, global routing | 1 · Architecture |
| `data_storage_db` | Data lakes, analytics pipelines, choosing and scaling databases, caching | 1 · Architecture |
| `identity_security` | Federation, least privilege, cross-account roles, workload identity | 2 · Security (25%) |
| `encryption_kms` | Encryption at rest and in transit, KMS keys, CloudHSM, post-quantum | 2 · Security |
| `multiaccount_governance` | Organizations, Control Tower, SCPs/RCPs, central logging, RAM | 2 · Security |
| `compliance` | Data residency, audit trails, evidence, threat modelling | 2 · Security |
| `responsible_ai` | Guardrails, agent identity, human-approval workflows | 2 · Security |
| `pricing_models` | Commitments vs on-demand vs spot, rightsizing, AI cost levers | 3 · Cost (15%) |
| `network_cost` | Data-transfer economics, CloudFront, endpoints vs NAT, multi-Region replication | 3 · Cost |
| `cost_allocation` | Tagging, cost categories, chargeback, budgets vs anomaly detection | 3 · Cost |
| `storage_db_cost` | Storage tiering, EBS sizing, database capacity modes, backup retention | 3 · Cost |
| `migration_strategies` | The 7 Rs, discovery, rehost/replatform/refactor, data moves | 4 · Resilience (15%) |
| `disaster_recovery` | RTO/RPO strategy choice, replication, failover, DR testing | 4 · Resilience |
| `business_continuity` | Backup governance, ransomware protection, chaos engineering | 4 · Resilience |
| `iac` | CloudFormation/CDK, policy as code, secrets in code, StackSets | 5 · Operations (20%) |
| `cicd_devsecops` | Pipelines, artifact scanning, cross-account deploys, deployment strategies | 5 · Operations |
| `observability` | Metrics/logs/traces, containers, log aggregation, SLOs, AI monitoring | 5 · Operations |
| `operational_automation` | Health checks, remediation with safety limits, scaling, runbooks | 5 · Operations |

## File map (what lives where)

| File | What it is |
|---|---|
| `cert_meta.json` | The official blueprint: domains, weights, exam facts |
| `dag.json` | The 21 concept nodes and their dependencies (machine names above) |
| `theory.md` | Deep theory — 21 sections, one per node, each citing an official AWS page |
| `bank.json` | 111 questions with verified answers (the drill bank) |
| `progress.json` | Your attempts, boxes, due dates — **owned by the coach, never hand-edited** |
| `study_log.md` | Append-only record of every question asked and answered |
| `STUDY_PATH.md` | The ordered route: prerequisites → the five roots → breadth by weight |
| `../AWSCORE/` | The prerequisite course: 21 readings + 63 concept checks, as its own workspace |
| `labs/FLOCI_LABS.md` | Eight local exercises on a free AWS emulator (no account needed) |
| `research/skillbuilder-plan.md` | Your Skill Builder plan contents, captured from your own session |
| `research/skillbuilder-mapping.md` | Plan module → concept node mapping |
| `research/in-scope-services.md` | AWS's official list of in-scope services (a checklist) |
| `CONTEXT.md` | Where the study stands right now, for any new session |
| — | **Plan tab (web console):** renders all of the files above except `bank.json`/`progress.json`, from a server-side allowlist |

## Conventions

- **I lead with plain names**; codes appear only where a file needs them.
- A question label like `security_gov · responsible_ai` reads as
  "Security domain · responsible AI controls".
- Numbers you can act on: **readiness** and **coverage**. Everything else is commentary.
