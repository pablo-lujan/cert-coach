# Hooks

The one-line discriminators collected so far in this course. A **hook** is the sentence that picks
the right option when two answers both sound reasonable. Every hook disarms a **trap** — a belief
that is wrong but plausible.

**How to use this file.** A hook is learned when you can say it without looking, *and* when you can
say why the other option is wrong. Read the "Disarms" column as the question the hook answers.

**Provenance.** Every row was taught from official AWS documentation in the sessions recorded in
`study_log.md`. Nothing here was graded from an unverified answer. Hooks that came from a check
against a live AWS page are marked **[doc]**, with the source named in the row.

**Reading order.** The sections follow the course: fundamentals first, then the building blocks.

---

## 1. Storage models — three models, not one

| Hook | Disarms | Section |
|---|---|---|
| **S3 = object. EBS = block. EFS = file.** | "storage is storage — pick the cheapest" | service map |
| **EBS is a disk attached to an instance. EFS is a file system mounted by many instances at once.** | treating EBS and EFS as interchangeable | service map |

## 2. Compute

| Hook | Disarms | Section |
|---|---|---|
| **Serverless means no server to manage — not no servers.** | "serverless is always cheaper and has no infrastructure" | service map |

## 3. Networking and DNS

| Hook | Disarms | Section |
|---|---|---|
| **Route 53 = names to addresses. CloudFront = a cache near the user. ELB = routing incoming traffic.** | mixing the three up | service map |
| **Shield = flood. WAF = payload. Security group = port.** | "WAF and Shield are the same thing" | service map |
| **WAF reads HTTP/HTTPS requests and blocks by rule** (SQLi, XSS, IP lists, rate). It attaches to CloudFront, ALB, API Gateway, AppSync. | thinking WAF is a network-layer firewall | service map |

## 4. Data transfer — the categories are named by destination

| Hook | Disarms | Section |
|---|---|---|
| **Ingress is free. Egress is billed.** | "any transfer costs money" | pricing |
| **Three categories, named by where the data goes: out to the internet, between Availability Zones, between Regions.** | "only traffic to the internet is charged" | pricing **[doc]** |
| **AZ-to-AZ is billed in both directions**, in and out. | "internal traffic is free" | pricing **[doc]** |
| **Serverless removes servers, not network charges** — Lambda is *"billed at standard AWS data transfer rates."* | "a serverless app can't have a big network bill" | pricing **[doc]** |
| **The transfer categories are defined by destination, never by what kind of compute produced the traffic.** That is why the compute model cannot exempt you. | "it's serverless, so the network bill must be small" | pricing **[doc]** |

## 5. Pricing and commitment

| Hook | Disarms | Section |
|---|---|---|
| **On-Demand → Savings Plans → Reserved Instances → Spot**, in that order of price. | "there is one price" | pricing |
| **What you commit matters more than how long.** Savings Plans commit *an amount of compute per hour*; Reserved Instances commit *a specific configuration*. | "Savings Plans and Reserved Instances are the same thing" | pricing **[doc]** |
| **Savings Plans are the flexible one** — Compute Savings Plans apply *"regardless of instance family, instance size, OS, tenancy, or AWS Region."* | "a commitment is always tied to a Region" | pricing **[doc]** |
| **Spot's defining property is interruptible, not cheap.** Cheap is the consequence. | "Spot is just the cheap tier" | pricing |
| **Basic support is free. Paid tiers add response times, the full Trusted Advisor set, and a TAM.** | "support tiers only change the price" | pricing |

## 6. Accounts and identity

| Hook | Disarms | Section |
|---|---|---|
| **An AWS account is an isolation boundary** — permissions, costs and resources are separate. Nothing crosses it unless you grant it. | "everything in my organization can see everything" | accounts |
| **The root user exists from the moment the account is created, has complete access, and cannot be restricted by an IAM policy.** Use it only for tasks that require it. | "root is just another admin user" | accounts |
| **IAM user = long-term credentials. IAM role = assumable, temporary credentials only. IAM group = a container you cannot sign in as. Policy = JSON that grants or denies.** | confusing the four | accounts |
| **Prefer roles over long-term access keys — temporary credentials expire, so a leaked credential heals itself.** | "a service account with an access key is fine" | accounts |
| **Organizations = many accounts, SCPs that only ever subtract permissions, one consolidated bill.** | "one big account with everything in it is simplest, so it's fine" | accounts |

## 7. Region and account as boundaries — the two SAP-C03 items

| Hook | Disarms | Section |
|---|---|---|
| **A KMS key lives in exactly one Region.** | "I'll just use my key in the DR Region" | accounts |
| **Only *customer managed* keys can be multi-Region.** `aws/...` managed keys cannot be replicated. | "AWS managed keys are multi-Region" | accounts **[doc]** |
| **A Backup vault is scoped to one account AND one Region.** | "the vault is account-wide" | accounts |
| **Cross-account recovery needs the destination account's own vault *plus* a key policy statement naming it.** | "the vault alone is enough" | accounts |
| **Always ask: which boundary am I crossing — an account boundary or a Region boundary?** Not "what do I want to happen". | picking a service before identifying the boundary | accounts |

## 8. Databases — pick the engine by shape and access pattern

| Hook | Disarms | Section |
|---|---|---|
| **Transactions and joins → relational (RDS/Aurora). Simple lookups at massive scale → DynamoDB. Analytics over huge data → Redshift. Hot data in front of a database → ElastiCache.** | "DynamoDB scales, so use it for everything" | databases |
| **Multi-AZ = failover without reads** (a synchronous standby). **A read replica = reads without automatic failover** (asynchronous). | "a read replica gives me high availability, and Multi-AZ gives me read scaling" | databases **[doc]** |
| **Aurora replicates storage across Availability Zones** and scales faster than RDS. | treating Aurora as a different kind of database | databases |
| **DAX is a cache serving eventually-consistent reads. It is not a store of record and adds nothing to durability.** | "DAX makes DynamoDB durable" | databases |
| **DynamoDB global tables are multi-active — reads *and* writes in more than one Region.** A cross-Region read replica is read-only with manual promotion. **Decouple by engine, not by schema.** | "add a read replica to survive a Region outage" | databases |
| **LSI = one address, new order. GSI = new address, whole table.** A *local* index is scoped to one partition-key value; a *global* index spans all partitions. | "an LSI can query by a different attribute" | databases **[doc]** |
| **ElastiCache sits in front of a database. It is not a database.** | "put the data in the cache" | databases |
| **DynamoDB capacity: provisioned = fixed throughput; on-demand = pay per request, auto-scaling.** | "DynamoDB is always serverless-priced" | databases |

## 9. Reading the question itself — not a hook about AWS

**In this bank, 43 % of options justify themselves and the correct option is the longest 71 % of the
time. The real exam does neither.** Do not let this bank's shape teach you to pick the longest
option, and do not mistake a self-justifying option for a correct one. Where an option explains
itself, ask whether the *feature* matches the requirement — not whether the sentence sounds true.
