<!-- origen: ai · 2026-11-25 · intros for the priming screen (docs/plan-2026-11-25/03).
     The per-node "watch for" rules are compiled automatically from this bank's verified explanations. -->

## arch_cloud

Designing *for* the cloud rather than in it: event-driven and serverless composition, containers, multi-tenant isolation, AI/ML integration (Bedrock, SageMaker, agent and retrieval patterns), hybrid connectivity, global network design, and data architectures. Expect items that compare two ways of wiring the same need — queue against stream, container service against serverless — and pick the one the stated constraint allows.

## security_gov

Identity, encryption and multi-account governance. The item asks who can do what, where the keys live, and how a rule is enforced across many accounts: federation and Cognito, least privilege and data perimeters, KMS against CloudHSM, Organizations with control policies, central logging, and the audit trail that proves compliance.

## cost_optimized

The pricing models and the levers that change a bill: savings plans and reserved capacity against on-demand and Spot, right-sizing and Graviton, storage tiers and retention, data-transfer paths, and the tags and reports that make spend visible. Expect two designs that both work and the item asking which one costs less, with the trade-off named.

## resilience_migration

How a workload survives failure and how it moves: recovery objectives (how much data you may lose, how long you may be down), multi-Region and multi-cluster design, backup governance, chaos engineering, and the migration strategies and tooling. Expect items that pick the recovery approach the stated objectives actually require, not the most expensive one.

## ops_automation

Running it once it exists: infrastructure as code, CI/CD and release strategy, observability, and automated recovery. Expect items that separate *detecting* a problem from *repairing* it automatically, and that distinguish a monitoring tool from the component that acts on what it reports.
