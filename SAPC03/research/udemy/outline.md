# Udemy SAP-C03 course — captured curriculum

**Course:** Ultimate AWS Certified Solutions Architect Professional 2026
**Captured:** 2026-11-16T19:20:01 — https://www.udemy.com/course/aws-solutions-architect-professional/ (public landing page HTML fetched 2026-11-16T17:19Z; Udemy Business mirror is nter.udemy.com, same slug)
**Written for:** SAP-C02
**Video:** 984 min across 198 lectures · **AI summaries:** 197

Licensed Udemy content, captured from the owner's own subscription for personal study. Never redistribute; never ship in a bank or npm package; never treat as an exam answer key.


## Course Introduction

| 1 | ARTICLE_LECTURE | 4 | SAP-C03 Exam Update: FAQ (Please Read) |
| 2 | VIDEO_LECTURE | 4 | Course Introduction - Please Watch |
| | | | <sub>Deliver a fast-paced, slides-based AWS certified solutions architect professional course (sap-c02) focused on deep knowledge and exam strategy, with no hands-on, quizzes, and guidance on prerequisites.</sub> |
| 3 | QUIZ | 0 | Course Expectations Quiz |
| 4 | VIDEO_LECTURE | 3 | About your instructor |
| | | | <sub>Meet your instructor, Stephane Maarek, an AWS certifications and Apache Kafka expert with a data analyst, big data engineer, and solutions architect background, and connect on LinkedIn or Instagram to set goals.</sub> |

## Slides Download

| 5 | ARTICLE_LECTURE | 0 | Slides Download |

## Identity & Federation

| 6 | VIDEO_LECTURE | 13 | IAM |
| | | | <sub>Explain IAM essentials, including users, roles, cross-account access, policy types, and resource-based policies; cover policy structure, conditions, variables, and best practices like least privilege with Access Advisor and Access Analyzer.</sub> |
| 7 | VIDEO_LECTURE | 3 | IAM Access Analyzer |
| | | | <sub>Discover how IAM access analyzer flags externally shared resources across S3 buckets, IAM roles, KMS keys, Lambda functions, SQS queues, and Secrets Manager secrets by defining a zone of trust.</sub> |
| 8 | VIDEO_LECTURE | 13 | STS |
| | | | <sub>Discover how STS enables cross-account access and identity federation through temporary credentials, external IDs, and session tags for secure access and auditing with CloudTrail.</sub> |
| 9 | VIDEO_LECTURE | 9 | Identity Federation & Cognito |
| | | | <sub>Master identity federation in AWS by linking a corporate identity provider to grant external users temporary credentials via SAML 2.0, custom brokers, or web identity federation with Cognito.</sub> |
| 10 | VIDEO_LECTURE | 13 | AWS Directory Services |
| | | | <sub>Explore AWS directory services, including managed Microsoft AD, AD Connector, and Simple AD, with on-premises integration, two-way forest trusts, and SSO across AWS and third-party apps.</sub> |
| 11 | VIDEO_LECTURE | 6 | AWS Organizations |
| | | | <sub>Learn how AWS Organizations manages multiple accounts with a management account and member accounts, using OUs and the organization account access role, plus consolidated billing and SCP.</sub> |
| 12 | VIDEO_LECTURE | 11 | AWS Organizations Policies |
| | | | <sub>Learn how AWS organizations policies use service control policies to restrict actions, require explicit allows, enforce tag policies, opt out of AI services, and implement backups across OUs and accounts.</sub> |
| 13 | VIDEO_LECTURE | 7 | AWS IAM Identity Center |
| | | | <sub>Use AWS IAM Identity Center to enable single sign-on across AWS accounts and business apps with a central login and flexible permission sets.</sub> |
| 14 | VIDEO_LECTURE | 4 | AWS Control Tower |
| | | | <sub>Set up and govern a secure multi account AWS environment with Control Tower, guardrails, and automatic remediation. Integrate IAM Identity Center with AWS Organizations and account factory for streamlined provisioning.</sub> |
| 15 | VIDEO_LECTURE | 5 | AWS Resource Access Manager - RAM |
| | | | <sub>Leverage AWS Resource Access Manager (RAM) to share VPC subnets and other resources across accounts within an AWS Organization, enabling central management while preserving isolation.</sub> |
| 16 | VIDEO_LECTURE | 2 | Summary of Identity & Federation |
| | | | <sub>Explore AWS identity and federation options, from multi-account management with Organizations and Control Tower to SAML 2.0, Cognito, IAM Identity Center, and RAM for sharing resources.</sub> |
| 17 | QUIZ | 0 | Identity & Federation Quiz |

## Security

| 18 | VIDEO_LECTURE | 6 | CloudTrail |
| | | | <sub>Understand how CloudTrail audits AWS activity across accounts and regions, storing management, data, and insights events in S3 or CloudWatch, with Athena for long-term analysis.</sub> |
| 19 | VIDEO_LECTURE | 2 | CloudTrail - EventBridge Integration |
| | | | <sub>Explore how CloudTrail and Amazon EventBridge integrate to intercept API calls and trigger SNS alerts for events like DeleteTable, AssumeRole, and AuthorizeSecurityGroupIngress.</sub> |
| 20 | VIDEO_LECTURE | 7 | CloudTrail - SA Pro |
| | | | <sub>Explore CloudTrail architectures with S3 delivery, encryption, and lifecycle policies, and enable cross-account, multi-region logging with event-driven alerts via CloudWatch, EventBridge, SNS, SQS, or Lambda.</sub> |
| 21 | VIDEO_LECTURE | 8 | KMS |
| | | | <sub>Explore how AWS KMS manages encryption keys and access across services, covering symmetric and asymmetric keys, key types, rotation, and multi-region replicas.</sub> |
| 22 | VIDEO_LECTURE | 4 | Parameter Store |
| | | | <sub>Discover AWS SSM Parameter Store as a secure, serverless configuration and secrets service with optional KMS encryption, versioning, IAM access, EventBridge notifications, and CloudFormation integration.</sub> |
| 23 | VIDEO_LECTURE | 6 | Secrets Manager |
| | | | <sub>Explore AWS Secrets Manager for storing and auto-rotating secrets, securely linking them to RDS and other databases via secret attachments, environment-variable injection in ECS tasks, and Lambda-driven rotation.</sub> |
| 24 | VIDEO_LECTURE | 1 | RDS Security |
| | | | <sub>Explore RDS security options, including KMS encryption at rest for EBS and snapshots, in-flight SSL, and TDE for Oracle or SQL Server; IAM authentication for MySQL, PostgreSQL, and MariaDB.</sub> |
| 25 | VIDEO_LECTURE | 8 | SSL Encryption, SNI & MITM |
| | | | <sub>Learn how SSL/TLS encrypts connections, perform handshakes with asymmetric and symmetric keys, and use SNI to serve certificates on ALB; explore MITM prevention with HTTPS and DNSSEC on Route 53.</sub> |
| 26 | VIDEO_LECTURE | 4 | AWS Certificate Manager - ACM |
| | | | <sub>Learn how AWS certificate manager provisions or accepts public and private SSL certificates for ALB, CloudFront, and API Gateway. ACM renews certs automatically when provisioning them and is regional.</sub> |
| 27 | VIDEO_LECTURE | 5 | CloudHSM |
| | | | <sub>Learn how CloudHSM provides dedicated hardware for key management, requiring you to control keys, security, and backups, with AWS unable to recover lost keys, and contrast with KMS multi-tenant options.</sub> |
| 28 | VIDEO_LECTURE | 3 | Solution Architecture - SSL on ELB |
| | | | <sub>Learn classic SSL architectures for load balancers, including ACM-secured HTTPS to users and HTTP from the load balancer to EC2, plus SSL offloading to CloudHSM for backend TLS.</sub> |
| 29 | VIDEO_LECTURE | 10 | S3 Security |
| | | | <sub>Explore s3 encryption options (sse-s3, sse-kms, sse-c, client-side) and encryption in transit via https. Learn to use bucket and iam policies, vpc/vpce conditions, and pre-signed URLs, plus object locks.</sub> |
| 30 | VIDEO_LECTURE | 4 | S3 Access Points |
| | | | <sub>Learn how S3 access points simplify security and access control by tying dedicated policies to finance, sales, and analytics prefixes for scalable read/write and read-only access.</sub> |
| 31 | VIDEO_LECTURE | 3 | S3 Multi-Region Access Points |
| | | | <sub>Master S3 multi-region access points, a global endpoint that redirects to the nearest replicated bucket across regions for lowest latency, with bidirectional replication and failover options.</sub> |
| 32 | VIDEO_LECTURE | 3 | S3 Object Lambda |
| | | | <sub>Learn how S3 Object Lambda access points use Lambda to modify objects on retrieval, enabling redaction of PII and enrichment from loyalty data within a single S3 bucket.</sub> |
| 33 | VIDEO_LECTURE | 6 | DDoS and AWS Shield |
| | | | <sub>Understand how DDoS attacks threaten availability and how AWS Shield, WAF, CloudFront, and Route 53 defend at the edge, with auto scaling to absorb surges.</sub> |
| 34 | VIDEO_LECTURE | 6 | AWS WAF - Web Application Firewall |
| | | | <sub>Protect your web applications at layer seven with AWS WAF across CloudFront, API Gateway, ALB, and AppSync, using Web ACLs, managed rule groups, and SQL injection and XSS protections.</sub> |
| 35 | VIDEO_LECTURE | 3 | AWS Firewall Manager |
| | | | <sub>Learn to use AWS Firewall Manager to manage firewall rules across accounts with region-level policies, applying WAF and Shield Advanced rules, standardizing security groups, and DNS and network firewall rules.</sub> |
| 36 | VIDEO_LECTURE | 5 | Blocking an IP Address |
| | | | <sub>Master network security in AWS by layering network ACL and security groups, optionally using EC2 firewall, and applying IP filtering at ALB, NLB, WAF, or CloudFront with geo restriction.</sub> |
| 37 | VIDEO_LECTURE | 3 | Amazon Inspector |
| | | | <sub>Amazon Inspector runs automated security assessments on EC2 instances, container images in ECR, and Lambda functions, auditing network exposure and vulnerabilities and reporting findings to AWS Security Hub and EventBridge.</sub> |
| 38 | VIDEO_LECTURE | 4 | AWS Config |
| | | | <sub>Explore how AWS config audits and records resource configurations over time, using rules to evaluate compliance and notify admins via SNS, with per-region setup and centralized cross-account aggregation.</sub> |
| 39 | VIDEO_LECTURE | 1 | AWS Managed Logs |
| | | | <sub>Explore AWS managed logs, including ALB/NLB/CLB access logs exported to S3, CloudTrail, VPC Flow Logs to S3/CloudWatch/Kinesis, and CloudFront, Route 53, S3 access logs and config exports.</sub> |
| 40 | VIDEO_LECTURE | 3 | Amazon GuardDuty |
| | | | <sub>Protect your AWS accounts with Amazon GuardDuty, which uses machine learning, anomaly detection, and third-party data to detect threats from CloudTrail, VPC flow logs, and DNS logs.</sub> |
| 41 | VIDEO_LECTURE | 4 | IAM Advanced Policies |
| | | | <sub>Apply IAM conditions to enforce access controls, using aws:SourceIP to restrict calls, aws:RequestedRegion to limit regions, and ec2:ResourceTag and aws:PrincipalTag with aws:MultiFactorAuthPresent to govern EC2 actions and S3 bucket policies.</sub> |
| 42 | VIDEO_LECTURE | 2 | EC2 Instance Connect |
| | | | <sub>Explain how EC2 Instance Connect uses SendSSHPublicKey to upload a one-time SSH public key for 60 seconds, enabling ephemeral SSH access with CloudTrail auditing and port 22 source IP ranges.</sub> |
| 43 | VIDEO_LECTURE | 3 | AWS Security Hub |
| | | | <sub>AWS security hub provides a central dashboard aggregating alerts from GuardDuty, Macie, Inspector, Config, and more across multiple accounts, with automatic checks, EventBridge findings, and Amazon Detective investigations.</sub> |
| 44 | VIDEO_LECTURE | 1 | Amazon Detective |
| | | | <sub>Learn how Amazon Detective analyzes data from VPC flow logs, CloudTrail, and GuardDuty with machine learning and graphs to quickly identify the root cause and provide unified visualizations.</sub> |
| 45 | QUIZ | 0 | Security Quiz |

## Compute & Load Balancing

| 46 | VIDEO_LECTURE | 4 | Solution Architecture on AWS |
| | | | <sub>Map users to Route 53 and a CDN, delivering static content from S3 or Glacier. Connect dynamic content to compute options like EC2, Lambda, and ECS.</sub> |
| 47 | VIDEO_LECTURE | 10 | EC2 |
| | | | <sub>Explore EC2 fundamentals, including instance families for RAM, CPU, I/O, GPU, placement groups (cluster, spread, partition), launch options, Graviton, monitoring, and recovery with CloudWatch.</sub> |
| 48 | VIDEO_LECTURE | 6 | High Performance Computing (HPC) |
| | | | <sub>Explore high-performance computing on AWS, covering data transfer options, scalable EC2 compute and inter-node networking, HPC storage, and Batch and ParallelCluster tools.</sub> |
| 49 | VIDEO_LECTURE | 8 | Auto Scaling |
| | | | <sub>Scale with auto scaling groups using dynamic policies, target tracking, step and predictive scaling, guided by CPU utilization and request count per target.</sub> |
| 50 | VIDEO_LECTURE | 5 | Auto Scaling Update Strategies |
| | | | <sub>Examine auto scaling update strategies for updating applications with minimal downtime. Compare using a launch template in the same ASG, or separate ASGs and ALBs with Route 53 weighted routing.</sub> |
| 51 | VIDEO_LECTURE | 5 | Spot Instances & Spot Fleet |
| | | | <sub>Learn how EC2 spot instances and spot fleets cut costs up to 90% by bidding a max price, with strategies like lowest price and diversified pools for resilient workloads.</sub> |
| 52 | VIDEO_LECTURE | 11 | Amazon ECS - Elastic Container Service |
| | | | <sub>Explore how amazon ecs orchestrates docker containers on ec2 or fargate, using task definitions, clusters, and services, with load balancing, auto scaling, and iam roles for security.</sub> |
| 53 | VIDEO_LECTURE | 3 | Amazon ECR - Elastic Container Registry |
| | | | <sub>Explore Amazon ECR to store and manage Docker images on AWS, using private and public repositories, cross-region replication, and image scanning with basic or enhanced scans.</sub> |
| 54 | VIDEO_LECTURE | 4 | Amazon EKS - Elastic Kubernetes Service |
| | | | <sub>Learn how Amazon EKS runs Kubernetes containers on aws with ec2 and Fargate launch modes. Understand managed and self-managed node options, storage classes, and vpc-aware networking.</sub> |
| 55 | VIDEO_LECTURE | 4 | ECS Anywhere & EKS Anywhere |
| | | | <sub>Discover how ECS Anywhere runs ECS tasks on on-prem infrastructure with the ECS and SSM agents and an external launch type. Explore EKS Distro, installer, and connector options.</sub> |
| 56 | VIDEO_LECTURE | 7 | AWS Lambda - Part 1 |
| | | | <sub>Explore how AWS Lambda integrates with API gateway, S3, DynamoDB, and EventBridge to build serverless workflows, manage concurrency, CodeDeploy deployments, and observability via CloudWatch and X-Ray.</sub> |
| 57 | VIDEO_LECTURE | 7 | AWS Lambda - Part 2 |
| | | | <sub>Explore how AWS Lambda operates inside a VPC, accessing private RDS and DynamoDB via NAT gateway or VPC endpoint, and compare synchronous vs asynchronous invocations, idempotency, and DLQ strategies.</sub> |
| 58 | VIDEO_LECTURE | 9 | Elastic Load Balancers - Part 1 |
| | | | <sub>Compare and contrast AWS load balancers — classic, application, network, and gateway — highlighting capabilities, protocols, health checks, and target types, including integration with ECS, Lambda, and IP targets.</sub> |
| 59 | VIDEO_LECTURE | 7 | Elastic Load Balancers - Part 2 |
| | | | <sub>Explore cross-zone balancing across availability zones with application and network load balancers, and examine sticky sessions and routing algorithms like least outstanding requests, round robin, and flow hash.</sub> |
| 60 | VIDEO_LECTURE | 13 | API Gateway |
| | | | <sub>Explore how Amazon API Gateway exposes rest APIs, proxies to Lambda, supports authentication and caching, and uses OpenAPI specs with deployment stages and edge, regional, or private endpoints.</sub> |
| 61 | VIDEO_LECTURE | 5 | API Gateway - Part 2 |
| | | | <sub>Explore api gateway usage plans with api keys, throttling, and quotas, and discover WebSocket API for real-time two-way communication, private access via vpc endpoints, and resource policies.</sub> |
| 62 | VIDEO_LECTURE | 3 | AWS AppSync |
| | | | <sub>Explore AppSync, a managed GraphQL service that aggregates data from DynamoDB, Aurora, Elasticsearch, and Lambda. Enable real-time updates via WebSockets and secure access with Cognito groups in resolvers.</sub> |
| 63 | VIDEO_LECTURE | 12 | Route 53 - Part 1 |
| | | | <sub>Discover Route 53 record types like A, AAAA, CNAME, and NS, and how alias records enable root-domain mapping; learn routing policies including simple, weighted, latency, failover, geolocation, and geoproximity.</sub> |
| 64 | VIDEO_LECTURE | 6 | Route 53 - Part 2 |
| | | | <sub>Explore Route 53 hosted zones, public and private, and learn how health checks, calculated health checks, and CloudWatch alarms enable automated failover with SNS, Lambda, and CloudWatch integration.</sub> |
| 65 | VIDEO_LECTURE | 7 | Route 53 - Resolvers & Hybrid DNS |
| | | | <sub>Explore hybrid DNS with Route 53 Resolver, inbound and outbound endpoints, and resolver rules to enable cross-network queries between VPCs, on-prem, and private hosted zones.</sub> |
| 66 | VIDEO_LECTURE | 3 | AWS Global Accelerator |
| | | | <sub>Leverage AWS Global Accelerator to route traffic via anycast edge locations over the internal network. Gain fast regional failover, health checks, and DDoS protection for HTTP, TCP, and UDP endpoints.</sub> |
| 67 | VIDEO_LECTURE | 11 | Comparison of Solutions Architecture |
| | | | <sub>Compare AWS architectures from EC2 with elastic IP to API gateway with HTTP, focusing on scaling, failover, and cost across ALB, ASG, ECS, Fargate, Lambda, and Route 53.</sub> |
| 68 | VIDEO_LECTURE | 4 | AWS Outposts |
| | | | <sub>Explore AWS Outposts within a hybrid cloud model, extending AWS services to on-premises racks for low latency and data residency, with a fully managed, cloud-like experience on EC2 and S3.</sub> |
| 69 | VIDEO_LECTURE | 2 | AWS WaveLength |
| | | | <sub>Discover AWS WaveLength zones that deploy EC2, EBS, and VPC at the edge within 5G networks via carrier gateway to deliver ultra-low latency, with secure access to RDS or DynamoDB.</sub> |
| 70 | VIDEO_LECTURE | 4 | AWS Local Zones |
| | | | <sub>Learn how AWS local zones extend a region to bring compute and storage closer to end users for low-latency applications, enabling Boston in US-East-1 and launching EC2 into local zone.</sub> |
| 71 | QUIZ | 0 | Compute & Load Balancing Quiz |

## Storage

| 72 | VIDEO_LECTURE | 9 | EBS & Local Instance Store |
| | | | <sub>Compare EBS volumes and EC2 instance store, covering multi-attach, snapshots, and cross-AZ transfer, plus encryption, Data Lifecycle Manager, and fast snapshot restore for performance.</sub> |
| 73 | VIDEO_LECTURE | 9 | Amazon EFS |
| | | | <sub>Amazon elastic file system (efs) provides scalable, posix-compliant nfs storage for ec2 instances across multiple azs and on-premises, with access points, encryption, and cross-region replication.</sub> |
| 74 | VIDEO_LECTURE | 10 | Amazon S3 |
| | | | <sub>Leverage Amazon S3 as serverless, pay-as-you-go object storage for static content with lifecycle and replication policies.</sub> |
| 75 | VIDEO_LECTURE | 1 | Amazon S3 - Storage Class Analysis |
| | | | <sub>Analyze S3 analytics to determine when to transition objects to the Standard or Standard IA storage classes. Visualize the data in Amazon QuickSight and inform lifecycle rules to optimize storage.</sub> |
| 76 | VIDEO_LECTURE | 6 | Amazon S3 - Storage Lens |
| | | | <sub>Explore S3 storage lens to analyze and optimize storage across your organization, identify anomalies, boost cost efficiency, and enforce data protection with a configurable dashboard and exports.</sub> |
| 77 | VIDEO_LECTURE | 6 | S3 Solution Architecture |
| | | | <sub>Compare CloudFront in front of S3, EC2-EBS options, and EFS for shared data, index S3 with DynamoDB and Lambda, and use presigned URLs for access.</sub> |
| 78 | VIDEO_LECTURE | 8 | Amazon FSx |
| | | | <sub>Explore Amazon FSx offerings for Windows File Server, Lustre, NetApp ONTAP, and OpenZFS; learn deployment options, performance, integration with S3, and use cases from on-premises to HPC.</sub> |
| 79 | VIDEO_LECTURE | 3 | Amazon FSx - Solution Architectures |
| | | | <sub>Explore Amazon FSx solution architectures, migrating from single to multi-AZ with DataSync or backup restores, and use data lazy loading in FSx for Lustre to start processing S3 data efficiently.</sub> |
| 80 | VIDEO_LECTURE | 4 | AWS DataSync |
| | | | <sub>Explore AWS data sync, moving data between on-premises and AWS services like S3, EFS, or FSx, using on-premises agents over NFS, SMB, or HDFS with scheduled transfers preserving metadata.</sub> |
| 81 | VIDEO_LECTURE | 1 | AWS DataSync - Solution Architecture |
| | | | <sub>Design and implement private access to AWS DataSync over Direct Connect by using a VPC interface endpoint and private link, enabling a private virtual interface and secure data transfer.</sub> |
| 82 | VIDEO_LECTURE | 2 | AWS Data Exchange |
| | | | <sub>Explore how AWS Data Exchange lets you find, subscribe to, and load third-party datasets into Amazon S3 and Redshift, license data, and run analytics or machine learning with SageMaker.</sub> |
| 83 | VIDEO_LECTURE | 5 | AWS Transfer Family |
| | | | <sub>Learn how AWS Transfer Family offers FTP, FTPS, and SFTP interfaces to move data to S3 or EFS with a fully managed, scalable service.</sub> |
| 84 | VIDEO_LECTURE | 3 | AWS Storage Services Price Comparison |
| | | | <sub>Learn to compare AWS storage prices across EBS, EFS, and S3, rank io1/io2 highest to sc1 lowest, and match use cases with cost.</sub> |
| 85 | QUIZ | 0 | Storage Quiz |

## Caching

| 86 | VIDEO_LECTURE | 8 | CloudFront - Part 1 |
| | | | <sub>Utilize Amazon CloudFront, a global cdn, to cache content at edge locations, reduce latency, and protect against DDoS, while integrating with S3, VPC origins, and API Gateway for secure delivery.</sub> |
| 87 | VIDEO_LECTURE | 5 | CloudFront - Part 2 |
| | | | <sub>Explore CloudFront geo restriction with allow and block lists using a geo-ip database and the CloudFront-Viewer-Country header, along with price classes, signed URLs, and custom error pages.</sub> |
| 88 | VIDEO_LECTURE | 10 | Lambda@Edge and CloudFront Functions |
| | | | <sub>Compare CloudFront functions and Lambda@Edge, running at the edge to customize requests and responses, for use cases like cache key normalization, authentication, and bot mitigation.</sub> |
| 89 | VIDEO_LECTURE | 3 | Lambda@Edge Reduce Latency |
| | | | <sub>Use Lambda@Edge to route CloudFront requests to the nearest origin by cross-region replication between S3 buckets, reducing first-hit latency for edge users.</sub> |
| 90 | VIDEO_LECTURE | 5 | Amazon ElastiCache |
| | | | <sub>Learn how Amazon ElastiCache delivers managed cache with Redis or Memcached, enabling stateless apps and reduced database load, and compare their high availability, persistence, and caching strategies.</sub> |
| 91 | VIDEO_LECTURE | 5 | Handling Extreme Rates |
| | | | <sub>Explore handling extremely high request rates on AWS by leveraging edge caching with CloudFront and Route 53, and caching across compute and database layers.</sub> |
| 92 | QUIZ | 0 | Caching Quiz |

## Databases

| 93 | VIDEO_LECTURE | 12 | DynamoDB |
| | | | <sub>Explore DynamoDB, a fully managed NoSQL database that scales to 1 million requests per second with provisioned or on-demand capacity. It supports CRUD, ACID transactions, backups, and point-in-time recovery.</sub> |
| 94 | VIDEO_LECTURE | 3 | Amazon OpenSearch |
| | | | <sub>Explore OpenSearch, the open source fork of Elasticsearch, with OpenSearch Dashboards, Logstash, and serverless or managed clusters for log analytics, real-time monitoring, security analytics, and full-text search.</sub> |
| 95 | VIDEO_LECTURE | 10 | RDS |
| | | | <sub>Explore Amazon RDS as a managed database service with engines like PostgreSQL, MySQL, MariaDB, Oracle, SQL Server, plus VPC isolation, backups, Multi-AZ, read replicas, and cross-region recovery.</sub> |
| 96 | VIDEO_LECTURE | 7 | Aurora - Part 1 |
| | | | <sub>Learn aurora’s architecture with auto expanding storage, six data copies across three azs, writer and reader endpoints, up to 15 read replicas, cross-region replication, and performance insights with cloudwatch logs.</sub> |
| 97 | VIDEO_LECTURE | 7 | Aurora - Part 2 |
| | | | <sub>Aurora serverless with autoscaling and per-second pricing, the Data API, and secure access via Secrets Manager, then leverage RDS Proxy and read replicas for scalable, disaster-resilient database architectures.</sub> |
| 98 | QUIZ | 0 | Databases Quiz |

## Service Communication

| 99 | VIDEO_LECTURE | 10 | Step Functions |
| | | | <sub>Orchestrate AWS Step Functions and other AWS services with visual state machines, choosing standard or express workflows for scalable, error-handled orchestration.</sub> |
| 100 | VIDEO_LECTURE | 9 | SQS |
| | | | <sub>Explore serverless SQS, an IAM-secured queue that decouples services for asynchronous workloads, handles large messages via S3 keys, supports standard and fifo modes, and uses dead-letter queues with idempotent consumers.</sub> |
| 101 | VIDEO_LECTURE | 2 | Amazon MQ |
| | | | <sub>Discover Amazon MQ, a managed broker for RabbitMQ and ActiveMQ that supports open protocols like MQTT and AMQP, enabling cloud migrations and providing queue and topic features with multi-AZ failover.</sub> |
| 102 | VIDEO_LECTURE | 4 | Amazon SNS |
| | | | <sub>Publish messages to an Amazon SNS topic and reach many subscribers via email, SMS, HTTP endpoints, or AWS services like Lambda, SQS, and Kinesis Data Firehose, using the pub/sub pattern.</sub> |
| 103 | VIDEO_LECTURE | 6 | Amazon SNS - SQS Fan Out Pattern |
| | | | <sub>Learn the SNS to SQS fan-out pattern: publish once to an SNS topic and fan out to multiple SQS queues, including FIFO, with cross-region delivery, persistence, retries, and filtering.</sub> |
| 104 | VIDEO_LECTURE | 3 | Amazon SNS - Message Delivery Retries |
| | | | <sub>Explore how amazon sns uses a delivery policy with retries for endpoint issues, supports custom policies for http endpoints, and uses dead letter queues attached to subscriptions.</sub> |
| 105 | QUIZ | 0 | Service Communication Quiz |

## Data Engineering

| 106 | VIDEO_LECTURE | 4 | Amazon Kinesis Data Streams |
| | | | <sub>Explore Amazon Kinesis Data Streams for real-time data collection from producers, with durable storage up to 365 days, and use KPL and KCL for optimized producers and consumers.</sub> |
| 107 | VIDEO_LECTURE | 9 | Amazon Data Firehose |
| | | | <sub>Explore Kinesis Data Firehose, a fully managed, near real-time service that reads from Kinesis Data Streams, transforms with Lambda, and delivers batched writes to S3, Redshift, OpenSearch, or Splunk.</sub> |
| 108 | VIDEO_LECTURE | 2 | Amazon Managed Service for Apache Flink |
| | | | <sub>Explore the Amazon managed service for Apache Flink to run real-time stream processing on AWS, reading from Kinesis Data Streams or Amazon MSK, with managed compute and checkpoint-based backups.</sub> |
| 109 | VIDEO_LECTURE | 8 | Streaming Architectures |
| | | | <sub>Explore real-time streaming architectures for data engineering with Amazon Kinesis data streams, Kinesis Data Firehose, DynamoDB, and S3, comparing cost, latency, and retention across architectures.</sub> |
| 110 | VIDEO_LECTURE | 4 | Amazon MSK |
| | | | <sub>Explore Amazon MSK, a fully managed Apache Kafka service on AWS, compare it with Kinesis, and learn to deploy, scale, use the serverless option, and consume from Kafka topics.</sub> |
| 111 | VIDEO_LECTURE | 7 | AWS Batch |
| | | | <sub>Learn how to run batch jobs with Docker images on AWS Batch using managed or unmanaged compute environments, including EC2, Spot instances, and Fargate options.</sub> |
| 112 | VIDEO_LECTURE | 6 | Amazon EMR |
| | | | <sub>EMR, Elastic MapReduce, migrates on-premise Hadoop clusters to AWS for scalable big data processing. Use EMRFS with S3 for durable storage, and leverage auto-scaling, instance types, and cost options.</sub> |
| 113 | VIDEO_LECTURE | 3 | Running Jobs on AWS |
| | | | <sub>Explore approaches to run and monitor jobs on AWS, from EC2 cron jobs to serverless event driven patterns with EventBridge and Lambda, Batch, Fargate, and EMR for big data workloads.</sub> |
| 114 | VIDEO_LECTURE | 2 | AWS Glue |
| | | | <sub>Discover AWS Glue, a serverless ETL service that extracts data from S3 or RDS, transforms it, and loads it to Redshift, using Glue Data Catalog and crawlers for data discovery.</sub> |
| 115 | VIDEO_LECTURE | 9 | Redshift |
| | | | <sub>Explore Amazon Redshift for data warehousing and OLAP with columnar storage and mass parallel processing, including provisioned or serverless clusters, loading from S3, Redshift Spectrum, and advanced recovery.</sub> |
| 116 | VIDEO_LECTURE | 2 | Amazon DocumentDB |
| | | | <sub>Explore DocumentDB, a fully managed, MongoDB-compatible AWS service with 3-AZ replication and auto-scaling storage. Learn its pricing model—instances, IO, storage, and backups—with no upfront costs and no on-demand tier.</sub> |
| 117 | VIDEO_LECTURE | 2 | Amazon Timestream |
| | | | <sub>Explore Amazon Timestream, a fully managed time series database that is fast, scalable, and serverless, with SQL compatibility and in-memory recent data and cost-optimized historical storage.</sub> |
| 118 | VIDEO_LECTURE | 6 | Amazon Athena |
| | | | <sub>Amazon Athena is a serverless, presto-based SQL query service that analyzes data stored in S3 without moving it. It supports parquet, ORC, Avro, CSV, and JSON.</sub> |
| 119 | VIDEO_LECTURE | 4 | Amazon QuickSight |
| | | | <sub>Explore Amazon QuickSight, a serverless BI service for building interactive dashboards from owned data sources, with per-session pricing, Spice engine for fast analytics, and sharing analyses with users.</sub> |
| 120 | VIDEO_LECTURE | 4 | Big Data Architecture |
| | | | <sub>Explore how to build a scalable AWS big data architecture from real-time ingestion with Kinesis and S3 to analytics and visualization using EMR, Redshift, Athena, and QuickSight.</sub> |
| 121 | QUIZ | 0 | Data Engineering Quiz |

## Monitoring

| 122 | VIDEO_LECTURE | 6 | CloudWatch |
| | | | <sub>Master CloudWatch metrics, alarms, and dashboards for EC2 monitoring, custom metrics and high resolution data, auto scaling triggers, and canaries that test APIs and routes with proactive recovery options.</sub> |
| 123 | VIDEO_LECTURE | 8 | CloudWatch Logs |
| | | | <sub>Ingest data into CloudWatch Logs via the SDK, Logs Agent, or Unified Agent; enable integrations with Elastic Beanstalk, ECS, Lambda, and Route 53; manage log groups, streams, retention, and exports.</sub> |
| 124 | VIDEO_LECTURE | 7 | Amazon EventBridge |
| | | | <sub>Explore Amazon EventBridge, formerly CloudWatch Events, to schedule cron jobs, react to service events, and route them to Lambda, SNS, SQS, or other destinations, including cross-account and partner event buses.</sub> |
| 125 | VIDEO_LECTURE | 2 | X-Ray |
| | | | <sub>Trace requests across microservices with AWS X-Ray to analyze latency and error rates in distributed systems. Discover X-Ray integrations with EC2, ECS, Lambda, Beanstalk, and API Gateway and IAM requirements.</sub> |
| 126 | VIDEO_LECTURE | 6 | AWS Personal Health Dashboard |
| | | | <sub>Learn how the AWS personal health dashboard tracks outages and maintenance affecting your resources. Use AWS Health API, EventBridge, and CloudWatch to trigger Lambda, SNS, SQS, or Kinesis for automation.</sub> |
| 127 | QUIZ | 0 | Monitoring Quiz |

## Deployment and Instance Management

| 128 | VIDEO_LECTURE | 7 | Elastic Beanstalk |
| | | | <sub>Leverage AWS Elastic Beanstalk to re-platform on-premise apps to the cloud, manage web and worker deployments with EC2, ASG, ELB, RDS, and SQS, and perform blue/green rollouts with Route 53.</sub> |
| 129 | VIDEO_LECTURE | 10 | CodeDeploy |
| | | | <sub>Master how AWS CodeDeploy deploys to EC2, ASG, ECS, and Lambda using in place and blue/green strategies, with canary options and pre traffic hooks.</sub> |
| 130 | VIDEO_LECTURE | 8 | CloudFormation |
| | | | <sub>Explore how CloudFormation delivers infrastructure as code across accounts and regions, covering deletion policies, custom resources, StackSets, drift detection, Secrets Manager integration, and resource imports.</sub> |
| 131 | VIDEO_LECTURE | 4 | Service Catalog |
| | | | <sub>Enable governance and standardization by using AWS Service Catalog to present portfolios of authorized CloudFormation templates through a self-service portal, controlled by admins with IAM roles and ServiceNow integration.</sub> |
| 132 | VIDEO_LECTURE | 2 | SAM - Serverless Application Model |
| | | | <sub>Explore the serverless application model (sam), a yaml-based framework for building and deploying Lambda, DynamoDB, API Gateway, and Step Functions, with local testing and traffic shifting via CodeDeploy.</sub> |
| 133 | VIDEO_LECTURE | 2 | AWS CDK - Cloud Development Kit |
| | | | <sub>Define cloud infrastructure with familiar languages via the AWS CDK, which compiles to CloudFormation templates and deploys infrastructure and app code together, including Lambda and ECS resources.</sub> |
| 134 | VIDEO_LECTURE | 8 | AWS Systems Manager - SSM |
| | | | <sub>Manage EC2 and on-premises servers at scale with AWS Systems Manager, using patch automation, Run Command, Session Manager, and OpsCenter with IAM, CloudWatch, and CloudTrail for secure, auditable operations.</sub> |
| 135 | VIDEO_LECTURE | 2 | AWS Cloud Map |
| | | | <sub>Discover how AWS Cloud Map provides a fully managed resource discovery map for backend services, registers health status, and enables endpoint updates via API, SDK, or DNS with Route 53.</sub> |
| 136 | QUIZ | 0 | Deployment and Instance Management Quiz |

## Cost Control

| 137 | VIDEO_LECTURE | 1 | Cost Allocation Tags |
| | | | <sub>Enable cost allocation tags to build detailed billing reports, using AWS generated tags and user tags that appear in billing after about 24 hours, aiding cross-account cost grouping.</sub> |
| 138 | VIDEO_LECTURE | 0 | AWS Tag Editor |
| | | | <sub>Master the AWS tag editor to manage tags across multiple resources at once, add, update, and delete tags, and search for tagged or untagged resources across all regions.</sub> |
| 139 | VIDEO_LECTURE | 4 | Trusted Advisor |
| | | | <sub>Discover how AWS Trusted Advisor analyzes your account for cost optimization, performance, security, fault tolerance, service limits, and operational excellence, with practical use of EventBridge, service quotas, and alerts.</sub> |
| 140 | VIDEO_LECTURE | 1 | AWS Service Quotas |
| | | | <sub>Learn how AWS Service Quotas alerts you near limits. Use CloudWatch alarms from the Service Quotas console to monitor Lambda concurrent executions and trigger notifications.</sub> |
| 141 | VIDEO_LECTURE | 3 | EC2 Launch Types & Savings Plan |
| | | | <sub>Compare EC2 launch types—on-demand, spot, reserved, convertible, and dedicated—and learn how compute savings plans offer flexible long-term discounts.</sub> |
| 142 | VIDEO_LECTURE | 4 | S3 Cost Savings |
| | | | <sub>Explore S3 cost savings by selecting storage classes and using lifecycle rules to transition or delete objects, and enable requester pays with a bucket policy.</sub> |
| 143 | VIDEO_LECTURE | 6 | S3 Storage Classes - Reminder |
| | | | <sub>Explore S3 storage classes, including standard, infrequent access, one zone-IA, Glacier instant retrieval, Glacier flexible retrieval, Glacier deep archive, and intelligent-tiering, plus 11 nines durability and automatic lifecycle moves.</sub> |
| 144 | VIDEO_LECTURE | 6 | AWS Budgets & Cost Explorer |
| | | | <sub>Master AWS budgets and cost explorer to manage costs with usage, cost, reservation, and savings plan budgets, alarms, budget actions, and 12-month cost forecasting.</sub> |
| 145 | VIDEO_LECTURE | 2 | AWS Compute Optimizer |
| | | | <sub>Explore how AWS Compute Optimizer analyzes EC2 instances, autoscaling groups, EBS volumes, and Lambda functions to recommend cost-saving resource changes and improve performance using machine learning and CloudWatch metrics.</sub> |
| 146 | VIDEO_LECTURE | 1 | EC2 Reserved Instance |
| | | | <sub>Learn how to share EC2 reserved instances within an AWS organization, control sharing from the management account, and renew by queueing a purchase on the exact expiration date.</sub> |
| 147 | QUIZ | 0 | Cost Control Quiz |

## Migration

| 148 | VIDEO_LECTURE | 5 | Cloud Migration Strategies - The 7Rs |
| | | | <sub>Explore the seven Rs of cloud migration—retire, retain, relocate, rehost, replatform, repurchase, and refactor and re-architect—and learn how each strategy applies to on-premises to AWS cloud transitions.</sub> |
| 149 | VIDEO_LECTURE | 8 | Storage Gateway |
| | | | <sub>Explore how AWS Storage Gateway bridges on-premises data to the cloud in hybrid deployments, enabling S3 file, volume, and tape gateways with caching and lifecycle policies.</sub> |
| 150 | VIDEO_LECTURE | 5 | Storage Gateway - Advanced Concepts |
| | | | <sub>Learn how File Gateway bridges on-premise servers to Amazon S3 via NFS/SMB, enabling cloud migration, S3-based processing with Lambda and Athena, plus lifecycle, versioning, and object lock for compliance.</sub> |
| 151 | VIDEO_LECTURE | 3 | Snow Family |
| | | | <sub>Explore AWS Snowball and Snowball Edge devices for data migrations and edge computing, comparing 210 TB storage optimized and 28 TB compute optimized, with on-device EC2 or Lambda for processing.</sub> |
| 152 | VIDEO_LECTURE | 1 | Snow Family - Improving Performance |
| | | | <sub>Improve Snow Family transfer performance by batching small files, performing multiple writes from multiple terminals, directly connecting the Snow device to the computer, and using the S3 adapter for Snowball.</sub> |
| 153 | VIDEO_LECTURE | 6 | AWS DMS - Database Migration Services |
| | | | <sub>Discover how AWS DMS provides resilient migrations to AWS with homogeneous and heterogeneous migrations, continuous data replication via CDC, and Snowball-assisted transfer, plus schema conversion with SCT.</sub> |
| 154 | VIDEO_LECTURE | 1 | AWS CART - Cloud Adoption Readiness Tool |
| | | | <sub>Explore the cloud adoption readiness tool (CART) and its six perspectives—business, people, process, platform, operations, and security—to generate a custom report with migration readiness and AWS best-practice recommendations.</sub> |
| 155 | VIDEO_LECTURE | 12 | Disaster Recovery |
| | | | <sub>Define disaster recovery strategies for AWS architectures, comparing backup and restore, pilot light, warm standby, and multi-site setups while clarifying RPO and RTO.</sub> |
| 156 | VIDEO_LECTURE | 2 | AWS FIS - Fault Injection Simulator |
| | | | <sub>Explore AWS Fault Injection Simulator to run chaos engineering experiments that disrupt EC2, ECS, EKS, and RDS, revealing bottlenecks and resiliency gaps through CloudWatch, EventBridge, and X-Ray.</sub> |
| 157 | VIDEO_LECTURE | 7 | VM Migrations Services |
| | | | <sub>Discover AWS on-prem migration options, including agentless and agent-based discovery, migration hub data exploration with Athena, and application migration with MGN and elastic disaster recovery, plus DMS for databases.</sub> |
| 158 | VIDEO_LECTURE | 1 | AWS Migration Evaluator |
| | | | <sub>Leverage AWS Migration Evaluator to build a data-driven migration business case by discovering your on-premises footprint, dependencies, and costs, then define target state and plan in AWS.</sub> |
| 159 | VIDEO_LECTURE | 3 | AWS Backup |
| | | | <sub>Centralize and automate backups across AWS services with AWS Backup, supporting cross-region and cross-account protection, on-demand or scheduled backups, and vault lock for tamper-proof retention.</sub> |
| 160 | QUIZ | 0 | Migration Quiz |

## VPC

| 161 | VIDEO_LECTURE | 13 | VPC - Basics |
| | | | <sub>Understand VPC basics: cidr blocks, private ip ranges, vpc and subnets, route tables, and gateways like igw and nat, plus security groups and vpc flow logs.</sub> |
| 162 | VIDEO_LECTURE | 7 | VPC Peering |
| | | | <sub>Learn how VPC peering privately connects two VPCs with non overlapping CIDRs, updates route tables, and enables cross-account and inter-region communication, while recognizing non-transitive behavior and edge-to-edge routing limits.</sub> |
| 163 | VIDEO_LECTURE | 10 | Transit Gateway |
| | | | <sub>Explore how AWS transit gateway enables hub-and-spoke connectivity across thousands of VPCs, Direct Connect, and on-premises VPNs, with RAM sharing, cross-region peering, and controlled routing.</sub> |
| 164 | VIDEO_LECTURE | 6 | VPC Endpoints |
| | | | <sub>Learn how VPC endpoints provide private access to AWS services from a VPC, using gateway endpoints for S3 and DynamoDB and interface endpoints for others, with DNS and routing considerations.</sub> |
| 165 | VIDEO_LECTURE | 7 | VPC Endpoint Policies |
| | | | <sub>Explore how VPC endpoint policies control access at the endpoint level, using JSON documents to restrict services like SQS and S3, and learn troubleshooting steps for private subnet access.</sub> |
| 166 | VIDEO_LECTURE | 5 | PrivateLink |
| | | | <sub>Explore AWS PrivateLink, a secure, scalable way to expose services via VPC endpoint services using a network load balancer and ENI; learn use cases with S3 and Direct Connect.</sub> |
| 167 | VIDEO_LECTURE | 11 | AWS S2S VPN |
| | | | <sub>Connect your on-premises data center to your VPC with site-to-site VPN using a VGW and a CGW, encrypted by IPSec with redundancy, and optionally dynamic routing with BGP.</sub> |
| 168 | VIDEO_LECTURE | 3 | AWS Client VPN |
| | | | <sub>Connect to a private AWS network with the AWS client vpn and OpenVPN, access EC2 by private IP, and reach data centers via site-to-site vpn or direct connect.</sub> |
| 169 | VIDEO_LECTURE | 6 | Direct Connect |
| | | | <sub>Explore Direct Connect, a private, dedicated link from your data center to a VPC, reducing public network costs and enabling private, public, and transit VIFs.</sub> |
| 170 | VIDEO_LECTURE | 3 | On-Premise Redundant Connections |
| | | | <sub>Learn how to design on-premises redundancy between data centers and AWS using active-active VPN connections and dual Direct Connect sites, with SiteLink to bypass AWS regions for fast failover.</sub> |
| 171 | VIDEO_LECTURE | 6 | VPC Flow Logs |
| | | | <sub>Learn how VPC flow logs capture IP traffic at the VPC, subnet, or ENI level and support security analyses via Athena on S3, CloudWatch Logs Insights, or Kinesis Firehose.</sub> |
| 172 | VIDEO_LECTURE | 6 | AWS Network Firewall |
| | | | <sub>Protect your entire VPC with AWS network firewall, enabling layer 3–7 inspection of all traffic directions, including VPC-to-VPC, internet egress and ingress, Direct Connect, and Site-to-Site VPN.</sub> |
| 173 | QUIZ | 0 | VPC Quiz |

## Machine Learning

| 174 | VIDEO_LECTURE | 4 | Amazon Bedrock |
| 175 | VIDEO_LECTURE | 4 | Rekognition Overview |
| | | | <sub>Explore how Amazon Rekognition analyzes images and videos to detect objects, people, text, scenes, and pathing, perform facial analysis and search, enable content moderation with thresholds and A2I human review.</sub> |
| 176 | VIDEO_LECTURE | 3 | Transcribe Overview |
| | | | <sub>Convert speech to text with Amazon Transcribe using ASR, redact PII, and identify languages for multilingual audio; apply to transcripts, captions, subtitling, and media metadata.</sub> |
| 177 | VIDEO_LECTURE | 4 | Polly Overview |
| | | | <sub>Explore Amazon Polly to turn text into lifelike speech using a neural network, with pronunciation lexicons and SSML for custom pronunciation, emphasis, phonetics, breaks, and whispering.</sub> |
| 178 | VIDEO_LECTURE | 1 | Translate Overview |
| | | | <sub>Discover Amazon Translate, a natural and accurate service that localizes website and app content for international users by efficiently translating large volumes of text.</sub> |
| 179 | VIDEO_LECTURE | 2 | Lex + Connect Overview |
| | | | <sub>Explore how Amazon Lex provides ASR and natural language understanding to power chatbots and call centers, and how Amazon Connect delivers a cloud-based, cost-effective contact center integrated with CRMs.</sub> |
| 180 | VIDEO_LECTURE | 2 | Comprehend Overview |
| | | | <sub>Explore Amazon Comprehend, a fully managed serverless NLP service that uses machine learning to extract language, entities, sentiment, and topics from text, and organize unstructured data by topic.</sub> |
| 181 | VIDEO_LECTURE | 2 | Comprehend Medical Overview |
| | | | <sub>Explore how Amazon Comprehend Medical extracts unstructured clinical text. Detects protected health information with the DetectPHI API and uses machine learning to organize notes, procedures, dates, and dosages.</sub> |
| 182 | VIDEO_LECTURE | 4 | SageMaker AI Overview |
| | | | <sub>Leverage SageMaker to label data, build, train, tune, and deploy machine learning models, and apply them to predict student exam scores.</sub> |
| 183 | VIDEO_LECTURE | 1 | Kendra Overview |
| | | | <sub>Explore Amazon Kendra, a fully managed document search service powered by machine learning that extracts answers from text, PDF, HTML, PowerPoints, and Word documents, building a knowledge index.</sub> |
| 184 | VIDEO_LECTURE | 2 | Personalize Overview |
| | | | <sub>Explore Amazon Personalize, a fully managed ML service for real-time personalized recommendations like product suggestions and direct marketing, using S3 data and API integration for websites, apps, and SMS.</sub> |
| 185 | VIDEO_LECTURE | 1 | Textract Overview |
| | | | <sub>Discover how Amazon Textract uses AI to extract text, handwriting, and data from scanned documents, forms, and tables, delivering structured results like dates of birth and document IDs.</sub> |
| 186 | VIDEO_LECTURE | 1 | Machine Learning Summary |
| | | | <sub>Learn and recall AWS machine learning services, including Rekognition, Transcribe, Polly, Translate, Lex, Connect, Comprehend (natural language processing), SageMaker, Kendra, Personalize, and Textract, for exam-focused preparation.</sub> |
| 187 | QUIZ | 0 | Machine Learning Quiz |

## Other Services

| 188 | VIDEO_LECTURE | 1 | Other Services |
| | | | <sub>Explore other services in this high-level section, with short lectures on different topics to understand them for exam questions.</sub> |
| 189 | VIDEO_LECTURE | 9 | CICD |
| | | | <sub>Explore how CICD enables continuous integration and delivery by integrating repositories like CodeCommit and GitHub, building and testing with CodeBuild, and deploying via CodePipeline and CodeDeploy.</sub> |
| 190 | VIDEO_LECTURE | 2 | Alexa for Business, Lex & Connect |
| | | | <sub>Discover how Alexa for Business uses voice devices to book meetings and calendars, reducing friction and boosting meeting room utilization; learn Lex and Connect for chatbots, calls, and CRM integration.</sub> |
| 191 | VIDEO_LECTURE | 2 | Kinesis Video Streams |
| | | | <sub>Explore Kinesis video streams and Rekognition integration, with one stream per device such as cameras or phones. Process data using EC2 or Kinesis services to generate metadata for S3.</sub> |
| 192 | VIDEO_LECTURE | 6 | AWS WorkSpaces |
| | | | <sub>Explore Amazon WorkSpaces, a managed secure cloud desktop delivering Windows or Linux virtual desktops with on-demand pricing, Active Directory integration, network isolation, and WAM-managed application containers.</sub> |
| 193 | VIDEO_LECTURE | 2 | Amazon AppStream 2.0 |
| | | | <sub>Deliver apps from within a web browser with AppStream 2.0, eliminating infrastructure provisioning, unlike Workspaces' full desktop VDI, and enabling per-application instances with CPU, RAM, and GPU on any device.</sub> |
| 194 | VIDEO_LECTURE | 1 | AWS Device Farm |
| | | | <sub>AWS Device Farm enables automated testing of mobile and web apps across real devices and browsers, with videos, logs, and remote device access for debugging to improve cross-device quality.</sub> |
| 195 | VIDEO_LECTURE | 1 | Amazon Macie |
| | | | <sub>Learn how Macie, a fully managed data security service, uses machine learning to discover and protect PII in AWS S3 buckets, with EventBridge alerts and SNS/Lambda integrations.</sub> |
| 196 | VIDEO_LECTURE | 3 | Amazon SES |
| | | | <sub>Explore Amazon SES, a fully managed email service for outbound and inbound emails at scale via the SES API or SMTP, with configuration sets, IP pools, and real-time analytics.</sub> |
| 197 | VIDEO_LECTURE | 2 | Amazon Pinpoint |
| | | | <sub>Explore Amazon Pinpoint, a scalable two-way marketing communications service that sends email, sms, push, voice, and in-app messages, with segmentation and personalization that scales to billions of messages per day.</sub> |
| 198 | VIDEO_LECTURE | 3 | EC2 Image Builder |
| | | | <sub>Automate the creation, testing, and distribution of EC2 AMIs with the EC2 image builder, publishing across regions and accounts via a CodePipeline, CodeCommit, CodeBuild, and CloudFormation driven workflow.</sub> |
| 199 | VIDEO_LECTURE | 2 | AWS IoT Core |
| | | | <sub>Explore how AWS IoT Core connects the Internet of Things devices to the cloud via MQTT, enabling serverless, scalable pub/sub messaging and integrations with Lambda, S3, Kinesis, and more.</sub> |
| 200 | ARTICLE_LECTURE | 1 | Other Services Summary |
| 201 | QUIZ | 0 | Other Services Quiz |

## Exam Preparation

| 202 | VIDEO_LECTURE | 5 | Exam Walkthrough and Signup |
| | | | <sub>Sign in at aws.training/certification, create an AWS Builder ID, and schedule your exam via Pearson VUE—choose in-person or OnVUE online, run a system test, and check in 30 minutes early.</sub> |
| 203 | VIDEO_LECTURE | 1 | Save 50% on your AWS Exam Cost! |
| | | | <sub>Discover how to save 50% on your next AWS exam by claiming benefits after passing, earning tokens, receiving a voucher code, and applying it at checkout.</sub> |
| 204 | VIDEO_LECTURE | 1 | Get an Extra 30 Minutes on your AWS Exam - Non Native English Speakers only |
| | | | <sub>Request ESL plus 30 minutes under exam accommodations in the exam registration menu, then reschedule your AWS exam with the extra time applied.</sub> |
| 205 | VIDEO_LECTURE | 2 | Exam Guide & Sample Questions |
| | | | <sub>Explore the AWS Solutions Architect professional exam guide and sample questions, including 75 questions, a 750 passing score, four domains, and the broad in-scope services and architecture nuances.</sub> |
| 206 | ARTICLE_LECTURE | 0 | Note: Sample Questions here are for SAP-C02 |
| 207 | ARTICLE_LECTURE | 1 | Note about Sample Question 1 |
| 208 | VIDEO_LECTURE | 7 | Sample Question 1 |
| | | | <sub>Use CloudWatch billing alarms across accounts to alert administrators and prevent excessive spending, while keeping control over accounts.</sub> |
| 209 | VIDEO_LECTURE | 7 | Sample Question 2 |
| | | | <sub>Deploy a read-only IAM role across all accounts using a CloudFormation stack set and a trust policy that allows the third-party monitoring solution to assume the role.</sub> |
| 210 | VIDEO_LECTURE | 6 | Sample Question 3 |
| | | | <sub>Enable CORS on the API Gateway for a browser-based HTML form served from a public S3 bucket, using Access-Control-Allow-Origin headers to permit posts.</sub> |
| 211 | VIDEO_LECTURE | 7 | Sample Question 4 |
| | | | <sub>Examine how 502 gateway errors arise in a serverless api gateway, lambda, and dynamo db setup, and learn to monitor lambda concurrency with alerts to prevent outages during traffic spikes.</sub> |
| 212 | VIDEO_LECTURE | 6 | Sample Question 5 |
| | | | <sub>Launch the cluster instances with no ssh key and manage them remotely via the aws systems manager run command using the ssm agent and an iam role, avoiding inbound ports.</sub> |
| 213 | VIDEO_LECTURE | 5 | Sample Question 6 |
| | | | <sub>Assess a security strategy for two AWS accounts (dev and prod) that lets developers manage dev infra, operators manage dev and prod infra, with a single credential set.</sub> |
| 214 | VIDEO_LECTURE | 7 | Sample Question 7 |
| | | | <sub>Explore cost optimization for a big data pipeline using Kinesis shards, Lambda processing, S3, and SQS; learn to replace EC2 with Lambda and apply a two devices per shard ratio.</sub> |
| 215 | VIDEO_LECTURE | 6 | Sample Question 8 |
| | | | <sub>Decouple high-volume ecommerce requests from an external affiliate API by using an SQS queue and Lambda, controlling concurrency to avoid overload while handling retries.</sub> |
| 216 | VIDEO_LECTURE | 4 | Sample Question 9 |
| | | | <sub>Design a two-region active-active deployment by replicating ECR images and Aurora MySQL globally, deploying App Runner in both regions, and using Route 53 for latency-based routing with minimal architectural changes.</sub> |
| 217 | VIDEO_LECTURE | 3 | Sample Question 10 |
| | | | <sub>Migrate the MySQL database to Amazon Aurora Serverless and place the Windows web tier behind an application load balancer with path-based routing to boost performance and reduce management overhead.</sub> |

## Congratulations

| 218 | VIDEO_LECTURE | 6 | AWS Certification Paths |
| | | | <sub>Explore the AWS certification paths across foundational, associate, professional, and specialty tracks, including the AI Practitioner Foundational and Security Specialty, to guide architecture, DevOps, and data analytics routes.</sub> |
| 219 | VIDEO_LECTURE | 2 | Congratulations |
| | | | <sub>Celebrate finishing the course and aim to pass the AWS certified solutions architect professional exam. Encourage reviews on Udemy to help learners and highlight the bonus lecture with practice exams.</sub> |
| 220 | ARTICLE_LECTURE | 1 | Bonus Lecture |
