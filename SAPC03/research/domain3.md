# SAP-C03 — Content Domain 3: Cost-Optimized Architecture Design (15%)

Authoritative blueprint: https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html
Every quoted sentence below was read from the cited official AWS page on 2026-11-05. No price, quota, or threshold is invented; where a number decides the answer it is quoted verbatim.

---

### pricing_models

**Unconditional truth:** Compute pricing is a flexibility–discount trade — every discount (Savings Plan, Reserved Instance) is bought by committing to usage or to an instance configuration, while On-Demand and Spot buy no commitment at the cost of a higher, or interruptible, rate.

- **Commitment-based vs capacity-based.** Compute Savings Plans commit a $/hr usage amount for 1–3 years — up to 66% off across any EC2 family/size/AZ/Region/OS plus Fargate/Lambda. EC2 Instance Savings Plans commit to a family in a Region (up to 72%). Reserved Instances commit to an instance type + Region and also reserve capacity.
- **Discriminator:** commit to dollars (Savings Plan), an instance configuration (RI), or nothing (On-Demand). Capacity guarantee → RI/Capacity Reservation; interruptible fault-tolerant work → Spot.
- **Graviton:** up to 20% less than comparable x86, no commitment.
- **Step Functions:** Standard bills per state transition; Express bills per request + duration (64 MB chunks) — high-volume short runs → Express.
- **Rightsize first:** Compute Optimizer flags over-provisioned/idle resources before committing; then target-tracking/scheduled scaling or Fargate Spot.
- **AI levers:** Bedrock Standard/Flex/Priority/Reserved tiers; batch ≈50% lower; prompt caching ≈75% cheaper reads; Provisioned Throughput for committed throughput; cross-Region inference (Global ≈10% savings, no routing cost).
- **Traps:** (1) "RI = Savings Plan" — RI locks config, SP locks $/hr; (2) committing before rightsizing locks in waste.

Source: [Amazon EC2 billing and purchasing options](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-purchasing-options.html) · [Compute Savings Plans](https://aws.amazon.com/savingsplans/compute-pricing/) · [AWS Step Functions pricing](https://aws.amazon.com/step-functions/pricing/) · [AWS Graviton](https://aws.amazon.com/ec2/graviton/) · [What is AWS Compute Optimizer?](https://docs.aws.amazon.com/compute-optimizer/latest/ug/what-is-compute-optimizer.html) · [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/)

---

### network_cost

**Unconditional truth:** On AWS you pay for bytes that cross a boundary — the cheapest path keeps traffic private and in the same Availability Zone or Region.

- **Content delivery.** CloudFront serves from edge caches; origin data transfer "is automatically waived." Origin Shield adds a caching layer that consolidates requests ("as few as one request going to your origin") to cut origin cost, for an incremental per-request charge.
- **NAT gateway vs VPC endpoint.** NAT bills hourly + per-GB processed; a gateway endpoint (S3/DynamoDB) has "no data processing or hourly charges" — route those services through it.
- **AZ-aware architecture.** Cross-AZ traffic within a Region is charged (VPC peering: $0.01/GB each direction); keep chatty tiers in one AZ.
- **Cross-Region replication.** S3 CRR = one-way async copy (destination storage + PUTs + inter-Region transfer OUT). DynamoDB global tables = multi-active (replicated write units + per-replica storage + transfer both ways).
- **TGW / PrivateLink.** TGW bills per-attachment hourly + per-GB processed (peering processing free). PrivateLink bills the endpoint per AZ hourly + per-GB processed; no cross-Region premium.
- **AI routing.** Cross-Region inference adds no routing cost; the Global profile gives ≈10% savings.
- **Trap:** only gateway endpoints are free; interface (PrivateLink) endpoints bill hourly + per-GB.

Source: [Use Amazon CloudFront Origin Shield](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/origin-shield.html) · [Amazon CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/) · [Amazon VPC pricing](https://aws.amazon.com/vpc/pricing/) · [AWS Transit Gateway pricing](https://aws.amazon.com/transit-gateway/pricing/) · [AWS PrivateLink pricing](https://aws.amazon.com/privatelink/pricing/) · [S3 replication](https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication.html) · [Cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html)

---

### cost_allocation

**Unconditional truth:** You can only allocate what you can see — cost allocation tags and cost categories are the two rule-based mechanisms that turn raw usage into a business-unit view, and both must be explicitly enabled.

- **Tagging strategy.** Tags appear in reports only after activation: "You must activate both types of tags separately before they can appear in Cost Explorer or on a cost allocation report." Two types: user-defined (`user:`) and AWS-generated (`aws:`). Key on business unit, project, environment.
- **Enforcement.** Tag policies (Organizations) standardize keys/values and can prevent noncompliant tagging requests; SCPs gate API actions; AWS Config reports noncompliance after the fact.
- **Reporting.** Cost Explorer = visuals/filter/forecast. CUR = "the most comprehensive set of cost and usage data available," published to S3, hourly, queryable with Athena.
- **Chargeback/showback.** Cost categories = rule-based groupings with "split charge rules to allocate shared costs"; split cost allocation covers shared ECS resources; Bedrock token-usage monitoring attributes AI spend.
- **Alerting.** Budgets = threshold alerts (and the fallback for Marketplace spend). Cost Anomaly Detection = "machine learning models to detect and alert on anomalous spend," ~3×/day, up to 24 h lag; it skips Marketplace except Bedrock FMs.
- **Traps:** (1) expecting tags to appear without activation; (2) treating Budgets as anomaly detection — it is threshold-based, not pattern-based.

Source: [Organizing and tracking costs using AWS cost allocation tags](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/cost-alloc-tags.html) · [Tag policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_tag-policies.html) · [What are AWS Cost and Usage Reports?](https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html) · [Cost categories](https://docs.aws.amazon.com/cost-management/latest/userguide/manage-cost-categories.html) · [Detecting unusual spend with AWS Cost Anomaly Detection](https://docs.aws.amazon.com/cost-management/latest/userguide/manage-ad.html)

---

### storage_db_cost

**Unconditional truth:** Storage and database cost optimizes on one axis — whether access is predictable: predictable access → commit or tier manually; unpredictable access → automatic tiering.

- **S3 tiering.** Intelligent-Tiering suits "data with unknown or changing access patterns"; "no retrieval charges, and no additional tiering charges... between access tiers" (per-object fee). Lifecycle rules move predictable data to IA (30-day min) or Glacier (90-/180-day min). EFS lifecycle: IA (30 days) and Archive (90 days).
- **EBS.** gp3 includes a free 3,000 IOPS / 125 MB/s baseline with IOPS independent of size — cheapest general-purpose. gp2 ties IOPS to size; io1/io2 bill provisioned IOPS for sustained high-IOPS.
- **Databases.** DynamoDB on-demand = pay-per-request (spiky); provisioned + reserved = up to 77% off (3-yr, steady). RDS/Aurora RIs: up to 45% (1-yr) / 66% (3-yr). Aurora Serverless bills ACUs (scales to 0). Aurora I/O-Optimized: I/O >25% of spend → "save up to 40%... zero charges for read and write I/O." Database Savings Plans = 1-yr $/hr across DB services.
- **Backup/observability.** DLM automates snapshot retention "at no additional cost"; AWS Backup adds a cold tier. Filter logs before ingestion, use IA log class/retention, control metric cardinality ("each unique combination of dimensions [is] a separate metric").
- **Traps:** (1) Lifecycle rules for unpredictable data (retrieval + minimum-duration charges); (2) paying per-request I/O on an I/O-heavy Aurora.

Source: [S3 pricing](https://aws.amazon.com/s3/pricing/) · [Amazon EBS pricing](https://aws.amazon.com/ebs/pricing/) · [Amazon DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/) · [Amazon Aurora pricing](https://aws.amazon.com/rds/aurora/pricing/) · [Amazon Data Lifecycle Manager](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/snapshot-lifecycle.html) · [EFS lifecycle management](https://docs.aws.amazon.com/efs/latest/ug/lifecycle-management-efs.html) · [Amazon CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/)
