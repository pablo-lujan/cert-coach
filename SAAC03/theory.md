# SAA-C03 — AWS Certified Solutions Architect – Associate

> Living theory reference generated from `dag.json`. Each section heading is the anchor the coach uses to teach into a gap. Node summaries are the minimum viable explanation; deepen a section with cited sources before teaching it, never from memory.

- **Blueprint source:** https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html
- **Verified:** 2026-11-10
- **Exam:** 130 minutes, passing 720/1000 (unofficial scale), formats: multiple-choice, multiple-response

## Domain: Design Secure Architectures (30–30%)

**What the exam asks**

- Design secure access to AWS resources
- Design secure workloads and applications
- Determine appropriate data security controls

**Roots (unconditional truths):** `secure_access`, `secure_workloads`, `data_security`

### secure_access — Design secure access to AWS resources

- **Node:** `secure_access` · **Type:** unconditional truth · **Depends on:** nothing (root)

IAM policies and roles, cross-account access, federation, SCPs, permission boundaries, VPC endpoints and PrivateLink.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain1.md>

### secure_workloads — Design secure workloads and applications

- **Node:** `secure_workloads` · **Type:** unconditional truth · **Depends on:** nothing (root)

Security groups, NACLs, WAF/Shield, secrets management, certificate management, and secure application tiers.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain1.md>

### data_security — Determine appropriate data security controls

- **Node:** `data_security` · **Type:** unconditional truth · **Depends on:** nothing (root)

Encryption at rest, key management, S3 bucket policies and ACLs, data classification, and deletion protection.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain1.md>

---

## Domain: Design Resilient Architectures (26–26%)

**What the exam asks**

- Design scalable and loosely coupled architectures
- Design highly available and fault-tolerant architectures

**Roots (unconditional truths):** `loose_coupling`, `high_availability`

### loose_coupling — Design scalable and loosely coupled architectures

- **Node:** `loose_coupling` · **Type:** unconditional truth · **Depends on:** nothing (root)

SQS, SNS, EventBridge, Step Functions, and queue-based load levelling for decoupled tiers.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain2.md>

### high_availability — Design highly available and fault-tolerant architectures

- **Node:** `high_availability` · **Type:** unconditional truth · **Depends on:** nothing (root)

Multi-AZ, Auto Scaling, load balancers, Route 53 routing and health checks, and disaster recovery strategies.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain2.md>

---

## Domain: Design High-Performing Architectures (24–24%)

**What the exam asks**

- Determine high-performing and scalable storage solutions
- Design high-performing and elastic compute solutions
- Determine high-performing database solutions
- Determine high-performing and scalable network architectures
- Determine high-performing data ingestion and transformation solutions

**Roots (unconditional truths):** `storage_performance`, `compute_performance`, `db_performance`, `network_performance`, `data_ingestion`

### storage_performance — Determine high-performing and scalable storage solutions

- **Node:** `storage_performance` · **Type:** unconditional truth · **Depends on:** nothing (root)

EBS volume types, S3 performance features and storage classes, EFS and FSx selection.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain3.md>

### compute_performance — Design high-performing and elastic compute solutions

- **Node:** `compute_performance` · **Type:** unconditional truth · **Depends on:** nothing (root)

EC2 instance families and placement groups, Lambda and containers, and scaling strategy.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain3.md>

### db_performance — Determine high-performing database solutions

- **Node:** `db_performance` · **Type:** unconditional truth · **Depends on:** nothing (root)

RDS/Aurora engine and scaling choices, DynamoDB capacity and indexes, and caching tiers.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain3.md>

### network_performance — Determine high-performing and scalable network architectures

- **Node:** `network_performance` · **Type:** unconditional truth · **Depends on:** nothing (root)

VPC design, Transit Gateway, Direct Connect, CloudFront and Global Accelerator, and hybrid connectivity.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain3.md>

### data_ingestion — Determine high-performing data ingestion and transformation solutions

- **Node:** `data_ingestion` · **Type:** unconditional truth · **Depends on:** nothing (root)

Streaming and batch ingestion, Glue/Athena transformations, and Kinesis family choices.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain3.md>

---

## Domain: Design Cost-Optimized Architectures (20–20%)

**What the exam asks**

- Design cost-optimized storage solutions
- Design cost-optimized compute solutions
- Design cost-optimized database solutions
- Design cost-optimized network architectures

**Roots (unconditional truths):** `cost_storage`, `cost_compute`, `cost_db`, `cost_network`

### cost_storage — Design cost-optimized storage solutions

- **Node:** `cost_storage` · **Type:** unconditional truth · **Depends on:** nothing (root)

Lifecycle transitions, storage class selection, and snapshot/backup retention economics.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain4.md>

### cost_compute — Design cost-optimized compute solutions

- **Node:** `cost_compute` · **Type:** unconditional truth · **Depends on:** nothing (root)

Purchasing models, right-sizing, and serverless versus instance-based economics.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain4.md>

### cost_db — Design cost-optimized database solutions

- **Node:** `cost_db` · **Type:** unconditional truth · **Depends on:** nothing (root)

Provisioned versus on-demand capacity, reserved capacity, and storage engine tiers.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain4.md>

### cost_network — Design cost-optimized network architectures

- **Node:** `cost_network` · **Type:** unconditional truth · **Depends on:** nothing (root)

Data transfer pricing, VPC endpoint economics, and cheaper connectivity patterns.

Source: <https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain4.md>

---

## Coverage gaps in the question bank

Nodes with no mapped questions are not necessarily unimportant; they are places where the bank cannot measure you. The coach must generate variants or ask you to top up the bank.

- `cost_db` — Design cost-optimized database solutions
