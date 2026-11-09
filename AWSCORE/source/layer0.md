# SAP-C03 Prerequisite Layer 0 — CLF-C02 Cloud Literacy

This layer fills the Practitioner-level (CLF-C02) knowledge that SAP-C03 questions presuppose. It is aimed at a learner who has only deployed web pages with EC2, S3, and VPC. Every claim below was checked against official AWS documentation (links at each section).

## P0.1 cloud-concepts — Cloud computing and the AWS global infrastructure
**Why SAP-C03 needs this:** arch_cloud_design, network_arch, hybrid_integration, disaster_recovery, business_continuity.
**The idea:** Cloud computing means renting someone else's data centers and paying only for what you use, instead of buying servers up front. AWS's physical footprint is layered for fault isolation. Regions are separate geographic areas. Inside each Region, multiple Availability Zones are isolated clusters of data centers, so a failure in one building does not take you down. Around the world, edge locations cache copies of content near viewers. Local Zones push compute and storage into a nearby metro for lower latency; Wavelength embeds compute inside 5G carrier networks for ultra-low latency to mobile devices; Outposts places AWS hardware in your own data center. Elasticity is the payoff: capacity tracks demand, so you trade a fixed upfront cost (CapEx) for a variable bill (OpEx).
**Key distinctions:**
- **Region** = a separate geographic area; resources are *not* automatically replicated across Regions — you choose where to deploy (latency, data-residency law).
- **Availability Zone** = an isolated location *within* a Region; spread copies across AZs to survive a single data-center or power failure.
- **Edge location** = a CloudFront cache point near viewers; it delivers content fast — it does not run your production servers.
- **Local Zone** = an extension of a Region into a nearby metro, for latency-sensitive apps (gaming, live media).
- **Wavelength** = compute at the edge of 5G carrier networks (ultra-low latency to mobile devices); **Outposts** = AWS hardware on *your* premises (local data processing, regulatory needs).
**Trap:** "A Region and an Availability Zone are the same thing at different sizes." They are different layers of fault isolation: an AZ failure is routine and survivable with a multi-AZ design; a Region is meant to be fully isolated, and going multi-Region is a much bigger disaster-recovery commitment.
Source: [Regions and Zones (Amazon EC2 User Guide)](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-regions-availability-zones.html)
Source: [What is Amazon CloudFront?](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html)

## P0.2 well-architected — The six Well-Architected pillars and the design-review mindset
**Why SAP-C03 needs this:** arch_cloud_design, disaster_recovery, business_continuity, pricing_models, cost_allocation, operational_automation, observability.
**The idea:** The Well-Architected Framework is a lens for reviewing designs, not a list of "right answers." It names six pillars — operational excellence, security, reliability, performance efficiency, cost optimization, and sustainability — and a well-architected system balances all of them. Because almost every design choice helps one pillar while hurting another (adding redundancy improves reliability but raises cost), the framework is explicitly about understanding the pros and cons of each decision. That is why SAP-C03 questions read as trade-offs: they rarely ask for the objectively best service, but for the option that best satisfies the stated requirement while accepting a trade. The review itself is a constructive conversation, not an audit.
**Key distinctions:**
- **Operational excellence** = run, monitor, and improve operations; **Security** = protect data and systems.
- **Reliability** = recover from failure and meet demand; **Performance efficiency** = use resources well as demand and technology change.
- **Cost optimization** = avoid unnecessary spend; **Sustainability** = minimize environmental impact (the sixth, easily-forgotten pillar).
- **Trade-offs are explicit:** improving reliability usually costs money; improving performance can add complexity.
- The **AWS Well-Architected Tool** is the free service for measuring a workload against the pillars — distinct from Trusted Advisor, which gives operational cost/security/availability recommendations.
**Trap:** "There is a single 'best architecture,' and the pillars are a scorecard where more is always better." In reality the exam wants the option that best satisfies the stated trade-off — often "cheapest that still meets the requirement" or "simplest that meets the reliability bar."
Source: [AWS Well-Architected Framework — On architecture](https://docs.aws.amazon.com/wellarchitected/latest/framework/architecture.html)
Source: [The pillars of the framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/the-pillars-of-the-framework.html)

## P0.3 shared-responsibility — The shared responsibility model
**Why SAP-C03 needs this:** compliance, identity_security, encryption_kms, multiaccount_governance.
**The idea:** Security and compliance are split between AWS and the customer. AWS is responsible for security **of** the cloud: the physical facilities, hardware, networking, and the host operating system and virtualization layer. You are responsible for security **in** the cloud: everything you put on top of that — the guest OS and its patches, your application code, your data, and the configuration of AWS-provided controls such as security groups. The dividing line moves with the service type: on EC2 you manage the guest OS and everything above it; on abstracted services like S3 and DynamoDB, AWS runs the infrastructure, OS, and platform, leaving you your data (encryption, classification) and IAM permissions. The compliance reports proving AWS's side come from AWS Artifact.
**Key distinctions:**
- **Security OF the cloud** = AWS's job (hardware, software, networking, and facilities that run the services).
- **Security IN the cloud** = your job (guest OS, applications, data, security-group configuration).
- **IaaS (EC2)** → you patch the guest OS; **abstracted/managed (S3, DynamoDB)** → AWS patches everything, you manage data + permissions.
- **AWS Artifact** = the download portal for ISO/PCI/SOC reports you hand to auditors.
**Trap:** "I outsourced security to AWS." Beginners assume using AWS means AWS secures everything. The model explicitly hands you the guest OS, your data, and your access controls — a misconfigured security group or an unpatched instance is *your* breach.
Source: [Shared Responsibility Model](https://aws.amazon.com/compliance/shared-responsibility-model/)
Source: [What is AWS Artifact?](https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html)

## P0.4 service-taxonomy — The core AWS service map
**Why SAP-C03 needs this:** arch_cloud_design, data_storage_db, network_arch, identity_security, storage_db_cost.
**The idea:** AWS has over 200 services, but they fall into a few families, and SAP-C03 mostly tests that you can pick the right family. Compute runs code: EC2 virtual servers, Lambda serverless functions, ECS/EKS containers. Storage holds bytes: S3 objects, EBS block volumes, EFS file systems. Databases store structured, queryable data: RDS/Aurora relational, DynamoDB NoSQL. Networking connects things: VPC isolated networks, Route 53 DNS, CloudFront CDN. Identity controls who: IAM. Integration moves messages: SQS, SNS, EventBridge, Step Functions. Management/governance observes and audits: CloudWatch, CloudTrail, Config. Security protects: KMS, WAF, Shield. "Serverless code" means Lambda; "object storage" means S3; "DNS" means Route 53; "audit trail" means CloudTrail.
**Key distinctions:**
- **Compute:** EC2 = virtual servers you manage; Lambda = run code, no servers; ECS/EKS = run containers.
- **Storage:** S3 = objects over HTTP; EBS = a disk attached to one instance; EFS = shared file system.
- **Database:** RDS/Aurora = managed relational (SQL); DynamoDB = NoSQL key-value.
- **Networking:** VPC = your isolated network; Route 53 = DNS; CloudFront = CDN cache.
- **Identity / integration / management / security:** IAM = permissions; SQS/SNS/EventBridge = messaging; CloudWatch/CloudTrail/Config = observe/audit/comply; KMS = encryption keys.
**Trap:** "S3, EBS, and EFS are interchangeable 'storage.'" They are different models (object vs block vs file) with different use cases, and many SAP-C03 answers hinge on that difference.
Source: [Overview of Amazon Web Services](https://docs.aws.amazon.com/whitepapers/latest/aws-overview/introduction.html)

## P0.5 pricing-support — AWS pricing models and support
**Why SAP-C03 needs this:** pricing_models, network_cost, cost_allocation, storage_db_cost.
**The idea:** AWS is pay-as-you-go: no upfront cost, and you pay for what you consume. The main lever is commitment. On-Demand pays by the second with no commitment. Reserved Instances commit to a specific instance configuration for 1 or 3 years. Savings Plans commit to a spend in USD per hour for 1 or 3 years but stay flexible across instance family, size, and Region. Spot Instances use spare capacity at a large discount but can be interrupted. Separately, data transfer is the classic surprise bill: data into AWS is free, while data out to the internet (egress) is billed, so a busy public application's egress dominates. Trusted Advisor inspects your account for cost, availability, and security recommendations. Support is tiered, with a free Basic plan included.
**Key distinctions:**
- **On-Demand** = no commitment; **Savings Plans** = $/hour commitment (flexible); **Reserved Instances** = specific instance-type commitment; **Spot** = no commitment, interruptible, cheapest.
- **Egress** (data OUT to the internet) is billed; **ingress** (data IN) is free.
- **Trusted Advisor** = recommendations to save money, improve availability/performance, and close security gaps.
- **Basic Support** is free and included with every account; paid tiers add faster response times, the full Trusted Advisor check set, and (at the top tier) a Technical Account Manager.
**Trap:** "Savings Plans and Reserved Instances are the same thing." Savings Plans commit dollars per hour; Reserved Instances commit a specific instance type and Region. Also: "a serverless app can't have a big network bill" — egress still applies.
Source: [Amazon EC2 billing and purchasing options](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-purchasing-options.html)
Source: [AWS Trusted Advisor](https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html)
Source: [AWS Global Network FAQs](https://aws.amazon.com/about-aws/global-infrastructure/global-network/faqs/)

## P0.6 iam-and-accounts-basics — IAM and AWS account fundamentals
**Why SAP-C03 needs this:** identity_security, multiaccount_governance, iac, encryption_kms, cicd_devsecops.
**The idea:** An AWS account is an isolation boundary: its permissions, costs, and resources are separate from every other account. Creating an account gives you one root user with complete access; use it only for the rare tasks that require it. For everything else you create IAM identities. An IAM user is a named person or service with long-term credentials; an IAM role is assumable and issues only temporary credentials, so there is nothing long-lived to leak. A policy is a JSON document that grants or denies actions on resources. The rule that matters: prefer roles over long-term access keys. When you run many accounts, AWS Organizations groups them, applies guardrail policies (SCPs), and produces one consolidated bill — the multi-account baseline that Professional designs assume.
**Key distinctions:**
- **Root user** = the account's initial identity with complete access; don't use it for daily work.
- **IAM user** = long-term identity (password/access keys); **IAM role** = assumable, temporary credentials only.
- **A policy** = a JSON statement of allowed or denied actions on resources.
- **Roles beat long-term keys:** temporary credentials expire, so a leaked credential self-heals.
- **AWS Organizations** = manage many accounts, apply SCPs, and consolidate billing under a management account.
**Trap:** "One big account with everything in it is simplest, so it's fine." Professional designs assume multiple accounts as blast-radius boundaries, governed by Organizations.
Source: [IAM roles](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html)
Source: [What is AWS Organizations?](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html)

## P0.7 edge-and-global - Edge and global services

**Why SAP-C03 needs this:** network_arch, hybrid_integration, network_cost.
**The idea:** When a user is far from your Region, AWS offers four ways to close the distance, each at a different layer. Route 53 answers the DNS question — which IP does this name resolve to — using a routing policy (simple, weighted, latency, failover, geolocation, geoproximity) and a hosted zone that holds your records. CloudFront caches copies of your content in edge locations so viewers download from a nearby cache instead of your origin. Global Accelerator is different: it hands you two static anycast IPs and carries TCP/UDP traffic over the AWS backbone to the nearest healthy regional endpoint. When the public edge is not enough, AWS moves the infrastructure closer: Local Zones place compute and storage in a metro near big population centers, Wavelength puts it inside 5G carrier networks, and Outposts installs AWS-operated racks in your own building.
**Key distinctions:**
- **Route 53** = DNS — it answers "which IP?" and routes names by policy; **CloudFront** = a CDN that caches content at the edge — it delivers bytes, it does not resolve your domain.
- **Global Accelerator** = two static anycast IPs + the AWS backbone to the nearest healthy endpoint (TCP/UDP, no caching); **CloudFront** = content cached at edge locations (HTTP, no static-IP guarantee).
- **Local Zones** = a Region extended into a nearby *metro*; **Wavelength** = compute inside *5G carrier* networks (mobile edge); **Outposts** = AWS racks in *your own building* (residency / on-premises processing).
- **Outposts** is AWS-managed hardware you host on premises, an extension of an Availability Zone; **Local Zones / Wavelength** are AWS-owned locations you do not host.
- Each is "closer to the user" in a different sense: DNS route (Route 53), cache (CloudFront), backbone route (Global Accelerator), metro compute (Local Zones), carrier compute (Wavelength), on-premises compute (Outposts).
**Trap:** "CloudFront, Global Accelerator, and Route 53 are interchangeable ways to speed up my app." They act at different layers — name resolution, content caching, and connection routing — and none of them puts compute on your premises the way Outposts does.
Source: [What is AWS Global Accelerator?](https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html)
Source: [What is AWS Local Zones?](https://docs.aws.amazon.com/local-zones/latest/ug/what-is-aws-local-zones.html)
Source: [What is AWS Wavelength?](https://docs.aws.amazon.com/wavelength/latest/developerguide/what-is-wavelength.html)
Source: [What is AWS Outposts?](https://docs.aws.amazon.com/outposts/latest/userguide/what-is-outposts.html)
Source: [Choosing a routing policy - Amazon Route 53](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html)
