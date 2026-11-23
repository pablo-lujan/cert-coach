# SAPC03 — how to read a question

**What this file is:** the generalising frames that turn a SAP-C03 stem from a wall of
services into a decision. Print it in full when the learner asks; do not make him open a
browser.

**Provenance / `origen`:** `ai`. These are pedagogical frames, not AWS doctrine; where a
frame contradicts official AWS documentation, the doc wins and the conflict gets a
numbered `CHANGELOG.md` entry.

Last written: 2026-11-23.

---

## 1. The layers of evidence — which tool sees which layer

Each observability tool watches **one layer**. The question is always "which layer does the
evidence live in?".

| Layer | What it records | Tool |
|---|---|---|
| Control plane (API calls) | who invoked which API, when, from where | **CloudTrail** |
| Resource state over time | each resource's configuration, drift, compliance rules | **AWS Config** |
| Best-practice advice | checks + quota warnings — applies nothing | **Trusted Advisor** |
| Network packets | src/dst IP, port, protocol, **ACCEPT / REJECT** | **VPC Flow Logs** |
| Application requests | a single request's path across services + per-hop latency | **X-Ray** |
| Logs, metrics, alarms | log lines, custom metrics, thresholds | **CloudWatch** |
| Security posture | aggregated findings, security-standard checks | **Security Hub** |
| Sensitive data | PII discovery in S3 | **Macie** |
| Cost and usage | spend, budgets, the Cost and Usage Report (CUR) | **Cost Explorer / Budgets / CUR** |

Measured on 2026-11-23: **33 of 862 stems (3.8 %)** name one of these tools directly — so
this skill is a **small slice** of the bank. Read the next two sections before assuming it is
the whole game.

## 2. The layers of a stack a question can target

A stem aims at exactly one of these; naming it tells you which family of answers is even
eligible.

1. **Identity and access** — who may do it.
2. **Network and connectivity** — how traffic reaches it.
3. **Compute** — what runs.
4. **Storage and data** — what persists.
5. **Data model and query** — how it is read (key-value, relational, graph, columnar).
6. **Observability** — how you know what happened.
7. **Governance and cost** — who pays and who is accountable.
8. **Resilience** — what happens when it fails.

## 3. The generalising concepts

1. **Read the constraint words first.** The question is won by the word that *excludes*
   options — *dedicated, consistent, real-time, no code, in minutes, petabytes, weeks,
   without changing the schema, least cost, encrypted at rest **and** in transit.*
   Measured on 2026-11-23: **368 of 862 stems (42.7 %)** carry at least one such word;
   **90 (10.4 %)** carry two or more.
2. **The five trade-off axes.** cost · latency · availability/durability ·
   security/compliance · operational overhead. Every option pays on one axis and saves on
   another.
3. **Managed vs self-managed.** "Least operational overhead" means the managed service.
4. **Scope ladder.** single AZ → multi-AZ → multi-Region → global/edge. The word about
   *where it must survive* picks the level.
5. **Sync vs async · stateful vs stateless · push vs pull.**
6. **Transitive vs non-transitive.** In connectivity graphs, peering is 1-to-1 and not
   transitive; a hub (Transit Gateway) is.
7. **Coupling.** Tight vs loose — queues, events, load balancers buy decoupling.
8. **Control plane vs data plane.** What *changes* the system vs what *carries the load*.
9. **Blast radius / isolation boundary.** Account, OU, VPC, Region — how far a failure or a
   bad policy can reach.
10. **OLTP vs OLAP.** Transactional (RDS/Aurora/DynamoDB) vs analytical (Redshift/Athena).
11. **Read scaling vs write scaling.** Read replicas scale reads; only write-capable nodes
    scale writes.
12. **Consistency vs availability.** Strong vs eventual — the CAP-shaped choice.
13. **Immutable vs mutable · idempotency.** Replacement over patching.
14. **The shared-responsibility line.** What the provider secures vs what you secure.
15. **Cost is the tie-breaker, rarely the answer.** "Least cost **that still meets** the
    hard requirement."

## 4. The two-question method for any stem

1. **What is the hard constraint?** — the word you are not allowed to violate.
2. **Which option violates it?** — cross it out. Repeat until one stands.

The correct answer is what remains after the constraints have removed the rest.
