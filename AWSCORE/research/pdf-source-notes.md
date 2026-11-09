# The two PDFs in `AWSCORE/raw/` — what they are and how to use them

Read 2026-11-09 with `pypdf`; text extracted to `AWSCORE/raw/text/` so it can be searched.

| File | Pages | What it is |
|---|---|---|
| `Copia de AWS SpeedRun2.pdf` | 164 | **"AWS Cloud Practitioner SPRINT"** — third-party CLF-C02 study notes. Sections: Cloud Computing, Global Infrastructure, EC2, EC2 Instance Storage, Load Balancing & Auto Scaling, S3, Databases, Cloud Integration, Storage Gateway, Machine Learning, Extra Services, Billing & Costing, IAM, Advance Identity, Managing Infrastructure at Scale, AWS Architecting & Ecosystem, Customer Support Plans, Health Dashboard, Security Services Comparison. |
| `Copia de Cloud Practitioner Dictionary.pdf` | 31 | A **glossary with exam tips** — each term gets a one-line definition plus "Keywords:" and "EXAM TIPS:" (e.g. `"manage AWS from terminal" → AWS CLI`). |

**Both are Practitioner-level.** They were dropped into `SAPC03/raw` but nothing in them is
Professional-level, so they now live in `AWSCORE/raw/`, which is the course they actually serve.

## The rule that governs them

They are **third-party notes, not official documentation.** In this repo that makes them a
**signal, never truth**: they are useful for *finding topics and for keyword association*,
and every fact taken from them must be confirmed on `docs.aws.amazon.com` before it can
become a graded question. Anything accepted on their word alone would enter the bank
unverified, which is the one thing this workspace refuses to do.

Two concrete risks worth naming:
- **Breadth over depth.** 100+ services at one line each. Our course teaches *decision
  rules* on 16 topics; a service list is not a substitute for "which of these two wins".
- **Staleness.** Hand-made notes drift (renames, retired services, changed limits). The
  dictionary predates the recent renames we have already had to correct elsewhere
  (Application Migration Service → AWS Transform MGN, Delta Sharing → OpenSharing).

## Where they support the course

| PDF section | Our topic |
|---|---|
| Cloud Computing, Global Infrastructure, Shared Responsibility | `p0_1` cloud concepts · `p0_3` shared responsibility |
| Billing & Costing, Support Plans | `p0_5` pricing and support |
| IAM, Advance Identity | `p0_6` accounts · `p1_5` identity and access |
| EC2, Load Balancing & Auto Scaling | `p1_2` compute |
| EC2 Instance Storage, S3, Storage Gateway | `p1_3` storage |
| Databases | `p1_4` databases |
| Cloud Integration (SQS/SNS/Kinesis) | `p2_2` loose coupling |
| AWS Architecting & Ecosystem, Well-Architected | `p0_2` pillars · `p2_1` availability |
| Security Services Comparison | `p2_3` security controls |
| Machine Learning, Extra Services | *not in our course* — see below |

## Gaps they reveal

**A. Practitioner breadth we deliberately do not teach** (29 service names appear in the
PDFs and in no course topic): Global Accelerator, Amazon MQ, Health Dashboard, Managed
Blockchain, Elastic Beanstalk, IoT Core, Infrastructure Composer, Device Farm, Fault
Injection Service, Pinpoint, Control Tower, Service Catalog, Machine Image, Amplify,
Marketplace, Transcribe, Bedrock, SageMaker AI, Migration Evaluator, Ground Station,
Compute Optimizer, Pricing Calculator, Billing Dashboard, Shield Advanced, Client VPN.

Some of those are worth knowing at Professional level (Control Tower, Fault Injection,
Compute Optimizer, Global Accelerator, Shield Advanced, Client VPN) — but those belong to
**SAP-C03**, not to the prerequisite course, and SAP-C03 already covers most of them in
`SAPC03/theory.md`.

**B. Services in SAP-C03's official in-scope list that the PDFs mention but our
Professional theory does not** — these are the actionable ones, because they can legitimately
appear on the exam:

| Service | Mentions in the PDFs | Status in SAPC03 |
|---|---:|---|
| QuickSight | 6 | absent |
| Elastic Beanstalk | 7 | absent |
| DocumentDB | 6 | absent |
| Directory Service | 3 | absent |
| Timestream | 3 | absent |
| OpenSearch | 1 | absent |
| Keyspaces · MemoryDB · Cloud WAN · Verified Permissions · Data Transfer Terminal | 0 | absent, and the PDFs do not help |

The five with **0 mentions** must be authored from the official pages — the PDFs give no
shortcut there.

## Recommendation

1. **Keep them as a keyword index, not a source.** Search `AWSCORE/raw/text/*.txt` when a
   term feels unfamiliar; then read the official page before writing anything down.
2. **Do not expand the prerequisite course to Practitioner breadth.** Its value is 16 deep
   topics with decision rules; adding 60 one-liners would make it worse, not better.
3. **Do author the six missing in-scope services in SAP-C03** (QuickSight, Beanstalk,
   DocumentDB, Directory Service, Timestream, OpenSearch) from official docs — the PDFs
   confirm they are exam-relevant enough for a Practitioner course to include them.
4. **Never ingest the PDFs as a question bank.** They contain no questions; they are notes.
