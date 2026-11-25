<!-- origen: ai · 2026-11-25 · intros for the priming screen (docs/plan-2026-11-25/03).
     The per-node "watch for" rules are compiled automatically from this bank's verified explanations. -->

## fundamentals

The floor everything else stands on: how the cloud is organised and how you pay for it. Expect items that make you place a service in its family (compute, storage, database, network, security, management) and items that ask who owns what under the shared responsibility model — AWS secures the cloud, you secure what you put in it.

## building_blocks

The pieces a workload is assembled from: the virtual network and its parts, and the choice of compute, storage and database for a job. Expect discriminators between neighbouring services — subnet against route table against gateway; an instance family by the shape of its workload; object against block against file storage; a relational engine against a key-value store.

## design_patterns

How the pieces are wired once they exist: availability and disaster recovery, coupling between components, security controls, migration paths, and the tooling for operations and cost. Expect "which pattern satisfies this constraint" items — queue against topic against event bus, multi-AZ against multi-Region, lift-and-shift against replatform, and infrastructure as code.
