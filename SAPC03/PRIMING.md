# SAP-C03 — priming landscape: what the foundation already named, and what this exam adds

**Written:** 2026-11-24 · `origen: ai` (compilation and one-line descriptions).
**Method:** every service name in `AWSCORE/theory.md` was counted against every service name in
`SAPC03/theory.md` + `SAPC03/bank.json`, using one canonical dictionary of 130 AWS service names.
Counts are name occurrences, not questions — a name appearing once still counts as "introduced".

**Measured result:** AWSCORE names **76** services · SAP-C03 material names **130** ·
**76 shared** · **54 named only in the Professional workspace** · **0 named only in AWSCORE**.

The second list is the priming list: names the foundation never put in front of the learner.

---

## 1. What AWSCORE already introduced (76 names, by course topic)

### Cloud fundamentals

| Topic | Services named |
|---|---|
| Global infrastructure | EC2, CloudFront, Outposts, Wavelength, Local Zones |
| Well-Architected pillars | Trusted Advisor |
| Shared responsibility | EC2, S3, DynamoDB, IAM, KMS, Artifact |
| Core service map | S3, Lambda, Route 53, CloudTrail, EFS, EBS, EC2, VPC, IAM, RDS, Aurora, DynamoDB, CloudFront, CloudWatch, SQS, SNS, EKS, ECS, KMS, Config, EventBridge, WAF, Shield, Step Functions |
| Pricing and support | Trusted Advisor, Savings Plans, Reserved Instances, Spot Instances, EC2, Lambda |
| IAM and accounts | IAM, Organizations, KMS |
| Edge and global services | Route 53, CloudFront, Global Accelerator, Outposts, Wavelength, Local Zones |

### Core building blocks

| Topic | Services named |
|---|---|
| Networking | VPC, subnets/routing, internet gateway, NAT gateway, Direct Connect, Transit Gateway, PrivateLink, S3, DynamoDB |
| Compute | EC2, Lambda, ECS, EKS, Fargate, Auto Scaling |
| Storage | S3, EBS, EFS, FSx, S3 Glacier |
| Databases | RDS, Aurora, DynamoDB, Redshift, ElastiCache, DAX |
| Identity | IAM, STS, IAM Identity Center, Cognito, KMS |
| Analytics and ML | Athena, Glue, Redshift, EMR, QuickSight, SageMaker, Bedrock, S3 |
| Migration tooling | DataSync, Snowball, Storage Gateway, DMS |

### Design patterns

| Topic | Services named |
|---|---|
| Availability and DR | Backup, EC2, S3, RDS |
| Loose coupling | SQS, SNS, EventBridge, Lambda, Step Functions |
| Encryption and controls | KMS, Certificate Manager, WAF, Shield, Network Firewall, GuardDuty, Inspector, CloudTrail, Config, IAM, VPC |
| The 7 Rs and migration choices | RDS, DMS, DataSync, Application Migration Service, EC2 |
| IaC, CI/CD, observability, cost | CloudFormation, CDK, X-Ray, Cost Explorer, Budgets, Cost and Usage Report, Athena |
| Governance and support | Config, Trusted Advisor, Service Catalog, Control Tower, Compute Optimizer |
| Advanced identity | Cognito, IAM, IAM Identity Center, Directory Service, Resource Access Manager |

---

## 2. What SAP-C03 adds — 54 names the foundation never mentions

Grouped by what they are for. ✅ = already met in a probe of the gap map (`GAPS.md`).

### Compute and containers
| Service | One line | Met |
|---|---|---|
| ECR | Private registry for container images | |
| Elastic Beanstalk | Hand it code; it builds the stack around it | |
| Batch | Managed batch scheduler over provisioned or Spot compute | |
| Lightsail | Fixed-price small virtual servers | |
| ECS Service Connect | Service-to-service discovery and traffic inside ECS | |
| VPC Lattice | Application-layer networking across VPCs and accounts | |
| ECS capacity providers | One cluster, several capacity pools, split per service | ✅ probe 32 |
| Nitro System | The hardware/hypervisor substrate under EC2 isolation features | ✅ probe 34 |

### Networking and delivery
| Service | One line | Met |
|---|---|---|
| Application Load Balancer | HTTP/HTTPS routing on host and path | |
| Network Load Balancer | Layer 4, extreme performance, static IPs | |
| Gateway Load Balancer | Inserts third-party appliances (firewalls, IDS) transparently | |
| Verified Access | Zero-trust access to private applications without a VPN | |
| VPC Flow Logs | IP traffic records per VPC, subnet or interface | ✅ probe 22 |
| Firewall Manager | Org-wide WAF / Shield / security-group policy, current and future accounts | ↻ re-probe |

### Integration and messaging
| Service | One line | Met |
|---|---|---|
| API Gateway | Managed REST/HTTP/WebSocket front door: auth, throttling, keys | |
| AppSync | Managed GraphQL API, client picks its fields, live subscriptions | ✅ probe 26 |
| Kinesis | Streaming ingestion (Data Streams, Firehose, Analytics) | |
| MSK | Managed Apache Kafka | |
| SES | Transactional email sending | |
| Transfer Family | SFTP/FTPS/FTP endpoints in front of S3 or EFS | |
| AppFlow | Managed sync between AWS and SaaS apps | ✅ probe 18 |
| Data Exchange | Paid third-party data subscriptions delivered into S3 | |
| Cloud Map | Registry of your own services; healthy endpoints only | ↻ re-probe |

### Data and storage
| Service | One line | Met |
|---|---|---|
| OpenSearch | Managed search and log-analytics engine | |
| Neptune | Graph database for relationship-heavy queries | ✅ probe 17 |
| DocumentDB | MongoDB-compatible document database | |
| Keyspaces | Cassandra-compatible wide-column store | |
| MemoryDB | Redis-compatible, durable (a database, not a cache) | |
| Timestream | Time-series database | |
| Lake Formation | Row and column permissions over data-lake tables | ✅ probe 24 |
| S3 Access Points | Named entry points with their own policies, per app or team | ✅ probe 19 |
| Aurora Serverless | Capacity that scales with demand, billed per unit-second | ✅ probe 27 |
| Aurora Global Database | Cross-Region replicas, ~1 s lag, fast promotion | ✅ probe 23 |
| Aurora Multi-Master | Several write nodes in one cluster, one Region | ↻ re-probe |
| Clean Rooms | Multiple parties analyse combined data without exchanging it | |

### Delivery pipeline and infrastructure as code
| Service | One line | Met |
|---|---|---|
| CodeCommit | Managed Git repositories | |
| CodeBuild | Managed build and test | |
| CodeDeploy | Deploy to EC2, Lambda, ECS with blue/green or canary | |
| CodePipeline | The orchestrator that wires source → build → deploy | |
| SAM | CloudFormation shorthand for serverless applications | |

### Security, identity and operations
| Service | One line | Met |
|---|---|---|
| Secrets Manager | Store and rotate secrets, retrieved by API | |
| Parameter Store | Config and secret strings; cheap, no rotation engine | |
| Security Hub | Aggregates findings and runs security standards | ✅ probe 13 |
| Macie | Finds sensitive data, notably PII, in S3 | |
| Audit Manager | Collects audit evidence continuously | |
| Systems Manager | Fleet operations umbrella: Session Manager, Patch Manager, Run Command | ✅ probe 31 |
| SSM Fleet Manager | GUI over an instance's file system, registry and users | |
| Managed Grafana | Managed dashboards over many data sources | |
| Managed Prometheus | Managed metrics store for containers | |

### Migration and end-user
| Service | One line | Met |
|---|---|---|
| Migration Hub | One tracker for migrations performed by other tools | ✅ probe 28 |
| Personalize | Recommendation engine as a service | |
| Translate | Machine translation API | |
| IoT Core | Device messaging and gateway | |
| IoT Greengrass | Runs compute on the device itself | |
| WorkSpaces | Virtual desktops | |
| Amplify | Front-end hosting and backend for web and mobile apps | |

---

## 3. How the two lists relate

- The foundation's 76 names are **a subset**: SAP-C03's material mentions every one of them.
- The Professional layer is not new products in the main — it is **one extra rule per product**:
  which of two similar ones the constraint in the stem selects. The 54 names above exist because
  the exam needs a pair to choose between.
- `GAPS.md` tracks 18 of these (the ones the learner's own self-assessment named) and their probe
  status; this file lists all 54.

## 4. What priming is for

Not to memorise the 54. Priming = a pretest plus this landscape, so that later teaching lands on
a name he has already seen rather than a stranger. Coverage is measured on bank items; this file
carries no progress of its own.
