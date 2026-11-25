<!-- origen: ai · 2026-11-25 · intros for the priming screen (docs/plan-2026-11-25/03).
     The per-node "watch for" rules are compiled automatically from this bank's verified explanations. -->

## secure_architectures

Access, workload protection and data controls: how a principal is granted access (and by which kind of policy), how a workload is isolated, and how data is protected at rest and in transit. Expect items that name the control fitting the boundary in question — an identity policy, a resource policy, a security group, or a network ACL.

## resilient_architectures

Scaling and surviving failure: loose coupling between tiers, stateless design, distribution across Availability Zones, and the difference between a design that stays up and one that recovers. Expect items that separate elasticity (grows and shrinks) from durability (does not lose data) from availability (keeps answering).

## high_performing_architectures

Storage, compute, database and network choices where performance is the constraint, including ingestion and transformation. Expect items that turn on the shape of the workload — throughput against IOPS, latency against bandwidth, read-heavy against write-heavy — rather than on the biggest instance.

## cost_optimized_architectures

The same design space with cost as the constraint: storage class and lifecycle, purchased capacity against on-demand, serverless against always-on, and network paths. Expect two answers that both work and the item asking which one a cost-conscious architect would choose, with the trade-off named.
