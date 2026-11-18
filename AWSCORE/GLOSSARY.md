# AWS-CORE — plain-English glossary

Every code used in this workspace, decoded. Read this before the study files.

## Course codes

| Code | Meaning |
|---|---|
| `p0_1` … `p0_7` | **Cloud fundamentals** — what the cloud is, how AWS organises itself, who is responsible for what, the service map, pricing, accounts/IAM, edge and global services |
| `p1_1` … `p1_7` | **Core building blocks** — the five decisions every Associate question turns on: network, compute, storage, database, identity — then analytics/ML and migration tooling |
| `p2_1` … `p2_7` | **Design patterns** — availability/DR, loose coupling, security controls, migration, ops + cost tooling, governance and support, advanced identity |
| `box 1 / 2 / 3` | Spaced repetition: box 1 = missed, re-drill tomorrow; box 2 = review in 3 days; box 3 = mastered, review in 14–30 days |
| `readiness` / `coverage` | Readiness = weighted share of attempted questions answered correctly. Coverage = attempted ÷ total. Under 80% coverage, readiness is a floor, not a forecast |
| `AWS-CORE` | The course code (folder `AWSCORE`) |

## The 21 topics in plain language

| Code | Plain meaning |
|---|---|
| `p0_1` | What the cloud actually is: elasticity, Regions, Availability Zones, edge locations |
| `p0_2` | The six Well-Architected pillars and why exam questions are trade-offs between them |
| `p0_3` | Shared responsibility: what AWS secures vs what you must secure |
| `p0_4` | The service map: which family does what, and two or three canonical services per family |
| `p0_5` | Pricing: on-demand vs reserved vs spot vs savings plans; why data transfer surprises people |
| `p0_6` | Accounts as boundaries; root vs user vs role; why roles beat long-term keys |
| `p0_7` | Edge and global services: Route 53, CloudFront, Global Accelerator, Outposts, Local Zones, Wavelength |
| `p1_1` | VPC anatomy: subnets, route tables, gateways, security groups vs NACLs, endpoints, peering, Transit Gateway |
| `p1_2` | Choosing compute: instance families, load balancers, Lambda, containers, serverless vs server |
| `p1_3` | Choosing storage: object (S3) vs block (EBS) vs file (EFS/FSx), and storage classes |
| `p1_4` | Choosing databases: relational vs key-value vs warehouse vs cache; Multi-AZ vs read replica |
| `p1_5` | Identity and access: users, roles, policies, temporary credentials, federation |
| `p1_6` | Analytics and ML: Glue, Athena, EMR, Redshift, QuickSight, SageMaker AI, Bedrock |
| `p1_7` | Migration tooling: Snow family, Storage Gateway, DataSync, DMS/SCT, Transform MGN, Migration Evaluator |
| `p2_1` | Availability: multi-AZ vs multi-Region, and the four disaster-recovery strategies |
| `p2_2` | Loose coupling: queue vs topic vs event bus; idempotency, retries, dead letters |
| `p2_3` | Security controls: encryption at rest/in transit, KMS, certificates, preventive vs detective controls |
| `p2_4` | Migration: the 7 Rs, discovery, and the right tool per asset (servers, databases, files) |
| `p2_5` | Operations and cost: IaC, CI/CD, the three observability signals, the cost tooling chain |
| `p2_6` | Governance and support: Control Tower, Service Catalog, Trusted Advisor, Health Dashboard, Config, Compute Optimizer, support plans |
| `p2_7` | Advanced identity: Directory Service, Verified Permissions, IAM Identity Center, Cognito, RAM |

## Files

| File | What it is |
|---|---|
| `cert_meta.json` | The course definition: three domains, weights, and a note that this is not an AWS exam |
| `dag.json` | The 21 topics and their dependencies |
| `theory.md` | The course text, one section per topic, each citing an official AWS page |
| `bank.json` | 63 questions with verified answers |
| `progress.json` | Your attempts and due dates — owned by the coach, never hand-edited |
| `source/` | The researched source files the course is generated from |
| `build_course.mjs` | Regenerates the workspace from `source/` |
| `CONTEXT.md` | Where the course stands, for any new session |

## Conventions

- Lead with the plain name; the code is secondary.
- A question label like `fundamentals · p0_6` reads "Cloud fundamentals · IAM and account
  fundamentals".
