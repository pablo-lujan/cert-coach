# Three SAP-C03 Udemy courses — measured, compared, and what to actually watch

**Measured:** 2026-11-16, from the public listing pages (no login), with
`engine/tools/authoring/udemy_outline.mjs`. Per-lecture data:
`research/udemy/course-{A-maarek,B-2026,C-training}.json`.

| | Course | Items | Video lectures | Video hours | At 1.25× | Written for |
|---|---|---:|---:|---:|---:|---|
| **A** | Ultimate AWS Certified Solutions Architect Professional 2026 (the one first mapped) | 220 | 198 | **16.40 h** | 13.1 h | SAP-C02 |
| **B** | AWS Certified Solutions Architect - Professional 2026 **[NEW]** | 416 | 379 | **44.88 h** | 35.9 h | SAP-C02 |
| **C** | AWS Certified Solutions Architect Professional SAP-C02 | 251 | 248 | **22.30 h** | 17.8 h | SAP-C02 |
| | **all three** | 887 | 825 | **83.58 h** | **66.8 h** | — |

All three are SAP-C02 courses. SAP-C02's last test day is **2026-11-16**; the exam being sat is
**SAP-C03**, in use from **2026-11-17**.

## Where each one is heavy (minutes of video per section, top five)

| A — 16.4 h | | B — 44.9 h | | C — 22.3 h | |
|---|---:|---|---:|---|---:|
| Compute & Load Balancing | 158 | Multi-Account Based Architectures | **424** | Deployment and Management | 172 |
| Security | 115 | Security Services | **329** | Compute, Auto Scaling, LB | 122 |
| Identity & Federation | 86 | Storage Services | 260 | Docker Containers and PaaS | 116 |
| VPC | 81 | Deployment Services | 214 | Identity Management | 113 |
| Data Engineering | 70 | Networking Primer | 206 | Serverless Applications | 100 |

They overlap on multi-account, security, VPC, storage and deployment. B is the deepest by a wide margin
on the two 25 % domains (424 + 329 min); C is thick where the 20 % operations domain lives
(172 deployment, 116 containers, 100 serverless); A is the most efficient per minute and the only one
whose section order follows the blueprint.

## The finding that decides the plan

Against AWS's own SAP-C02→SAP-C03 comparison, **15 of 19 task additions are named in no lecture title in
any of the three courses** (887 items / 825 lectures searched):

| SAP-C03 addition | A | B | C |
|---|---:|---:|---:|
| multi-tenant isolation patterns | 0 | 0 | 0 |
| Bedrock AgentCore / Knowledge Bases | 0 | 0 | 0 |
| RAG architectures, vector stores | 0 | 0 | 0 |
| Bedrock Guardrails / responsible-AI controls | 0 | 0 | 0 |
| post-quantum crypto (ML-DSA / ML-KEM) | 0 | 0 | 0 |
| VPC Lattice / ECS Service Connect | 0 | 0 | 0 |
| IAM Roles Anywhere | 0 | 0 | 0 |
| AWS Artifact / data residency / threat modelling | 0 | 0 | 0 |
| AI/ML cost optimisation, cross-Region inference | 0 | 0 | 0 |
| CloudWatch Synthetics / RUM | 0 | 0 | 0 |
| Container Insights | 0 | 0 | 0 |
| AI/ML monitoring (drift, inference latency) | 0 | 0 | 0 |
| Bedrock Evaluations | 0 | 0 | 0 |
| pipeline scanning + artifact signing | 0 | 0 | 0 |
| multi-cluster container DR | 0 | 0 | 0 |
| controlled remediation (circuit breaker, bulkhead) | 0 | 0 | 0 |
| IPv6 dual-stack | 0 | 0 | 2 |
| lakehouse / Iceberg / Clean Rooms | 0 | 1 | 0 |
| automated runbooks / incident response | 0 | 1 | 0 |
| Bedrock (any lecture) | 1 | 0 | 0 |

**This is a title-level signal, not proof of absence** — a topic can be taught inside another lecture
(B's 424-minute multi-account block is the obvious candidate for tenant isolation). But 825 lecture
titles across three courses naming none of fifteen exam additions is not a gap you can read your way
around: the C03 delta has to come from the AWS docs, and `theory.md` already carries a doc citation per
node.

## The plan: one spine, two references

Capacity to the Dec 11 sit: 24 days × 5–6 effective hours = **120–144 h**. Fixed cost is already known:

| Work | Hours |
|---|---:|
| 563 bank items, first pass (~1.5 min each) | ~14 |
| Miss repair, second pass | ~8 |
| C03 delta from docs (no course covers it) | ~6 |
| Timed mocks + review | ~6 |
| **fixed** | **~34 h** |

| Option | Video at 1.25× | Total | Leaves |
|---|---:|---:|---:|
| **A only (recommended spine)** | 13.1 h | ~47 h | **73–97 h** |
| A + targeted B sections (multi-account, security) | ~19 h | ~53 h | 67–91 h |
| All three | **66.8 h** | ~101 h | 19–43 h |

Watching all three spends **66.8 hours** to learn the same SAP-C02 material three times, and still leaves
the C03 delta to the docs. It also eats the room the plan needs for the Databricks exams and a possible
SAP-C03 retake.

**Decision, for the record:**

1. **Spine = A** (16.4 h → 13.1 h at 1.25×), in node order, never in course order.
2. **B is a reference, not a course.** Use its multi-account block (424 min) and security block (329 min)
   only for `multiaccount_governance` and `identity_security`/`compliance` if the bank says those nodes are
   weak. Roughly 12 lectures ≈ 5–6 h, cherry-picked by title.
3. **C is a reference for the operations domain only** — deployment (172 min), containers (116),
   serverless (100) — pulled in if `ops_automation` items go badly.
4. **Skip in all three:** exam-preparation sample-question videos (the bank has 563 items), "Other
   Services" tours, Congratulations, and A's legacy ML overviews (21 of its 30 minutes are
   Rekognition/Polly/Transcribe/Comprehend/Lex/Kendra).
5. **Every lecture is followed by its node's items.** One rule, no exceptions — it is what turns 13 hours
   of watching into data about what he can actually answer.

**Revised video budget: ~19 h at 1.25× (A spine + B's two deep blocks), ~6 h of docs for the C03 delta,
~34 h of items and mocks.** Against ~130 h of capacity that is a plan with slack, instead of one that
consumes it.
