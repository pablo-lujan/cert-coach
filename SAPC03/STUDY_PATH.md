# SAP-C03 study path

One ordered route through this workspace. Every phase states what it is for, what
"done" looks like, and which artefacts it uses. Read top to bottom the first time;
afterwards use it as a checklist.

**Why there is a Phase 0 at all.** The SAP-C03 guide targets candidates with 2+ years
of AWS design experience, so it assumes the Practitioner (CLF-C02) and Associate
(SAA-C03) bodies of knowledge as given. Without them, Professional questions read as
guesses — every option sounds plausible because the deciding rule is unknown.

---

## Phase 0 — Prerequisites (a separate course)

**The prerequisite material is its own workspace: `AWSCORE/` (course code AWS-CORE).**

Why separate, not a section of this one: the engine weights readiness by the SAP-C03
blueprint, and prerequisites are not on that blueprint. A course of its own also gets its
own spaced repetition, and anyone else who lacks Associate background can study it first
without touching this workspace.

| | |
|---|---|
| What it is | 16 short readings, 48 concept checks, 16 nodes |
| Domains | Cloud fundamentals 33% · Core building blocks 33% · Design patterns 34% (our weighting — there is no AWS blueprint for this material) |
| Start it | `Start-CertCoach.ps1 -Cert AWSCORE` (browser) or `Start-Study.ps1 -Cert AWSCORE` (terminal) |
| Read it | `AWSCORE/theory.md`, one section per topic, each citing an official AWS page |
| Order | Do the three domains in order: fundamentals → building blocks → design patterns |

**Done when:** you can state each section's trap out loud, and the course shows ≥ 80%
coverage with ≥ 85% accuracy.

**External spine:** the AWS *Solutions Architect* learning plan (Associate, 36 trainings)
covers the same ground; `research/skillbuilder-mapping.md` maps its modules to these topics.

## Phase 1 — The five roots

Pairs with the *Solutions Architect Advanced* learning plan (25 trainings, labs). Its
modules map onto these roots and onto the nodes your first probe missed — see the
mapping table in `research/skillbuilder-mapping.md`.

The Professional layer hangs on five unconditional truths. Each one collapses several
exam nodes at once, which is why they come before breadth.

| Root | Statement | Collapses |
|---|---|---|
| R1 | Effective permission = SCP ∩ IAM ∩ boundary ∩ session. SCPs only subtract; they never grant or perform. | identity_security, multiaccount_governance, cost_allocation |
| R2 | Placement is decided by *where the data must physically be* and *who manages the metal*. | hybrid_integration, network_arch, migration_strategies |
| R3 | A cache is chosen by API compatibility first, latency second. | data_storage_db, storage_db_cost |
| R4 | Governance scales by policy at the org root, never by repetition per account. | multiaccount_governance, cost_allocation, business_continuity, iac |
| R5 | Agent identity is delegation with consent, not secret storage. | responsible_ai, identity_security |

**Done when:** each root passes one targeted concept check and one bank item.

---

## Phase 2 — Blueprint breadth, in weight order

Work the DAG in descending blueprint weight. Within a domain, do the tasks whose items
your first probe missed.

1. **Domain 1 — Architecture (25%)**: arch_cloud_design · ai_ml_integration · hybrid_integration · network_arch · data_storage_db
2. **Domain 2 — Security (25%)**: identity_security · encryption_kms · multiaccount_governance · compliance · responsible_ai
3. **Domain 5 — Operations (20%)**: iac · cicd_devsecops · observability · operational_automation
4. **Domain 3 — Cost (15%)**: pricing_models · network_cost · cost_allocation · storage_db_cost
5. **Domain 4 — Resilience (15%)**: migration_strategies · disaster_recovery · business_continuity

**Done when:** coverage ≥ 80% of the gradeable bank *and* blueprint-weighted accuracy
≥ 85%, with no node below 60%.

### Video for this phase — the Udemy course, used per node

`UDEMY-PLAN.md` carries the dated schedule and the three integration rules.
**The node→lecture table is generated, not copied:** open `research/udemy-mapping.md`
§ *Coverage by node* — it lists, for every node, its lecture numbers, its total minutes and
a coverage verdict, and lists the 21 SAP-C03 additions the course does not teach
(`responsible_ai` and `network_cost` have no lecture at all).

Three consequences, in weight order:

- **Domain 3 (15 %) is 32 minutes of video for four nodes** — finish it from `theory.md` and
  the bank, do not wait for the course.
- **`ai_ml_integration` reads "covered" and is not** — Bedrock is 3 min (174), SageMaker 3
  (182). AgentCore, Knowledge Bases, RAG and Guardrails: docs only.
- **Domain 2's `responsible_ai` has no lecture.** R5 in Phase 1 is the whole teaching, and
  Guardrails / AgentCore Identity come from the AWS docs.

**Rule:** a lecture is done only when that node's items have been answered. The course is
written for SAP-C02; where it and an official doc disagree, the doc wins.

### Read the same course instead of watching it — the slide deck (added 2026-11-19)

The course's **834-slide deck is extracted** into `research/slides/` (git-fenced, licensed, personal
study only). `research/slides/deck.html` is a node-ordered deck — every slide's image **and** its text,
full-text search — and `research/slides-mapping.md` gives slides per node beside the lecture map.

Use it as the **cheap primer for a node before its items**: open `deck.html`, filter to the node's
slides, read them, then answer the node's bank items. That is the same material as the video at a
fraction of the time, and it is the half of § *Video for this phase* that the 21 SAP-C03 additions still
need the docs for. **Rule 1 is unchanged: a node is done when its items are answered, not when its slides
are read.**


---

## Labs (Phase 0 and Phase 1)

`labs/FLOCI_LABS.md` — eight 10-minute exercises against a local AWS emulator
(Floci, MIT, no account, no cost). Each lab exists because a *stated rule* does not
stick until you have watched the API refuse or accept something.

| Exercise | Builds | Which topic it unlocks |
|---|---|---|
| **Roles vs users, cross-account AssumeRole** | L1 | identity_security |
| **Organizations and a guardrail that denies** | L2 | multiaccount_governance |
| **Tag policy vs guardrail** | L3 | cost_allocation |
| **S3 versioning, immutability, lifecycle** | L4 | storage_db_cost, business_continuity |
| **DynamoDB keys, indexes, capacity** | L5 | data_storage_db |
| **Queue ordering, dedup, dead letters** | L6 | arch_cloud_design |
| **Human-approval workflow** | L7 | responsible_ai |
| **Deploy once to many accounts** | L8 | iac, multiaccount_governance |

---

## Session loop

1. **Start with `cert_ask mode=drill`** — due items first (Box 1 gaps, then Box 2 review).
2. **Teach one node** from `theory.md`, then **one bank item** on it. Do not advance on a miss.
3. **Interleave** — approx. the blueprint mix (25/25/20/15/15), plus ~20% review.
4. **Teach back once per session**: explain a node in your own words, then probe the
   weakest sentence with a question. This is the check that matters most for nodes where
   you have no hands-on experience.
5. **Close with the metrics**, not a feeling: readiness, coverage, and the weakest node.

## Metrics that decide readiness

| Metric | Target | Where |
|---|---|---|
| Blueprint-weighted accuracy | ≥ 85% | `cert_status` readiness |
| Coverage of gradeable bank | ≥ 80% | `cert_status` coverage |
| Timed mock | ≥ 80% | console → Exam |
| Verified share of the bank | ≥ 80% | `validate.mjs` |

Readiness below 80% coverage is a **floor, not a forecast** — say so out loud.
