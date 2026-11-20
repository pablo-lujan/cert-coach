# SAPC03 — course slides as text (licensed course material, personal study only)

Source: `AWS Certified Solutions Architect Professional Slides v39.pdf` · 834 slides · generated 2026-11-19

Grouped by concept node. Diagram *labels* survive here; the diagram itself is in `images/` and `deck.html`.

## arch_cloud_design — Design architectures built for the cloud (arch_cloud) · 244 slides

### p86 — Amazon EventBridge ­ Intercept API Calls  `[content]`

```
Amazon EventBridge ­ Intercept API Calls
                       User
                   DeleteTable API Call
                   Log API call                  event               alert
DynamoDB                         CloudTrail             Amazon              SNS
                                 (any API call)         EventBridge
```

### p87 — Amazon EventBridge + CloudTrail  `[content]`

```
Amazon EventBridge + CloudTrail
                                                  API Call logs              event
                   AssumeRole      IAM                           CloudTrail         EventBridge  SNS
User                              IAM Role
                                                  API Call logs              event
AuthorizeSecurityGroupIngress                                    CloudTrail         EventBridge  SNS
                                  EC2
User                   edit SG    Security Group
                   Inbound Rules
```

### p105 — Parameters Policies (for advanced parameters)  `[content]`

```
Parameters Policies (for advanced parameters)
· Allow to assign a TTL to a parameter (expiration date) to force
 updating or deleting sensitive data such as passwords
· Can assign multiple policies at a time
Expiration (to delete a parameter)  ExpirationNotification (EventBridge) NoChangeNotification (EventBridge)
```

### p114 — SSL ­ Server Name Indication (SNI)  `[content]`

```
SSL ­ Server Name Indication (SNI)
· SNI solves the problem of loading multiple SSL                                        Target group for
  certificates onto one web server (to serve                                            www.mycorp.com
  multiple websites)
                                                                                        Target group for
· It's a "newer" protocol, and requires the client                                      Domain1.example.com
  to indicate the hostname of the target server
  in the initial SSL handshake                              I would like
                                                            www.mycorp.com
· The server will then find the correct
  certificate, or return the default one            Client                   ALB
Note:                                                       Use the correct             SSL Cert:
· Only works for ALB & NLB (newer                           SSL cert                    Domain1.example.com
  generation), CloudFront                                                               SSL Cert:
· Does not work for CLB (older gen)                                                     www.mycorp.com
                                                                                  ....
```

### p124 — Solution Architecture:  `[content]`

```
Solution Architecture:
SSL on ALB
                                                            Auto Scaling group
                                      HTTP
                   HTTPS
                   ALB with SSL cert
                   from ACM
```

### p129 — Events in S3 Buckets  `[content]`

```
   Events in S3 Buckets
       · S3 Access Logs:
              · Detailed records for the requests that are made to a bucket
              · Might take hours to deliver
              · Might be incomplete (best effort)
       · S3 Events Notifications:
              · Receive notifications when certain events happen in your bucket
              · E.g.: new objects created, object removal, restore objects, replication events
              · Destinations: SNS, SQS queue, Lambda
              · Typically delivered in seconds but can take minutes, notification for every object if versioning is
                 enabled, else risk of one notification for two same object write done simultaneously
       · Trusted Advisor:
              · Check the bucket permission (is the bucket public?)
       · Amazon EventBridge:
              · Need to enable CloudTrail object level logging on S3 first
              · Target can be Lambda, SQS, SNS, etc...
```

### p140 — S3 Object Lambda  `[content]`

```
S3 Object Lambda
· Use AWS Lambda Functions to                                               AWS Cloud
  change the object before it is
  retrieved by the caller application                             Original                                     S3 Bucket
                                                                  Object                                         Supporting
· Only one S3 bucket is needed, on
  top of which we create S3 Access                   E-Commerce                                                S3 Access Point
  Point and S3 Object Lambda Access                  Application
  Points.                                                                                                      Customer Loyalty
                                                      Analytics   Redacted  S3 Object Lambda      Redacting         Database
· Use Cases:                                         Application   Object      Access Point   Lambda Function
     · Redacting personally identifiable             Marketing    Enriched  S3 Object Lambda      Enriching
        information for analytics or non-            Application   Object      Access Point   Lambda Function
        production environments.
     · Converting across data formats, such
        as converting XML to JSON.
     · Resizing and watermarking images on
        the fly using caller-specific details, such
        as the user who requested the object.
```

### p146 — AWS WAF ­ Web Application Firewall  `[content]`

```
   AWS WAF ­ Web Application Firewall
      · Protects your web applications from common web exploits (Layer 7)
      · Deploy on Application Load Balancer (localized rules)
      · Deploy on API Gateway (rules running at the regional or edge level)
      · Deploy on CloudFront (rules globally on edge locations)
            · Used to front other solutions: CLB, EC2 instances, custom origins, S3 websites
      · Deploy on AppSync (protect your GraphQL APIs)
      · WAF is not for DDoS protection
      · Define Web ACL (Web Access Control List):
            · Rules can include IP addresses, HTTP headers, HTTP body, or URI strings
            · Protects from common attack - SQL injection and Cross-Site Scripting (XSS)
            · Size constraints, Geo match
            · Rate-based rules (to count occurrences of events)
      · Rule Actions: Count | Allow | Block | CAPTCHA | Challenge
```

### p148 — WAF - Web ACL ­ Logging  `[content]`

```
WAF - Web ACL ­ Logging
· You can send your logs to an:
    · Amazon CloudWatch Logs log group ­ 5 MB per second
    · Amazon Simple Storage Service (Amazon S3) bucket ­ 5 minutes interval
    · Amazon Kinesis Data Firehose ­ limited by Firehose quotas
                              CloudWatch Logs        Kinesis Firehose
                                                       Destinations
                                                           Amazon S3
                     AWS WAF  Kinesis Data Firehose         Amazon
                                     S3 Bucket              Redshift
                                                               Amazon
                                                            OpenSearch
                                                     ...
```

### p153 — Blocking an IP address ­ with an ALB  `[content]`

```
Blocking an IP address ­ with an ALB
                   VPC                                       Private Subnet
                                                                EC2 Security Group
                            Public Subnet
                                 ALB Security Group
Client             NACL Application Load Balancer            EC2 Instance
                                     Connection Termination      Private IP
```

### p154 — Blocking an IP address ­ with an NLB  `[content]`

```
Blocking an IP address ­ with an NLB
                   VPC                               Private Subnet
                                                        EC2 Security Group
                            Public Subnet
                                 NLB Security Group
Client             NACL Network Load Balancer        EC2 Instance
                                                         Private IP
```

### p155 — Blocking an IP address ­ ALB + WAF  `[content]`

```
Blocking an IP address ­ ALB + WAF
                   VPC                                           Private Subnet
                            Public Subnet
                   ALB Security Group                            EC2 Security Group
Client             NACL Application Load Balancer                EC2 Instance
                                                                     Private IP
                                           IP Address Filtering
                                              AWS WAF
```

### p157 — Amazon Inspector  `[content]`

```
Amazon Inspector
· Automated Security Assessments                        Lambda                      SSM Agent
                                                        Function
· For EC2 instances                                                      Amazon
                                                                         Inspector
     · Leveraging the AWS System Manager (SSM) agent
     · Analyze against unintended network accessibility                                          Amazon ECR
     · Analyze the running OS against known vulnerabilities                                    Container Image
· For Container Images push to Amazon ECR                                assessment run state
                                                                               & findings
     · Assessment of Container Images as they are pushed
· For Lambda Functions
     · Identifies software vulnerabilities in function code and package
        dependencies
     · Assessment of functions as they are deployed
       · Reporting & integration with AWS Security Hub                   Security Hub EventBridge
       · Send findings to Amazon Event Bridge
```

### p158 — What does Amazon Inspector evaluate?  `[content]`

```
   What does Amazon Inspector evaluate?
     · Remember: only for EC2 instances, Container Images & Lambda functions
     · Continuous scanning of the infrastructure, only when needed
     · Package vulnerabilities (EC2, ECR & Lambda) ­ database of CVE
     · Network reachability (EC2)
     · A risk score is associated with all vulnerabilities for prioritization
```

### p163 — Amazon GuardDuty  `[content]`

```
   Amazon GuardDuty
      · Intelligent Threat discovery to protect your AWS Account
      · Uses Machine Learning algorithms, anomaly detection, 3rd party data
      · One click to enable (30 days trial), no need to install software
      · Input data includes:
            · CloudTrail Events Logs ­ unusual API calls, unauthorized deployments
                   · CloudTrail Management Events ­ create VPC subnet, create trail, ...
                   · CloudTrail S3 Data Events ­ get object, list objects, delete object, ...
            · VPC Flow Logs ­ unusual internal traffic, unusual IP address
            · DNS Logs ­ compromised EC2 instances sending encoded data within DNS queries
            · Optional Feature ­ EKS Audit Logs, RDS & Aurora, EBS, Lambda, S3 Data Events...
      · Can setup EventBridge rules to be notified in case of findings
      · EventBridge rules can target AWS Lambda or SNS
      · Can protect against CryptoCurrency attacks (has a dedicated "finding" for it)
```

### p164 — Amazon GuardDuty  `[content]`

```
Amazon GuardDuty
                      VPC Flow Logs       GuardDuty               SNS
                      CloudTrail Logs                             Lambda
                      DNS Logs (AWS DNS)
                   Optional Features
S3 Logs            EBS Volumes
                                                     EventBridge
Lambda Network RDS & Aurora
Activity           Login Activity
                     EKS Audit Logs &
                   Runtime Monitoring
```

### p175 — Solution Architecture on AWS  `[diagram]`

```
Solution Architecture on AWS
                   DNS Layer   Compute Layer             Caching / Session Layer
                   Route 53    EC2, ASG, Lambda          ElastiCache, DAX,
                               ECS, Fargate, Batch, EMR  DynamoDB, RDS
                   Web Layer                             Database Layer
                   CLB, ALB, NLB                         RDS, Aurora, DynamoDB
                   API Gateway, Elastic IP               ElasticSearch, S3, Redshift
                   CDN Layer                             Decoupling Orchestration Layer
                   CloudFront                            SQS, SNS, Kinesis
                                                         Amazon MQ, Step Functions
                                                         Storage Layer
                                                         EBS, EFS, Instance Store
                                                         Static Assets Layer (storage)
                                                         S3, Glacier
```

### p176 — EC2 Instance Types ­ Main ones  `[content]`

```
   EC2 Instance Types ­ Main ones
      · R: applications that needs a lot of RAM ­ in-memory caches
      · C: applications that needs good CPU ­ compute / databases
      · M: applications that are balanced (think "medium") ­ general / web app
      · I: applications that need good local I/O (instance storage) ­ databases
      · G: applications that need a GPU ­ video rendering / machine learning
      · T2 / T3: burstable instances (up to a capacity)
      · T2 / T3 - unlimited: unlimited burst
      · Real-world tip: use https://www.ec2instances.info
```

### p177 — EC2 - Placement Groups  `[content]`

```
   EC2 - Placement Groups
      · Control the EC2 Instance placement strategy using placement groups
      · Group Strategies:
            · Cluster--clusters instances into a low-latency group in a single Availability Zone
            · Spread--spreads instances across underlying hardware (max 7 instances per group per
              AZ) ­ critical applications
            · Partition--spreads instances across many different partitions (which rely on different sets
              of racks) within an AZ. Scales to 100s of EC2 instances per group (Hadoop, Cassandra,
              Kafka)
      · You can move an instance into or out of a placement group
            · Your first need to stop it
            · You then need to use the CLI (modify-instance-placement)
            · You can then start your instance
```

### p178 — Placement Groups  `[content]`

```
Placement Groups
Cluster
                              EC2  EC2  EC2  Placement group
                                             Cluster
                   Same Rack                 Low latency
                   Same AZ                   10 Gbps network
                              EC2  EC2  EC2
· Pros: Great network (10 Gbps bandwidth between instances with Enhanced
  Networking enabled - recommended)
· Cons: If the rack fails, all instances fails at the same time
· Use case:
    · Big Data job that needs to complete fast
    · Application that needs extremely low latency and high network throughput
```

### p179 — Placement Groups  `[content]`

```
Placement Groups
Spread
Us-east-1a         Us-east-1b  Us-east-1c  · Pros:
    EC2                EC2         EC2         · Can span across Availability
Hardware 1         Hardware 3  Hardware 5         Zones (AZ)
            EC2        EC2         EC2         · Reduced risk is simultaneous
       Hardware 2  Hardware 4  Hardware 6         failure
© Stephane Maarek                              · EC2 Instances are on different
                                                  physical hardware
                                           · Cons:
                                               · Limited to 7 instances per AZ
                                                  per placement group
                                           · Use case:
                                               · Application that needs to
                                                  maximize high availability
                                               · Critical Applications where
                                                  each instance must be isolated
                                                  from failure from each other
```

### p180 — Placements Groups                            · Up to 7 partitions per AZ  `[content]`

```
Placements Groups                            · Up to 7 partitions per AZ
Par tition                                   · Up to 100s of EC2 instances
                                             · The instances in a partition do
                        us-east-1a
                                               not share racks with the instances
EC2                EC2          EC2            in the other partitions
                                             · A partition failure can affect many
EC2                EC2          EC2            EC2 but won't affect other
                                               par titions
EC2                EC2          EC2          · EC2 instances get access to the
                                               partition information as metadata
    EC2                EC2          EC2      · Use cases: HDFS, HBase,
Partition 1        Partition 2  Partition 3    Cassandra, Kafka
```

### p183 — EC2 included metrics  `[content]`

```
   EC2 included metrics
     · CPU: CPU Utilization + Credit Usage / Balance
     · Network: Network In / Out
     · Status Check:
           · Instance status = check the EC2 VM
           · System status = check the underlying hardware
     · Disk: Read / Write for Ops / Bytes (only for instance store)
     · RAM is NOT included in the AWS EC2 metrics
```

### p185 — High Performance Computing (HPC)  `[content]`

```
   High Performance Computing (HPC)
     · The cloud is the perfect place to perform HPC
     · You can create a very high number of resources in no time
     · You can speed up time to results by adding more resources
     · You can pay only for the systems you have used
     · Perform genomics, computational chemistry, financial risk modeling,
       weather prediction, machine learning, deep learning, autonomous driving
     · Which services help perform HPC?
```

### p186 — Data Management & Transfer  `[content]`

```
   Data Management & Transfer
     · AWS Direct Connect:
           · Move GB/s of data to the cloud, over a private secure network
     · Snowball
           · Move PB of data to the cloud
     · AWS DataSync
           · Move large amount of data between on-premise and S3, EFS, FSx for Windows
```

### p188 — Compute and Networking  `[content]`

```
   Compute and Networking
     · EC2 Enhanced Networking (SR-IOV)
           · Higher bandwidth, higher PPS (packet per second), lower latency
           · Option 1: Elastic Network Adapter (ENA) up to 100 Gbps
           · Option 2: Intel 82599 VF up to 10 Gbps ­ LEGACY
     · Elastic Fabric Adapter (EFA)
           · Improved ENA for HPC, only works for Linux
           · Great for inter-node communications, tightly coupled workloads
           · Leverages Message Passing Interface (MPI) standard
           · Bypasses the underlying Linux OS to provide low-latency, reliable transport
```

### p189 — Storage  `[content]`

```
   Storage
     · Instance-attached storage:
           · EBS: scale up to 256,000 IOPS with io2 Block Express
           · Instance Store: scale to millions of IOPS, linked to EC2 instance, low latency
     · Network storage:
           · Amazon S3: large blob, not a file system
           · Amazon EFS: scale IOPS based on total size, or use provisioned IOPS
           · Amazon FSx for Lustre:
                  · HPC optimized distributed file system, millions of IOPS
                  · Backed by S3
```

### p190 — Automation and Orchestration  `[content]`

```
   Automation and Orchestration
     · AWS Batch
           · AWS Batch supports multi-node parallel jobs, which enables you to run single
             jobs that span multiple EC2 instances.
           · Easily schedule jobs and launch EC2 instances accordingly
     · AWS ParallelCluster
           · Open source cluster management tool to deploy HPC on AWS
           · Configure with text files
           · Automate creation of VPC, Subnet, cluster type and instance types
```

### p191 — Auto Scaling Groups ­ Dynamic Scaling Policies  `[content]`

```
   Auto Scaling Groups ­ Dynamic Scaling Policies
     · Target Tracking Scaling
           · Most simple and easy to set-up
           · Example: I want the average ASG CPU to stay at around 40%
     · Simple / Step Scaling
           · When a CloudWatch alarm is triggered (example CPU > 70%), then add 2 units
           · When a CloudWatch alarm is triggered (example CPU < 30%), then remove 1
     · Scheduled Actions
           · Anticipate a scaling based on known usage patterns
           · Example: increase the min capacity to 10 at 5 pm on Fridays
```

### p192 — Auto Scaling Groups ­ Predictive Scaling  `[content]`

```
   Auto Scaling Groups ­ Predictive Scaling
     · Predictive scaling: continuously forecast load and schedule scaling ahead
```

### p194 — Auto Scaling ­ Good to know  `[content]`

```
   Auto Scaling ­ Good to know
     · Spot Fleet support (mix on Spot and On-Demand instances)
     · Lifecycle Hooks:
           · Perform actions before an instance is in service, or before it is terminated
           · Examples: cleanup, log extraction, special health checks
     · To upgrade an AMI, must update the launch configuration / template
           · Then terminate instances manually (CloudFormation can help)
           · Or use EC2 Instance Refresh for Auto Scaling
```

### p195 — Auto Scaling ­ Instance Refresh  `[content]`

```
Auto Scaling ­ Instance Refresh
                                                           User
· Goal: update launch template        New Launch Template  StartInstanceRefresh
 and then re-creating all EC2             (Updated AMI)    Min. Healthy Percentage: 60 %
 instances
                                                  Auto Scaling Group
· For this we can use the native
 feature of Instance Refresh          New Launch
                                       Template
· Setting of minimum healthy
 percentage
· Specify warm-up time (how long
 until the instance is ready to use)
                                      Old Launch
                                       Template
```

### p196 — Auto Scaling ­ Scaling Processes  `[content]`

```
   Auto Scaling ­ Scaling Processes
      · Launch: Add a new EC2 to the group, increasing the capacity
      · Terminate: Removes an EC2 instance from the group, decreasing its capacity.
      · HealthCheck: Checks the health of the instances
      · ReplaceUnhealthy: Terminate unhealthy instances and re-create them
      · AZRebalance: Balancer the number of EC2 instances across AZ
      · AlarmNotification: Accept notification from CloudWatch
      · ScheduledActions: Performs scheduled actions that you create.
      · AddToLoadBalancer: Adds instances to the load balancer or target group
      · InstanceRefresh: Perform an instance refresh
      · We can suspend these processes!
```

### p198 — Auto Scaling ­ Updating an application  `[content]`

```
Auto Scaling ­ Updating an application
                                                                        Client
                                ALB
                   Auto Scaling Group
                     EC2 Instances
                   Launch Template
```

### p199 — Auto Scaling ­ Solution Architecture  `[content]`

```
Auto Scaling ­ Solution Architecture
                     ALB                                         ALB
                   Same target group             Target group 1  Split traffic between TG  Target group 2
                          Auto Scaling Group     Auto Scaling Group 1  Auto Scaling Group 2
                   EC2 Instances  EC2 Instances     EC2 Instances         EC2 Instances
                                                 Launch Template v1    Launch Template v2
Launch Template v1 Launch Template v2
```

### p200 — Auto Scaling ­ Solution Architecture                                            Test Client  `[diagram]`

```
Auto Scaling ­ Solution Architecture                                            Test Client
                                                             Client
                                    DNS Query
Route 53                                 Client based LB                        Separate
CNAME                                                                           manual testing
Weighted record                                                                 Load testing
                   ALB 1                                  ALB 2
                   Auto Scaling Group 1                   Auto Scaling Group 2
                      EC2 Instances                          EC2 Instances
                   Launch Template v1                     Launch Template v2
```

### p204 — What is Docker?  `[content]`

```
   What is Docker?
     · Docker is a software development platform to deploy apps
     · Apps are packaged in containers that can be run on any OS
     · Apps run the same, regardless of where they're run
           · Any machine (no compatibility issues, predictable behavior)
           · Less work
           · Easier to maintain and deploy
           · Works with any language, any OS, any technology
     · Control how much memory / CPU is allocated to your container
     · Scale containers up and down very quickly (seconds)
     · More efficient than Virtual machines
```

### p205 — Docker Containers Management on AWS  `[content]`

```
Docker Containers Management on AWS
· To manage containers, we need a container management platform
· Amazon Elastic Container Service (Amazon ECS)   Amazon ECS
                                                  Amazon EKS
    · Amazon's own container platform             AWS Fargate
· Amazon Elastic Kubernetes Service (Amazon EKS)
    · Amazon's managed Kubernetes (open source)
· AWS Fargate
    · Amazon's own Serverless container platform
    · Works with ECS and with EKS
```

### p206 — Amazon ECS ­ Use cases  `[content]`

```
   Amazon ECS ­ Use cases
      · Run Microservices
            · Run multiple Docker containers on the same machine
            · Easy Service Discovery features to enhance communication
            · Direct integration with Application Load Balancer and Network Load Balancer
            · Auto Scaling capability
      · Run Batch Processing / Scheduled Tasks
            · Schedule ECS tasks to run on On-demand / Reserved / Spot instances
      · Migrate Applications to the Cloud
            · Dockerize legacy applications running on-premises
            · Move Docker containers to run on Amazon ECS
```

### p207 — Amazon ECS ­ Concepts  `[content]`

```
   Amazon ECS ­ Concepts
     · ECS Cluster ­ logical grouping of EC2 instances
     · ECS Service ­ defines how many tasks should run and how they should
       be run
     · Task Definitions ­ metadata in JSON form to tell ECS how to run a
       Docker container (image name, CPU, RAM, ...)
     · ECS Task ­ an instance of a Task Definition, a running Docker container(s)
     · ECS IAM Roles
           · EC2 Instance Profile ­ used by the EC2 instance (e.g., make API calls to ECS, send
             logs, ...)
           · ECS Task IAM Role ­ allow each task to have a specific role (e.g., make API calls to
             S3, DynamoDB, ...)
```

### p208 — Amazon ECS - Concepts                                                          CloudWatch  `[content]`

```
Amazon ECS - Concepts                                                          CloudWatch
                                                                          ECS              Logs             S3 Bucket
                   instantiate     EC2 Instance   Auto Scaling Group                       EC2 Instance
                                       ECS Tasks
                      Service - A                                    EC2 Instance Profile
                      Service - B
                                                   EC2 Instance
                                                                                                            Task IAM Role
Task Definition
                                                               ECS Tasks                         ECS Tasks
                                                  ECS Cluster
```

### p209 — Amazon ECS ­ ALB Integration  `[content]`

```
Amazon ECS ­ ALB Integration
· We get Dynamic Port Mapping                             Dynamic    EC2 Instance
                                                       Port Mapping
· Allows you to run multiple                                                       ECS Task
  instances of the same application                                  36789
  on the same EC2 instance
                                                                     39586         ECS Task
· The ALB finds the right port on
  your EC2 Instances                           80/443
· Use cases:                            Users                        EC2 Instance
· Increased resiliency even if running          Application          39748         ECS Task
                                               Load Balancer
                   on one EC2 instance
· Maximize utilization of CPU / cores                                39856         ECS Task
· Ability to perform rolling upgrades
  without impacting app uptime
                                                                     ECS Cluster
```

### p210 — AWS Fargate                                                  New Docker  `[content]`

```
   AWS Fargate                                                  New Docker
                                                                 Container
     · Launch Docker containers on AWS
     · You do not provision the infrastructure  AWS Fargate
       (no EC2 instances to manage)
     · It's all serverless!
     · You create task definitions
     · AWS runs containers for you based on
       the CPU / RAM you need
     · To scale, just increase the number of
       tasks. Simple! No more EC2 instances J
```

### p211 — Amazon ECS ­ Security & Networking  `[content]`

```
   Amazon ECS ­ Security & Networking
     · You can inject secrets and configurations as Environment Variables into
       running Docker containers
           · Integration with SSM Parameter Store and Secrets Manager
     · ECS Tasks Networking
           · none ­ no network connectivity, no port mappings
           · bridge ­ uses Docker's virtual container-based network
           · host ­ bypass Docker's network, uses the underlying host network interface
           · awsvpc
                  · Every tasks launched on the instance gets its own ENI and a private IP address
                  · Simplified networking, enhanced security, Security Groups, monitoring,VPC Flow Logs
                  · Default mode for Fargate tasks
```

### p212 — Amazon ECS ­ Service Auto Scaling  `[content]`

```
   Amazon ECS ­ Service Auto Scaling
      · Automatically increase/decrease the desired number of tasks
      · Amazon ECS leverages AWS Application Auto Scaling
      · CPU and RAM is tracked in CloudWatch at the ECS Service level
      · Target Tracking ­ scale based on target value for a specific CloudWatch metric
      · Step Scaling ­ scale based on a specified CloudWatch Alarm
      · Scheduled Scaling ­ scale based on a specified date/time (predictable changes)
      · ECS Service Auto Scaling (task level)  EC2 Auto Scaling (EC2 instance level)
      · Fargate Auto Scaling is much easier to setup (because Serverless)
```

### p214 — Amazon ECR - Elastic Container Registry  `[content]`

```
Amazon ECR - Elastic Container Registry
· Store and manage Docker images on AWS              ECR Repository
· Private and Public repository (Amazon ECR    Docker   Docker
 Public Gallery https://gallery.ecr.aws)       Image A  Image B
· Fully integrated with ECS                    pull                  pull
· Access is controlled through IAM                      IAM Role
 (permission errors => check policy)
                                                     EC2 Instance
· Supports image vulnerability scanning,
 versioning, image tags, image lifecycle, ...
                                                     ECS Cluster
```

### p215 — Amazon ECR ­ Cross Region Replication  `[content]`

```
Amazon ECR ­ Cross Region Replication
· ECR private registry supports both cross-Region and cross-account
 replication
                   us-east-1 (Source)                             us-west-1 (Destination)
                                   register/push       replicate        ECR
                                                                  eu-west-1 (Destination)
                   CodeBuild                      ECR
                   (build images)
                                                                  ECR
```

### p216 — Amazon ECR ­ Image Scanning  `[content]`

```
Amazon ECR ­ Image Scanning
· Manual Scan or Scan on Push                       Basic Scanning
· Basic Scanning ­ Common                     push                  trigger
 CVE
                                 Image              ECR Scan                 EventBridge
· Enhanced Scanning ­
 Leverages Amazon Inspector                         Enhanced Scanning
 (OS & Programming
 Language vulnerabilities)                    push                  trigger
· Scan results can be retrieved  Image              ECR Inspector            EventBridge
 from within the AWS
 console
© Stephane Maarek                                   Scan
```

### p217 — Amazon EKS Overview  `[content]`

```
   Amazon EKS Overview
      · Amazon EKS = Amazon Elastic Kubernetes Service
      · It is a way to launch managed Kubernetes clusters on AWS
      · Kubernetes is an open-source system for automatic deployment, scaling and
        management of containerized (usually Docker) application
      · It's an alternative to ECS, similar goal but different API
      · EKS supports EC2 if you want to deploy worker nodes or Fargate to deploy
        serverless containers
      · Use case: if your company is already using Kubernetes on-premises or in
        another cloud, and wants to migrate to AWS using Kubernetes
      · Kubernetes is cloud-agnostic (can be used in any cloud ­ Azure, GCP...)
      · For multiple regions, deploy one EKS cluster per region
      · Collect logs and metrics using CloudWatch Container Insights
```

### p218 — Amazon EKS - Diagram  `[diagram]`

```
Amazon EKS - Diagram
AWS Cloud                                                              Availability Zone 2         Availability Zone 3
                                                                                            Public subnet 3
                              Availability Zone 1       Public subnet 2
                                                   EKS
 VPC                                               Public
                      Public subnet 1              Service LB
                           ELB       NGW                        ELB              NGW        ELB       NGW
                   Private subnet 1                     Private subnet 2                    Private subnet 3 EKS
                                                                                                                 Private
                    EKS node                                           EKS node                                  Service LB
                   EKS Pods                                                                                                ELB
                                                                                                     EKS node
                                                   Auto Scaling Group
                                                                              EKS Pods      EKS Pods
                                                                       EKS Worker Nodes
```

### p219 — Amazon EKS ­ Node Types  `[content]`

```
   Amazon EKS ­ Node Types
      · Managed Node Groups
            · Creates and manages Nodes (EC2 instances) for you
            · Nodes are part of an ASG managed by EKS
            · Supports On-Demand or Spot Instances
      · Self-Managed Nodes
            · Nodes created by you and registered to the EKS cluster and managed by an ASG
            · You can use prebuilt AMI - Amazon EKS Optimized AMI
            · Supports On-Demand or Spot Instances
      · AWS Fargate
            · No maintenance required; no nodes managed
```

### p220 — Amazon EKS ­ Data Volumes  `[content]`

```
   Amazon EKS ­ Data Volumes
     · Need to specify StorageClass manifest on your EKS cluster
     · Leverages a Container Storage Interface (CSI) compliant driver
     · Support for...
     · Amazon EBS
     · Amazon EFS (works with Fargate)
     · Amazon FSx for Lustre
     · Amazon FSx for NetApp ONTAP
```

### p221 — Amazon ECS Anywhere                                                  AWS Cloud  `[content]`

```
   Amazon ECS Anywhere                                                  AWS Cloud
       · Easily run containers on Customer-managed                      ECS Cluster SSM
         infrastructure (on-premises,VMs, ...)
                                                                        register  register
       · Allows customers to deploy native Amazon ECS
         tasks in any environment                                       Corporate Data Center
                                                                          Server Contents
       · Fully-managed Amazon ECS Control Plane
       · ECS Container Agent and SSM Agent needs to be                  ECS Agent SSM Agent Containers
         installed
       · "EXTERNAL" Launch Type
       · Must have a stable connection to the AWS Region
       · Use cases:
              · Meet compliance, regulatory, and latency requirements
              · Run apps outside AWS Regions and closer to their
                 other services
              · On-premises ML, video processing, data processing, ...
```

### p222 — Amazon EKS Anywhere                                               On-Premises Data Center  `[content]`

```
   Amazon EKS Anywhere                                               On-Premises Data Center
       · Create and operate Kubernetes clusters created                   EKS Cluster
         outside AWS
                                                                                     Connect using
       · Leverage the Amazon EKS Distro (AWS' bundled                                EKS Connector
         release of Kubernetes)
                                                                         Amazon EKS
       · Reduce support costs and avoid maintaing
         redundant 3rd party tools
       · Install using the EKS Anywhere Installer
       · Optionally use the EKS Connector to connect the
         EKS Anywhere clusters to AWS
              · Fully Connected & Partially Disconnected: you can
                 connect to Amazon EKS Anywhere clusters to AWS,
                 and leverage the EKS console
              · Fully Disconnected: must install the EKS Distro and
                 leverage open-source tools to manage your clusters
```

### p223 — AWS Lambda Integrations  `[content]`

```
AWS Lambda Integrations
Main ones
API Gateway  Kinesis                    DynamoDB  AWS S3 ­     AWS IoT
                                                  Simple Storage Service Internet of Things
    Amazon EventBridge CloudWatch Logs  AWS SNS   AWS Cognito  Amazon
                                                                 SQS
```

### p224 — Example: Serverless Thumbnail creation  `[content]`

```
Example: Serverless Thumbnail creation
                   trigger                         push  New thumbnail in S3
                                                  push
                                                                                       Image name
New image in S3             AWS Lambda Function                                        Image size
                             Creates a Thumbnail                                       Creation date
                                                                                       etc...
                                                         Metadata in DynamoDB
```

### p225 — Example: Serverless CRON Job  `[content]`

```
Example: Serverless CRON Job
                                          Trigger
                                       Every 1 hour
                   Amazon EventBridge                AWS Lambda Function
                                                         Perform a task
```

### p226 — AWS Lambda Language Support (runtimes)  `[content]`

```
   AWS Lambda Language Support (runtimes)
      · Node.js (JavaScript)
      · Python
      · Java
      · C# (.NET Core) / Powershell
      · Ruby
      · Custom Runtime API (community supported, example Rust or Golang)
      · Lambda Container Image
             · The container image must implement the Lambda Runtime API
             · ECS / Fargate is preferred for running arbitrary Docker images
```

### p227 — Lambda ­ Limits to know  `[content]`

```
   Lambda ­ Limits to know
     · RAM ­ 128 MB to 10,240 MB (10 GB)
     · CPU ­ is linked to RAM (cannot be set manually)
           · 2 vCPUs are allocated at 1,769 MB of RAM
           · 6 vCPUs are allocated at 10,240 MB of RAM
     · Timeout ­ up to 15 minutes
     · /tmp Storage ­ 10,240 MB
     · Deployment Package ­ 50 MB (zipped) , 250 MB (unzipped) including layers
     · Concurrent Executions ­ 1000 (soft limit that can be increased)
     · Container Image Size ­ 10 GB
     · Invocation Payload (request/response) ­ 6 MB (sync), 256 KB (async)
```

### p228 — Lambda Concurrency and Throttling  `[content]`

```
   Lambda Concurrency and Throttling
     · Concurrency limit: up to 1000 concurrent executions
     · Can set a "reserved concurrency" at the function level (=limit)
     · Each invocation over the concurrency limit will trigger a "Throttle"
     · Can request a quota increase in AWS Service Quotas
```

### p229 — Lambda Concurrency Issue  `[content]`

```
Lambda Concurrency Issue
· If you don't reserve (=limit) concurrency, the following can happen:
                                                          1000 concurrent
                                                          executions
Many users            Application Load Balancer
Few users                                      THROTTLE!
                              API Gateway
                      THROTTLE!
           SDK / CLI
```

### p230 — Lambda & CodeDeploy  `[content]`

```
Lambda & CodeDeploy
· CodeDeploy can help you automate            Make X vary over time until X = 100%
  traffic shift for Lambda aliases
· Feature is integrated within the SAM                    PROD Alias
  framework
· Linear: grow traffic every N minutes until                          100 ­ X%
  100%                                                                                           V1
     · Linear10PercentEvery3Minutes
     · Linear10PercentEvery10Minutes
· Canary: try X percent then 100%             CodeDeploy              X%
                                                                                               V2
     · Canary10Percent5Minutes
     · Canary10Percent30Minutes
· AllAtOnce: immediate
· Can create Pre & Post Traffic hooks to
  check the health of the Lambda function
```

### p233 — Lambda ­ Fixed Public IP for external comms  `[content]`

```
Lambda ­ Fixed Public IP for external comms
                       AWS Cloud                                                            API
                                                                                          Internet
                                            Random
                                            Public IP
                   Lambda Function
                   AWS Cloud                           Public Subnet
                      VPC                                          Fixed Elastic IP
                          Private Subnet
                                           ENI         NATGW                         IGW            Internet
                    Lambda Function
```

### p234 — Lambda ­ Synchronous Invocations  `[content]`

```
Lambda ­ Synchronous Invocations
· Synchronous: CLI, SDK, API Gateway
    · Results is returned right away
    · Error handling must happen client side (retries, exponential backoff, etc...)
                                                        invoke              Do something
SDK
                                                        Response
Client                 invoke                                      proxy    Do something
                   Response                                       Response
```

### p235 — Lambda ­ Asynchronous Invocation  `[content]`

```
Lambda ­ Asynchronous Invocation
· S3, SNS, Amazon EventBridge...                     retries
· Lambda attempts to retry on
                                  New file event
 errors (3 tries total)           async invocation
· Make sure the processing is
                                  DLQ for
 idempotent (in case of retries)  failed processing
· Can define a DLQ (dead-letter            SQS
 queue) ­ SNS or SQS ­ for
 failed processing
```

### p236 — Lambda ­ Architecture Discussion  `[diagram]`

```
Lambda ­ Architecture Discussion
Starts immediately                               trigger                               invoke
Parallel executions
                     Amazon S3                            Amazon SNS
                                                                                               Lambda
Batched execution                            trigger              send message                 consume
       Delay
                                                      Amazon SNS                Amazon SQS              Lambda
                                  Amazon S3
```

### p237 — Types of load balancer on AWS  `[content]`

```
   Types of load balancer on AWS
      · AWS has 4 kinds of managed Load Balancers
      · Classic Load Balancer (v1 - old generation) ­ 2009 ­ CLB
             · HTTP, HTTPS,TCP, SSL (secure TCP)
      · Application Load Balancer (v2 - new generation) ­ 2016 ­ ALB
             · HTTP, HTTPS,WebSocket
      · Network Load Balancer (v2 - new generation) ­ 2017 ­ NLB
             · TCP, TLS (secure TCP), UDP
      · Gateway Load Balancer ­ 2020 ­ GWLB
             · Operates at layer 3 (Network layer) ­ IP Protocol
      · Overall, it is recommended to use the newer generation load balancers as they
        provide more features
      · Some load balancers can be setup as internal (private) or external (public) ELBs
```

### p238 — Classic Load Balancers (v1)  `[content]`

```
Classic Load Balancers (v1)
 · Health Checks can be HTTP (L7) or
    TCP (L4) based including with SSL
· Supports only one SSL certificate
                   · The SSL certificate can have many SAN              listener       internal
                     (Subject Alternate Name), but the SSL
                     certificate must be changed anytime a SAN
                     is added / edited / removed
                   · Better to use ALB with SNI (Server Name
                   Indication) if possible
                                                                Client            CLB            EC2
                   · Can use multiple CLB if you want distinct
                   SSL certificates
· TCP => TCP passes all the traffic to
  the EC2 instance
     · Only way to use 2-way SSL authentication
```

### p239 — Application Load Balancer (v2)  `[content]`

```
   Application Load Balancer (v2)
     · Application load balancers is Layer 7 (HTTP)
     · Load balancing to multiple HTTP applications across machines
       (target groups)
     · Load balancing to multiple applications on the same machine
       (ex: containers) ­ great fit with ECS, has dynamic port mapping
     · Support for HTTP/2 and WebSocket
     · Support redirects (from HTTP to HTTPS for example)
     · Routing Rules for path, headers, query string
```

### p240 — Application Load Balancer (v2)  `[content]`

```
Application Load Balancer (v2)
HTTP Based Traffic
WWW                Route /user                   HTTP  Target Group        Health Check
                                                 HTTP     for Users
                                                              application
                                     External          Target Group        Health Check
                                   Application            for Search
                                  Load Balancer               application
                                        (v2)
WWW                Route /search
```

### p241 — Application Load Balancer (v2)  `[content]`

```
   Application Load Balancer (v2)
   Target Groups
     · EC2 instances (can be managed by an Auto Scaling Group) ­ HTTP
     · ECS tasks (managed by ECS itself) ­ HTTP
     · Lambda functions ­ HTTP request is translated into a JSON event
     · IP Addresses ­ must be private IPs
     · ALB can route to multiple target groups
     · Health checks are at the target group level
```

### p242 — Network Load Balancer (v2)  `[content]`

```
   Network Load Balancer (v2)
     · Network load balancers (Layer 4) allow to:
           · Forward TCP & UDP traffic to your instances
           · Handle millions of request per seconds
           · Less latency ~100 ms (vs 400 ms for ALB)
     · NLB has one static IP per AZ, and supports assigning Elastic IP
       (helpful for whitelisting specific IP)
     · NLB are used for extreme performance,TCP or UDP traffic
     · Not included in the AWS free tier
```

### p243 — Network Load Balancer ­ Target Groups  `[content]`

```
Network Load Balancer ­ Target Groups
· EC2 instances                                                          Network        Network
· IP Addresses ­ must be private IPs                                     Load Balancer  Load Balancer
· Application Load Balancer
                          Network
                          Load Balancer
                 i-1234567890abcdef0 i-1234567890abcdef0  192.168.1.118  10.0.4.21
                          Target Group                    Target Group                         Target Group
                              (EC2 Instances)             (IP Addresses)                (Application Load Balancer)
```

### p244 — Network Load Balancer ­ Zonal DNS Name  `[content]`

```
Network Load Balancer ­ Zonal DNS Name
· Resolving Regional NLB DNS name returns                         us-east-1
 the IP addresses for all NLB nodes in all
 enabled AZs                                                   my-nlb-1234567890abcdef.elb.us-east-1.amazon.aws.com
                                                        us-east-1a.my-nlb-1234567890abcdef.elb.us-east-1.amazon.aws.com
· my-nlb-1234567890abcdef.elb.us-east-1.amazon.aws.com                   NLB
· Zonal DNS Name
· NLB has DNS names for each of its nodes               IP: 172.31.7.90  IP: 172.31.27.8  IP: 172.31.44.7
· Use to determine the IP address of each node          IP: 172.31.7.90
                                                                          us-east-1b       us-east-1c
· us-east-1a.my-nlb-1234567890abcdef.elb.us-east-        us-east-1a
  1.amazon.aws.com
· Used to minimize latency and data transfer costs
· You need to implement app specific logic
```

### p245 — Gateway Load Balancer                                           Route  `[content]`

```
   Gateway Load Balancer                                           Route
                                                                   Table
      · Deploy, scale, and manage a fleet of 3rd party
        network virtual appliances in AWS                          Users                        Application
      · Example: Firewalls, Intrusion Detection and                (source)                        (destination)
        Prevention Systems, Deep Packet Inspection
        Systems, payload manipulation, ...                                        traffic  traffic
      · Operates at Layer 3 (Network Layer) ­ IP                                              Gateway
        Packets                                                                            Load Balancer
      · Combines the following functions:                          Target Group
            · Transparent Network Gateway ­ single entry/exit      3rd Party Security
              for all traffic                                      Virtual Appliances
            · Load Balancer ­ distributes traffic to your virtual
              appliances
      · Uses the GENEVE protocol on port 6081
```

### p246 — Gateway Load Balancer ­ Target Groups  `[content]`

```
Gateway Load Balancer ­ Target Groups
· EC2 instances
· IP Addresses ­ must be private IPs
Gateway                                                                                      Gateway
Load Balancer                                                                                Load Balancer
                                     i-1234567890abcdef0 i-1234567890abcdef0  192.168.1.118  10.0.4.21
                                         Target Group                         Target Group
                                               (EC2 Instances)                (IP Addresses)
```

### p247 — Cross-Zone Load Balancing  `[content]`

```
Cross-Zone Load Balancing
        With Cross Zone Load Balancing:                                     Without Cross Zone Load Balancing:
each load balancer instance distributes evenly                        Requests are distributed in the instances of the
    across all registered instances in all AZ                                 node of the Elastic Load Balancer
    50                                           50                       50                          50
10      10                               10  10  10               10  25      25           6.25 6.25  6.25 6.25
                                         10  10  10               10                       6.25 6.25  6.25 6.25
                    Availability Zone 1      Availability Zone 2      Availability Zone 1  Availability Zone 2
```

### p248 — Cross-Zone Load Balancing  `[content]`

```
   Cross-Zone Load Balancing
       · Classic Load Balancer
              · Disabled by default
              · No charges for inter AZ data if enabled
       · Application Load Balancer
              · Always on (can't be disabled)
              · No charges for inter AZ data
       · Network Load Balancer
              · Disabled by default
              · You pay charges ($) for inter AZ data if enabled
       · Gateway Load Balancer
              · Disabled by default
              · You pay charges ($) for inter AZ data if enabled
```

### p249 — Sticky Sessions (Session Affinity)  `[content]`

```
Sticky Sessions (Session Affinity)
· It is possible to implement stickiness so that the  Client 1      Client 2  Client 3
  same client is always redirected to the same
  instance behind a load balancer
· This works for Classic Load Balancers &
  Application Load Balancers
· The "cookie" used for stickiness has an
  expiration date you control
· Use case: make sure the user doesn't lose his
  session data
· Enabling stickiness may bring imbalance to the
  load over the backend EC2 instances
                                                      EC2 Instance            EC2 Instance
```

### p250 — Request Routing Algorithms ­ Least  `[content]`

```
Request Routing Algorithms ­ Least
Outstanding Requests
· The next instance to receive the request is the instance that has the lowest number
  of pending/unfinished requests
· Works with Application Load Balancer and Classic Load Balancer (HTTP/HTTPS)
                              ALB            EC2 Instance
                                             EC2 Instance
                              CLB
                   (HTTP/HTTPS Listener)     EC2 Instance
                                          Registered Instances
```

### p251 — Request Routing Algorithms ­ Round Robin  `[content]`

```
Request Routing Algorithms ­ Round Robin
· Equally choose the targets from the target group
· Works with Application Load Balancer and Classic Load Balancer (TCP)
                           ALB               EC2 Instance
                        --- OR ---
                                             EC2 Instance
                   CLB (TCP Listener)
                                              EC2 Instance
                                          Target Group (ALB) /
                                       Registered Instances (CLB)
```

### p252 — Request Routing Algorithms ­ Flow Hash  `[content]`

```
Request Routing Algorithms ­ Flow Hash
· Selects a target based on the protocol, source/destination IP address,
  source/destination port, and TCP sequence number
· Each TCP/UDP connection is routed to a single target for the life of the connection
· Works with Network Load Balancer
                   Protocol                   Flow Hash    Hash     EC2 Instance
                   Source & destination IP    Algorithm  8743b...   EC2 Instance
                   Source & destination Port
                   TCP sequence no.                                 EC2 Instance
                                                                   Target Group
                   Network Load Balancer
```

### p253 — API Gateway ­ Overview  `[content]`

```
API Gateway ­ Overview
                           REST API              PROXY REQUESTS          CRUD
                   client            Amazon API                    AWS          Amazon
                                       Gateway                   Lambda        DynamoDB
· Helps expose Lambda, HTTP & AWS Services as an API
· API versioning, authorization, traffic management (API keys, throttles),
 huge scale, serverless, req/resp transformations, OpenAPI spec, CORS
· Limits to know:
    · 29 seconds timeout
    · 10 MB max payload size
```

### p254 — API Gateway ­ Deployment Stages  `[content]`

```
API Gateway ­ Deployment Stages
· API changes are deployed to "Stages" (as many as you want)
· Use the naming you like for stages (dev, test, prod)
· Stages can be rolled back as a history of deployments is kept
                               PROD Alias
                   Prod Stage              95%
                                                                    V1
                                                   5%
                               TEST Alias
                   Test Stage
                                                                       V2
                                           100%
```

### p255 — API Gateway ­ Integrations  `[content]`

```
   API Gateway ­ Integrations
     · HTTP
           · Expose HTTP endpoints in the backend
           · Example: internal HTTP API on premise, Application Load Balancer...
           · Why? Add rate limiting, caching, user authentications, API keys, etc...
     · Lambda Function
           · Invoke Lambda function
           · Easy way to expose REST API backed by AWS Lambda
     · AWS Service
           · Expose any AWS API through the API Gateway?
           · Example: start an AWS Step Function workflow, post a message to SQS
           · Why? Add authentication, deploy publicly, rate control...
```

### p256 — Solution Architecture Discussion:  `[diagram]`

```
Solution Architecture Discussion:
API Gateway in front of S3
· You will be impacted by the 10 MB payload size limit
Client             I want to upload a file                proxy
Application
· Better architecture:
Client             I want to upload a file                   invoke
Application               Forward URL                     Return URL
                                                                      Generate pre-signed URL
                   Upload to S3 using the pre-signed URL
```

### p257 — API Gateway - Endpoint Types  `[content]`

```
   API Gateway - Endpoint Types
     · Edge-Optimized (default): For global clients
           · Requests are routed through the CloudFront Edge locations (improves latency)
           · The API Gateway still lives in only one region
     · Regional:
           · For clients within the same region
           · Could manually combine with CloudFront (more control over the caching
             strategies and the distribution)
     · Private:
           · Can only be accessed from your VPC using an interface VPC endpoint (ENI)
           · Use a resource policy to define access
```

### p258 — Caching API responses  `[content]`

```
Caching API responses
· Caching reduces the number of calls made to the  Client
  backend
                                                      API           Check  Gateway
· Default TTL (time to live) is 300 seconds        Gateway          cache   cache
  (min: 0s, max: 3600s)
                                                            If cache miss
· Caches are defined per stage
· Possible to override cache settings per method            backend
· Clients can invalidate the cache with header:
  Cache-Control: max-age=0 (with proper IAM
  authorization)
· Able to flush the entire cache (invalidate it)
  immediately
· Cache encryption option
· Cache capacity between 0.5GB to 237GB
```

### p259 — API Gateway - Errors  `[content]`

```
   API Gateway - Errors
      · 4xx means Client errors
            · 400: Bad Request
            · 403: Access Denied,WAF filtered
            · 429: Quota exceeded,Throttle
      · 5xx means Server errors
            · 502: Bad Gateway Exception, usually for an incompatible output returned from a
              Lambda proxy integration backend and occasionally for out-of-order invocations due to
              heavy loads.
            · 503: Service Unavailable Exception
            · 504: Integration Failure ­ ex Endpoint Request Timed-out Exception
               API Gateway requests time out after 29 second maximum
```

### p260 — API Gateway ­ Security  `[content]`

```
   API Gateway ­ Security
     · Load SSL certificates and use Route53 to define a CNAME
     · Resource Policy (~S3 Bucket Policy):
           · control who can access the API
           · Users from AWS accounts, IP or CIDR blocks,VPC or VPC Endpoints
     · IAM Execution Roles for API Gateway at the API level
           · To invoke a Lambda Function, an AWS service...
     · CORS (Cross-origin resource sharing):
           · Browser based security
           · Control which domains can call your API
```

### p261 — API Gateway ­ Authentication  `[content]`

```
API Gateway ­ Authentication
· IAM based access (AWS_IAM)                           Authentication            Client
                                                       + get token
     · Good for providing access within your                                          Pass token
        infrastructure                                       Cognito User Pools           API Gateway
     · Pass IAM credentials in headers through Sig V4                                 Pass identity
                                                                                           Backend
· Lambda Authorizer (formerly Custom
  Authorizer)
     · Use Lambda to verify a custom OAuth / SAML /
        3rd party authentication
· Cognito User Pools
     · Client authenticates with Cognito
     · Client passes the token to API Gateway
     · API Gateway knows out-of-the-box how to verify
        to token
```

### p262 — API Gateway ­ Logging, Monitoring,Tracing  `[content]`

```
   API Gateway ­ Logging, Monitoring,Tracing
     · CloudWatch Logs:
           · Enable CloudWatch logging at the Stage level (with Log Level ­ ERROR, INFO)
           · Can log full requests / responses data
           · Can send API Gateway Access Logs (customizable)
           · Can send logs directly into Kinesis Data Firehose (as an alternative to CW logs)
     · CloudWatch Metrics:
           · Metrics are by stage, possibility to enable detailed metrics
           · IntegrationLatency, Latency, CacheHitCount, CacheMissCount
     · X-Ray:
           · Enable tracing to get extra information about requests in API Gateway
           · X-Ray API Gateway + AWS Lambda gives you the full picture
```

### p263 — API Gateway ­ Usage Plans & API Keys  `[content]`

```
   API Gateway ­ Usage Plans & API Keys
      · If you want to make an API available as an offering ($) to your customers
      · Usage Plan:
            · who can access one or more deployed API stages and methods
            · how much and how fast they can access them
            · uses API keys to identify API clients and meter access
            · configure throttling limits and quota limits that are enforced on individual client
      · API Keys:
            · alphanumeric string values to distribute to your customers
            · Ex:WBjHxNtoAb4WPKBC7cGm64CBibIb24b4jt8jJHo9
            · Can use with usage plans to control access
            · Throttling limits are applied to the API keys
            · Quotas limits is the overall number of maximum requests
      · 429 Too Many Requests:
            · Account level throttling across all APIs in a region
            · Clients must implement retry mechanisms
```

### p264 — API Gateway ­ WebSocket API ­ Overview  `[content]`

```
API Gateway ­ WebSocket API ­ Overview
· What's WebSocket?                                CHAT APPLICATION   Client 1
                                                                     Persistent connection
    · Two-way interactive communication
       between a user's browser and a server                         WebSocket API
    · Server can push information to the client                                  API Gateway
    · This enables stateful application use cases
· WebSocket APIs are often used in real-
  time applications such as chat
  applications, collaboration platforms,
  multiplayer games, and financial trading
  platforms.
                                                   Lambda function Lambda function  Lambda function
                                                                                     (onDisconnect)
· Works with AWS Services (Lambda,                 (onConnect)       (sendMessage)
  DynamoDB) or HTTP endpoints
                                                                Amazon DynamoDB
```

### p265 — Server to Client Messaging  `[content]`

```
Server to Client Messaging
@connections used for replies to clients
  WebSocket URL
  wss://abcdef.execute-api.us-west-1.amazonaws.com/dev
                   send message
                                                     invoke
                                 connectionId                connectionId
         Clients                 Amazon API Gateway          Lambda function  Amazon DynamoDB
                                    WebSocket API             (sendMessage)
                                 Connection URL HTTP POST (IAM Sig v4)
                                     callback
                                  Connection URL
                                  wss://abcdef.execute-api.us-west-1.amazonaws.com/dev/@connections/connectionId
```

### p266 — API Gateway ­ Private APIs                                        AWS Cloud  `[content]`

```
API Gateway ­ Private APIs                                        AWS Cloud
· Can only be accessed from your VPC by using           Resource                Private
 an VPC Interface Endpoint                                Policy             API Gateway
· Each VPC Interface Endpoint can be used to                      VPC
 access multiple Private APIs
                                                        Endpoint  Private Subnet - B
· API Gateway Resource Policy                            Policy
                                                                         Interface Endpoint
    · Allow or deny access to API from selected VPCs
      and VPC Endpoints, including across AWS accounts
    · aws:SourceVpc and aws:SourceVpce
                                                                             EC2 Instance
```

### p267 — AWS AppSync - Overview  `[content]`

```
   AWS AppSync - Overview
     · AppSync is a managed service that uses GraphQL
     · GraphQL makes it easy for applications to get exactly the data they
       need.
     · This includes combining data from one or more sources
           · NoSQL data stores, Relational databases, HTTP APIs...
           · Integrates with DynamoDB, Aurora, Elasticsearch & others
           · Custom sources with AWS Lambda
     · Retrieve data in real-time with WebSocket or MQTT on WebSocket
     · For mobile apps: local data access & data synchronization
     · It all starts with uploading one GraphQL schema
```

### p268 — AppSync Diagram  `[diagram]`

```
AppSync Diagram
                                                   DynamoDB
Web apps           AppSync         GraphQL Schema  Aurora
                                   Resolvers       ElasticSearch
Mobile apps                                        Service
Real-time                                          Lambda
dashboards
Offline Sync                                       HTTP
                   CloudWatch                                     Anything
                   Metrics & Logs
                                                                  Public
                                                                  HTTP APIs
```

### p269 — AppSync ­ Cognito Integration             Client  `[content]`

```
AppSync ­ Cognito Integration             Client
· Perform authorization on Cognito users            authenticate
 based on the groups they belong to
                                          JWT
· In the GraphQL schema, you can specify  token
 the security for Cognito groups
                                                    authorize
                                          AppSync                   Cognito
                                                   Resolver
                                                    IAM Permission
                                          DynamoDB
```

### p277 — Routing Policies ­ Latency-based  `[content]`

```
Routing Policies ­ Latency-based
· Redirect to the resource that          ALB
  has the least latency close to us  (us-east-1)
· Super helpful when latency for                          ALB
  users is a priority                             (ap-southeast-1)
· Latency is based on traffic
  between users and AWS
  Regions
· Germany users may be
  directed to the US (if that's the
  lowest latency)
· Can be associated with Health
  Checks (has a failover
  capability)
```

### p279 — Routing Policies ­ Geolocation                     A 11.22.33.44  `[content]`

```
   Routing Policies ­ Geolocation                     A 11.22.33.44
      · Different from Latency-based!                                    Default
      · This routing is based on user location                       A 99.11.22.33
      · Specify location by Continent, Country
                                                   A 55.66.77.88
        or by US State (if there's overlapping,
        most precise location selected)
      · Should create a "Default" record (in
        case there's no match on location)
      · Use cases: website localization, restrict
        content distribution, load balancing, ...
      · Can be associated with Health Checks
```

### p281 — Routing Policies ­ Geoproximity  `[content]`

```
Routing Policies ­ Geoproximity
                   us-west-1     us-east-1
                    Bias: 0        Bias: 0
```

### p282 — Routing Policies ­ Geoproximity  `[content]`

```
Routing Policies ­ Geoproximity
                 us-west-1                            us-east-1
                   Bias: 0                            Bias: 50
© Stephane Maarek           Higher bias in us-east-1
```

### p291 — Health Checks ­ Monitor an Endpoint  `[content]`

```
Health Checks ­ Monitor an Endpoint
                                                       HTtoTP/hreeqaultehstHealth CheckerHealth CheckerHealth Checker
                                               200 code(us-east-1)(us-west-1)        (sa-east-1)
· About 15 global health checkers will check                   eu-west-1    Must allow incoming
 the endpoint health                                                        requests from Route 53
                                                                       ALB  Health Checkers IP
· Health Checks pass only when the                                          address range
 endpoint responds with the 2xx and 3xx
 status codes                                                  Auto Scaling group
· Health Checks can be setup to pass / fail
 based on the text in the first 5120 bytes of
 the response
© Stephane Maarek                                                        EC2 Instance
                                               https://ip-ranges.amazonaws.com/ip-ranges.json
```

### p302 — Solution Architecture Comparisons  `[diagram]`

```
   Solution Architecture Comparisons
     · EC2 on its own with Elastic IP
     · EC2 with Route53
     · ALB + ASG
     · ALB + ECS on EC2
     · ALB + ECS on Fargate
     · ALB + Lambda
     · API Gateway + Lambda
     · API Gateway + AWS Service
     · API Gateway + HTTP backend (ex: ALB)
```

### p304 — Stateless web app - scaling horizontally  `[content]`

```
Stateless web app - scaling horizontally
DNS Query          Public EC2 instance,
A Record           No Elastic IP
TTL 1 hour
```

### p305 — Stateless web app - scaling horizontally  `[content]`

```
Stateless web app - scaling horizontally
   DNS Query       · "DNS-based load
   A Record          balancing"
   TTL 1 hour
                   · Ability to use multiple
© Stephane Maarek    instances
                   · Route53 TTL implies
                     client may get outdated
                     information
                   · Clients must have logic to
                     deal with hostname
                     resolution failures
                   · Adding an instance may
                     not receive full traffic
                     right away due to DNS
                     TTL
```

### p306 — ALB + ASG                                                                 Auto Scaling group   · Scales well, classic architecture  `[content]`

```
   ALB + ASG                                                                 Auto Scaling group   · Scales well, classic architecture
                                                                             Availability zone 1  · New instances are in service right away.
                  DNS Query                                                                       · Users are not sent to instances that are
                  Alias Record                                               Availability zone 2
                  TTL 1 hour                                                                        out-of-service
                                                                             Availability zone 3  · Time to scale is slow (EC2 instance
                                                   Availability zone 1 to 3
                                                                                                    startup + bootstrap) ­ AMI can help
                               ALB +                                                              · ALB is elastic but can't handle sudden,
                               Health Checks
                               + Multi AZ                                                           huge peak of demand (pre-warm)
                                                                                                  · Could lose a few requests if instances
                                                                                                    are overloaded
                                                                                                  · CloudWatch used for scaling
                                                                                                  · Cross-Zone balancing for even traffic
                                                                                                    distribution
                                                                                                  · Target utilization should be between
                                                                                                    40% and 70%
```

### p307 — ALB + ECS on EC2 (backed by ASG)  `[content]`

```
ALB + ECS on EC2 (backed by ASG)
                   DNS Query                                     Auto Scaling group + ECS  · Same properties as ALB +
                   Alias Record                                     Availability zone 1     ASG
                   TTL 1 hour
                                                                     Availability zone 2   · Application is run on
                                       Availability zone 1 to 3                             Docker
                                                                    Availability zone 3
                                ALB +                                                      · ASG + ECS allows to have
                                Health Checks                                               dynamic port mappings
                                + Multi AZ
                                                                                           · Tough to orchestrate ECS
                                                                                            service auto-scaling + ASG
                                                                                            auto-scaling
```

### p308 — ALB + ECS on Fargate  `[content]`

```
ALB + ECS on Fargate
                   DNS Query     Fargate + Service Auto Scaling  · Application is run on
                   Alias Record         Availability zone 1       Docker
                   TTL 1 hour
                                                                 · Service Auto Scaling is easy
                                 Availability zone 2
                                                                 · Time to be in-service is
                                 Availability zone 3              quick (no need to launch an
                                                                  EC2 instance in advance)
                                                                 · Still limited by the ALB in
                                                                  case of sudden peaks
                                                                 · "serverless" application tier
                                                                 · "managed" load balancer
```

### p309 — ALB + Lambda                   · Limited to Lambda's runtimes  `[content]`

```
ALB + Lambda                   · Limited to Lambda's runtimes
                               · Seamless scaling thanks to
                 DNS Query
                 Alias Record    Lambda
                 TTL 1 hour    · Simple way to expose
                   ALB           Lambda functions as HTTP/S
                                 without all the features from
                                 API Gateway
                               · Can combine with WAF
                                 (Web Application Firewall)
                               · Good for hybrid
                                 microservices
                               · Example: use ECS for some
                                 requests, use Lambda for
                                 others
```

### p310 — API Gateway + Lambda  `[content]`

```
API Gateway + Lambda
                                       · Pay per request, seamless scaling,
                                         fully serverless
                                       · Soft limits: 10000/s API Gateway,
                                         1000 concurrent Lambda
                                       · API Gateway features:
client             Amazon API    AWS   authentication, rate limiting,
                     Gateway   Lambda  caching, etc...
                                       · Lambda Cold Start time may
                                         increase latency for some
                                         requests
                                       · Fully integrated with X-Ray
```

### p311 — API Gateway + AWS Service (as a proxy)  `[content]`

```
API Gateway + AWS Service (as a proxy)
OK                                             PUT       · Lower latency, cheaper
        client             Amazon API    AWS        SQS  · Not using Lambda concurrent
                             Gateway   Lambda             capacity, no custom code
BETTER
                           Amazon API          SQS       · Expose AWS APIs securely
                   client                                 through API Gateway
                           Gateway
                                                         · SQS, SNS, Step Functions...
                                                         · Remember API Gateway has a
                                                          payload limit of 10 MB (can be
                                                          a problem for S3 proxy)
```

### p312 — API Gateway + HTTP backend (ex: ALB)  `[content]`

```
API Gateway + HTTP backend (ex: ALB)
                                                   · Use API Gateway features on
                                                    top of custom HTTP backend
                                                    (authentication, rate control,
                                                    API keys, caching...)
client             Amazon API  HTTP Server         · Can connect to...
                     Gateway
                               (ex: ALB, on-prem)
                                                   · on-premises service
                                                   · Application Load Balancer
                                                   · 3rd party HTTP service
```

### p313 — AWS Outposts                                           AWS                      Corporate  `[content]`

```
AWS Outposts                                           AWS                      Corporate
                                                       Cloud                    data center
· Hybrid Cloud: businesses that keep an on-
  premises infrastructure alongside a cloud                       Extension of         On-prem
  infrastructure                                                  AWS services         servers
· Therefore, two ways of dealing with IT systems:                                     Outposts
                                                                                      Racks
      · One for the AWS cloud (using the AWS console,
         CLI, and AWS APIs)
      · One for their on-premises infrastructure
· AWS Outposts are "server racks" that offers the
  same AWS infrastructure, services, APIs & tools
  to build your own applications on-premises just as
  in the cloud
· AWS will setup and manage "Outposts Racks"
  within your on-premises infrastructure and you
  can start leveraging AWS services on-premises
· You are responsible for the Outposts Rack
  physical security
```

### p314 — AWS Outposts  `[content]`

```
   AWS Outposts
     · Benefits:
           · Low-latency access to on-premises systems
           · Local data processing
           · Data residency
           · Easier migration from on-premises to the cloud
           · Fully managed service
     · Some services that work on Outposts:
      Amazon EC2 Amazon EBS Amazon S3 Amazon EKS Amazon ECS Amazon RDS Amazon EMR
```

### p396 — Using Lambda@Edge Only  `[content]`

```
        Using Lambda@Edge Only
                   Use when you need some of the capabilities of Lambda@Edge that aren't available
                        with CloudFront Functions (e.g., longer execution time, network access, ...)
                   Edge Location  Regional Edge Cache
                                  Lambda@Edge                     Lambda@Edge
                                     Functions                       Functions
                                  Viewer Request                   Origin Request
Client                            Viewer Response                 Origin Response
                                                   Regional Edge                                      Origin
                                                       Cache
```

### p401 — Lambda@Edge ­ Global Application  `[content]`

```
Lambda@Edge ­ Global Application
                                           Amazon
                                          CloudFront
Client        dynamic API requests
HTML website                               Regional   Cached Responses
                                          Edge Cache
                         S3 Bucket                                                  query data  DynamoDB
                (Static Website Hosting)
                                          Lambda@Edge Function
```

### p402 — Lambda@Edge ­ Route to Different Origin  `[content]`

```
Lambda@Edge ­ Route to Different Origin
                        1. index.html            CloudFront                                          us-east-1
                   2. If cached, return object  Edge Location
                                                                                                              S3 Bucket
Users                                                                              4. Modify Origin
                                                                                                                   (Origin 1)
(Europe)                                              3. Trigger Origin Request                          (Website Hosting Enabled)
                                                      Lambda@Edge function
                                                                                                     S3 Cross-Region
                                                                                                        Replication
                                                                                                     eu-west-2
                                                                                                              S3 Bucket
                                                                                                                   (Origin 2)
                                                                                                         (Website Hosting Enabled)
                                                5. Return Object
```

### p407 — Handling Extreme Rates  `[content]`

```
        Handling Extreme Rates
                   Route 53           Compute Layer               Redis ­ < 200 nodes (replica+sharding)
                   (global)           ASG, ECS ­ slow, bootstrap  Memcached ­ 20 nodes (sharding)
                                      Fargate ­ faster            DAX ­ 10 nodes (primary + replicas)
                                      Lambda ­ 1000 concurrent
                                                                  Database Layer
Client             CloudFront ALB                                 RDS, Aurora, ElasticSearch - provisioned
                   100000 RPS API Gateway ­ 10000 RPS             DynamoDB - auto scaling, on-demand
                                                                  SQS, SNS ­ unlimited
                                                                  SQS FIFO ­ 3000 RPS (with batching)
                                                                  Kinesis ­ 1 MB/s in, 2 MB/s out per shard
                                                                  EBS ­ 16k IOPS (gp2), 64k IOPS (io1)
                                                                  Instance Store ­ ~M IOPS
                                                                  EFS ­ General, Max IO
 Cache             CloudFront (edge)                              S3 ­ 3500 PUT, 5550 GET per prefix /s
                                                                  KMS limits if encrypted
                             Caching, TTL, Network, Computation, Cost, Latency
```

### p409 — DynamoDB ­ in short  `[content]`

```
   DynamoDB ­ in short
     · NoSQL database, fully managed, massive scale (1,000,000 rps)
     · Similar to Apache Cassandra (can migrate to DynamoDB)
     · No disk space to provision, max object size is 400 KB
     · Capacity: provisioned (WCU, RCU, & Auto Scaling) or on-demand
     · Supports CRUD (Create Read Update Delete)
     · Read: eventually or strong consistency
     · Supports transactions across multiple tables (ACID support)
     · Backups available, point in time recovery
     · Table classes: Standard and Infrequent Access (IA)
```

### p414 — DynamoDB ­ Important Features  `[content]`

```
DynamoDB ­ Important Features
· TTL: automatically expire row after a         · Global Tables: (cross region
 specified epoch date                            replication)
· DynamoDB Streams:                                 · Active Active replication, many
                                                      regions
    · react to changes to DynamoDB tables in
      real time                                     · Must enable DynamoDB
                                                      Streams
    · Can be read by AWS Lambda, EC2...
    · 24 hours retention of data                    · Useful for low latency, DR
                                                      purposes
CRUD               Streams          Amazon                       replication
                                    OpenSearch
                                                CRUD                          CRUD
      Table                 Lambda  Kinesis             Table          Table
                                                      us-east-1  ap-southeast-2
```

### p415 — Amazon Kinesis Data Streams for DynamoDB  `[content]`

```
Amazon Kinesis Data Streams for DynamoDB
· You can use Kinesis Data Streams to capture item-level changes in DynamoDB
· Custom and longer data retention period (> 24 hours in DynamoDB Streams)
                                                     Kinesis Data                                                                  ...
                                                       Firehose
                                                                                                           Amazon S3 Redshift OpenSearch
                                                                                   Store
                   item-level changes
DynamoDB                               Kinesis Data                        Real-time computations          Kinesis Data Kinesis Data Lambda
   Table                                 Streams                      (filter, aggregate, transform, ...)    Streams Firehose
                                                     Kinesis Data
                                                      Analytics
```

### p419 — Amazon OpenSearch (ex ElasticSearch)  `[content]`

```
   Amazon OpenSearch (ex ElasticSearch)
      · New name is Amazon OpenSearch
      · ElasticSearch => OpenSearch
      · Kibana => OpenSearch Dashboards
      · Managed version of OpenSearch (open-source project, fork of ElasticSearch)
      · Two modes: Managed cluster or Serverless cluster
      · Use cases:
             · Log Analytics
             · Real Time application monitoring
             · Security Analytics
             · Full Text Search
             · Clickstream Analytics
             · Indexing
```

### p421 — OpenSearch patterns  `[content]`

```
OpenSearch patterns
DynamoDB
CRUD
                   DynamoDB Table  DynamoDB Stream  Lambda Function  Amazon OpenSearch
                   API to retrieve items            API to search items
```

### p422 — OpenSearch patterns  `[content]`

```
OpenSearch patterns
CloudWatch Logs
                                                         Real time
                   CloudWatch Logs  Subscription Filter  Lambda Function   Amazon OpenSearch
                                                         (managed by AWS)
                                                         Near Real Time
                   CloudWatch Logs  Subscription Filter Kinesis Data Firehose Amazon OpenSearch
```

### p446 — AWS Step Functions  `[content]`

```
   AWS Step Functions
     · Build serverless visual workflow to orchestrate your Lambda functions
     · Represent flow as a JSON state machine
     · Features: sequence, parallel, conditions, timeouts, error handling...
     · Maximum execution time of 1 year
     · Possibility to implement human approval feature
     · If you chain Lambda functions using Step Functions, be mindful of the
       added latency to pass the calls.
```

### p447 — Visual workflow in Step Functions  `[content]`

```
Visual workflow in Step Functions
```

### p448 — Step Function Integrations  `[content]`

```
Step Function Integrations
· Optimized Integrations                           Step Functions  Lambda Batch ECS
                                                                             DynamoDB
    · Can invoke a Lambda function
    · Run an AWS Batch job                                         SNS  SQS
    · Run an ECS task and wait for it to complete
    · Insert an item from DynamoDB
    · Publish message to SNS, SQS
    · Launch an EMR, Glue, or SageMaker jobs
    · Launch another Step Function workflow...
· AWS SDK Integrations
    · Access 200+ AWS services from your State
       Machine
    · Works like standard AWS SDK API call
```

### p449 — Step Functions Workflow Triggers  `[content]`

```
Step Functions Workflow Triggers
· You can invoke a Step Function            AWS Management AWS SDK  AWS CLI AWS Lambda
 Workflow (State Machine) using:                  Console
    · AWS Management Console                API Gateway EventBridge CodePipeline Step Functions
    · AWS SDK (StartExecution API call)                              trigger
    · AWS CLI (start-execution)
    · AWS Lambda (StartExecution API call)
    · API Gateway
    · EventBridge
    · CodePipeline
    · Step Functions
                                            Step Functions
```

### p450 — Step Functions ­ Sample Projects  `[content]`

```
   Step Functions ­ Sample Projects
     · https://console.aws.amazon.com/states/home?region=us-east-
       1#/sampleProjects
```

### p451 — Step Functions ­ Tasks  `[content]`

```
   Step Functions ­ Tasks
      · Lambda Tasks:
            · Invoke a Lambda function
      · Activity Tasks:
            · Activity worker (HTTP), EC2 Instances, mobile device, on premise DC
            · They poll the Step functions service
      · Service Tasks:
            · Connect to a supported AWS service
            · Lambda function, ECS Task, Fargate, DynamoDB, Batch job, SNS topic, SQS queue
      · Wait Task:
            · To wait for a duration or until a timestamp
      · Note: Step Functions does not integrate natively with AWS Mechanical Turk
```

### p452 — Step Functions ­ Standard vs. Express  `[content]`

```
Step Functions ­ Standard vs. Express
                                 Standard Workflows                                  Express Workflows
Maximum duration                 1 year.                                             5 minutes.
Supported execution start rate                                                       Over 100,000 per second
Supported state transition rate  Over 2,000 per second                               Nearly unlimited
Pricing                                                                              Priced by the number of executions you run,
                                 Over 4,000 per second per account                   their duration, and memory consumption
Execution history                                                                    (cheaper)
                                 Priced per state transition. A state transition is  Executions can be inspected in CloudWatch
Execution semantics              counted each time a step in your execution is       Logs by enabling logging on your state
                                 completed (more expensive)                          machine.
                                 Executions can be listed and described with Step    At-least-once workflow execution.
                                 Functions APIs, and visually debugged through
                                 the console. They can also be inspected in
                                 CloudWatch Logs by enabling logging on your
                                 state machine.
                                 Exactly-once workflow execution.
```

### p453 — Step Functions ­ Express Workflow ­  `[content]`

```
Step Functions ­ Express Workflow ­
Synchronous vs. Asynchronous
· Synchronous Express Workflows
· Wait until the Workflow completes, then return the result
· Examples: orchestrate microservices, handle errors, retries, parallel tasks, ...
                          request                       start Workflow
                          result                        result                                     wait
                   Users                   API Gateway                    Synchronous
                                                                        Express Workflow
· Asynchronous Express Workflows
· Doesn't for the Workflow to complete
· Examples:Workflows that don't require immediate response, messaging, ...
                          request                       start Workflow
                          start confirmed               start confirmed
                   Users                   API Gateway                      Asynchronous
                                                                          Express Workflow
```

### p454 — Step Functions ­ Error Handling  `[content]`

```
Step Functions ­ Error Handling
· You can enable error handling, retries, and add alerting to Step Function
 State Machine
· Example: set up EventBridge to alert via email if a State Machine
 execution fails
                           1. invoke                     2. invoke
                   5. Send Email
User                                  State Machine  3.  Execution             Lambda  Function
                                                                    Failure  Event
                                           4. Trigger (Execution Failure Event)
                                      SNS                                        EventBridge
```

### p455 — Step Functions ­ Solution Architecture  `[content]`

```
Step Functions ­ Solution Architecture
REST API Call                                                                     Lambda
                                  Service proxy                                    DynamoDB
               API Gateway
                                 Trigger
                   EventBridge           Step Functions
                                Trigger
                                                                             SQS
                   AWS SDK / CLI
```

### p456 — Amazon SQS  `[content]`

```
   Amazon SQS
     · Serverless, managed queue, integrated with IAM
     · Can handle extreme scale, no provisioning required
     · Used to decouple services
     · Message size of max 1024 KB (use a pointer to S3 for large messages)
     · Can be read from EC2 (optional ASG), Lambda
     · SQS could be used as a write buffer for DynamoDB
     · SQS FIFO:
           · receive messages in order they were sent
           · 300 messages/s without batching, 3000 /s with batching
```

### p457 — Amazon SQS ­ Dead Letter Queue (DLQ)  `[content]`

```
Amazon SQS ­ Dead Letter Queue (DLQ)
· If a consumer fails to process a message within the        SQS Queue  Dead Letter
  Visibility Timeout...                                                    Queue
  the message goes back to the queue!                         Consumer
                                                          Failure
· We can set a threshold of how many times a message can  loop
  go back to the queue
· After the MaximumReceives threshold is exceeded, the
  message goes into a Dead Letter Queue (DLQ)
· Useful for debugging!
· DLQ of a FIFO queue must also be a FIFO queue
· DLQ of a Standard queue must also be a Standard queue
· Make sure to process the messages in the DLQ before
  they expire:
      · Good to set a retention of 14 days in the DLQ
```

### p458 — SQS DLQ ­ Redrive to Source  `[content]`

```
SQS DLQ ­ Redrive to Source
· Feature to help consume         Source                   Dead Letter
 messages in the DLQ to
 understand what is wrong with    SQS Queue                Queue
 them
                                             Redrive task
· When our code is fixed, we can
 redrive the messages from the               Manual inspection
 DLQ back into the source                    And debugging
 queue (or any other queue) in    Consumer
 batches without writing custom
 code
```

### p459 — SQS ­ Solution Architecture  `[content]`

```
SQS ­ Solution Architecture
Idempotency
· Messages can be processed twice by consumer (in case of failures, timeouts,
  etc)
· To hedge against that problem, implement idempotency at the consumer level
· Means the same action done twice by the consumer won't duplicate the
  effect
                   SQS                                                                           DynamoDB
                        Poll batch of messages     EC2
                        Long Polling            Consumer
                        Delete message                    Insert into DynamoDB (not idempotent)
                                                          Vs Upsert into DynamoDB (idempotent)
```

### p460 — Lambda ­ Event Source Mapping  `[content]`

```
Lambda ­ Event Source Mapping
SQS & SQS FIFO
· Event Source Mapping will                      SQS
  poll SQS (Long Polling)
                                            RETURN BATCH
· Specify batch size (1-10                      Lambda
messages)                                       Event Source Mapping
                                     POLL
· Recommended: Set the                     INVOKE WITH EVENT BATCH
queue visibility timeout to                      Lambda Function
6x the timeout of your
Lambda function
· To use a DLQ
     · set-up on the SQS queue, not
        Lambda (DLQ for Lambda is
        only for async invocations)
     · Or use a Lambda destination
        for failures
```

### p461 — SQS - Solution Architecture  `[content]`

```
SQS - Solution Architecture
Request / Response queue (async)
                               SQS Request Queue
                                                       · Decoupling
                                                       · Fault-Tolerance
                                                       · Load Balancing
Client                                 Work Processor
                   SQS Response Queue
```

### p462 — Amazon MQ  `[content]`

```
   Amazon MQ
      · SQS, SNS are "cloud-native" services: proprietary protocols from AWS
      · Traditional applications running from on-premises may use open protocols
        such as: MQTT, AMQP, STOMP, Openwire,WSS
      · When migrating to the cloud, instead of re-engineering the application to use
        SQS and SNS, we can use Amazon MQ
      · Amazon MQ is a managed message broker service for
      · Amazon MQ doesn't "scale" as much as SQS / SNS
      · Amazon MQ runs on servers, can run in Multi-AZ with failover
      · Amazon MQ has both queue feature (~SQS) and topic features (~SNS)
```

### p463 — Amazon MQ ­ Re-platform  `[content]`

```
Amazon MQ ­ Re-platform
· IBM MQ,TIBCO EMS, Rabbit MQ, and Apache ActiveMQ can be
 migrated to Amazon MQ
                   https://aws.amazon.com/blogs/compute/migrating-from-ibm-mq-to-amazon-mq-using-a-phased-approach/
```

### p464 — Amazon SNS  `[content]`

```
Amazon SNS
· What if you want to send one message to many receivers?
Direct                Email      Pub / Sub                    Email
integration        notification                            notification
Buying              Fraud        Buying                       Fraud
Service            Service       Service                     Service
                   Shipping                 SNS Topic       Shipping
                   Service                                   Service
                   SQS Queue                               SQS Queue
```

### p465 — Amazon SNS  `[content]`

```
Amazon SNS
· The "event producer" only sends message to one SNS topic
· As many "event receivers" (subscriptions) as we want to listen to the SNS topic notifications
· Each subscriber to the topic will get all the messages (note: new feature to filter messages)
· Up to 12,500,000 subscriptions per topic
· 100,000 topics limit
                                                       Subscribers
                                 publish    SQS             Lambda           Kinesis Data
                                                                             Firehose
                            SNS              HTTP(S)           SMS &         Emails
                                            Endpoints  Mobile Notifications
```

### p466 — SNS integrates with a lot of AWS services  `[content]`

```
SNS integrates with a lot of AWS services
· Many AWS services can send data directly to SNS for notifications
                                           ...
CloudWatch Alarms AWS Budgets  Lambda
                                           ...  publish
Auto Scaling Group  S3 Bucket  DynamoDB                             SNS
   (Notifications)   (Events)
                                           ...
CloudFormation AWS DMS         RDS Events
(State Changes) (New Replic)
```

### p467 — Amazon SNS ­ How to publish  `[content]`

```
   Amazon SNS ­ How to publish
     · Topic Publish (using the SDK)
           · Create a topic
           · Create a subscription (or many)
           · Publish to the topic
     · Direct Publish (for mobile apps SDK)
           · Create a platform application
           · Create a platform endpoint
           · Publish to the platform endpoint
           · Works with Google GCM, Apple APNS, Amazon ADM...
```

### p468 — Amazon SNS ­ Security  `[content]`

```
   Amazon SNS ­ Security
     · Encryption:
           · In-flight encryption using HTTPS API
           · At-rest encryption using KMS keys
           · Client-side encryption if the client wants to perform encryption/decryption itself
     · Access Controls: IAM policies to regulate access to the SNS API
     · SNS Access Policies (similar to S3 bucket policies)
           · Useful for cross-account access to SNS topics
           · Useful for allowing other services ( S3...) to write to an SNS topic
```

### p469 — SNS + SQS: Fan Out  `[content]`

```
SNS + SQS: Fan Out
                   Buying              SQS Queue   Fraud
                   Service             SQS Queue  Service
                            SNS Topic             Shipping
                                                  Service
· Push once in SNS, receive in all SQS queues that are subscribers
· Fully decoupled, no data loss
· SQS allows for: data persistence, delayed processing and retries of work
· Ability to add more SQS subscribers over time
· Make sure your SQS queue access policy allows for SNS to write
· Cross-Region Delivery: works with SQS Queues in other regions
```

### p470 — Application: S3 Events to multiple queues  `[content]`

```
Application: S3 Events to multiple queues
· For the same combination of: event type (e.g. object create) and prefix
 (e.g. images/) you can only have one S3 Event rule
· If you want to send the same S3 event to many SQS queues, use fan-out
                                                                     SQS Queues
                   S3 Object   events                       Fan-out
                   created...          Amazon S3  SNS Topic
                                                                     Lambda Function
```

### p471 — Application: SNS to Amazon S3 through  `[content]`

```
Application: SNS to Amazon S3 through
Kinesis Data Firehose
· SNS can send to Kinesis and therefore we can have the following
 solutions architecture:
                   Buying                                   Amazon S3
                   Service
                                                     Any supported KDF
                            SNS Topic  Kinesis Data  Destination
                                       Firehose
```

### p472 — Amazon SNS ­ FIFO Topic  `[content]`

```
Amazon SNS ­ FIFO Topic
· FIFO = First In First Out (ordering of messages in the topic)
                   Producer  Send messages  Receive messages  Subscribers
                             4321           4321               SQS FIFO
· Similar features as SQS FIFO:
    · Ordering by Message Group ID (all messages in the same group are ordered)
    · Deduplication using a Deduplication ID or Content Based Deduplication
· Can have SQS Standard and FIFO queues as subscribers
· Limited throughput (same throughput as SQS FIFO)
```

### p473 — SNS FIFO + SQS FIFO: Fan Out  `[content]`

```
SNS FIFO + SQS FIFO: Fan Out
· In case you need fan out + ordering + deduplication
                                            SQS FIFO Queue
                   Buying                                    Fraud
                   Service                                  Service
                            SNS FIFO Topic                  Shipping
                                                            Service
                                            SQS FIFO Queue
```

### p474 — SNS ­ Message Filtering  `[content]`

```
SNS ­ Message Filtering
· JSON policy used to filter messages sent to SNS topic's subscriptions
· If a subscription doesn't have a filter policy, it receives every message
Buying             New transaction             Filter Policy            SQS Queue
Service                                                                 (Placed orders)
                   Order: 1036                 State: Placed
                                    SNS Topic                           SQS Queue
                   Product: Pencil              Filter Policy           (Cancelled orders)
                   Qty: 4                                               Email Subscription
                   State: Placed                State: Cancelled        (Cancelled orders)
                                                     Filter Policy      SQS Queue
                                                                        (Declined orders)
                                                       State: Declined
                                                                        SQS Queue
                                                                        (All)
```

### p475 — SNS ­ Message Delivery Retries  `[content]`

```
SNS ­ Message Delivery Retries
· When a message is delivered to an SNS
 subscriber, in case of server-side errors, a
 delivery policy is applied
  Endpoint type          Delivery  Immediate retry      Pre-backoff        Backoff phase    Post-backoff    Total attempts
                        protocols  (no delay) phase         phase                               phase
AWS managed                        3 times, without                     10 times, with                    100,015 times,
endpoints          Amazon Kinesis  delay             2 times, 1 second  exponential       100,000 times,  over 23 days
                   Data Firehose                     apart              backoff, from 1   20 seconds
Customer           AWS Lambda      0 times, without                     second to 20      apart
managed            Amazon SQS      delay             2 times, 10        seconds
endpoints                                            seconds apart                        38 times, 600   50 attempts, over
                   SMTP                                                 10 times, with    seconds (10     6 hours
                                                                        exponential       minutes) apart
                                                                        backoff, from 10
                                                                        seconds to 600
                                                                        seconds (10
                                                                        minutes)
```

### p476 — SNS ­ Custom Delivery Policies  `[content]`

```
   SNS ­ Custom Delivery Policies
     · Only HTTP/S supports custom policies
```

### p477 — SNS ­ Dead Letter Queues  `[content]`

```
SNS ­ Dead Letter Queues
· After exhausting the delivery policy, messages that haven't been delivered are
  discarded unless you set a DLQ (Dead Letter Queue)
· DLQ are Amazon SQS queues or Amazon SQS FIFO queues (for SNS FIFO)
· Dead Letter Queues are attached to a subscription (rather than a topic)
                                                                                                      Email Subscription
                            SNS Topic      SQS DLQ
                                       HTTP Subscription
                   message
                                       SQS DLQ
```

### p479 — Amazon Kinesis Data Streams                        Consumers  `[content]`

```
Amazon Kinesis Data Streams                        Consumers
· Collect and store streaming data in real-time       Application
     Real-time data                                   Lambda
 Click Streams          Producers  Amazon Kinesis     Amazon
  IoT devices      Applications     Data Streams      Data Firehose
Metrics & Logs                                        Managed
                   Kinesis Agent                      Service for
                                                      Apache Flink
```

### p480 — Kinesis Data Streams  `[content]`

```
   Kinesis Data Streams
     · Retention between up to 365 days
     · Ability to reprocess (replay) data by consumers
     · Data can't be deleted from Kinesis (until it expires)
     · Data up to 10MiB (typical use case is lot of "small" real-time data)
     · Data ordering guarantee for data with the same "Partition ID"
     · At-rest KMS encryption, in-flight HTTPS encryption
     · Kinesis Producer Library (KPL) to write an optimized producer application
     · Kinesis Client Library (KCL) to write an optimized consumer application
```

### p481 — Kinesis Data Streams ­ Capacity Modes  `[content]`

```
   Kinesis Data Streams ­ Capacity Modes
      · Provisioned mode:
            · Choose number of shards
            · Each shard gets 1MB/s in (or 1000 records per second)
            · Each shard gets 2MB/s out
            · Scale manually to increase or decrease the number of shards
            · You pay per shard provisioned per hour
      · On-demand mode:
            · No need to provision or manage the capacity
            · Default capacity provisioned (4 MB/s in or 4000 records per second)
            · Scales automatically based on observed throughput peak during the last 30 days
            · Pay per stream per hour & data in/out per GB
```

### p482 — Kinesis Data Firehose                                                                          3rd-party Partner Destinations  `[content]`

```
Kinesis Data Firehose                                                                          3rd-party Partner Destinations
Applications          Kinesis                       Lambda                                  Datadog
  Client           Data Streams                     function
                                                                                                               AWS Destinations
                                                                Data
                                                    transformation                            Amazon S3
                                                                                              Amazon Redshift
                                             Record                                           (COPY through S3)
                                                                                               Amazon OpenSearch
                                            Up to 1 MB
                                                                                                            Custom Destinations
   SDK                 Amazon                                                 Batch writes
Kinesis Agent       CloudWatch                                                                 HTTP Endpoint
                   (Logs & Events)                                Kinesis
                                                              Data Firehose
                                            All or Failed data
                                   AWS IoT  S3 backup bucket
                   Producers
```

### p484 — Kinesis Data Firehose Delivery Diagram  `[diagram]`

```
Kinesis Data Firehose Delivery Diagram
                             Data Transformation
                             Several "blueprint" templates available
                   Delivery  output                                                        COPY
                   stream
Source
                                                                              Amazon S3          Amazon Redshift
                                                                            Output Bucket
                                      Source Records
                             Transformation failures   Amazon S3
                              Delivery Failures       Other bucket
```

### p486 — Kinesis Data Streams vs Firehose  `[content]`

```
   Kinesis Data Streams vs Firehose
      · Streams
            · Going to write custom code (producer / consumer)
            · Real time (~200 ms latency for classic, ~70 ms latency for enhanced fan-out)
            · On-demand or Provisioned mode
            · Data Storage for 1 to 365 days, replay capability, multi consumers
            · Use with Lambda to insert data in real-time to OpenSearch (for example)
      · Firehose
            · Fully managed, send to S3, Splunk, Redshift, OpenSearch
            · Serverless data transformations with Lambda
            · Near real time
            · Automated Scaling
            · No data storage
```

### p489 — Streaming Architectures  `[content]`

```
Streaming Architectures
3000 messages of 1 KB per second
                   Kinesis       AWS Lambda  Kinesis
                   Data Streams              · 3 shards: 3MB/s in
                                             · 3 * $0.015/hr = $32.4/mth
                   DynamoDB                  · Must use KDF for output to S3
                   Streams
                                             DynamoDB + Streams
                   DynamoDB      AWS Lambda  · 3000 WCU = 3 MB/s
                                             · = $1,450.90 / month
                                             · Storage in DynamoDB
```

### p490 — Comparison Charts  `[content]`

```
Comparison Charts
                   Kinesis Data SQS           SQS FIFO          SNS            DynamoDB S3
                   Streams
Data               Immutable Immutable Immutable Immutable Mutable                        Mutable
Retention          1-365 days,   1-14 days    1-14 days         No retention   Infinite or can Infinite, can
Ordering           export to S3  No ordering  Per group-id      No ordering
                   using KDF                                                   implement setup lifecycle
                   Per shard                                                   TTL        policies
                                                                               No ordering No ordering
Scalability        Provision     Soft limit   300 msg/s         Soft limit     WCU & RCU  Infinite
Readers            shards                     Or 3000 if batch                 On-demand  3500 PUT 5500
Latency                                                         HTTP,                     GET / prefix
                   EC2, Lambda, EC2, Lambda   EC2, Lambda       Lambda,        DynamoDB
                   KDF, KDA, KCL                                Email, SQS...  Streams    SDK, S3
                   (checkpoint)               Low (10-          Low (10-                  Events
                                              100ms)            100ms)         Low (10-
                   KDS (200 ms) Low (10-                                       100ms)     Low (10-
                   KDF (1 min) 100ms)                                                     100ms)
```

### p495 — AWS Batch  `[content]`

```
   AWS Batch
      · Run batch jobs as Docker images
      · Two options:
            1. Managed Compute Environment
                   · Dynamic provisioning of the instances (EC2 & Spot Instances) ­ in VPC
                   · AWS Fargate (full serverless offering)
            2. Unmanaged Compute Environment (ECS & EKS)
      · Optimal quantity and type based on volume and requirements
      · You just pay for the underlying resources used
      · Example: batch process of images, running thousands of concurrent jobs
      · Schedule Batch Jobs using Amazon EventBridge
      · Orchestrate Batch Jobs using AWS Step Functions
```

### p496 — AWS Batch ­ Solution Architecture  `[content]`

```
      AWS Batch ­ Solution Architecture
              Event Notifications           API call           AWS Batch                metadata
                                                              Amazon ECS
                                AWS Lambda                                                              Amazon
                                                            EC2 Instance                              DynamoDB
      upload             retrieve file (API call)           Spot Instance (Spot Fleet)
                                                            AWS Fargate                 processed file
User          Amazon S3
                                                                                                       Amazon S3
                                            trigger
                                 event                      pull Docker images          Amazon ECR
                                        Amazon EventBridge
```

### p497 — Batch vs. Lambda  `[content]`

```
   Batch vs. Lambda
     · Lambda:
           · Time limit
           · Limited runtimes (built in runtimes, or Docker images built for Lambda)
           · Limited temporary disk space
           · Serverless
     · Batch:
           · No time limit
           · Any runtime as long as it's packaged as a Docker image
           · Rely on EBS / instance store for disk space
           · Relies on EC2 (can be managed by AWS) or AWS Fargate
```

### p498 — AWS Batch ­ Compute Environments  `[content]`

```
   AWS Batch ­ Compute Environments
     · Managed Compute Environment:
           · AWS Batch managed the capacity and instance types within the environment
           · You can choose EC2 On-Demand or Spot Instances
           · You can choose Fargate On-Demand or Fargate Spot Instances
           · You can set a maximum price for Spot Instances
           · Launched within your own VPC
                  · If you launch within your own private subnet, make sure it has access to the ECS service
                  · Either using a NAT gateway / instance or using VPC Endpoints for ECS
     · Unmanaged Compute Environment (EC2, ECS, EKS)
           · You control and manage your compute resources, provisioning and scaling
```

### p499 — AWS Batch ­ Managed Compute Environment  `[content]`

```
AWS Batch ­ Managed Compute Environment
                                                                                    AWS Batch (set min & max vCPU)
                                                                                               Spot Instances
                        Add jobs  Distribute jobs  m5.large c5.xlarge r5.2xlarge
                                                   ...
                   SDK  AWS Batch Job Queue
                                                   Automatically created to respond
                                                   To increase / decrease in jobs
```

### p500 — AWS Batch ­ Multi Node Mode  `[content]`

```
AWS Batch ­ Multi Node Mode
· Multi Node: large scale, good for HPC                            AWS Batch
(high performance computing)                                  Submit Job
                                                              Launch and manage
· Leverages multiple EC2 / ECS instances at
  the same time
· Good for tightly coupled workloads          Same Rack  EC2  EC2   EC2
· Represents a single job, and specified how                  main
                                              Same AZ
  many nodes to create for the job
· 1 main node, and many child node.           Placement
· Does not work with Spot Instances
                                              Group:     EC2  EC2   EC2
                                              Cluster
· Works better if your EC2 launch mode is a
  placement group "cluster"
```

### p505 — Running Jobs on AWS  `[content]`

```
Running Jobs on AWS
Strategy 1: Provision EC2 instance       Strategy 3: Reactive Workflow  Strategy 5: use Fargate
(long running - CRON jobs)
                                          EventBridge
                               EC2        S3 Events
                                          API Gateway
                                          SQS, SNS                      EventBridge  Fargate
                                          Etc...
Strategy 2: Amazon EventBridge + Lambda  Strategy 4: use AWS Batch      Strategy 6: Use EMR
(cron)                                                                  (step execution or cluster)
                  cron schedule                                                       EMR
EventBridge                              EventBridge  Batch
```

### p517 — Amazon Timestream  `[content]`

```
   Amazon Timestream
       · Fully managed, fast, scalable, serverless time series database
       · Automatically scales up/down to adjust capacity
       · Store and analyze trillions of events per day
       · 1000s times faster & 1/10th the cost of relational databases
       · Scheduled queries, multi-measure records, SQL compatibility
       · Data storage tiering: recent data kept in memory and
         historical data kept in a cost-optimized storage
       · Built-in time series analytics functions (helps you identify
         patterns in your data in near real-time)
       · Encryption in transit and at rest
       · Use cases: IoT apps, operational applications, real-time
         analytics, ...
```

### p518 — Amazon Timestream ­ Architecture  `[content]`

```
Amazon Timestream ­ Architecture
    AWS IoT               Lambda                                         Amazon
                                                                        QuickSight
Kinesis Data
  Streams                                                                 Amazon
              Prometheus                                                SageMaker
                                                    Amazon    Any JDBC connection
                                                  Timestream
        Kinesis Data      Kinesis Data Analytics
           Streams           For Apache Flink
       Amazon MSK
```

### p526 — Big Data Ingestion Pipeline  `[content]`

```
Big Data Ingestion Pipeline
                   IoT Devices                   Pull data
Real-time                          Ingestion                                                                      Reporting
                                   Bucket                                                                         Bucket
                   Every 1 minute
                                                                                               trigger
Amazon Kinesis Data Amazon Kinesis Data Amazon Simple Storage Amazon Simple Queue  AWS Lambda  Amazon Athena Amazon Simple Storage
                                                                                                                             Service (S3)
Streams            Firehose        Service (S3)  Service
                                                 (optional)
                   AWS Lambda                                                                  Amazon QuickSight
                                                                                                                  Amazon Redshift
                                                                                                                  (not serverless)
```

### p550 — AWS Elastic Beanstalk Overview  `[content]`

```
   AWS Elastic Beanstalk Overview
     · Elastic Beanstalk is a developer centric view of deploying an application
       on AWS
     · It uses all the component's we've seen before:
       EC2, Auto Scaling Group, Elastic Load Balancers, RDS, etc...
     · But it's all in one view that's easy to make sense of!
     · We still have full control over the configuration of each component
     · Beanstalk is free but you pay for the underlying instances
```

### p551 — Elastic Beanstalk                          · Multicontainer Docker  `[content]`

```
Elastic Beanstalk                          · Multicontainer Docker
                                           · Preconfigured Docker
· Support for many platforms:
                                       · Beanstalk is great to "Replatform"
    · Go                                your application from on-premises to
    · Java SE                           the cloud
    · Java with Tomcat
    · .NET on Windows Server with IIS
    · Node.js
    · PHP
    · Python
    · Ruby
    · Packer Builder
    · Single Container Docker
```

### p552 — Elastic Beanstalk  `[content]`

```
   Elastic Beanstalk
     · Managed service
           · Instance configuration / OS is handled by Beanstalk
           · Deployment strategy is configurable but performed by Elastic Beanstalk
     · Just the application code is the responsibility of the developer
     · Three architecture models:
           · Single Instance deployment: good for dev
           · LB + ASG: great for production or pre-production web applications
           · ASG only: great for non-web apps in production (workers, etc..)
```

### p553 — Beanstalk Environments  `[content]`

```
Beanstalk Environments
Single Instance                             High Availability with Load Balancer                                Worker Tier
Great for dev                               Great for prod                                                               PUT
                                                                                                                              SQS Queue
                       Availability Zone 1  Availability Zone 1       ALB            Availability Zone 2
                                                                                                          Worker Tier = SQS + EC2
                    Elastic IP                                   Auto Scaling Group                        Auto Scaling Group
             EC2 Instance
                                            EC2 Instance                             EC2 Instance
             RDS Master
                                            RDS Master                               RDS Standby
```

### p554 — Web Server vs Worker Environment  `[content]`

```
Web Server vs Worker Environment
· If your application performs tasks that are long to complete, offload these tasks to a dedicated
  worker environment
· Decoupling your application into two tiers is common
· Example: processing a video, generating a zip file, etc
· You can define periodic tasks in a file cron.yaml
                                  Web Tier = ELB + EC2                             Worker Tier = SQS + EC2
                   requests                                PUT
                               ALB                         SQS Queue  Auto Scaling Group
                                       Auto Scaling Group
```

### p555 — Elastic Beanstalk Deployment  `[content]`

```
Elastic Beanstalk Deployment
Blue / Green
· Not a "direct feature" of Elastic Beanstalk    Environment "green" Environment "blue"  v1
· Zero downtime and release facility                                                     v1
· Create a new "stage" environment and                                                       90 %
deploy v2 there
                                                                                         v1                                                 Web traffic
· The new environment (green) can be                                                          10 % Amazon Route 53
validated independently and roll back if
issues
                                                                                         v2
· Route 53 can be setup using weighted
policies to redirect a little bit of traffic to
the stage environment                                                                    v2
· Using Beanstalk, "swap URLs" (DNS                                                      v2
swap) when done with the environment
test
```

### p559 — CodeDeploy to AWS Lambda  `[content]`

```
CodeDeploy to AWS Lambda
· Traffic Shifting feature                                          Lambda Alias
· Pre and Post traffic hooks                   CloudWatch
 features to validate deployment
 (before the traffic shift starts              Alarm  v1
 and after it ends)
                                   Trigger     Traffic shifting with alias
· Easy & automated rollback        deployment
 using CloudWatch Alarms           (CICD)
                                   CodeDeploy            v2
                                               Run tests
· SAM framework natively uses                         Lambda Function
 CodeDeploy                                           Pre-Traffic Hook
                                                                   Run tests
                                                      Lambda Function
                                                      Post-Traffic Hook
```

### p560 — CodeDeploy to ECS  `[content]`

```
CodeDeploy to ECS
· Support for Blue/Green deployments        ALB
  for Amazon ECS and AWS Fargate
                                          Blue/Green deployment
· Setup is done within the ECS service          Traffic Shifting
  definition
                                                ECS Service
· A new task set is created, and traffic                   ECS Tasks    ECS Tasks
  is re-routed to the new task test.                     Definition 1  Definition 2
· Then if everything is stable for X      CodeDeploy
  minutes, the old task set is
  terminated (so you have time to
  notice issues)
· Supports Canary deployments
  (Canary10Percent5Minutes)
```

### p571 — AWS SAM - Serverless Application Model  `[content]`

```
   AWS SAM - Serverless Application Model
     · SAM = Serverless Application Model
     · Framework for developing and deploying serverless applications
     · All the configuration is YAML code. Examples:
           · Lambda Functions (AWS::Serverless::Function)
           · DynamoDB tables (AWS::Serverless::SimpleTable)
           · API Gateway (AWS::Serverless::API)
           · StepFunction - State Machine (AWS::Serverless::StateMachine)
     · SAM can help you to run Lambda, API Gateway, DynamoDB locally
     · SAM can use CodeDeploy to deploy Lambda functions (traffic shifting)
     · Leverages CloudFormation in the backend
```

### p747 — CodeCommit Trigger for AWS Lambda  `[content]`

```
CodeCommit Trigger for AWS Lambda
· Every push to CodeCommit can                                              Developer
 trigger a Lambda function
                                                                          push
     · The Lambda function can scan for                  lock repository       AWS CodeCommit
       leaked AWS credentials on every
       code push, and disable them                   API call to          invoke
       automatically to remedy the issue       disable Access Keys
                                                                               AWS Lambda
© Stephane Maarek                         IAM
                                                                                (scan credentials)
                                          Administrator                   trigger
                                                         notify                AWS SNS
```

### p750 — Alexa for Business, Lex & Connect  `[content]`

```
Alexa for Business, Lex & Connect
· Alexa for Business:
     · Use Alexa to help employees be more productive in meeting rooms and their desk
     · Measure and increase the utilization of meeting rooms in their workplace
· Amazon Lex: (same technology that powers Alexa)
     · Automatic Speech Recognition (ASR) to convert speech to text
     · Natural Language Understanding to recognize the intent of text, callers
     · Helps build chatbots, call center bots
· Amazon Connect:
     · Receive calls, create contact flows, cloud-based virtual contact center
     · Can integrate with other CRM systems or AWS
     Phone Call    call           stream       invoke          schedule
     Schedule an
     Appointment         Connect          Lex          Lambda                          CRM
© Stephane Maarek                 Intent recognized
```

### p751 — Kinesis Video Streams  `[content]`

```
   Kinesis Video Streams
     · One video stream per streaming device (producers)
           · Security cameras, body worn camera, smartphone
           · Can use a Kinesis Video Streams Producer library
     · Underlying data is stored in S3 (but we don't have access to it)
     · Cannot output the stream data to S3 (must build custom solution)
     · Consumers:
           · Consumed by EC2 instances for real time analysis, or in batch
           · Can leverage the Kinesis Video Stream Parser Library
           · Integration with AWS Rekognition for facial detection
```

### p752 — Video Streaming & Rekognition  `[content]`

```
Video Streaming & Rekognition
                                                                          EC2 with KCL
                   Kinesis Video Stream Rekognition  Kinesis Data Stream
Video                   Metadata stream
Producers,
DeepLens
                                                                          Kinesis Data Firehose
                   EC2  Internal Rekognition
                        Face Collection
                                                                          Kinesis Data Analytics
```

### p753 — Amazon WorkSpaces  `[content]`

```
Amazon WorkSpaces
· Managed, Secure Cloud Desktop
· Great to eliminate management of on-premises VDI (Virtual Desktop Infrastructure)
· Pricing is either on-demand (pay per hour) or monthly subscription
· Secure, Encrypted, Network Isolation
· Integrated with Microsoft Active Directory
                   User                          secure  Corporate
                                                         data center
                         Virtual Desktop
                         Linux / Windows                 AWS Cloud
```

### p754 — Amazon WorkSpaces  `[content]`

```
   Amazon WorkSpaces
      · WorkSpaces Application Manager (WAM)
            · Deploy and Manage applications as virtualized application containers
            · Provision at scale, and keep the applications updated using WAM
      · Windows Updates
            · By default, Amazon Workspaces are configured to install software updates
            · Amazon WorkSpaces with Windows will have Windows Update turned on
            · You have full control over the Windows Update frequency
      · Maintenance Windows
            · Updates are installed during maintenance windows (you define them)
            · Always On WorkSpaces: default is from 00h00 to 04h00 on Sunday morning
            · AutoStop WorkSpaces: automatically starts once a month to install updates
            · Manual maintenance: you define your windows and perform maintenance
```

### p756 — Amazon WorkSpaces                       Corporate data center  `[content]`

```
   Amazon WorkSpaces                       Corporate data center
   IP Access Control Groups
                                                      User
     · Similar to security groups for    Public IP from CIDR owned
       Amazon WorkSpaces
                                                by Data Center
     · List of IP addresses / CIDR
       address ranges that users are      IP Access Control Group
       authorized to connect from
                                                   WorkSpaces
     · If users access WorkSpaces                    Directory
       through VPN or NAT, the IP
       Access Control Group must
       authorize the public IP of these
```

### p757 — Amazon AppStream 2.0  `[content]`

```
   Amazon AppStream 2.0
     · Desktop Application Streaming Service
     · Deliver to any computer, without acquiring, provisioning infrastructure
     · The application is delivered from within a web browser
```

### p758 — Amazon AppStream 2.0 vs WorkSpaces  `[content]`

```
   Amazon AppStream 2.0 vs WorkSpaces
     · Workspaces
           · Fully managed VDI and desktop available
           · The users connect to the VDI and open native or WAM applications
           · Workspaces are on-demand or always on
     · AppStream 2.0
           · Stream a desktop application to web browsers (no need to connect to a VDI)
           · Works with any device (that has a web browser)
           · Allow to configure an instance type per application type (CPU, RAM, GPU)
```

### p759 — AWS Device Farm  `[content]`

```
   AWS Device Farm
      · Application testing service for
        your mobile and web applications
      · Test across real browsers and real
        mobiles devices
      · Fully automated using framework
      · Improve the quality of web and
        mobile apps
      · Generates videos and logs to
        document the issues encountered
      · Can remotely log-in to devices for
        debugging
```

### p760 — AWS Macie  `[content]`

```
AWS Macie
· Amazon Macie is a fully managed data security and data privacy service
 that uses machine learning and pattern matching to discover and protect
 your sensitive data in AWS.
· Macie helps identify and alert you to sensitive data, such as personally
 identifiable information (PII)
                               analyze  notify                             integrations
                   S3 Buckets               Macie               Amazon
                               Discover Sensitive Data (PII)  EventBridge
```

### p762 — Amazon SES ­ Configuration Sets                                                             Users  `[content]`

```
Amazon SES ­ Configuration Sets                                                             Users
     · Configuration sets help you customize                                   bulk emails         Amazon SNS
       and analyze your email send events
                                                            Amazon SES
     · Event destinations:                                  With Config Set
           · Kinesis Data Firehose: receives metrics                                           Kinesis
             (numbers of sends, deliveries, opens, clicks,                                  Data Firehose
             bounces, and complaints) for each email
                                                                                                  Amazon S3
           · SNS: for immediate feedback on bounce
             and complaint information                          Kinesis
                                                            Data Analytics
     · IP pool management: use IP pools to
       send particular types of emails                                                             Athena
```

### p763 — Amazon Pinpoint  `[content]`

```
Amazon Pinpoint
       · Scalable 2-way (outbound/inbound) marketing                                         SMS        Amazon
         communications service                                                                        Pinpoint
                                                                         Customers
       · Supports email, SMS, push, voice, and in-app messaging                                   stream events
       · Ability to segment and personalize messages with the                           SNS       (e.g., TEXT_SUCCESS,
                                                                                                  TEXT_DELIVERED, ...)
         right content to customers
       · Possibility to receive replies                                                           Kinesis Data CloudWatch
       · Scales to billions of messages per day
       · Use cases: run campaigns by sending marketing, bulk,                                     Firehose  Logs
         transactional SMS messages
       · Versus Amazon SNS or Amazon SES
              · In SNS & SES you managed each message's audience,
                 content, and delivery schedule
              · In Amazon Pinpoint, you create message templates,
                 delivery schedules, highly-targeted segments, and full
                 campaigns
```

### p766 — AWS IoT Core                                       Publish & subscribe  `[content]`

```
   AWS IoT Core                                       Publish & subscribe
                                                      messages
      · IoT stands for "Internet of Things" ­ the
        network of internet-connected devices                         AWS IoT Core
        that are able to collect and transfer data
      · AWS IoT Core allows you to easily
        connect IoT devices to the AWS Cloud
      · Serverless, secure & scalable to billions of
        devices and trillions of messages
      · Integrates with a lot of AWS services
        (Lambda, S3, SageMaker, etc.)
      · Build IoT applications that gather, process,
        analyze, and act on data
```

### p767 — IoT Core - Integrations  `[content]`

```
IoT Core - Integrations
                                                            Kinesis  DynamoDB  SQS         MSK
                                         IoT Rules Actions                                 etc...
                              IoT Rules
                   IoT Topic                                SNS      S3        AWS Lambda
```

### p768 — IoT Core ­ Kinesis Data Firehose  `[content]`

```
IoT Core ­ Kinesis Data Firehose
                                                                               Lambda function
                     IoT Core     Amazon Kinesis                                                Amazon S3
                   rules actions   Data Firehose                                                Redshift
                                                                                                OpenSearch
```

### p770 — Analysis from the Practice Sample questions  `[content]`

```
   Analysis from the Practice Sample questions
     · Exam Page: https://aws.amazon.com/certification/certified-solutions-
       architect-professional/
```

### p772 — Question 1 ­ Architecture Diagram  `[question-diagram]`

```
Question 1 ­ Architecture Diagram
AWS Cloud          AWS Cloud       AWS Cloud
```

### p784 — Question 3  `[question]`

```
   Question 3
     · A team is building an HTML form hosted in a public Amazon S3 bucket.
       The form uses JavaScript to post data to an Amazon API Gateway
       endpoint.The endpoint is integrated with AWS Lambda functions.The
       team has tested each method in the API Gateway console and received
       valid responses.
     · Which combination of steps must be completed for the form to
       successfully post to the API Gateway and receive a valid response?
       (Select TWO.)
```

### p785 — Question 3 ­ Architecture  `[question-diagram]`

```
Question 3 ­ Architecture
                                POST  API Gateway       Lambda
                                GET
                                      [restapi-id].execute-api.amazonaws.com
                        Client        Public S3 Bucket
```

### p786 — Options                                       CORRECT ANSWERS D,E  `[content]`

```
   Options                                       CORRECT ANSWERS D,E
      · A) Configure the S3 bucket to            API Gateway       Lambda
        allow cross-origin resource
        sharing (CORS).                          [restapi-id].execute-api.amazonaws.com
      · B) Host the form on Amazon       Client  Public S3 Bucket
        EC2 rather than Amazon S3.
      · C) Request a limit increase for
        API Gateway.
      · D) Enable cross-origin resource
        sharing (CORS) in API Gateway.
      · E) Configure the S3 bucket for
        web hosting.
```

### p788 — Question 4  `[question]`

```
   Question 4
     · A retail company runs a serverless mobile app built on Amazon API
       Gateway, AWS Lambda, Amazon Cognito, and Amazon DynamoDB.
       During heavy holiday traffic spikes, the company receives complaints of
       intermittent system failures. Developers find that the API Gateway
       endpoint is returning 502 Bad Gateway errors to seemingly valid
       requests.
     · Which method should address this issue?
```

### p789 — Question 4 ­ Architecture  `[question-diagram]`

```
Question 4 ­ Architecture
                                                                                      Client
                                   Authentication
                                   + get token
                                       502 errors in case of spikes
                                                                                              API Gateway
                   Cognito User Pools
                                       Lambda
                                       DynamoDB
```

### p790 — API Gateway - Errors  `[content]`

```
   API Gateway - Errors
      · 4xx means Client errors
            · 400: Bad Request
            · 403: Access Denied,WAF filtered
            · 429: Quota exceeded,Throttle
      · 5xx means Server errors
            · 502: Bad Gateway Exception, usually for an incompatible output returned from a Lambda
               proxy integration backend and occasionally for out-of-order invocations due to heavy
               loads.
            · 503: Service Unavailable Exception
            · 504: Integration Failure ­ ex Endpoint Request Timed-out Exception
              API Gateway requests time out after 29 second maximum
```

### p791 — Option A                                                                    CORRECT ANSWER  `[answer-option]`

```
   Option A                                                                    CORRECT ANSWER
     · Increase the                                                    Client
       concurrency limit for
       Lambda functions and    Authentication
       configure notification  + get token
       alerts to be sent by
       Amazon CloudWatch                                502 errors in case of spikes
       when the
       ConcurrentExecutions    Cognito User Pools                              API Gateway
       metric approaches the                    Lambda
       limit.                                                                                         CW Alarm
                                                                               Concurrent
© Stephane Maarek                                                              Executions Metric
                                                                               DynamoDB
```

### p792 — Option B                                     Option B would work if we were receiving 429 errors  `[answer-option]`

```
   Option B                                     Option B would work if we were receiving 429 errors
                                                429: Quota exceeded, Throttle
     · Configure notification
       alerts for the limit of                           Client
       transactions per
       second on the API        Authentication
       Gateway endpoint         + get token
       and create a Lambda
       function that will                                                  CW Alarm SNS
       increase this limit, as                           TPS Metric
       needed.
                                Cognito User Pools       API Gateway
© Stephane Maarek                                Lambda                      Lambda
                                DynamoDB                 AWS Service Quotas API
```

### p793 — Option C                                 Option C would be valid if we had performance issues  `[answer-option]`

```
   Option C                                 Option C would be valid if we had performance issues
                                            At Cognito User Pools, but that's not the question
     · Shard users to
       Amazon Cognito user                                              Client
       pools in multiple
       regions to reduce user   Authentication
       authentication latency.  + get token
© Stephane Maarek                                   502 errors in case of spikes
                                Cognito User Pools   API Gateway
                                Multiple Regions    Lambda
                                Multiple Pools
                                                    DynamoDB
```

### p794 — Option D                                                            Client  `[answer-option]`

```
   Option D                                                            Client
     · Use DynamoDB            Authentication
       strongly consistent     + get token
       reads to ensure the
       latest data is always                       502 errors in case of spikes
       returned to the client
       application.                                                            API Gateway
© Stephane Maarek              Cognito User Pools
                                                       Lambda
                                                   Strongly Consistent Reads
                                                       DynamoDB
```

### p795 — Question 5  `[question]`

```
   Question 5
     · A company is launching a new web service on an Amazon ECS cluster.
       Company policy requires that the security group on the cluster
       instances block all inbound traffic but HTTPS (port 443).The cluster
       consists of Amazon 100 EC2 instances. Security engineers are
       responsible for managing and updating the cluster instances.The security
       engineering team is small, so any management efforts must be
       minimized.
     · How can the service be designed to meet these operational
       requirements?
```

### p796 — Question 5 ­ Architecture  `[question-diagram]`

```
   Question 5 ­ Architecture
                                                                                    ECS Cluster
                                                                                                              Security group
                                                           443
                                                  Client
```

### p797 — Option A                                                             ECS Cluster  `[answer-option]`

```
   Option A                                                             ECS Cluster
     · Change the SSH port                                                   Security group
       to 2222 on the cluster
       instances with a user                 443
       data script. Log in to    Client
       each instance using
       SSH over port 2222                   2222
                               SSH Client
```

### p798 — Option B  `[answer-option]`

```
Option B
· Change the SSH port to                                   ECS Cluster
 2222 on the cluster instances
 with a user data script. Use                    Security group
 AWS Trusted Advisor to
 remotely manage the cluster                443
 instances over port 2222       Client
                                           2222
                                Trusted Advisor
```

### p799 — Option C                                               CORRECT ANSWER  `[answer-option]`

```
   Option C                                               CORRECT ANSWER
     · Launch the cluster                                ECS Cluster
       instances with no
       SSH key pairs. Use                      Security group
       the Amazon EC2
       Systems Manager                    443  SSM Agent
       Run Command to         Client
       remotely manage
       the cluster instances     Run
                              Command
```

### p800 — Option D                                               ECS Cluster  `[answer-option]`

```
Option D                                               ECS Cluster
· Launch the cluster                         Security group
 instances with no SSH key
 pairs. Use AWS Trusted                 443
 Advisor to remotely        Client
 manage the cluster
 instances.
                            Trusted Advisor
```

### p801 — Question 6  `[question]`

```
   Question 6
     · A company has two AWS accounts: one for production workloads and
       one for development workloads. Creating and managing these
       workloads are a development team and an operations team.The
       company needs a security strategy that meets the following
       requirements:
           · Developers need to create and delete development application infrastructure.
           · Operators need to create and delete both development and production
             application infrastructure.
           · Developers should have no access to production infrastructure.
           · All users should have a single set of AWS credentials.
     · What strategy meets these requirements?
```

### p806 — Question 7  `[question]`

```
   Question 7
      · A solutions architect needs to reduce costs for a big data application.The application
        environment consists of hundreds of devices that send events to Amazon Kinesis
        Data Streams.The device ID is used as the partition key, so each device gets a
        separate shard. Each device sends between 50 KB and 450 KB of data per second.
        The shards are polled by an AWS Lambda function that processes the data and
        stores the result on Amazon S3.
      · Every hour, an AWS Lambda function runs an Amazon Athena query against the
        result data that identifies any outliers and places them in an Amazon SQS queue. An
        Amazon EC2 Auto Scaling group of two EC2 instances monitors the queue and
        runs a short (approximately 30-second) process to address the outliers.The devices
        submit an average of 10 outlying values every hour.
      · Which combination of changes to the application would MOST reduce costs?
        (Select TWO.)
```

### p807 — Question 7 ­ Architecture  `[question-diagram]`

```
Question 7 ­ Architecture
                                             Auto Scaling group
                                                                 Poll
                                             30s processing               SQS
                                                                       10 msgs / hour
                   50-450KB /s  Kinesis
                                                                          Lambda
                                   Shard 1
                                   Shard 2                                Athena
                                   Shard 50
                                             Lambda              S3
```

### p808 — Options (choose 2)  `[content]`

```
   Options (choose 2)
     A) Change the Auto Scaling group launch configuration to use smaller
     instance types in the same instance family.
     B) Replace the Auto Scaling group with an AWS Lambda function
     triggered by messages arriving in the Amazon SQS queue.
     C) Reconfigure the devices and data stream to set a ratio of 10 devices
     to 1 data stream shard.
     D) Reconfigure the devices and data stream to set a ratio of 2 devices to
     1 data stream shard.
     E) Change the desired capacity of the Auto Scaling group to a single EC2
     instance.
```

### p809 — Option Group 1                                                      CORRECT ANSWER B  `[content]`

```
   Option Group 1                                                      CORRECT ANSWER B
     A) Change the Auto Scaling group     Auto Scaling group
     launch configuration to use smaller
     instance types in the same instance  small               Poll
     family.
     B) Replace the Auto Scaling group           > 30s processing      SQS
     with an AWS Lambda function                                       10 msgs / hour
     triggered by messages arriving in
     the Amazon SQS queue.                small
     E) Change the desired capacity of
     the Auto Scaling group to a single   Auto Scaling group           SQS
     EC2 instance.                                                     10 msgs / hour
                                                       30s processing
© Stephane Maarek                                                      SQS
                                                                       10 msgs / hour
```

### p810 — Option Group 2                                             CORRECT ANSWER D  `[content]`

```
   Option Group 2                                             CORRECT ANSWER D
     C) Reconfigure the devices         50-450KB /s x 10 = 500KB-4500KB / s
     and data stream to set a                              Shard N
     ratio of 10 devices to 1
     data stream shard.                 50-450KB /s x 2 = 100KB-900KB / s
                                                           Shard N
     D) Reconfigure the devices
     and data stream to set a      Each shard has a limit of 1MB/s = 1000KB/s
     ratio of 2 devices to 1 data
     stream shard.
```

### p811 — Question 8  `[question]`

```
   Question 8
      · A company operates an ecommerce application on Amazon EC2 instances
        behind an ELB Application Load Balancer.The instances run in an Amazon
        EC2 Auto Scaling group across multiple Availability Zones. After an order is
        successfully processed, the application immediately posts order data to an
        external third-party affiliate tracking system that pays sales commissions for
        order referrals. During a highly successful marketing promotion, the number
        of EC2 instances increased from 2 to 20.The application continued to work
        correctly, but the increased request rate overwhelmed the third-party affiliate
        and resulted in failed requests.
      · Which combination of architectural changes could ensure that the entire
        process functions correctly under load? (Select TWO.)
```

### p812 — Question 8 ­ Architecture  `[question-diagram]`

```
Question 8 ­ Architecture
                                                                           ALB
                                                                                                  Auto Scaling group
                   External API
```

### p813 — Option Group 1                              CORRECT ANSWER B  `[content]`

```
   Option Group 1                              CORRECT ANSWER B
      · A) Move the code that calls the        External API
        affiliate to a new AWS Lambda
        function. Modify the application  SQS  External API
        to invoke the Lambda function
        asynchronously.
      · B) Move the code that calls the
        affiliate to a new AWS Lambda
        function. Modify the application
        to place the order data in an
        Amazon SQS queue.Trigger
        the Lambda function from the
        queue.
```

### p814 — Option Group 2                     CORRECT ANSWER D  `[content]`

```
Option Group 2                     CORRECT ANSWER D
                                                External API
· C) Increase the timeout of
 the new AWS Lambda
 function.
· D) Adjust the concurrency
 limit of the new AWS
 Lambda function.
· E) Increase the memory of   SQS
the new AWS Lambda
function.
```

### p815 — Question 9  `[question]`

```
   Question 9
      · A company has built an online ticketing web application on AWS.The
        application runs as containers on Amazon ECS with the AWS Fargate launch
        type behind an Application Load Balancer and uses images that are stored in
        an Amazon Elastic Container Registry (Amazon ECR) repository.The
        application stores data in an Amazon Aurora MySQL DB cluster.The
        company has set up a domain name in Amazon Route 53.
      · The company needs to deploy the application across two AWS Regions in an
        active-active configuration.
      · Which combination of steps will meet these requirements with the LEAST
        change to the architecture? (Select THREE.)
```

### p816 — Question 9 - Architecture  `[question-diagram]`

```
Question 9 - Architecture
                             us-east-1
                   Route 53  ALB        ECS Fargate Service  Aurora MySQL
                                        ECR Registry         Image
```

### p817 — Option Group 1                                                           CORRECT ANSWER A  `[content]`

```
Option Group 1                                                           CORRECT ANSWER A
· A) Set up Cross-Region Replication to the second Region for the ECR images
us-east-1                                                  us-west-2
                                 Cross-Region Replication
ECS Fargate        ECR Registry                            ECR Registry  ECS Fargate
  Service                                                                  Service
· B) Create a VPC endpoint from the ECR repository in the second Region
us-east-1                                                  us-west-2
                                 VPC Endpoint
ECS Fargate        ECR Registry                            VPC Endpoint  ECS Fargate
  Service                                                                  Service
```

### p818 — Option Group 2                                                             CORRECT ANSWER D  `[content]`

```
Option Group 2                                                             CORRECT ANSWER D
· C) Edit the ECS service configuration by adding a second deployment target to the
  second Region.
us-east-1                                                       us-west-2
                   ECS Fargate  Container  Multi-Region Deploy             Container
                     Service
· D) Deploy the ECS cluster, Fargate service and ALB to the second Region. Set up
  Route 53 latency-based routing.
us-east-1                                                       us-west-2
                                           Route 53
```

### p820 — Final Architecture  `[content]`

```
Final Architecture
                                                                   Record Name Type    Routing        Value
                                                                 api.example.com A     Latency  ALB Endpoint - 1
                                                                 api.example.com A     Latency  ALB Endpoint - 2
                   us-east-1                Route 53
                                                                            us-west-2
                                Cross-Region Replication
ALB ECS Fargate ECR Registry                      ECR Registry                         ECS Fargate ALB
            Service                                                                      Service
                                                  Image
                  Aurora Image                                                                  Aurora
                                    Replication
                                Write forwarding
```

### p821 — Question 10  `[question]`

```
   Question 10
      · A company has deployed a multi-tier web application in the AWS Cloud.The
        application consists of the following tiers:
             · A Windows-based web tier that is hosted on Amazon EC2 instances with Elastic IP addresses
             · A Linux-based application tier that is hosted on EC2 instances that run behind an Application
                Load Balancer (ALB) that uses path-based routing
             · A MySQL database that runs on a Linux EC2 instance
      · All the EC2 instances are using Intel-based x86 CPUs. A solutions architect needs to
        modernize the infrastructure to achieve better performance.The solution must
        minimize the operational overhead of the application.
      · Which combination of actions should the solutions architect take to meet these
        requirements? (Select TWO.)
```

### p822 — Question 10 - Architecture  `[question-diagram]`

```
Question 10 - Architecture
                   Web Tier  Application Tier  Database Tier
                                               MySQL
```

### p823 — Option Group 1     CORRECT ANSWER C  `[content]`

```
Option Group 1     CORRECT ANSWER C
· A) Run the MySQL database on multiple EC2 instances.                                                                MySQL
                                                                                                               MySQL
· C) Migrate the MySQL database to Amazon Aurora Serverless.
                                                                                               Aurora Serverless
· D) Migrate all EC2 instance types to Graviton2.
    · Not available for Windows Instances
```

### p824 — Option Group 2                                                               CORRECT ANSWER B  `[content]`

```
Option Group 2                                                               CORRECT ANSWER B
· B) Place the web tier    · E) Replace the ALB for the application
 instances behind an ALB.   tier instances with a company-
                            managed load balancer.
```

### p826 — AWS Certification Paths ­ Architecture  `[content]`

```
AWS Certification Paths ­ Architecture
     Architecture                      optional for IT/   recommended for IT/cloud
                                     cloud professionals  professionals to leverage AI
   Solutions Architect
 Design, develop, and manage
cloud infrastructure and assets,
 work with DevOps to migrate
    applications to the cloud
      Architecture                     optional for IT/   recommended for IT/cloud                                                            Dive Deep
                                     cloud professionals  professionals to leverage AI
   Application Architect                                                                                                                      Dive Deep
                                                                                        https://d1.awsstatic.com/training-and-
   Design significant aspects of                                                        certification/docs/AWS_certification_paths.pdf
application architecture including
 user interface, middleware, and
    infrastructure, and ensure
enterprise-wide scalable, reliable,
     and manageable systems
```

### p827 — AWS Certification Paths ­ Operations  `[content]`

```
AWS Certification Paths ­ Operations
               Operations                      optional for IT/   Dive Deep
                                             cloud professionals                                       Dive Deep
          Systems Administrator
                                               optional for IT/
             Install, upgrade, and maintain  cloud professionals
              computer components and
                 software, and integrate
                 automation processes
               Operations
               Cloud Engineer
               Implement and operate an
         organization's networked computing
              infrastructure and Implement
              security systems to maintain
                         data safety
```

### p828 — AWS Certification Paths ­ DevOps  `[content]`

```
AWS Certification Paths ­ DevOps
                 DevOps                            optional for IT/   Optional                   recommended for IT/cloud Dive Deep
                                                 cloud professionals
                Test Engineer                                                                     professionals working on
                                                   optional for IT/                                     AI/ML projects
               Embed testing and quality         cloud professionals
               best practices for software                            recommended for IT/cloud
        development from design to release,        optional for IT/    professionals working on
           throughout the product life cycle     cloud professionals
                                                                             AI/ML projects
                 DevOps
          Cloud DevOps Engineer
          Design, deployment, and operations
               of large-scale global hybrid
             cloud computing environment,
                advocating for end-to-end
          automated CI/CD DevOps pipelines
                DevOps
           DevSecOps Engineer
        Accelerate enterprise cloud adoption
      while enabling rapid and stable delivery
        of capabilities using CI/CD principles,
          methodologies, and technologies
```

### p830 — AWS Certification Paths ­ Development &  `[content]`

```
AWS Certification Paths ­ Development &
Networking
         Development
Software Development Engineer
     Develop, construct, and maintain
  software across platforms and devices
                                           optional for IT/   recommended for IT/cloud
                                         cloud professionals  professionals to leverage AI
       Networking                          optional for IT/                                 Dive Deep
                                         cloud professionals
     Network Engineer
Design and implement computer
and information networks, such as
     local area networks (LAN),
   wide area networks (WAN),
      intranets, extranets, etc.
```

### p831 — AWS Certification Paths ­ Data Analytics &  `[content]`

```
AWS Certification Paths ­ Data Analytics &
AI/ML
        Data Analytics
      Cloud Data Engineer
  Automate collection and processing
  of structured/semi-structured data
and monitor data pipeline performance
                                         optional for IT/                                                          recommended for IT/cloud   Dive Deep
                                       cloud professionals                                                          professionals working on
                                                                                                                          AI/ML projects
            AI/ML                                                                              optional for AI/ML                             Dive Deep
                                                                                                  professionals
 Machine Learning Engineer
  Research, build, and design artificial
 intelligence (AI) systems to automate
predictive models, and design machine
learning systems, models, and schemes
                                                                             optional for IT/
                                                                          cloud professionals
```

### p832 — AWS Certification Paths ­ AI/ML  `[content]`

```
AWS Certification Paths ­ AI/ML
                  AI/ML                           optional for IT/                       Dive Deep
                                                cloud professionals
             Prompt Engineer
                                                  optional for IT/   optional for AI/ML
              Design, test, and refine text     cloud professionals     professionals
                prompts to optimize the
                                                  optional for IT/   optional for AI/ML
         performance of AI language models      cloud professionals     professionals
                  AI/ML
     Machine Learning Ops Engineer
        Build and maintain AI and ML platforms
        and infrastructure. Design, implement,
        and operationally support AI/ML model
        activity and deployment infrastructure
                 AI/ML
               Data Scientist
        Develop and maintain AI/ML models
        to solve business problems. Train and
            fine tune models and evaluate
                   their performance
```

## ai_ml_integration — Integrate AI and ML services into architectures (arch_cloud) · 18 slides

### p539 — CloudWatch Agent ­ Integration with SSM  `[content]`

```
CloudWatch Agent ­ Integration with SSM
· Install CW Agent using SSM Run Command
                                    SSM Document: AWS-ConfigureAWSPackage  SSM    EC2 Instance
                                                                           Agent
                                    Name: AmazonCloudWatchAgent
                   Run Command
· Install CW Agent using SSM State Manager
                                    SSM Document: AWS-ConfigureAWSPackage  SSM    EC2 Instance
                                         Name: AmazonCloudWatchAgent       Agent
                   State Manager
· Configure CW Agent by storing config. in SSM Parameter Store
                                    download CW Agent config.               CW    EC2 Instance
                                                                           Agent
                   Parameter Store
```

### p725 — Amazon Bedrock  `[content]`

```
   Amazon Bedrock
       · Build Generative AI (Gen-AI) applications on AWS
       · Fully-managed service, no servers for you to manage
       · Keep control of your data used to train the model
       · Pay-per-use pricing model
       · Unified APIs
       · Leverage a wide array of foundation models
       · Out-of-the box features: RAG, LLM Agents...
       · Security, Privacy, Governance and Responsible AI
         features
```

### p726 — Amazon Bedrock ­ Foundation Models  `[content]`

```
   Amazon Bedrock ­ Foundation Models
     · Access to a wide range of Foundation Models (FM)
     · Amazon Bedrock makes a copy of the FM, available only to you, which
       you can further fine-tune with your own data
     · None of your data is used to train the FM
```

### p727 — Amazon Bedrock  `[content]`

```
      Amazon Bedrock
                                           Amazon Bedrock                            Data Sources
                                           Foundation Models (FMs)               fetch data
         1. Select Model                                            Knowledge Bases  More relevant and
      (Anthropic ­ Claude)                                                 (RAG)     accurate responses
       2. What's the most     Interactive
      popular dish in Italy?  Playground
User    3. Pizza & Pasta.
                                                                    Fine-tuning      Update the model
                                                                                       with your data
                                           Unified API                               Amazon S3
                                           Same for all models
                                           Applications
```

### p728 — Amazon Rekognition  `[content]`

```
   Amazon Rekognition
     · Find objects, people, text, scenes in images and videos using ML
     · Facial analysis and facial search to do user verification, people counting
     · Create a database of "familiar faces" or compare against celebrities
     · Use cases:
           · Labeling
           · Content Moderation
           · Text Detection
           · Face Detection and Analysis (gender, age range, emotions...)
           · Face Search and Verification
           · Celebrity Recognition
           · Pathing (ex: for sports game analysis)
```

### p729 — Amazon Rekognition ­ Content Moderation  `[content]`

```
Amazon Rekognition ­ Content Moderation
· Detect content that is inappropriate, unwanted,           Image
 or offensive (image and videos)
                                                            Amazon
· Used in social media, broadcast media,                 Rekognition
 advertising, and e-commerce situations to create
 a safer user experience                           Confidence Level
                                                    and Threshold
· Set a Minimum Confidence Threshold for items
 that will be flagged
· Flag sensitive content for manual review in
 Amazon Augmented AI (A2I)
· Help comply with regulations
                                                   Optional Manual
                                                     review in A2I
```

### p730 — Amazon Transcribe  `[content]`

```
   Amazon Transcribe
      · Automatically convert speech to text
      · Uses a deep learning process called automatic speech recognition (ASR) to convert
        speech to text quickly and accurately
      · Automatically remove Personally Identifiable Information (PII) using Redaction
      · Supports Automatic Language Identification for multi-lingual audio
      · Use cases:
             · transcribe customer service calls
             · automate closed captioning and subtitling
             · generate metadata for media assets to create a fully searchable archive
                                                                 "Hello my name is Stéphane.
                                                                 I hope you're enjoying the course!
```

### p731 — Amazon Polly  `[content]`

```
   Amazon Polly
     · Turn text into lifelike speech using deep learning
     · Allowing you to create applications that talk
          Hi! My name is Stéphane
          and this is a demo of Amazon Polly
```

### p732 — Amazon Polly ­ Lexicon & SSML  `[content]`

```
   Amazon Polly ­ Lexicon & SSML
      · Customize the pronunciation of words with Pronunciation lexicons
            · Stylized words: St3ph4ne => "Stephane"
            · Acronyms: AWS => "Amazon Web Services"
      · Upload the lexicons and use them in the SynthesizeSpeech operation
      · Generate speech from plain text or from documents marked up with Speech
        Synthesis Markup Language (SSML) ­ enables more customization
            · emphasizing specific words or phrases
            · using phonetic pronunciation
            · including breathing sounds, whispering
            · using the Newscaster speaking style
```

### p733 — Amazon Translate  `[content]`

```
   Amazon Translate
     · Natural and accurate language translation
     · Amazon Translate allows you to localize content - such as websites and
       applications - for international users, and to easily translate large volumes
       of text efficiently.
```

### p734 — Amazon Lex & Connect  `[content]`

```
Amazon Lex & Connect
· Amazon Lex: (same technology that powers Alexa)
    · Automatic Speech Recognition (ASR) to convert speech to text
    · Natural Language Understanding to recognize the intent of text, callers
    · Helps build chatbots, call center bots
· Amazon Connect:
    · Receive calls, create contact flows, cloud-based virtual contact center
    · Can integrate with other CRM systems or AWS
    · No upfront payments, 80% cheaper than traditional contact center solutions
     Phone Call    call           stream       invoke          schedule
     Schedule an
     Appointment         Connect          Lex          Lambda            CRM
© Stephane Maarek                 Intent recognized
```

### p735 — Amazon Comprehend  `[content]`

```
   Amazon Comprehend
      · For Natural Language Processing ­ NLP
      · Fully managed and serverless service
      · Uses machine learning to find insights and relationships in text
             · Language of the text
             · Extracts key phrases, places, people, brands, or events
             · Understands how positive or negative the text is
             · Analyzes text using tokenization and parts of speech
             · Automatically organizes a collection of text files by topic
      · Sample use cases:
             · analyze customer interactions (emails) to find what leads to a positive or negative experience
             · Create and groups articles by topics that Comprehend will uncover
```

### p736 — Amazon Comprehend Medical  `[content]`

```
   Amazon Comprehend Medical
     · Amazon Comprehend Medical detects and returns useful information in
       unstructured clinical text:
           · Physician's notes
           · Discharge summaries
           · Test results
           · Case notes
     · Uses NLP to detect Protected Health Information (PHI) ­ DetectPHI API
     · Store your documents in Amazon S3, analyze real-time data with Kinesis
       Data Firehose, or use Amazon Transcribe to transcribe patient narratives
       into text that can be analyzed by Amazon Comprehend Medical.
```

### p737 — Amazon SageMaker AI  `[content]`

```
Amazon SageMaker AI
· Fully managed service for developers / data scientists to build ML models
· Typically, difficult to do all the processes in one place + provision servers
· Machine learning process (simplified): predicting your exam score
                     label      670    build                    Train and Tune
                                890
Historical Data:                934              ML model
# years of experience in IT     score                    Apply model
# years of experience with AWS
Time spent on the course                                         PASS WITH 906
...                                              Prediction
                                       New data
```

### p738 — Amazon Kendra  `[content]`

```
Amazon Kendra
· Fully managed document search service powered by Machine Learning
· Extract answers from within a document (text, pdf, HTML, PowerPoint, MS Word, FAQs...)
· Natural language search capabilities
· Learn from user interactions/feedback to promote preferred results (Incremental Learning)
· Ability to manually fine-tune search results (importance of data, freshness, custom, ...)
                   Data Sources
                                                                                                       Where is the IT support desk?
                                                                            indexing                   1st floor
Amazon S3 Amazon RDS Google Drive MS SharePoint
                                 3rd party,                                           Knowledge Index                                 User
                                  APNs,                                               (powered by ML)
MS OneDrive                      Custom
                                                                                      Amazon Kendra
```

### p739 — Amazon Personalize  `[content]`

```
Amazon Personalize
· Fully managed ML-service to build apps with real-time personalized recommendations
· Example: personalized product recommendations/re-ranking, customized direct marketing
     · Example: User bought gardening tools, provide recommendations on the next one to buy
· Same technology used by Amazon.com
· Integrates into existing websites, applications, SMS, email marketing systems, ...
· Implement in days, not months (you don't need to build, train, and deploy ML solutions)
· Use cases: retail stores, media and entertainment...
                  Amazon S3       read data from S3                                                            Websites & Apps
  Amazon Personalize API                                                          Customized personalized API  Mobile Apps
© Stephane Maarek            real-time data integration                                                         SMS
                                                                                                                Emails
                                                  Amazon Personalize
```

### p740 — Amazon Textract  `[content]`

```
Amazon Textract
· Automatically extracts text, handwriting, and data from any scanned
  documents using AI and ML
                   analyze                   result             {
                                                                  "Document ID": "123456789-005",
                            Amazon Textract                       "Name": "",
                                                                  "SEX": "F",
                                                                  "DOB": "23.05.1997",
                                                                  ...
                                                                }
· Extract data from forms and tables
· Read and process any type of document (PDFs, images, ...)
· Use cases:
    · Financial Services (e.g., invoices, financial reports)
    · Healthcare (e.g., medical records, insurance claims)
    · Public Sector (e.g., tax forms, ID documents, passports)
```

### p741 — AWS Machine Learning - Summary  `[content]`

```
   AWS Machine Learning - Summary
      · Rekognition: face detection, labeling, celebrity recognition
      · Transcribe: audio to text (ex: subtitles)
      · Polly: text to audio
      · Translate: translations
      · Lex: build conversational bots ­ chatbots
      · Connect: cloud contact center
      · Comprehend: natural language processing
      · SageMaker: machine learning for every developer and data scientist
      · Kendra: ML-powered search engine
      · Personalize: real-time personalized recommendations
      · Textract: detect text and data in documents
```

## hybrid_integration — Design hybrid cloud integration patterns (arch_cloud) · 21 slides

### p617 — AWS Storage Gateway  `[content]`

```
AWS Storage Gateway
· Bridge between on-premises data and cloud data    Storage Gateway
· Use cases:
    · disaster recovery
    · backup & restore
    · tiered storage
    · on-premises cache & low-latency files access
· Types of Storage Gateway:
    · S3 File Gateway
    · Volume Gateway
    · Tape Gateway
```

### p651 — On-premises strategy with AWS                                                               AWS Application  `[content]`

```
   On-premises strategy with AWS                                                               AWS Application
                                                                                               Discovery Service
        · Ability to download Amazon Linux 2 AMI as a VM (.iso format)
                                                                                               AWS Application
                  · VMWare, KVM,VirtualBox (Oracle VM), Microsoft Hyper-V                      Migration Service
        · AWS Application Discovery Service                                                       AWS Elastic
                                                                                               Disaster Recovery
                  · Gather information about your on-premises servers to plan a migration
                  · Server utilization and dependency mappings                                  AWS Database
                  · Track with AWS Migration Hub                                               Migration Service
        · AWS Application Migration Service (MGN)
                  · Replacing AWS Server Migration Services & CloudEndure Migration
                  · Incremental replication of on-premises live servers to AWS
                  · Migrates the entire VM into AWS
        · AWS Elastic Disaster Recovery (DRS)
                  · Replacing CloudEndure Disaster Recovery
                  · Recover on-premises workloads onto AWS
        · AWS Database Migration Service (DMS)
                  · replicate on-premises => AWS , AWS => AWS, AWS => on-premises
                  · Works with various database technologies (Oracle, MySQL, DynamoDB, etc..)
```

### p676 — Transit Gateway to Direct Connect Gateway  `[content]`

```
Transit Gateway to Direct Connect Gateway
              AWS Cloud       Transit
                  us-east-1  Gateway
             VPC-A                                                         Corporate
             VPC-B                                                         Data Center
                  us-west-2   TGW          Direct Connect  Direct Connect
             VPC-C           Peering          Gateway         Location
             VPC-D
                                  Transit
© Stephane Maarek                Gateway
```

### p690 — Site to Site VPN (AWS Managed VPN)  `[content]`

```
Site to Site VPN (AWS Managed VPN)
· on-premises:                                                                   Corporate
                                                                                 data center
    · Setup a software or hardware VPN appliance
       to your on-premises network.                                                  VPN appliance
                                                                                     Public IP
    · The on-premises VPN should be accessible
       using a public IP                                                                   Customer Gateway
· AWS-side:                                       Site-to-Site VPN               Public    Site-to-Site VPN
                                                  Tunnel 1 (IPSec)               internet  Tunnel 2 (IPSec)
    · Setup a Virtual Private Gateway (VGW) and
       attach to your VPC                                                   VPC                  Virtual Private
                                                                                                 Gateway
    · Setup a Customer Gateway to point the on-                                                  (VGW)
       premises VPN appliance
                                                                                 Private subnet
· Two VPN connections (tunnels) are
  created for redundancy, encrypted using
  IPSec
· Can optionally accelerate it using Global
  Accelerator (for worldwide networks)
```

### p691 — Route Propagation in Site-to-Site VPN  `[content]`

```
Route Propagation in Site-to-Site VPN
Corporate          Route Table  CGW         Site-to-Site VPN  VPC         Route Table  Private subnet
data center
                                                              VGW
10.3.0.0/20                     Custom ASN                    Custom ASN               10.0.0.1/24
· Static Routing:
    · Create static route in corporate data center for 10.0.0.1/24 through the CGW
    · Create static route in AWS for 10.3.0.0/20 through the VGW
· Dynamic Routing (BGP):
    · Uses BGP (Border Gateway Protocol) to share routes automatically (eBGP for internet)
    · We don't need to update the routing tables, it will be done for us dynamically
    · Just need to specify the ASN (Autonomous System Number) of the CGW and VGW
```

### p693 — Site to Site VPN and Internet Access  `[content]`

```
Site to Site VPN and Internet Access
· OKAY (alternative to NAT Instances / Gateway)
                   Corporate        CGW                       VPC   Private subnet
                   data center
                                                               VGW
Google.com
                   on-premises NAT       (or direct connect)
```

### p694 — AWS VPN CloudHub  `[content]`

```
   AWS VPN CloudHub
      · Can connect up to 10 Customer Gateway
        for each Virtual Private Gateway (VGW)
      · Low cost hub-and-spoke model for
        primary or secondary network
        connectivity between locations
      · Provide secure communication between
        sites, if you have multiple VPN connections
      · It's a VPN connection so it goes over the
        public internet
      · Can be a failover connection between your
        on-premises locations
```

### p697 — AWS Client VPN  `[content]`

```
AWS Client VPN
· Connect from your computer using OpenVPN to your private network
 in AWS and on-premises
                                      Computer with AWS Client VPN (OpenVPN)
Corporate          Uses private IP  Site-to-Site VPN      Uses private IP              Private subnet
data center             CGW
                                                                                  VPC
                                                      VGW
10.3.0.0/20        Custom ASN                         Custom ASN                       10.0.0.1/24
```

### p699 — Client VPN ­ Access to On-Premises  `[content]`

```
Client VPN ­ Access to On-Premises
· Access On-Premises resources through AWS with Client VPN
                   Clients                                VPC ­ A
                                                          (172.31.0.0/16)
                                     Client VPN Endpoint
                                                             Private Subnet
                                                             (172.31.0.0/20)
                                                                      Client VPN ENI
                                                                      (172.31.4.104)
                                                                    S2S VPN
                                                          Corporate
                                                          Data Center
```

### p703 — Direct Connect  `[content]`

```
   Direct Connect
     · Provides a dedicated private connection from a remote network to
       your VPC
     · Dedicated connection must be setup between your DC and AWS
       Direct Connect locations
     · More expensive than running a VPN solution
     · Private access to AWS services through VIF
     · Bypass ISP, reduce network cost, increase bandwidth and stability
     · Not redundant by default (must setup a failover DX or VPN)
```

### p704 — Direct Connect ­ Virtual Interfaces (VIF)  `[content]`

```
   Direct Connect ­ Virtual Interfaces (VIF)
     · Public VIF ­ connect to Public AWS Endpoints (S3 buckets, EC2 service,
       anything AWS ...)
     · Private VIF ­ connect to resources in your VPC (EC2 instances, ALB, ...)
     · Transit Virtual Interface ­ connect to resources in a VPC using a Transit
       Gateway
     · VPC Interface Endpoints can be accessed through Private VIF
```

### p705 — Direct Connect Diagram  `[diagram]`

```
Direct Connect Diagram
                    Region                                                 VLAN 1                        Corporate
                  (us-east-1)                                              VLAN 2                        data center
                      VPC                                            AWS Direct     Customer or           Customer
                          Private Subnet                         Connect Endpoint  partner router     router/firewall
                                        Virtual Private Gateway  AWS Cage          Customer or     Customer Network
                     EC2 Instances                                                 partner cage
            Amazon Glacier Amazon S3                             AWS Direct Connect Location
© Stephane Maarek                                                Private virtual interface
                                                                 Public virtual interface
```

### p706 — Direct Connect ­ Connection Types  `[content]`

```
   Direct Connect ­ Connection Types
     · Dedicated Connections: from 1 Gbps to 400 Gbps
           · Physical ethernet port dedicated to a customer
           · Request made to AWS first, then completed by AWS Direct Connect Partners
     · Hosted Connections: from 50Mbps to 25 Gbps
           · Connection requests are made via AWS Direct Connect Partners
           · Capacity can be added or removed on demand
     · Lead times are often longer than 1 month to establish a new connection
```

### p707 — Direct Connect ­ Encryption  `[content]`

```
Direct Connect ­ Encryption
· Data in transit is not encrypted but is     Region                                                        Corporate
  private                                   (us-east-1)                                                     Data Center
· AWS Direct Connect + VPN provides         VPC
  an IPsec-encrypted private connection
                                               Availability Zone
· VPN over Direct Connect connection              (us-east-1a)
  Uses Public VIF
                                                Private Subnet 1
· Good for an extra level of security, but
  slightly more complex to put in place                                                                     Client
                                            EC2 Instances
                                            Availability Zone      Virtual                             VPN  Customer
                                              (us-east-1b)         Private      AWS Direct Connection       Gateway
                                                                  Gateway   Connect Endpoint
                                            Private Subnet 2
                                                                            AWS Direct
                                                                              Connect
                                                                              Location
                                            EC2 Instances
```

### p708 — Direct Connect ­ Link Aggregation Groups  `[content]`

```
Direct Connect ­ Link Aggregation Groups
(LAG)
· Get increased speed and failover by          Region
  summing up existing DX connections         (us-east-1)
  into a logical one
                                             VPC
· Can aggregate up to 4 connections
  (active-active mode)                       Availability Zone                                  LAG 1          Corporate
                                               (us-east-1a)                                                    Data Center
· Can add connections over time to                                                              Connection 1
  the LAG                                    Private Subnet 1                                                 Customer
                                                                                               Connection 2   Gateway
· All connections in the LAG:                EC2 Instances
                                                                          AWS Direct                           Corporate
    · Must be dedicated connections          Availability Zone   Virtual    Connect                            Data Center
    · Must have the same bandwidth             (us-east-1b)      Private
    · Must terminate at the same AWS Direct                     Gateway   Location - A                        Customer
                                             Private Subnet 2                                                 Gateway
       Connect Endpoint                                                                         LAG 2
                                             EC2 Instances
· Can set a minimum number of                                                                   Connection 1
  connections for the LAG to function
                                                                                               Connection 2
                                                                          AWS Direct
                                                                            Connect
                                                                          Location - B
```

### p709 — Direct Connect Gateway  `[content]`

```
Direct Connect Gateway
· If you want to setup a Direct Connect to one or more VPC in many different
  regions (same/cross account), you must use a Direct Connect Gateway
                     Region                                Region
                   (us-east-1)                           (us-west-1)
                     VPC                                         VPC
                                                                                               Customer network
                   10.0.0.0/16                                      172.16.0.0/16
                                        Private virtual  Private virtual
                                           interface        interface
                                                                 Private virtual   AWS Direct
                                                                    interface       Connect
                                Direct Connect Gateway                             connection
```

### p710 — Direct Connect Gateway + Transit Gateway  `[content]`

```
Direct Connect Gateway + Transit Gateway
                                                                  Direct Connect
                                                                      Gateway
                   VPC                               VPC
                                 Transit
                   VPC         Gateway
                            VPN
                        Connection
                                                     VPC
                          Customer
                          Gateway
```

### p711 — Site-to-Site Active-Active Connection  `[content]`

```
Site-to-Site Active-Active Connection
                   Active-Active VPN Connection
                   AWS Region                      VPN Connection              Corporate Data Center 1
                                                   VPN Connection
                     VPC                                                         (10.0.0.0/16)
                      (172.16.0.0/16)                              Customer
                                                                   Gateway
                                  Virtual Private
                                      Gateway                                  Corporate Data Center 2
                                                                                 (10.1.0.0/16)
                                                                   Customer
                                                                   Gateway
```

### p712 — Direct Connect ­ High Availability  `[content]`

```
Direct Connect ­ High Availability
           Multiple connections at multiple AWS Direct Connect locations
                                               Corporate
                                               Data Center
                   Region
                                AWS Direct
                           Connect Location 1
                                               Corporate
                                               Data Center
                                AWS Direct
                           Connect Location 2
```

### p713 — Direct Connect ­ High Availability  `[content]`

```
Direct Connect ­ High Availability
                                                   Backup VPN Connection
                   AWS Region                      VPN Connection                  Corporate Data Center 1
                     VPC                                                             (10.0.0.0/16)
                      (172.16.0.0/16)                                  Customer
                                                                       Gateway
                                  Virtual Private
                                      Gateway                                      Corporate Data Center 2
                                                                                     (10.1.0.0/16)
                                                        AWS Direct     Customer
                                                   Connect Location 1  Gateway
```

### p714 — Direct Connect Gateway ­ SiteLink  `[content]`

```
Direct Connect Gateway ­ SiteLink
· Allows you to send data from on Direct Connect location to another
· Bypassing AWS Regions
· Use cases: create private network connections between on-premises
 data centers by connecting them to Direct Connect locations
· Data is sent over the fastest path between Direct Connect locations
    AWS Cloud      Traffic Allowed  Direct Connect Location - A  Corporate Data Center - A
                   Traffic Allowed
Direct Connect                      DX Logical Device             Customer Router
   Gateway
                                    Direct Connect Location - B  Corporate Data Center - B
                                    DX Logical Device             Customer Router
```

## network_arch — Design network architectures (arch_cloud) · 105 slides

### p131 — S3 Bucket Policies  `[content]`

```
   S3 Bucket Policies
      · Use S3 bucket for policy to:
            · Grant public access to the bucket
            · Force objects to be encrypted at upload
            · Grant access to another account (Cross Account)
      · Optional Conditions on:
            · SourceIp: Public IP or Elastic IP | VpcSourceIp: Private IP (through VPC Endpoint)
            · Source VPC or Source VPC Endpoint ­ only works with VPC Endpoints
            · CloudFront Origin Identity
            · MFA
      · Examples here: https://docs.aws.amazon.com/AmazonS3/latest/dev/example-
        bucket-policies.html
```

### p133 — VPC Endpoint Gateway for S3  `[content]`

```
VPC Endpoint Gateway for S3
  VPC
                                                     Public www  S3 Bucket
                                                                 Bucket policy by AWS:SourceIP (public IP)
                                    Internet
                   Public Instance  Gateway
                   private                                       S3 Bucket
                                                                 Bucket policy by
Private Instance                    VPC Endpoint                 AWS:SourceVpce
                                    Gateway                      (one or few endpoints)
                                                                 OR
                                                                 AWS:SourceVpc
                                                                 (encompass all possible VPC endpoints)
```

### p136 — S3 ­ Access Points ­ VPC Origin  `[content]`

```
S3 ­ Access Points ­ VPC Origin
· We can define the access  VPC            VPC Endpoint  Access Point  S3 Bucket
 point to be accessible                                  VPC Origin
 only from within the VPC    EC2 Instance
· You must create a VPC                    Endpoint      Access Point  Bucket
 Endpoint to access the                    Policy        Policy        Policy
 Access Point (Gateway
 or Interface Endpoint)
· The VPC Endpoint Policy
 must allow access to the
 target bucket and Access
 Point
```

### p143 — DDoS Protection on AWS  `[content]`

```
   DDoS Protection on AWS
      · AWS Shield Standard: protects against DDoS attack for your website and
        applications, for all customers at no additional costs
      · AWS Shield Advanced: 24/7 premium DDoS protection
      · AWS WAF: Filter specific requests based on rules
      · CloudFront and Route 53:
            · Availability protection using global edge network
            · Combined with AWS Shield, provides DDoS attack mitigation at the edge
      · Be ready to scale ­ leverage AWS Auto Scaling
      · Separate static resources (S3 / CloudFront) from dynamic ones (EC2 / ALB)
      · Read the whitepaper for details:
        https://d1.awsstatic.com/whitepapers/Security/DDoS_White_Paper.pdf
```

### p145 — AWS Shield  `[content]`

```
   AWS Shield
     · AWS Shield Standard:
           · Free service that is activated for every AWS customer
           · Provides protection from attacks such as SYN/UDP Floods, Reflection attacks
             and other layer 3/layer 4 attacks
     · AWS Shield Advanced:
           · Optional DDoS mitigation service ($3,000 per month per organization)
           · Protect against more sophisticated attack on Amazon EC2, Elastic Load
             Balancing (ELB), Amazon CloudFront, AWS Global Accelerator, Route 53
           · 24/7 access to AWS DDoS response team (DRP)
           · Protect against higher fees during usage spikes due to DDoS
```

### p149 — Solution Architecture ­ Enahnce CloudFront Origin  `[diagram]`

```
Solution Architecture ­ Enahnce CloudFront Origin
Security with AWS WAF & AWS Secrets Manager
                             directly access the ALB
                                                                                                              Auto Scaling group
                                             Custom HTTP Header
                                         (X-Origin-Verify: xxxxxxxxx)
Users              AWS WAF    Amazon                                   AWS WAF          Application           EC2 Instances
                             CloudFront                                                Load Balancer
                       WACL
                                                                       Filtering Rule
                                                                                                      auto-rotate
                                                                                                      invoke
                                                      update Custom HTTP Header        Lambda
                                                            with the new value         Function
                                                                                                              AWS Secrets Manager
```

### p150 — AWS Firewall Manager  `[content]`

```
   AWS Firewall Manager
      · Manage rules in all accounts of an AWS Organization
      · Security policy: common set of security rules
            · WAF rules (Application Load Balancer, API Gateways, CloudFront)
            · AWS Shield Advanced (ALB, CLB, NLB, Elastic IP, CloudFront)
            · Security Groups for EC2, Application Load Balancer and ENI resources in VPC
            · AWS Network Firewall (VPC Level)
            · Amazon Route 53 Resolver DNS Firewall
            · Policies are created at the region level
      · Rules are applied to new resources as they are created (good for compliance)
        across all and future accounts in your Organization
```

### p152 — Blocking an IP address  `[content]`

```
Blocking an IP address
                           VPC
                                    Public Subnet
                                                 Security Group (allow rules)
                   Client  NACL  EC2 Instance
                           Deny + Allow rules public IP + Firewall Software (optional)
```

### p156 — Blocking an IP address ­ ALB, CloudFront & WAF  `[content]`

```
Blocking an IP address ­ ALB, CloudFront & WAF
                                           VPC                             Private Subnet
                                                    Public Subnet
                                                   ALB Security Group      EC2 Security Group
                   CloudFront                                                 EC2 Instance
                   Public IPs
                                                                                   Private IP
Client              CloudFront             NACL Application Load Balancer
                   (Geo Restriction)  NOT helpful  Public
                       AWS WAF
                   (IP Address Filtering)
```

### p162 — AWS Managed Logs  `[content]`

```
   AWS Managed Logs
      · Load Balancer Access Logs (ALB, NLB, CLB) => to S3
             · Access logs for your Load Balancers
      · CloudTrail Logs => to S3 and CloudWatch Logs
             · Logs for API calls made within your account
      · VPC Flow Logs => to S3, CloudWatch Logs, Kinesis Data Firehose
             · Information about IP traffic going to and from network interfaces in your VPC
      · Route 53 Access Logs => to CloudWatch Logs
             · Log information about the queries that Route 53 receives
      · S3 Access Logs => to S3
             · Server access logging provides detailed records for the requests that are made to a bucket
      · CloudFront Access Logs => to S3
             · Detailed information about every user request that CloudFront receives
      · AWS Config => to S3
```

### p232 — Lambda in a VPC                                                                    External API  `[content]`

```
Lambda in a VPC                                                                    External API
                   Default Lambda Deployment  Lambda in VPC                                DynamoDB
                                                                                         Endpoint
                   AWS Cloud                        AWS Cloud
                                                                                VPC & Private Subnet
Public                                                  Public subnet  IGW
www
works                                             NAT
                                DynamoDB
                       VPC & Private Subnet
                   Not working
                                                                       working
                   Private RDS                Assign security group             Private RDS
                                              Note: Lambda - CloudWatch Logs works even
                                              without endpoint or NAT Gateway
```

### p270 — Route 53 ­ Record Types  `[content]`

```
   Route 53 ­ Record Types
     · A ­ maps a hostname to IPv4
     · AAAA ­ maps a hostname to IPv6
     · CNAME ­ maps a hostname to another hostname
           · The target is a domain name which must have an A or AAAA record
           · Can't create a CNAME record for the top node of a DNS namespace (Zone
             Apex)
           · Example: you can't create for example.com, but you can create for
             www.example.com
     · NS ­ Name Servers for the Hosted Zone
           · Control how traffic is routed for a domain
```

### p271 — Route 53 ­ Diagram for A record  `[diagram]`

```
Route 53 ­ Diagram for A record
                           example.com?                   Amazon
                             54.22.33.44                  Route 53
                   Client
                                            AWS Cloud
                                               Public IP
                                             54.22.33.44
                           EC2 Instance
```

### p272 — Route 53 ­ CNAME vs. Alias  `[content]`

```
   Route 53 ­ CNAME vs. Alias
      · AWS Resources (Load Balancer, CloudFront...) expose an AWS hostname:
            · lb1-1234.us-east-2.elb.amazonaws.com and you want myapp.mydomain.com
      · CNAME:
            · Points a hostname to any other hostname. (app.mydomain.com => blabla.anything.com)
            · ONLY FOR NON ROOT DOMAIN (aka. something.mydomain.com)
      · Alias:
            · Points a hostname to an AWS Resource (app.mydomain.com => blabla.amazonaws.com)
            · Works for ROOT DOMAIN and NON ROOT DOMAIN (aka mydomain.com)
            · Free of charge
            · Native health check
```

### p273 — Route 53 ­ Alias Records Targets  `[content]`

```
Route 53 ­ Alias Records Targets
· Elastic Load Balancers
· CloudFront Distributions                     Elastic          Amazon        Amazon
· API Gateway                              Load Balancer      CloudFront   API Gateway
· Elastic Beanstalk environments                              S3 Websites  VPC Interface
                                                                             Endpoints
· S3 Websites
· VPC Interface Endpoints                  Elastic Beanstalk
· Global Accelerator accelerator
· Route 53 record in the same hosted zone
                                           Global Accelerator Route 53 Record
· You cannot set an ALIAS record for an EC2 DNS name          (same Hosted Zone)
```

### p274 — Route 53 ­ Records TTL (Time To Live)  `[content]`

```
Route 53 ­ Records TTL (Time To Live)
· High TTL ­ e.g., 24 hr                   TTL                  myaDpNp.SexRaemqupeles.tcom?    Amazon
                                                                      A 1(w2.i3t4h.5T6T.L7)8   Route 53
    · Less traffic on Route 53                Client
    · Possibly outdated records                                        HTTP Request           Web Server
                                     Will cache the result for      HTTP Response
· Low TTL ­ e.g., 60 sec.             The TTL of the record
    · More traffic on Route 53 ($$)
    · Records are outdated for less
       time
    · Easy to change records
· Except for Alias records,TTL
  is mandatory for each DNS
  record
```

### p275 — Routing Policies ­ Simple                                  Single Value  `[content]`

```
Routing Policies ­ Simple                                  Single Value
· Typically, route traffic to a single                         foo.example.com
 resource                                                         A 11.22.33.44
· Can't be associated with Health          Client                                Amazon
 Checks                                                                          Route 53
     · Can specify multiple values in the                  Multiple Value
       same record
                                                               foo.example.com
     · If multiple values are returned, a
       random one is chosen by the client      Client      A 11.22.33.44         Amazon
                                                           A 55.66.77.88         Route 53
© Stephane Maarek                              chooses     A 99.11.22.33
                                           a random value
```

### p276 — Routing Policies ­ Weighted                                                                      70%        Weight: 70  `[content]`

```
Routing Policies ­ Weighted                                                                      70%        Weight: 70
                                                                                                       20%  Weight: 20
· Control the % of the requests that go to
 each specific resource                                                                                10%
· Can be associated with Health Checks
· Use cases: load balancing between regions,
 testing new application versions...
                                                                                       Amazon
                                                                                       Route 53
                                                                                                            Weight: 10
```

### p280 — Routing Policies ­ Geoproximity  `[content]`

```
   Routing Policies ­ Geoproximity
      · Route traffic to your resources based on the geographic location of users and
        resources
      · Ability to shift more traffic to resources based on the defined bias
      · To change the size of the geographic region, specify bias values:
             · To expand (1 to 99) ­ more traffic to the resource
             · To shrink (-1 to -99) ­ less traffic to the resource
      · Resources can be:
             · AWS resources (specify AWS region)
             · Non-AWS resources (specify Latitude and Longitude)
      · You must use Route 53 Traffic Flow to use this feature
```

### p283 — Route 53 ­ Traffic flow  `[content]`

```
   Route 53 ­ Traffic flow
     · Simplify the process of creating and
       maintaining records in large and
       complex configurations
     · Visual editor to manage complex
       routing decision trees
     · Configurations can be saved as
       Traffic Flow Policy
           · Can be applied to different Route 53
             Hosted Zones (different domain
             names)
           · Supports versioning
```

### p284 — Routing Policies ­ Multi-Value  `[content]`

```
   Routing Policies ­ Multi-Value
      · Use when routing traffic to multiple resources
      · Route 53 return multiple values/resources
      · Can be associated with Health Checks (return only values for healthy resources)
      · Up to 8 healthy records are returned for each Multi-Value query
      · Multi-Value is not a substitute for having an ELB
```

### p285 — Routing Policies ­ IP-based Routing  `[content]`

```
Routing Policies ­ IP-based Routing
· Routing is based on clients' IP addresses        User B                               User A
· You provide a list of CIDRs for your clients  (200.5.4.100)                        (203.0.113.56)
 and the corresponding endpoints/locations
 (user-IP-to-endpoint mappings)                                                      Route 53
· Use cases: Optimize performance, reduce                       CIDR Collection
 network costs...
                                                                Locations     CIDR blocks
· Example: route end users from a particular                    location-1  203.0.113.0/24
 ISP to a specific endpoint                                     location-2  200.5.4.0/24
                                                                Records
                                                Record Name                 Value     IP-based
                                                example.com                 1.2.3.4  location-1
                                                example.com                 5.6.7.8  location-2
                                                EC2 Instance                         EC2 Instance
                                                     (5.6.7.8)                            (1.2.3.4)
```

### p286 — Route 53 ­ Hosted Zones  `[content]`

```
   Route 53 ­ Hosted Zones
     · A container for records that define how to route traffic to a domain and
       its subdomains
     · Public Hosted Zones ­ contains records that specify how to route traffic
       on the Internet (public domain names)
       application1.mypublicdomain.com
     · Private Hosted Zones ­ contain records that specify how you route
       traffic within one or more VPCs (private domain names)
       application1.company.internal
```

### p287 — Route 53 ­ Public vs. Private Hosted Zones  `[content]`

```
Route 53 ­ Public vs. Private Hosted Zones
                   Public Hosted Zone                            Private Hosted Zone
Client             example.com?                       VPC
                    54.22.33.44                                           Private Hosted Zone
                                 Public Hosted Zone   api.e1x0.a0.m0p.l1e.0internal?
                                                                                     db.example.internal?
                   VPC                                                                                     DB Instance
                                                                                             10.0.0.35
                                                                                                           (db.example.internal)
                                                                                                           (Private IP)
S3 Bucket Amazon EC2 Instance           Application   EC2 Instance  EC2 Instance
              CloudFront (Public IP)   Load Balancer
                                                      (webapp.example.internal) (api.example.internal)
                                                      (Private IP)  (Private IP)
```

### p288 — Route 53 ­ Good to Know  `[content]`

```
   Route 53 ­ Good to Know
      · For internal private DNS (Private Hosted Zone), you must enable the VPC
        settings enableDnsHostnames and enableDnsSupport
      · DNS Security Extensions (DNSSEC)
            · A protocol for securing DNS traffic, verifies DNS data integrity and origin
            · Protects against Man in the Middle (MITM) attacks
            · Route 53 supports both DNSSEC for Domain Registeration and DNSSEC Signing
            · Works only with Public Hosted Zones
      · Route 53 with 3rd Registrar
            · You can buy the domain out of AWS and use Route 53 as the DNS provider
            · Update the NS records on the 3rd party Registrar
```

### p294 — Route 53 ­ Hybrid DNS                                        Public Name Server  `[content]`

```
   Route 53 ­ Hybrid DNS                                        Public Name Server
      · By default, Route 53 Resolver                 Region
        automatically answers DNS queries for:
                                                                VPC
            · Local domain names for EC2 instances
            · Records in Private Hosted Zones                      Private Hosted Zone
            · Records in public Name Servers
                                                      Route 53               EC2 Instance
      · Hybrid DNS ­ resolving DNS queries            Resolver
        between VPC (Route 53 Resolver) and                     (ec2-192-0-2-44.compute-1.amazonaws.com)
        your networks (other DNS Resolvers)
      · Networks can be:
            · VPC itself / Peered VPC
            · On-premises Network (connected through
              Direct Connect or AWS VPN)
```

### p295 — Route 53 ­ Resolver Endpoints  `[content]`

```
   Route 53 ­ Resolver Endpoints
      · Inbound Endpoint
            · DNS Resolvers on your network can forward DNS queries to Route 53 Resolver
            · Allows your DNS Resolvers to resolve domain names for AWS resources (e.g., EC2
              instances) and records in Route 53 Private Hosted Zones
      · Outbound Endpoint
            · Route 53 Resolver conditionally forwards DNS queries to your DNS Resolvers
            · Use Resolver Rules to forward DNS queries to your DNS Resolvers
      · Associated with one or more VPCs in the same AWS Region
      · Create in two AZs for high availability
      · Each Endpoint supports 10,000 queries per second per IP address
```

### p296 — Route 53 ­ Resolver Inbound Endpoints  `[content]`

```
Route 53 ­ Resolver Inbound Endpoints
us-east-1                              Private Hosted Zone                                              On-Premises Data Center
                    VPC
                                              (aws.private)                                             Domain Name  Forward To
                                                                                                        aws.private
                                                                                                                     10.0.0.10
                    Private Subnet 1                                                                                 10.0.1.10
            lookup  EC2 Instance            ENI                               apDp.NaSwQs.uperrivyate?  DNS Resolvers
                                                                          VPN or DX connection
Route 53            (app.aws.private)  (IP: 10.0.0.10)                                                  (onpremise.private)
Resolver            Private Subnet 2
                                                             Resolver                                                     DNS Query
(IP: x.x.x.2)                                           Inbound Endpoint                                              app.aws.private?
                                            ENI
                                       (IP: 10.0.1.10)
                                                                                                                Server
                                                                                                        (web.onpremise.private)
```

### p297 — Route 53 ­ Resolver Outbound Endpoints  `[content]`

```
Route 53 ­ Resolver Outbound Endpoints
us-east-1                                  Private Hosted Zone                                                     On-Premises Data Center
                    VPC
                                                  (aws.private)                                                          IP: 172.16.0.10
                                           Forwarding Rules                                                           DNS Resolvers
                         Private Subnet 1  Domain Name Target IP                                                        (onprem.private)
webD.oNnSprQeume.rpyrivaEteC?2 Instance                   onprem.private  172.16.0.1w0eb.DoNnpS rQemue.rpyrivate?          Server
                   (app.aws.private)            ENI                                                                  (web.onprem.private)
                                           (IP: 10.0.0.20)
                         Private Subnet 2                              Resolver
                                                               Outbound Endpoint
Route 53                                                                          VPN or DX connection
Resolver                                        ENI                                           or
(IP: x.x.x.2)                              (IP: 10.0.1.20)                             NAT Gateway
```

### p298 — Route 53 ­ Resolver Rules                                                                               Resolver  `[content]`

```
Route 53 ­ Resolver Rules                                                                               Resolver
                                                                                                 Outbound Endpoint
· Control which DNS queries are forwarded to DNS Resolvers on
  your network                                                                                   Forwarding Rules
· Conditional Forwarding Rules (Forwarding Rules)                                                Domain Name   Target IP
      · Forward DNS queries for a specified domain and all its subdomains to          example.com             172.16.0.10
         target IP addresses
                                                                                      acme.example.com 172.16.0.10
· System Rules
                                                                                      overrides  System Rules
      · Selectively overriding the behavior defined in Forwarding Rules (e.g., don't
         forward DNS queries for a subdomain acme.example.com)                                   Domain Name
· Auto-defined System Rules                                                           acme.example.com
      · Defines how DNS queries for selected domains are resolved (e.g., AWS               Auto-defined System Rules
         internal domain names, Privated Hosted Zones)
                                                                                             Domain Name
· If multiple rules matched, Route 53 Resolver chooses the most                       compute.amazonaws.com
  specific match                                                                      ec2.internal
· Resolver Rules can be shared across accounts using AWS RAM
      · Manage them centrally in one account
      · Send DNS queries from multiple VPC to the target IP defined in the rule
```

### p299 — AWS Global Accelerator  `[content]`

```
AWS Global Accelerator
· Leverage the AWS internal             America    Edge location Europe
 network to route to your               Australia
 application                                       Private AWS           Public ALB
                                                                India
· 2 Anycast IP are created for your
 application
· The Anycast IP send traffic directly
 to Edge Locations
· The Edge locations send the traffic
 to your application
```

### p300 — AWS Global Accelerator  `[content]`

```
   AWS Global Accelerator
      · Works with Elastic IP, EC2 instances, ALB, NLB, public or private
      · Supports Client IP Address Preservation except EIPs endpoints
      · Consistent Performance
             · Intelligent routing to lowest latency and fast regional failover
             · No issue with client cache (because the IP doesn't change)
             · Internal AWS network
      · Health Checks
             · Global Accelerator performs a health check of your applications
             · Helps make your application global (failover less than 1 minute for unhealthy)
             · Great for disaster recovery (thanks to the health checks)
      · Security
             · only 2 external IP need to be whitelisted
             · DDoS protection thanks to AWS Shield
```

### p301 — AWS Global Accelerator vs CloudFront  `[content]`

```
   AWS Global Accelerator vs CloudFront
       · They both use the AWS global network and its edge locations around the world
       · Both services integrate with AWS Shield for DDoS protection.
       · CloudFront
              · Improves performance for both cacheable content (such as images and videos)
              · Dynamic content (such as API acceleration and dynamic site delivery)
              · Content is served at the edge
       · Global Accelerator
              · Improves performance for a wide range of applications over TCP or UDP
              · Proxying packets at the edge to applications running in one or more AWS Regions.
              · Good fit for non-HTTP use cases, such as gaming (UDP), IoT (MQTT), or Voice over IP
              · Good for HTTP use cases that require static IP addresses
              · Good for HTTP use cases that required deterministic, fast regional failover
```

### p315 — S3 on AWS Outposts  `[content]`

```
S3 on AWS Outposts
· Use S3 APIs to store and retrieve data locally on AWS Outposts
· Keeping data close to on-premises applications
· Reduce data transfers to AWS Regions
· S3 Storage Class named S3 Outposts
· Default encryption using SSE-S3                                                               VPC
                                                                                                     EC2 Instance
                   S3 on Outposts                          S3 Access Point
                                                     sync                                 sync  Amazon S3
                   S3 on Outposts                          DataSync
```

### p316 — AWS WaveLength                                                    Region  `[content]`

```
   AWS WaveLength                                                    Region
       · WaveLength Zones are infrastructure deployments             Availability Zone 1 Availability Zone 2
         embedded within the telecommunications providers'
         datacenters at the edge of the 5G networks                                WaveLength Zone
       · Brings AWS services to the edge of the 5G networks                           Carrier
       · Example: EC2, EBS,VPC...                                                    Gateway
       · Ultra-low latency applications through 5G networks
       · Traffic doesn't leave the Communication Service                                  Telecom carrier
                                                                                            5G network
         Provider's (CSP) network
       · High-bandwidth and secure connection to the parent
         AWS Region
       · No additional charges or service agreements
       · Use cases: Smart Cities, ML-assisted diagnostics,
         Connected Vehicles, Interactive Live Video Streams, AR/VR,
         Real-time Gaming, ...
```

### p317 — AWS Local Zones                                      Region us-east-1           Availability Zone 2  `[content]`

```
   AWS Local Zones                                      Region us-east-1           Availability Zone 2
                                                                                      Private Subnet
     · Places AWS compute, storage, database,                 Availability Zone 1
       and other selected AWS services closer
       to end users to run latency-sensitive              VPC
       applications
                                                                 Private Subnet
     · Extend your VPC to more locations ­
       "Extension of an AWS Region"                     Local Zone (Boston)
                                                            Private Subnet
     · Compatible with EC2, RDS, ECS, EBS,
       ElastiCache, Direct Connect ...
     · Example:
           · AWS Region: N.Virginia (us-east-1)
           · AWS Local Zones: Boston, Chicago, Dallas,
             Houston, Miami, ...
```

### p376 — Amazon CloudFront                                                                                           S3 Bucket  `[content]`

```
   Amazon CloudFront                                                                                           S3 Bucket
   · Content Delivery Network (CDN)           Source: https://aws.amazon.com/cloudfront/features/
   · Improves read performance, content is
      cached at the edge
   · 225+ Point of Presence globally (215+
      Edge Locations & 13 Regional Edge
      Caches)
   · Protect against Network and Application
      layer attacks (e.g., DDoS attacks)
   · Integration with AWS Shield, AWS WAF,
      and Route 53
   · Can expose external HTTPS and can talk
      to internal HTTPS backends
   · Supports WebSocket protocol
```

### p377 — CloudFront ­ Origins  `[content]`

```
   CloudFront ­ Origins
      · S3 Bucket
             · For distributing files
             · For uploading files to S3 (using CloudFront as an ingres)
             · Enhanced security with CloudFront Origin Access Control (OAC)
      · MediaStore Container & MediaPackage Endpoint
             · To deliver Video On Demand (VOD) or live streaming video using AWS Media Services
      · VPC Origin
             · For applications hosted in VPC private subnets
             · Application Load Balancer / Network Load Balancer / EC2 Instances
      · Custom Origin (HTTP)
             · API Gateway (for more control... otherwise use API Gateway Edge)
             · S3 Bucket configured as a website (enable Static Website hosting)
             · Any HTTP backend you want
```

### p380 — CloudFront ­ ALB or EC2 as an origin  `[content]`

```
CloudFront ­ ALB or EC2 as an origin
Using VPC Origins
· Allows you to deliver content from your applications hosted in your
 VPC private subnets (no need to expose them on the Internet)
· Deliver traffic to private:
· Application Load Balancer
· Network Load Balancer
· EC2 Instances                          VPC
                                                 Private Subnet
                   Users  CloudFront      VPC    Application Load Balancer
                                         Origin  Network Load Balancer
                                                 EC2 Instance
                          Edge Location
```

### p381 — CloudFront ­ EC2 or ALB as an origin  `[content]`

```
CloudFront ­ EC2 or ALB as an origin
                                                                     Security group
                                  Allow Public IP of Edge Locations
                   Edge Location                                     EC2 Instance
                                                                     Must be Public
                   Allow Public IP of  Security group             Allow Security Group  Security group
                   Edge Locations                                 of Load Balancer
Edge Location                          Application Load Balancer                        EC2 Instances
Public IPs                             Must be Public                                   Can be Private
                                                                     http://d7uri8nf7uskq.cloudfront.net/tools/list-cloudfront-ips
```

### p382 — CloudFront ­ Restrict Access to Application  `[content]`

```
CloudFront ­ Restrict Access to Application
Load Balancers and Custom Origins
· Prevent direct access to your ALB or Custom Origins (only access through CloudFront)
· First, configure CloudFront to add a Custom HTTP Header to requests it sends to the ALB
· Second, configure the ALB to only forward requests that contain that Custom HTTP
  Header
· Keep the custom header name and value secret!
GET /index.html HTTP/1.1                 GET /index.html HTTP/1.1                   Origins
Host: mywebsite.com                      Host: mywebsite.com
...                                      X-Custom-Header: djdfhsb12121                       X-Custom-Header: djdfhsb12121
                                         ...
                                                                                                       forward
    Users                 Edge Location  GEHTo/sitn: dmeyxw.hetmbslitHeT.cToPm/1.1   Application                 EC2 Instances
                                            ...                                     Load Balancer
© Stephane Maarek                                                                                      You can also restrict access to
                                                                                        -- OR --   CloudFront Public IP addresses ONLY
                                                                                                   https://d7uri8nf7uskq.cloudfront.net/
                                                                                    Custom Origin
                                                                                                           tools/list-cloudfront-ips
```

### p383 — CloudFront ­ Origin Groups  `[content]`

```
        CloudFront ­ Origin Groups
        · To increase high-availability and do failover
        · Origin Group: one primary and one secondary origin
        · If the primary origin fails, the second one is used
        · Origins can be cross AWS Regions
         Amazon                   Origin Group                                Amazon                   Origin Group
        CloudFront                                                           CloudFront
                    Send request                                                         Send request
                    Responds with error status code                                      Responds with error status code
                                  Origin A (us-east-1)                                                      Origin A                 Replication
                                   (Primary Origin)                                                    (Primary Origin)
Client                                                               Client
                      Try same request                                                     Try same request
                    Responds with OK status code                                         Responds with OK status code
                                               Origin B (eu-west-1)                                                        Origin B
                   Cross-Region High Availability                            S3 + CloudFront ­ Region-level High Availability
```

### p384 — CloudFront Geo Restriction  `[content]`

```
   CloudFront Geo Restriction
     · You can restrict who can access your distribution
           · Allow list: Allow your users to access your content only if they're in one of the
             countries on a list of approved countries.
           · Block list: Prevent your users from accessing your content if they're in one of the
             countries on a blacklist of banned countries.
     · The "country" is determined using a 3rd party Geo-IP database
     · Use case: Copyright Laws to control access to content
     · Note: the geo header CloudFront-Viewer-Country is in Lambda@Edge
```

### p385 — CloudFront ­ Pricing  `[content]`

```
CloudFront ­ Pricing
· CloudFront Edge locations are all around the world
· The cost of data out per edge location varies
                   lower                              higher
```

### p386 — CloudFront ­ Price Classes  `[content]`

```
   CloudFront ­ Price Classes
     · You can reduce the number of edge locations for cost reduction
     · Three price classes:
           1. Price Class All: all regions ­ best performance
           2. Price Class 200: most regions, but excludes the most expensive regions
           3. Price Class 100: only the least expensive regions
```

### p387 — CloudFront - Price Class  `[content]`

```
   CloudFront - Price Class
   Prices Class 100
   Prices Class 200
   Prices Class All
```

### p388 — CloudFront Signed URL Diagram  `[diagram]`

```
CloudFront Signed URL Diagram
· Signed URL with expiration                                 4. Signed URL                  Edge Location
 to control access to content                                                               Edge Location
 in CloudFront                                       Client                          Amazon CloudFront
· The Signed URL are            1. Authentication +          3. Signed URL
 generated by an API call into     Authorization
 CloudFront as a trusted
 signer                                                                              OAC
                                                             2. Generate Signed URL
                                                                    (AWS SDK)
                                Application Server                                   Amazon S3
```

### p389 — CloudFront Signed URL vs  `[content]`

```
CloudFront Signed URL vs
S3 Pre-Signed URL
· CloudFront Signed URL:                              · S3 Pre-Signed URL:
    · Allow access to a path, no matter                   · Issue a request as the person who
      the origin                                            pre-signed the URL
    · Account wide key-pair, only the root                · Uses the IAM key of the signing
      can manage it                                         IAM principal
    · Can filter by IP, path, date, expiration            · Limited lifetime
    · Can leverage caching features
                   Signed URL                 Origin              Pre-Signed URL
Client                                                Client
                               Edge location
```

### p390 — CloudFront ­ Custom Error Pages  `[content]`

```
CloudFront ­ Custom Error Pages
· Return an object to the viewer (e.g., .html) when your origin returns an
 HTTP 4xx or 5xx status code to CloudFront
· Use Error Caching Minimum TTL to specify how long CloudFront caches
 the custom error pages
                   request                                   forward
                     403-forbidden.html                 4xx or 5xx error response
Client                                   store in cache                                      Origin
                                                                      Cache
                                         Edge Location       (cache origin error responses)
                                         403-forbidden.html                 S3 Bucket
                                                                      (custom error pages)
```

### p391 — CloudFront ­ Customization At The Edge  `[content]`

```
   CloudFront ­ Customization At The Edge
      · Many modern applications execute some form of the logic at the edge
      · Edge Function:
            · A code that you write and attach to CloudFront distributions
            · Runs close to your users to minimize latency
            · Doesn't have any cache, only to change requests/responses
            · CloudFront provides two types: CloudFront Functions & Lambda@Edge
      · Use cases:
            · Manipulate HTTP requests and responses
            · Implement request filtering before reaching your application
            · User authentication and authorization
            · Generate HTTP responses at the edge
            · A/B Testing
            · Bot mitigation at the edge
      · You don't have to manage any servers, deployed globally
```

### p392 — CloudFront Functions & Lambda@Edge  `[content]`

```
CloudFront Functions & Lambda@Edge
Client A           Edge Location         Regional Edge Cache
Client B
Client C           CloudFront Functions    Lambda@Edge Functions
                   Edge Location                                  Origin
                   CloudFront Functions
                   Edge Location
                   CloudFront Functions
```

### p393 — CloudFront ­ CloudFront Functions                                                      Client  `[content]`

```
   CloudFront ­ CloudFront Functions                                                      Client
      · Lightweight functions written in JavaScript                              Viewer    Viewer
      · For high-scale, latency-sensitive CDN customizations                     Request  Response
      · Sub-ms startup times, millions of requests/second
      · RuN at Edge Locations                                                    CloudFront
      · Process-based isolation
      · Used to change Viewer requests and responses:                             Origin            Origin
                                                                                 Request          Response
            · Viewer Request: after CloudFront receives a request from a viewer
            · Viewer Response: before CloudFront forwards the response to the             Origin
              viewer
      · Native feature of CloudFront (manage code entirely within
        CloudFront)
```

### p394 — CloudFront ­ Lambda@Edge                                                                       Client  `[content]`

```
   CloudFront ­ Lambda@Edge                                                                       Client
      · Lambda functions written in NodeJS or Python                                     Viewer    Viewer
      · Scales to 1000s of requests/second                                               Request  Response
      · Runs at the nearest Regional Edge Cache
      · VM-based isolation                                                               CloudFront
      · Used to change CloudFront requests and responses:
                                                                                          Origin    Origin
             · Viewer Request ­ after CloudFront receives a request from a viewer        Request  Response
             · Origin Request ­ before CloudFront forwards the request to the origin
             · Origin Response ­ after CloudFront receives the response from the origin           Origin
             · Viewer Response ­ before CloudFront forwards the response to the
                viewer
      · Author your functions in one AWS Region (us-east-1), then
        CloudFront replicates to its locations
```

### p395 — CloudFront Functions with Lambda@Edge  `[content]`

```
CloudFront Functions with Lambda@Edge
                   CloudFront Functions and Lambda@Edge can be used together
                   Edge Location                        Regional Edge Cache
                   CloudFront                                          Lambda@Edge
                   Functions                                              Functions
                   Viewer Request                                      Origin Request
 Client            Viewer Response                                     Origin Response
© Stephane Maarek                        Edge Location  Regional Edge                   Origin
                                              Cache         Cache
                   NOTE: You can't combine CloudFront Functions and Lambda@Edge
                   in viewer events (viewer request & viewer response)
```

### p397 — CloudFront Functions vs. Lambda@Edge  `[content]`

```
CloudFront Functions vs. Lambda@Edge
Runtime Support                             CloudFront Functions                             Lambda@Edge
Execution Location
CloudFront Triggers                 JavaScript                                 Node.js, Python
                                    Edge Locations                             Regional Edge Caches
Isolation                           - Viewer Request/Response                  - Viewer Request/Response
Max. Execution Time                                                            - Origin Request/Response
                                    Process-based                              VM-based
Max. Memory                         < 1 ms
                                                                               - 5 seconds (viewers triggers)
Total Package Size                  2 MB                                       - 30 seconds (origin triggers)
                                                                               - 128 MB (viewer triggers)
Network Access, File System Access  10 KB                                      - 10 GB (origin triggers)
Access to the Request Body                                                     - 1 MB (viewer triggers)
Pricing                             No                                         - 50 MB (origin t
                                    No                                         Yes
                                    Free tier available, 1/6th price of @Edge  Yes
                                                                               No free tier, charged per request & duration
```

### p398 — CloudFront Functions vs. Lambda@Edge ­  `[content]`

```
CloudFront Functions vs. Lambda@Edge ­
Use Cases
     CloudFront Functions                                     Lambda@Edge
· Cache key normalization                          · Longer execution time (several ms)
     · Transform request attributes (headers,      · Adjustable CPU or memory
        cookies, query strings, URL) to create an
        optimal Cache Key                          · Your code depends on a 3rd
                                                     libraries (e.g., AWS SDK to access
· Header manipulation                                other AWS services)
     · Insert/modify/delete HTTP headers in the    · Network access to use external
        request or response                          services for processing
· URL rewrites or redirects                        · File system access or access to the
                                                     body of HTTP requests
· Request authentication & authorization
     · Create and validate user-generated
        tokens (e.g., JWT) to allow/deny requests
```

### p399 — CloudFront Functions vs. Lambda@Edge ­  `[content]`

```
CloudFront Functions vs. Lambda@Edge ­
Authentication and Authorization
        CloudFront Functions                                              Lambda@Edge
                    Amazon                                                          Amazon
                   CloudFront                                                      CloudFront
        request                   forward                                 request                       forward
Client                                     Origin                 Client                                         Origin
                   Edge Location                                                    Regional
                                                                                   Edge Cache
                   intercept                                                       intercept                              Cognito
                                                                                                                    Or 3rd Party OICD
                                        check authentication                                  check authenticaiton
                                          And authorization                                    and authorization
                                     (e.g., validate JWT tokens)
                   CloudFront Function
                                                                          Lambda@Edge Function
```

### p400 — CloudFront Functions: Loading Content based  `[content]`

```
CloudFront Functions: Loading Content based
on User-Agent
                   GET /images/cat-1920-1080.jpg             Amazon        GET /images/cat-1920-1080.jpg
                   Host: pics.mywebsite.com                 CloudFront     Host: pics.mywebsite.com
                   User-Agent: Mac OS Chrome/96.0.4664.110                 User-Agent: Mac OS Chrome/96.0.4664.110
                   ...                                                     ...
                   GET /images/cat-1920-1080.jpg                                 GET /images/cat-640-320.jpg         S3 Bucket
                   Host: pics.mywebsite.com                                      Host: pics.mywebsite.com
                   User-Agent: iPhone OS Safari/604.1                            User-Agent: iPhone OS Safari/604.1   (Origin)
                   ...                                                           ...
                                                            Edge Location
                   Inspect User-Agent HTTP Header Redirect based on Device Type
                                                            CloudFront Function
```

### p658 — VPC Basics  `[content]`

```
   VPC Basics
     · CIDR: Block of IP address
           · Example: 192.168.0.0/26: 192.168.0.0 ­ 192.168.0.63 (64 IP)
           · Used for security groups, route tables, VPC, subnets, etc...
     · Private IP
           · 10.0.0.0 ­ 10.255.255.255 (10.0.0.0/8) <= in big networks
           · 172.16.0.0 ­ 172.31.255.255 (172.31.0.0/12)
           · 192.168.0.0 ­ 192.168.255.255 (192.168.0.0/16) <= example: home networks
     · Public IP
           · All the rest
```

### p659 — VPC Basics  `[content]`

```
   VPC Basics
      · VPC
            · A VPC must have a defined list of CIDR blocks, that cannot be changed
            · Each CIDR within VPC: min size is /28, max size is /16 (65536 IP addresses)
            · VPC is private, so only Private IP CIDR ranges are allowed
      · Subnets
            · Within a VPC, defined as a CIDR that is a subset of the VPC CIDR
            · All instances within subnets get a private IP
            · First 4 IP and last one in every subnet is reserved by AWS
      · Route Tables
            · Used to control where the network traffic is directed to
            · Can be associated with specific subnets
            · The "most specific" routing rule is always followed (192.168.0.1/24 beats 0.0.0.0/0)
```

### p660 — VPC Basics  `[content]`

```
   VPC Basics
     · Internet Gateway (IGW)
           · Helps our VPC connect to the internet, HA, scales horizontally
           · Acts as a NAT for instances that have a public IPv4 or public IPv6
     · Public Subnets
           · Has a route table that sends 0.0.0.0/0 to an IGW
           · Instances must have a public IPv4 to talk to the internet
     · Private Subnets
           · Access internet with a NAT Instance or NAT Gateway setup in a public subnet
           · Must edit routes so that 0.0.0.0/0 routes traffic to the NAT
```

### p661 — VPC Basics - NAT Instance                                                                                                                                                 Private subnet  `[content]`

```
   VPC Basics - NAT Instance                                                                                                                                                 Private subnet
                                                                                                                                                          VPC
                                                                                                                                                               Private EC2
     · EC2 instance you deploy in a public subnet                                                                                                              192.168.0.34
     · Edit the route in your private subnet to
                                                                                                                                                                              Public subnet
       route 0.0.0.0/0 to your NAT instance
     · Not resilient to failure, limited bandwidth                                                                                                             NAT Instance
                                                                                                                                                                  Elastic IP
       based on instance type, cheap                                                                                                                              54.25.43.122
     · Must manage failover yourself
     · Must disable Source/Destination Check                                                                                                                   Public internet
       (EC2 setting)                                                                                                                                           3rd party service
                                                                                                                                                               Must whitelist
© Stephane Maarek                                                                                                                                              The Elastic IP
```

### p662 — VPC Basics ­ NAT Gateway  `[content]`

```
VPC Basics ­ NAT Gateway
                                                                                                                                                  Internet
· Managed NAT solution,          Region                            www
bandwidth scales                                                      Internet
                                                                      Gateway
automatically                    VPC
· Resilient to failure within a          Public Subnet             Router  Public Subnet
 single AZ
· Must deploy multiple NAT                             Elastic IP                        Elastic IP
 Gateways in multiple AZ
 for HA                                     NAT Gateway                       NAT Gateway
                                         Private Subnet                    Private Subnet
· Has an Elastic IP, external
 services see the IP of the                 EC2 Instance                      EC2 Instance
 NAT Gateway as the
 source                                        AZ - A                            AZ - B
```

### p663 — VPC Basics  `[content]`

```
   VPC Basics
     · Network ACL (NACL)
           · Stateless firewall defined at the subnet level, applies to all instances within
           · Support for allow and deny rules
           · Stateless = return traffic must be explicitly allowed by rules
           · Helpful to quickly and cheaply block specific IP addresses
     · Security Groups
           · Applied at the instance level, only support for allow rules, no deny rules
           · Stateful = return traffic is automatically allowed, regardless of rules
           · Can reference other security groups in the same region (peered VPC, cross-account)
```

### p664 — VPC Basics  `[content]`

```
   VPC Basics
     · VPC Flows Logs
           · Log internet traffic going through your VPC
           · Can be defined at the VPC level, Subnet level, or ENI-level
           · Helpful to capture "denied internet traffic"
           · Can be sent to CloudWatch Logs and Amazon S3
     · Bastion Hosts
           · SSH into private EC2 instances through a public EC2 instance (bastion host)
           · You must manage these instances yourself (failover, recovery)
           · SSM Session Manager is a more secure way to remote control without SSH
```

### p665 — VPC Basics  `[content]`

```
   VPC Basics
     · IPv6 in short
           · All IPv6 addresses are public, total 3.4×1038 addresses (vs 4.3 billion IPv4)
           · Example CIDR: 2600:1f18:80c:a900::/56
           · Addresses are "random" and can't be scanned online (because too many)
     · VPC support for IPv6
           · Create an IPv6 CIDR for VPC & use an IGW (supports IPv6)
           · Public subnet:
                  · Create an instance with IPv6 support
                  · Create a route table entry to ::/0 (IPv6 "all") to the IGW
           · Private subnet (instances cannot be reached by IPv6 but can reach IPv6):
                  · Create an Egress-Only Internet Gateway in the VPC
                  · Add a route table entry for the private subnet from ::/0 to the Egress-Only IGW
```

### p666 — VPC Peering                                   VPC A          VPC peering      VPC B  `[content]`

```
VPC Peering                                   VPC A          VPC peering      VPC B
                                                               Aß àB
· Connect two VPC, privately using AWS'         VPC peering               VPC peering
  network                                          Aß àC      VPC C         Bß àC
· Make them behave as if they were in the
  same network
· Must not have overlapping CIDR
· VPC Peering connection is not transitive
  (must be established for each VPC that
  need to communicate with one another)
· You can do VPC peering with another
  AWS account
· You must update route tables in each VPC's
  subnets to ensure instances can
  communicate
```

### p667 — VPC Peering ­ Good to know  `[content]`

```
   VPC Peering ­ Good to know
     · VPC peering can work inter-region, cross-account
     · You can reference a security group of a peered VPC (works cross account)
```

### p668 — VPC Peering ­ Longest Prefix Match  `[content]`

```
   VPC Peering ­ Longest Prefix Match
     · VPC uses the longest prefix match to select the most specific route
     · Here the longest prefix for 10.0.0.77 is 10.0.0.77/32 (route table VPC A)
     · (other way of saying it is "most specific route")
                                                                                                        https://docs.aws.amazon.com/vpc/latest/peering/peering-configurations-partial-access.html#one-to-two-vpcs-lpm
```

### p669 — VPC Peering ­ Invalid Configurations  `[content]`

```
VPC Peering ­ Invalid Configurations
Overlapping CIDR for IPv4  No Transitive VPC Peering
                                       No Edge to Edge Routing
                           VPN, Direct Connect, IGW, NAT, Gateway VPC Endpoint (S3 & DynamoDB)
                                                              https://docs.aws.amazon.com/vpc/latest/peering/invalid-peering-configurations.html
```

### p670 — VPC Peering ­ Invalid Configuration  `[content]`

```
VPC Peering ­ Invalid Configuration
No edge to edge routing
· This is an invalid configuration
· VPC Peering does not support edge to edge routing for NAT devices
VPC                Central VPC                                     VPC
  Private subnet      Public subnet                                    Private subnet
            X                           NAT Gateway  X
                   Internet Gateway
```

### p671 — Network topologies can become complicated  `[content]`

```
   Network topologies can become complicated
```

### p672 — Transit Gateway  `[content]`

```
   Transit Gateway
        · For having transitive peering between thousands of VPC and
          on-premises, hub-and-spoke (star) connection
        · Regional resource, can work cross-region
        · Share cross-account using Resource Access Manager (RAM)
        · You can peer Transit Gateways across regions
        · Route Tables: limit which VPC can talk with other VPC
        · Works with Direct Connect Gateway,VPN connections
        · Supports IP Multicast (not supported by any other AWS
          service)
        · Instances in a VPC can access a NAT Gateway, NLB,
          PrivateLink, and EFS in others VPCs attached to the AWS
          Transit Gateway.
```

### p673 — Transit Gateway ­ Central NAT Gateway  `[content]`

```
Transit Gateway ­ Central NAT Gateway
                   · The NAT Gateway is
                     shared in the Egress-
                     VPC
                   · The private App VPC
                     can access internet
                     through the TGW
                   · In this example: the
                     App VPCs cannot
                     communicate with
                     each other based on
                     the TGW route table
                   https://aws.amazon.com/blogs/networking-and-content-delivery/creating-a-single-internet-
                   exit-point-from-multiple-vpcs-using-aws-transit-gateway/
```

### p674 — Transit Gateway ­ Sharing through RAM  `[content]`

```
Transit Gateway ­ Sharing through RAM
· You can use AWS RAM to share a Transit Gateway for VPC attachments
 across accounts or across AWS Organization
                     AWS Account - A         1. share   AWS Account - B
                                             2. accept
                    Transit                  3. use              Transit
                   Gateway                                      Gateway
                   VPC-A              VPC-B
```

### p675 — Transit Gateway ­ Use Different Route Tables  `[content]`

```
Transit Gateway ­ Use Different Route Tables
to Prevent VPC from Communicating
     Prod Account                       Pre-Prod Account       Staging Account        Dev Account
    VPC-A                              VPC-B                  VPC-C                  VPC-D
(10.1.0.0/16)                      (10.2.0.0/16)          (10.3.0.0/16)          (10.4.0.0/16)
TGW Attachment-A                   TGW Attachment-B       TGW Attachment-C       TGW Attachment-D
Network Service Account
                                             Prod Route Table              Staging Route Table
                                             CIDR         Next Hop         CIDR  Next Hop
                                             10.1.0.0/16 TGW Attachment-A  10.3.0.0/16 TGW Attachment-C
                        VPC-E       Transit  10.2.0.0/16 TGW Attachment-B  10.4.0.0/16 TGW Attachment-D
                    (10.5.0.0/16)  Gateway
```

### p677 — Transit Gateway ­ Inter & Intra Region Peering  `[content]`

```
Transit Gateway ­ Inter & Intra Region Peering
Region A                                    Region B  Inter-Region             Region C
                                                      Peering Mesh
                   Hub TGW                            Hub TGW                            Hub TGW
Your               Intra-Region             Your      Intra-Region             Your      Intra-Region
TGW                Peering Mesh             TGW       Peering Mesh             TGW       Peering Mesh
                                  Your/3rd                           Your/3rd                           Your/3rd
                                 Party TGW                          Party TGW                          Party TGW
· Billed hourly for each peering attachment, no data processing charges
· If data goes cross-region through the attachment, standard charges
· Specify the Transit Gateway ID
```

### p678 — VPC Endpoints                                                    VPC  `[content]`

```
   VPC Endpoints                                                    VPC
                                                                         Private subnet
      · Endpoints allow you to connect to AWS
        Services using a private network instead of the                          VPC Endpoint
        public www network                                                       Interface (ENI)
      · They scale horizontally and are redundant             VPC Endpoint
      · No more IGW, NAT, etc... to access AWS                Gateway
        Services                                         S3 DynamoDB CloudWatch
      · VPC Endpoint Gateway (S3 & DynamoDB)
      · VPC Endpoint Interface (all services)
      · In case of issues:
            · Check DNS Setting Resolution in your VPC
            · Check Route Tables
      · Supports cross-region endpoints
```

### p679 — VPC Endpoint Gateway  `[content]`

```
VPC Endpoint Gateway
· Only works for S3 and DynamoDB, must create one gateway per VPC
· Must update route tables entries
· Gateway is defined at the VPC level
EC2
                                               VPC Endpoint        S3
                                               Gateway
· DNS resolution must be enabled in the VPC
· The same public hostname for S3 can be used
· Gateway endpoint cannot be extended out of a VPC (VPN, DX,TGW, peering)
```

### p680 — VPC Endpoints Interface  `[content]`

```
   VPC Endpoints Interface
      · Provision an ENI that will have a private endpoint interface hostname
      · Leverage Security Groups for security
      · Private DNS (setting when you create the endpoint)
            · The public hostname of a service will resolve to the private Endpoint Interface hostname
            · VPC Setting:"Enable DNS hostnames" and "Enable DNS Support" must be 'true'
            · Example for Athena:
                   · vpce-0b7d2995e9dfe5418-mwrths3x.athena.us-east-1.vpce.amazonaws.com
                   · vpce-0b7d2995e9dfe5418-mwrths3x-us-east-1a.athena.us-east-1.vpce.amazonaws.com
                   · vpce-0b7d2995e9dfe5418-mwrths3x-us-east-1b.athena.us-east-1.vpce.amazonaws.com
                   · athena.us-east-1.amazonaws.com (private DNS name)
      · Interface can be accessed from Direct Connect and Site-to-Site VPN
```

### p681 — VPC Endpoint Policies  `[content]`

```
   VPC Endpoint Policies
     · Endpoint Policies are JSON documents to control access to services
     · Does not override or replace IAM user policies or service-specific
       policies (such as S3 bucket policies)
                                                                        · Note: the IAM user
                                                                          can still use other SQS
                                                                          API from outside the
                                                                          VPC Endpoint
                                                                        · You could add an SQS
                                                                          queue policy to deny
                                                                          any action not done
                                                                          through the VPC
                                                                          endpoint
```

### p682 — VPC Endpoint Policy & S3 bucket policy  `[content]`

```
   VPC Endpoint Policy & S3 bucket policy
     · VPC Endpoint Policy to restrict access to bucket "my_secure_bucket"
```

### p683 — VPC Endpoint Policy & S3 bucket policy  `[content]`

```
   VPC Endpoint Policy & S3 bucket policy
        · VPC Endpoint Policy to allow access to Amazon Linux 2 repositories
```

### p684 — VPC Endpoint Policy & S3 bucket policy  `[content]`

```
   VPC Endpoint Policy & S3 bucket policy
     · S3 bucket policy may have
           · Condition: "aws:sourceVpce": "vpce-1a2b3c4d" to Deny any traffic that doesn't
             come from a specific VPC endpoint (more secure)
           · Condition: "aws:sourceVpc": "vpc-111bbb22" for a specific VPC
     · The aws:sourceVpc condition only works for VPC Endpoints, in case you
       have multiple endpoints and want to manage access to your S3 buckets
       for all your endpoints
     · The S3 bucket policies can restrict access only from a specific public IP
       address or an elastic IP address.You can't restrict based on private IP
     · Therefore aws:SourceIp condition doesn't apply for VPC endpoints
```

### p685 — Example S3 bucket policies  `[content]`

```
Example S3 bucket policies
· S3 bucket policy to restrict to one  · S3 bucket policy to restrict to an
  specific VPC Endpoint                  entire VPC (multiple VPC Endpoints)
```

### p686 — VPC Endpoint Policies for S3                                              Check IAM permissions  `[content]`

```
VPC Endpoint Policies for S3                                              Check IAM permissions
Troubleshooting
VPC
   Private subnet
            Security group
   Check SG                  Route table              VPC Endpoint                             Amazon S3
Outbound Rules        Must have route to S3              Gateway
                   Using gateway VPC Endpoint                                  Verify
                                               Check VPC Endpoint Policy  S3 bucket policy
Check VPC DNS settings
DNS resolution must be enabled
```

### p687 — AWS PrivateLink (VPC Endpoint Services)  `[content]`

```
AWS PrivateLink (VPC Endpoint Services)
· Most secure & scalable way to expose a service to 1000s of VPC (own or other accounts)
· Does not require VPC peering, internet gateway, NAT, route tables...
· Requires a network load balancer (Service VPC) and ENI (Customer VPC)
· If the NLB is in multiple AZ, and the ENI in multiple AZ, the solution is fault tolerant!
                   Service VPC  AWS Private Link                                       Customer VPC
                                               AWS
                                               private
                   Application    Network               Elastic Network   Consumer
                     service    Load Balancer            Interface (ENI)  Application
```

### p688 — PrivateLink for Amazon S3 with Direct Connect  `[content]`

```
PrivateLink for Amazon S3 with Direct Connect
Corporate                           Public VIF   AWS Cloud
Data Center                         Private VIF      VPC
                   Direct Connect
                                                 PrivateLink    Interface   Amazon S3
                                                              VPC Endpoint
```

### p689 — VPC Endpoints / PrivateLink Cross-Region  `[content]`

```
VPC Endpoints / PrivateLink Cross-Region
Connectivity
                   us-east-1                     eu-west-1
                        VPC
                   EC2 Instances  VPC Interface          Amazon S3
                                    Endpoint
                                   Amazon S3     ap-east-1
                                  VPC Interface             EC2 Instances
                                     Endpoint
                                  MyAppService
                                                 NLB        MyAppService
```

### p692 — Site to Site VPN and Internet Access  `[content]`

```
Site to Site VPN and Internet Access
· NOT OKAY (blocked by NAT Gateway restrictions)
Corporate          CGW                       VPC          Public subnet
data center
                                                     VGW  NAT Gateway IGW
                        (or direct connect)                                 google.com
                                                                            google.com
· OKAY (self managed NAT Instance ­ more control)
Corporate                                    VPC  VGW     Public subnet
data center
                   CGW
                        (or direct connect)
                                                          NAT Instance IGW
```

### p695 — VPN to multiple VPC  `[content]`

```
VPN to multiple VPC
· For VPN-based                           Corporate
 customers, AWS                           data center
 recommends creating a
 separate VPN                                   Customer Gateway
 connection for each
 customer VPC.                       VGW             VGW             VGW
                          VPC             VPC             VPC
· Direct Connect is
 recommended because
 it has a Direct Connect
 Gateway
```

### p696 — Shared Services VPC                        VPC A            VPC B         VPC C  `[content]`

```
   Shared Services VPC                        VPC A            VPC B         VPC C
      · Create a VPN connection between on-                           VPC Peering
        premises and shared service VPC
                                                     Replicated Application
      · Replicate services, applications,
        databases between on-premises and            Services  Proxies
        the Shared Services VPC or deploy
        proxies in the shared service VPC            Shared Services VPC
      · Do VPC peering between the VPC and           VGW
        the shared service VPC
                                                                      Site-to-Site VPN
      · VPCs can directly access the Shared
        Service VPC services and do not need                       CGW
        VPN connections to on-premises
                                                     Corporate data center
```

### p698 — Client VPN ­ Peered VPC  `[content]`

```
Client VPN ­ Peered VPC
· Client VPN is compatible with VPC peering
                   Clients                               VPC ­ A
                                                         (172.31.0.0/16)
                                    Client VPN Endpoint
                                                            Private Subnet
                                                            (172.31.0.0/20)
                                                                     Client VPN ENI
                                                                     (172.31.4.104)
                                                                        VPC Peering
                                                         VPC ­ B
                                                         (10.2.0.0/16)
```

### p700 — Client VPN ­ Internet Access                                                 Users  `[content]`

```
Client VPN ­ Internet Access                                                 Users
                             Users                 Internet
                   Internet                                                  AWS Client VPN
                             AWS Client VPN
VPC (10.1.0.0/16)            Public Subnet ­ AZ B  VPC (10.1.0.0/16)         Private Subnet ­ AZ B
   Public Subnet ­ AZ A              ENI             Private Subnet ­ AZ A           ENI
  ENI                                                ENI
                                                       Public Subnet ­ AZ A      Public Subnet ­ AZ B
                                                   NATGW                                 NATGW
                   Internet                                                  Internet
                   Gateway                                                   Gateway
```

### p701 — Client VPN ­ Transit Gateway  `[content]`

```
Client VPN ­ Transit Gateway
                   Internet                    VPC ­ A (10.1.0.0/16)      Transit       VPC ­ B (10.2.0.0/16)
                                                                         Gateway        VPC ­ C (10.3.0.0/16)
                               AWS Client VPN     Private Subnet ­ AZ A            VPC ­ D (10.4.0.0/16)
Users
                                                      ENI
                                                  Private Subnet ­ AZ B
                                                      ENI
                                               VPC Peering
```

### p702 — Client VPN ­ Transit Gateway                                                                                                         VPC ­ C (10.3.0.0/16)  `[content]`

```
       Client VPN ­ Transit Gateway                                                                                                         VPC ­ C (10.3.0.0/16)
                                                                                                                     VPC ­ B (10.2.0.0/16)
Users  Internet                    VPC ­ A (10.1.0.0/16)      Transit   Direct                                                              Corporate
                                                             Gateway   Connect                                                              Data Center
                   AWS Client VPN     Private Subnet ­ AZ A
                                                                                                                                             Customer
                                          ENI                                                                                                Gateway
                                      Private Subnet ­ AZ B
                                          ENI
                                                                       VPN Connection
```

### p715 — VPC Flow Logs  `[content]`

```
   VPC Flow Logs
     · Capture information about IP traffic going into your interfaces:
           · VPC Flow Logs
           · Subnet Flow Logs
           · Elastic Network Interface (ENI) Flow Logs
     · Helps to monitor & troubleshoot connectivity issues
     · Flow logs data can go to S3, CloudWatch Logs, and Kinesis Data Firehose
     · Captures network information from AWS managed interfaces too: ELB,
       RDS, ElastiCache, Redshift,WorkSpaces, NATGW,Transit Gateway...
```

### p716 — VPC Flow Logs Syntax  `[content]`

```
VPC Flow Logs Syntax
version            interface-id           dstaddr  dstport packets start        action
account-id                       srcaddr           srcport protocol bytes  end  log-status
· srcaddr & dstaddr ­ help identify problematic IP
· srcport & dstport ­ help identity problematic ports
· Action ­ success or failure of the request due to Security Group / NACL
· Can be used for analytics on usage patterns, or malicious behavior
· Query VPC flow logs using Athena on S3 or CloudWatch Logs Insights
· Flow Logs examples: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-
  records-examples.html
```

### p717 — VPC Flow Logs ­ Troubleshoot SG & NACL issues  `[content]`

```
VPC Flow Logs ­ Troubleshoot SG & NACL issues
                                     Look at the "ACTION" field
              Incoming Requests                                    Outgoing Requests
· Inbound REJECT => NACL or SG                       · Outbound REJECT => NACL or SG
· Inbound ACCEPT, Outbound REJECT =>                 · Outbound ACCEPT, Inbound REJECT =>
  NACL                                                 NACL
NACL Inbound       Subnet            Security Group  NACL Outbound                                                 Subnet          Security Group
     Rules                                                 Rules
                   SG Inbound                                                                                     SG Outbound
                       Rules                                                                                          Rules
                   NACL
                                                                                                            NACL
NACL Outbound      Outbound Allowed                   NACL Inbound                                                Inbound Allowed
Rules (Stateless)                                    Rules (Stateless)
                   (Stateful)        EC2 Instance                                                                 (Stateful)       EC2 Instance
```

### p718 — VPC Flow Logs ­ Architectures  `[content]`

```
VPC Flow Logs ­ Architectures
                                                                                     Top-10 IP addresses
VPC Flow Logs                  CloudWatch Logs                 CloudWatch
VPC Flow Logs                                                  Contributor Insights
                                                Metric Filter            Alert
                                                                                   Amazon SNS
                                                SSH, RDP...
                               CloudWatch Logs                 CW Alarm
                VPC Flow Logs  S3 Bucket                       Amazon                 Amazon
                                                               Athena                QuickSight
```

### p719 — VPC Flow Logs ­ with NAT Gateway                                                             Internet  `[content]`

```
   VPC Flow Logs ­ with NAT Gateway                                                             Internet
  · My Virtual Private Cloud (VPC) flow logs show Action = ACCEPT for                                  www
    inbound traffic coming from public IP addresses. However, my
    understanding of network address translation (NAT) gateways was                                            Internet
    that they don't accept traffic from the internet. Is my NAT gateway                                        Gateway
    accepting inbound traffic from the internet?
                                                                                          VPC
  · Inbound traffic is permitted by Security Group or NACLs
                                                                                            Public Subnet
       · Traffis isn't permitted by the NAT Gateway, it's dropped                                          Elastic IP
       · To confirm run the following query in CloudWatch Log Group
                                                                                                NAT Gateway
                            filter (dstAddr like 'xxx.xxx' and srcAddr like 'public IP')     Private Subnet
                            | stats sum(bytes) as bytesTransferred by srcAddr, dstAddr
                            | limit 10                                                          EC2 Instance
  · Make `xxx.xxx' the first two octets of your VPC CIDR                                          AZ - A
  · Replace Public IP with the IP you see in logs
  · You will see traffic on the Private IP of the NAT Gateway but
    nowhere else: traffic was unsolicited and then dropped
```

### p720 — Network Protection on AWS  `[content]`

```
   Network Protection on AWS
     · To protect network on AWS, we've seen
           · Network Access Control Lists (NACLs)
           · Amazon VPC security groups
           · AWS WAF (protect against malicious requests)
           · AWS Shield & AWS Shield Advanced
           · AWS Firewall Manager (to manage them across accounts)
     · But what if we want to protect in a sophisticated way our entire VPC?
```

### p721 — AWS Network Firewall                                      internet  `[content]`

```
   AWS Network Firewall                                      internet
       · Protect your entire Amazon VPC                                      AWS Network Firewall
       · From Layer 3 to Layer 7 protection                  VPC                   Direct Connect
       · Any direction, you can inspect
                                                             Private subnet                           Corporate DC
              · VPC to VPC traffic
              · Outbound to internet                                               VPN connection
              · Inbound from internet
              · To / from Direct Connect & Site-to-Site VPN            Peered VPC
       · Internally, the AWS Network Firewall uses
         the AWS Gateway Load Balancer
       · Rules can be centrally managed cross-
         account by AWS Firewall Manager to apply
         to many VPCs
```

### p722 — Network Firewall ­ Fine Grained Controls  `[content]`

```
   Network Firewall ­ Fine Grained Controls
      · Supports 1000s of rules
             · IP & port - example: 10,000s of IPs filtering
             · Protocol ­ example: block the SMB protocol for outbound communications
             · Stateful domain list rule groups: only allow outbound traffic to *.mycorp.com or third-party
                software repo
             · General pattern matching using regex
      · Traffic filtering: Allow, drop, or alert for the traffic that matches the rules
      · Active flow inspection to protect against network threats with intrusion-prevention
        capabilities (like Gateway Load Balancer, but all managed by AWS)
      · Send logs of rule matches to Amazon S3, CloudWatch Logs, Kinesis Data Firehose
```

### p723 — AWS Network Firewall - Architecture  `[content]`

```
AWS Network Firewall - Architecture
                                                           Egress VPC
                                                           (192.168.0.0/24)
· North-South VPC           VPC 1                          Internet Gateway    Internet
  egress to Internet        (10.0.1.0/24)  NAT Gateway
· North-South VPC     Instances                                                Inspection VPC
  to VPN or Direct                                                             (192.168.1.0/26)
  Connect                   VPC 2
                            (10.0.2.0/24)  AWS Transit Gateway                 AWS Network Firewall
· East-West VPC to
  VPC                 Instances
                                           VPN Connection  AWS Direct Connect
                                                                  Gateway
```

## data_storage_db — Design data, storage, and database architectures (arch_cloud) · 136 slides

### p319 — EBS                                              US-EAST-1A  `[content]`

```
   EBS                                              US-EAST-1A
      · Network drive you attach to          EBS       EBS        EBS
        ONE instance only                  (10 GB)  (100 GB)    (50 GB)
      · Linked to a specific availability
        zone (transfer: snapshot =>
        restore)
      · Volumes can be resized
      · Make sure you choose an
        instance type that is EBS
        optimized to enjoy maximum
        throughput
```

### p320 — EBS Volume Types  `[content]`

```
   EBS Volume Types
      · EBS Volumes come in 6 types
            · gp2 / gp3 (SSD): General purpose SSD volume that balances price and performance for
              a wide variety of workloads
            · io1 / io2 Block Express: Highest-performance SSD volume for mission-critical low-
              latency or high-throughput workloads
            · st1 (HDD): Low cost HDD volume designed for frequently accessed, throughput-
              intensive workloads
            · sc1 (HDD): Lowest cost HDD volume designed for less frequently accessed workloads
      · EBS Volumes are characterized in Size | Throughput | IOPS (I/O Ops Per Sec)
      · When in doubt always consult the AWS documentation ­ it's good!
      · Only gp2/gp3 and io1/io2 can be used as boot volumes
```

### p321 — EBS Snapshots  `[content]`

```
   EBS Snapshots
      · Incremental ­ only backup changed blocks
      · EBS backups use IO, and you shouldn't run them while your application is
        handling a lot of traffic
      · Snapshots will be stored in S3 (but you won't directly see them)
      · Not necessary to detach volume to do snapshot, but recommended
      · Can copy snapshots across region (for DR)
      · Can make Image (AMI) from Snapshot
      · EBS volumes restored by snapshots need to be pre-warmed (use the Fast
        Snapshot Restore FSR feature or fio/dd command to read the entire volume)
```

### p322 — Amazon Data Lifecycle Manager  `[content]`

```
Amazon Data Lifecycle Manager
· Automate the creation, retention, and deletion                                  Tags
  of EBS snapshots and EBS-backed AMIs
                                                                        Key             Value
· Schedule backups, cross-account snapshot
  copies, delete outdated backups, ...                                  Environment Prod
· Uses resource tags to identify the resources         Tags         EC2 Instance
  (EC2 instances, EBS volumes)
                                                  Key        Value
· Can't be used to manage snapshots/AMIs
  created outside DLM                             Environment Prod
· Can't be used to manage instance-store backed   EBS Volume            EBS Volumes
  AMIs
                                                               Amazon Data
                                                             Lifecycle Manager
© Stephane Maarek                                            Snapshots            AMI
```

### p323 — Amazon Data Lifecycle Manager vs. AWS Backup  `[content]`

```
   Amazon Data Lifecycle Manager vs. AWS Backup
     · Use Data Lifecycle Manager
           · when you want to automate the creation, retention, and deletion of
             EBS Snapshots
     · Use AWS Backup
           · to manage and monitor backups across the AWS services you use,
             including EBS volumes, from a single place
```

### p324 — EBS Encryption ­ Account level setting  `[content]`

```
   EBS Encryption ­ Account level setting
     · New Amazon EBS
       volumes aren't
       encrypted by default
     · There's an account-level
       setting to encrypt
       automatically new EBS
       volumes and Snapshots
     · This setting needs to be
       enabled on a per-region
       basis
```

### p325 — EBS Multi-Attach ­ io1/io2 family  `[content]`

```
EBS Multi-Attach ­ io1/io2 family
· Attach the same EBS volume to multiple                    Availability Zone 1
 EC2 instances in the same AZ
                                                             io2 volume with Multi-Attach
· Each instance has full read & write
 permissions to the volume
· Use case:
    · Achieve higher application availability in clustered
      Linux applications (ex:Teradata)
    · Applications must manage concurrent write
      operations
· Must use a file system that's cluster-aware
 (not XFS, EXT4, etc...)
```

### p327 — Instance Store vs EBS  `[content]`

```
   Instance Store vs EBS
     · Instance store is physically attached to the machine (ephemeral storage)
     · EBS is a network drive (persistent)
     · Pros:
           · Better I/O performance (EBS gp2 has a max IOPS of 16000, io1 of 64000, io2
             Block Express of 256000)
           · Good for buffer / cache / scratch data / temporary content
           · Data survives reboots
     · Cons:
           · On stop or termination, the instance store is lost
           · You can't resize the instance store
           · Backups must be operated by the user
```

### p328 — EFS ­ Elastic File System  `[content]`

```
EFS ­ Elastic File System
· Managed NFS (network file system) that can be mounted on many EC2
· EFS works with EC2 instances in multi-AZ, & on­premises (DX & VPN)
· Highly available, scalable, expensive (3x gp2), pay per GB used
                     us-east-1a     us-east-1b     us-east-1c
                   EC2 Instances  EC2 Instances  EC2 Instances
                                  Security Group
                                               EFS FileSystem
```

### p329 — EFS ­ Elastic File System  `[content]`

```
   EFS ­ Elastic File System
     · Use cases: content management, web serving, data sharing,WordPress
     · Compatible with Linux based AMI (not Windows), POSIX-compliant
     · Uses NFSv4.1 protocol
     · Uses security group to control access to EFS
     · Encryption at rest using KMS
     · POSIX file system (~Linux) that has a standard file API
     · File system scales automatically, pay-per-use, no capacity planning!
```

### p330 — EFS ­ Performance & Storage Classes  `[content]`

```
   EFS ­ Performance & Storage Classes
      · EFS Scale
             · 1000s of concurrent NFS clients, 10 GB+ /s throughput
             · Grow to Petabyte-scale network file system, automatically
      · Performance Mode (set at EFS creation time)
             · General Purpose (default) ­ latency-sensitive use cases (web server, CMS, etc...)
             · Max I/O ­ higher latency, throughput, highly parallel (big data, media processing)
      · Throughput Mode
             · Bursting ­ 1 TB = 50MiB/s + burst of up to 100MiB/s
             · Provisioned ­ set your throughput regardless of storage size, ex: 1 GiB/s for 1 TB storage
             · Elastic ­ automatically scales throughput up or down based on your workloads
                     · Up to 3GiB/s for reads and 1GiB/s for writes
                     · Used for unpredictable workloads
```

### p331 — EFS ­ Storage Classes                                                              no access  `[content]`

```
   EFS ­ Storage Classes                                                              no access
                                                                                      for 60 days
      · Storage Tiers (lifecycle management feature ­ move
         file after N days)                                                             EFS Standard
             · Standard: for frequently accessed files                          move  Lifecycle Policy
             · Infrequent access (EFS-IA): cost to retrieve files, lower price
                                                                                                  EFS IA
                to store.
             · Archive: rarely accessed data (few times each year), 50%               Amazon EFS File System
                cheaper
             · Implement lifecycle policies to move files between storage
                tiers
      · Availability and durability
             · Standard: Multi-AZ, great for prod
             · One Zone: One AZ, great for dev, backup enabled by
                default, compatible with IA (EFS One Zone-IA)
      · Over 90% in cost savings
```

### p332 — EFS - On-premises & VPC Peering  `[content]`

```
EFS - On-premises & VPC Peering
                   Redundancy in DX / DX     AWS Cloud
                   or DX / VPN
                                                         VPC
NFS Mount Target by IPv4   Direct Connect                                             VPC    VPC
(not DNS)                    OR / AND                                   Amazon EFS  peering
                                                                ENI                           EC2
       On-premises Server  Site-to-Site VPN                     ENI
                                                                ENI
                                                   Redundancy in mount target
```

### p333 — EFS ­ Access Points                               Analytics         Developers  `[content]`

```
   EFS ­ Access Points                               Analytics         Developers
                                                   Users/Groups       Users/Groups
     · Easily manage applications access to NFS
       environments                                / = /data                    / = /config
     · Enforce a POSIX user and group to use                       Permissions
       when accessing the file system
                                                   Access Point 2     Access Point 1
     · Restrict access to a directory within the
       file system and optionally specify a        UID: 1002          UID: 1001
       different root directory                    GID: 1002          GID: 1001
                                                   Path: /data        Path: /config
     · Can restrict access from NFS clients using
       IAM policies                                                /
© Stephane Maarek                                             /data /secret /config
                                                                    EFS File System
```

### p334 — EFS ­ File System Policies  `[content]`

```
EFS ­ File System Policies
· Resource-based policy to control access to EFS File Systems (same as S3
  bucket policy)
· By default, it grants full access to all clients
                   Grant Read & Write Access to A specific IAM User
```

### p335 — EFS ­ Cross-Region Replication                        us-east-1 (Source)  `[content]`

```
   EFS ­ Cross-Region Replication                        us-east-1 (Source)
     · Replicate objects in an EFS file system to           EFS File System
       another AWS Region
                                                                          replication
     · Setup for new or existing EFS file systems
     · Provides RPO and RTO of minutes                   eu-west-2 (Destination)
     · Doesn't affect the provisioned throughput of the
                                                            EFS File System
       EFS file system
     · Use cases: meet your compliance and business
       continuity goals
```

### p336 — S3 ­ Overview  `[content]`

```
   S3 ­ Overview
     · Object storage, serverless, unlimited storage, pay-as-you-go
     · Good to store static content (image, video files)
     · Access objects by key, no indexing facility
     · Not a filesystem, cannot be mounted natively on EC2
     · Anti patterns:
           · Lots of small files
           · POSIX file system (use EFS instead), file locks
           · Search features, queries, rapidly changing data
           · Website with dynamic content
```

### p337 — S3 Storage Classes Comparison  `[content]`

```
S3 Storage Classes Comparison
                   Standard  Intelligent-  Standard-IA  One Zone-IA  Glacier Instant Glacier Flexible    Glacier Deep
                               Tiering                                                                      Archive
                    99.99%                                                         Retrieval  Retrieval
                      >= 3      99.9%
Durability           None        >= 3                   99.999999999% == (11 9's)
                     None       None
Availability         None                  99.9%        99.5%                      99.9%      99.99%     99.99%
Availability                               >= 3         1                          >= 3       >= 3       >= 3
Zones
Min. Storage                               30 Days      30 Days                    90 Days    90 Days    180 Days
Duration Charge
                             None          128 KB       128 KB                     128 KB     40 KB      40 KB
Min. Billable                None
Object Size                                Per GB retrieved Per GB retrieved Per GB retrieved Per GB retrieved Per GB retrieved
Retrieval Fee
· You can transition objects between tiers (or delete) using S3 Lifecycle Policies
                                                                     https://aws.amazon.com/s3/storage-classes/
```

### p338 — S3 ­ Replication (Versioning enabled)  `[content]`

```
S3 ­ Replication (Versioning enabled)
      · Cross Region Replication (CRR)                                 us-east-1 (Source)
      · Same Region Replication (SRR)
      · Combine with Lifecycle Rules                                          S3 Bucket
      · Helpful to reduce latency, disaster recovery, security              S3 replication
                                                                            S3 Replication (with S3 RTC)
      · S3 Replication Time Control (S3 RTC)
                                                                       us-west-2 (Destination)
            · Replicates most objects that you upload to Amazon S3 in
              seconds, and 99.99% of those objects within 15 minutes          S3 Bucket
            · Helpful for compliance, DR, etc..                             Lifecycle Rule to Transition
© Stephane Maarek                                                              S3 Glacier
```

### p339 — S3 Event Notifications  `[content]`

```
S3 Event Notifications
· S3:ObjectCreated, S3:ObjectRemoved,                                 SNS
 S3:ObjectRestore, S3:Replication...
                                                   events
· Object name filtering possible (*.jpg)
· Use case: generate thumbnails of images                  Amazon S3  SQS
 uploaded to S3
· Can create as many "S3 events" as desired
· S3 event notifications typically deliver events
 in seconds but can sometimes take a minute
 or longer
                                                                      Lambda Function
```

### p340 — S3 Event Notifications  `[content]`

```
S3 Event Notifications
with Amazon EventBridge
                   events             All events               rules  Over 18
                                                                      AWS services
                                                                      as destinations
                           Amazon S3                Amazon
                             bucket               EventBridge
· Advanced filtering options with JSON rules (metadata, object size, name...)
· Multiple Destinations ­ ex Step Functions, Kinesis Streams / Firehose...
· EventBridge Capabilities ­ Archive, Replay Events, Reliable delivery
```

### p341 — S3 ­ Baseline Performance  `[content]`

```
S3 ­ Baseline Performance
· Amazon S3 automatically scales to high request rates, latency 100-200 ms
· Your application can achieve at least 3,500 PUT/COPY/POST/DELETE or
  5,500 GET/HEAD requests per second per prefix in a bucket.
· There are no limits to the number of prefixes in a bucket.
· Example (object path => prefix):
· bucket/folder1/sub1/file => /folder1/sub1/
· bucket/folder1/sub2/file => /folder1/sub2/
· bucket/1/file    => /1/
· bucket/2/file    => /2/
· If you spread reads across all four prefixes evenly, you can achieve 22,000
  requests per second for GET and HEAD
```

### p342 — S3 Performance  `[content]`

```
S3 Performance
· Multi-Part upload:                           · S3 Transfer Acceleration
    · recommended for files > 100MB,               · Increase transfer speed by transferring
      must use for files > 5GB                       file to an AWS edge location which will
                                                     forward the data to the S3 bucket in the
    · Can help parallelize uploads (speed            target region
      up transfers)
                                                   · Compatible with multi-part upload
                   Divide    Parallel uploads
                   In parts
                                               Fast          Fast
                                               (public www)  (private AWS)
                                               File in USA  Edge Location   S3 Bucket
                                                            USA             Australia
BIG file                     Amazon S3
```

### p343 — S3 Performance ­ S3 Byte-Range Fetches  `[content]`

```
S3 Performance ­ S3 Byte-Range Fetches
· Parallelize GETs by requesting specific  Can be used to retrieve only partial
  byte ranges                              data (for example the head of a file)
· Better resilience in case of failures
Can be used to speed up downloads
                   File in S3                           File in S3
                                                   Byte-range request for header
                                                   (first XX bytes)
Part 1             Part 2 ... Part N       header
                   Requests in parallel
```

### p344 — S3 Multi-Part Upload ­ Remove Incomplete Parts  `[content]`

```
S3 Multi-Part Upload ­ Remove Incomplete Parts
                         Parallel Uploads                                         S3 Bucket
BIG file                 aws s3api list-multipart-uploads ...
                    ...       Use AWS CLI to                       Incomplete               S3 Lifecycle Policy
                              List Incomplete                  Multi-Part Upload
                   User    Multi-part Uploads                                          Use Lifecycle Policy to
                                                                                    abort & delete Incomplete
                                                                                  Multi-part Uploads after X days
```

### p345 — S3 Analytics ­ Storage Class Analysis  `[content]`

```
S3 Analytics ­ Storage Class Analysis
· May be seen as "Storage Class Analysis" at the exam                            S3 Bucket
· Help you decide when to transition objects to the
                                                                   Storage Class
  right storage class                                                 Analysis
· Recommendations for Standard and Standard IA
                                                                                .csv report
    · Does NOT work for One-Zone IA or Glacier
· Report is updated daily
· 24 to 48 hours to start seeing data analysis
· Visualize data in Amazon QuickSight
      · Good first step to put together Lifecycle Rules (or  Date  StorageClass   ObjectAge
        improve them)!                                                           000-014
                                                             8/22/2022 STANDARD  030-044
© Stephane Maarek                                                                120-149
                                                             8/25/2022 STANDARD
                                                             9/6/2022 STANDARD
```

### p346 — S3 ­ Storage Lens  `[content]`

```
S3 ­ Storage Lens
· Understand, analyze, and optimize storage across entire AWS Organization
· Discover anomalies, identify cost efficiencies, and apply data protection best
  practices across entire AWS Organization (30 days usage & activity metrics)
· Aggregate data for Organization, specific accounts, regions, buckets, or prefixes
· Default dashboard or create your own dashboards
· Can be configured to export metrics daily to an S3 bucket (CSV, Parquet)
      S3 Storage Lens         Organization  Aggregate Analyze            Summary Insights
                              Accounts                      (Dashboard)  Data Protection
© Stephane Maarek             Regions                                    Cost Efficiency
                              Buckets
                       Configure                                           Optimize
```

### p347 — Storage Lens ­ Default Dashboard  `[content]`

```
Storage Lens ­ Default Dashboard
· Visualize summarized insights and trends for both free and advanced metrics
· Default dashboard shows Multi-Region and Multi-Account data
· Preconfigured by Amazon S3
· Can't be deleted, but can be disabled
                    https://aws.amazon.com/blogs/aws/s3-storage-lens/  https://aws.amazon.com/blogs/aws/s3-storage-lens/
```

### p348 — Storage Lens ­ Metrics  `[content]`

```
   Storage Lens ­ Metrics
     · Summary Metrics
           · General insights about your S3 storage
           · StorageBytes, ObjectCount...
           · Use cases: identify the fastest-growing (or not used) buckets and prefixes
     · Cost-Optimization Metrics
           · Provide insights to manage and optimize your storage costs
           · NonCurrentVersionStorageBytes, IncompleteMultipartUploadStorageBytes...
           · Use cases: identify buckets with incomplete multipart uploaded older than 7
             days, Identify which objects could be transitioned to lower-cost storage class
```

### p349 — Storage Lens ­ Metrics  `[content]`

```
   Storage Lens ­ Metrics
      · Data-Protection Metrics
             · Provide insights for data protection features
             · VersioningEnabledBucketCount, MFADeleteEnabledBucketCount, SSEKMSEnabledBucketCount,
                CrossRegionReplicationRuleCount...
             · Use cases: identify buckets that aren't following data-protection best practices
      · Access-management Metrics
             · Provide insights for S3 Object Ownership
             · ObjectOwnershipBucketOwnerEnforcedBucketCount...
             · Use cases: identify which Object Ownership settings your buckets use
      · Event Metrics
             · Provide insights for S3 Event Notifications
             · EventNotificationEnabledBucketCount (identify which buckets have S3 Event Notifications
                configured)
```

### p350 — Storage Lens ­ Metrics  `[content]`

```
   Storage Lens ­ Metrics
      · Performance Metrics
            · Provide insights for S3 Transfer Acceleration
            · TransferAccelerationEnabledBucketCount (identify which buckets have S3 Transfer
              Acceleration enabled)
      · Activity Metrics
            · Provide insights about how your storage is requested
            · AllRequests, GetRequests, PutRequests, ListRequests, BytesDownloaded...
      · Detailed Status Code Metrics
            · Provide insights for HTTP status codes
            · 200OKStatusCount, 403ForbiddenErrorCount, 404NotFoundErrorCount...
```

### p351 — Storage Lens ­ Free vs. Paid  `[content]`

```
   Storage Lens ­ Free vs. Paid
      · Free Metrics
            · Automatically available for all customers
            · Contains around 28 usage metrics
            · Data is available for queries for 14 days
      · Advanced Metrics and Recommendations
            · Additional paid metrics and features
            · Advanced Metrics ­ Activity, Advanced Cost
              Optimization, Advanced Data Protection, Status
              Code
            · CloudWatch Publishing ­ Access metrics in
              CloudWatch without additional charges
            · Prefix Aggregation ­ Collect metrics at the prefix
              level
            · Data is available for queries for 15 months
```

### p352 — S3 Solution Architecture  `[content]`

```
S3 Solution Architecture
                                                                                                                   ASG
Exposing Static Objects
                        EC2 Instance Store
                                            CloudFront  ALB                                                             EFS
CloudFront         EC2  EBS                             CloudFront  S3
```

### p353 — S3 Solution Architecture  `[content]`

```
S3 Solution Architecture
Indexing objects in DynamoDB
                   writes                   Lambda Function  DynamoDB Table
                                 Amazon S3
                                            API for object metadata
                                            - Search by date
                                            - Total storage used by a customer
                                            - List of all objects with certain attributes
                                            - Find all objects uploaded within a date range
```

### p354 — Solution Architecture on AWS                                                           Caching / Session Layer  `[diagram]`

```
Solution Architecture on AWS                                                           Caching / Session Layer
Dynamic vs Static Content                                                              DAX & DynamoDB
                   DNS Layer                     Dynamic Content (REST, HTTP server):
                   Route 53                      ALB + EC2
                                                 API Gateway + Lambda
                                Dynamic                          upload                        Database Layer
                                     CDN Layer                                                 DynamoDB
                                     CloudFront
                                                                                               index
                   Static
                                                 Static content
                                                                                       events  Lambda
                                                                                               Function
                                                 Pre-signed URL  Static Assets Layer
                                                                 S3
```

### p355 — Amazon FSx ­ Overview  `[content]`

```
Amazon FSx ­ Overview
· Launch 3rd party high-performance file systems on AWS
· Fully managed service
                   FSx for Lustre   FSx for
                                    NetApp ONTAP
                   FSx for Windows
                   File Server      FSx for
                                    OpenZFS
```

### p356 — Amazon FSx for Windows (File Server)  `[content]`

```
   Amazon FSx for Windows (File Server)
        · FSx for Windows is a fully managed Windows file system share drive
        · Supports SMB protocol & Windows NTFS
        · Microsoft Active Directory integration, ACLs, user quotas
        · Can be mounted on Linux EC2 instances
        · Supports Microsoft's Distributed File System (DFS) Namespaces (group files across multiple FS)
        · Scale up to 10s of GB/s, millions of IOPS, 100s PB of data
        · Storage Options:
               · SSD ­ latency sensitive workloads (databases, media processing, data analytics, ...)
               · HDD ­ broad spectrum of workloads (home directory, CMS, ...)
        · Can be accessed from your on-premises infrastructure (VPN or Direct Connect)
        · Can be configured to be Multi-AZ (high availability)
        · Data is backed-up daily to S3
```

### p357 — Amazon FSx for Lustre  `[content]`

```
   Amazon FSx for Lustre
      · Lustre is a type of parallel distributed file system, for large-scale computing
      · The name Lustre is derived from "Linux" and "cluster
      · Machine Learning, High Performance Computing (HPC)
      · Video Processing, Financial Modeling, Electronic Design Automation
      · Scales up to 100s GB/s, millions of IOPS, sub-ms latencies
      · Storage Options:
             · SSD ­ low-latency, IOPS intensive workloads, small & random file operations
             · HDD ­ throughput-intensive workloads, large & sequential file operations
      · Seamless integration with S3
             · Can "read S3" as a file system (through FSx)
             · Can write the output of the computations back to S3 (through FSx)
      · Can be used from on-premises servers (VPN or Direct Connect)
```

### p358 — FSx Lustre - File System Deployment Options  `[content]`

```
FSx Lustre - File System Deployment Options
· Scratch File System                                  Region                              Availability Zone 2
    · Temporary storage                                        Availability Zone 1                     Compute
    · Data is not replicated (doesn't persist if file                                                  instances
                                                                                      ENI
      server fails)
    · High burst (6x faster, 200MBps per TiB)          Compute
    · Usage: short-term processing, optimize           instances
      costs                                               FSx For Lustre                            S3 bucket
                                                       (Scratch file system)               (optional data repository)
· Persistent File System
                                                       Region                              Availability Zone 2
    · Long-term storage
    · Data is replicated within same AZ                        Availability Zone 1                     Compute
    · Replace failed files within minutes                                                              instances
    · Usage: long-term processing, sensitive data                                     ENI
                                                       Compute
                                                       instances
                                                            FSx For Lustre                          S3 bucket
                                                       (Persistent file system)            (optional data repository)
```

### p359 — Amazon FSx for NetApp ONTAP  `[content]`

```
Amazon FSx for NetApp ONTAP
· Managed NetApp ONTAP on AWS                                                           Amazon FSx for
                                                                                      NetApp ONTAP FS
· File System compatible with NFS, SMB, iSCSI protocol
                                                                                 NFS, SMB, iSCSI
· Move workloads running on ONTAP or NAS to AWS
                                                            EC2  ECS             EKS
· Works with:
      · Linux
      · Windows
      · MacOS
      · VMware Cloud on AWS
      · Amazon Workspaces & AppStream 2.0
      · Amazon EC2, ECS and EKS
· Storage shrinks or grows automatically
· Snapshots, replication, low-cost, compression and data
  de-duplication
· Point-in-time instantaneous cloning (helpful for testing
  new workloads)
                                                            VMware Cloud Amazon  Amazon On-premises
                                                            on AWS AppStream 2.0 WorkSpaces Server
```

### p360 — Amazon FSx for OpenZFS  `[content]`

```
Amazon FSx for OpenZFS
· Managed OpenZFS file system on AWS                                              Amazon FSx
                                                                                  for OpenZFS
· File System compatible with NFS (v3, v4, v4.1, v4.2)
                                                                             NFS (v3, v4, v4.1, v4.2)
· Move workloads running on ZFS to AWS
                                                        EC2  ECS             EKS
· Works with:
                                                        VMware Cloud Amazon  Amazon On-premises
     · Linux
     · Windows
     · MacOS
     · VMware Cloud on AWS
     · Amazon Workspaces & AppStream 2.0
     · Amazon EC2, ECS and EKS
· Up to 1,000,000 IOPS with < 0.5ms latency
· Snapshots, compression and low-cost
· Point-in-time instantaneous cloning (helpful for
  testing new workloads)
                                                        on AWS AppStream 2.0 WorkSpaces Server
```

### p361 — FSx ­ Solution Architecture  `[content]`

```
FSx ­ Solution Architecture
Migration from Single AZ to Multi AZ
FSx for Windows                       AWS DataSync           FSx for Windows
   File Server                                                  File Server
   (Single AZ)                                                  (Multi-AZ)
                              backup                restore
             FSx for Windows          Backup                 FSx for Windows
                 File Server                                    File Server
                 (Single AZ)                                    (Multi-AZ)
```

### p362 — FSx ­ Solution Architecture  `[content]`

```
FSx ­ Solution Architecture
Decrease FSx Volume Size
· If you take a backup, you can only restore to a same size
· You can only increase the amount of storage capacity for a file system;
 you cannot decrease storage capacity.
· Instead, create a new FSx (smaller), use DataSync to sync data and then
 migrate your app over
                 FSx for Window  AWS DataSync   FSx for Window
                    File Server    Application     File Server
                       (2TB)                          (1TB)
```

### p363 — FSx for Lustre ­ Data Lazy Loading  `[content]`

```
FSx for Lustre ­ Data Lazy Loading
· Any data processing job on Lustre with S3 as  Data stored in S3 bucket   Amazon FSx
 an input data source can be started without    is loaded to Amazon FSx     for Lustre
 Lustre doing a full download of the dataset
 first                                                for Processing      S3 Bucket
· Data is lazy loaded: only the data that is
 actually processed is loaded, meaning you can
 decrease your costs and latency
· Data is also loaded only once, therefore you
 reduce your requests on Amazon S3
```

### p364 — AWS DataSync  `[content]`

```
   AWS DataSync
      · Move large amount of data to and from
            · On-premises / other cloud to AWS (NFS, SMB, HDFS, S3 API...) ­ needs agent
            · AWS to AWS (different storage services) ­ no agent needed
      · Can synchronize to:
            · Amazon S3 (any storage classes ­ including Glacier)
            · Amazon EFS
            · Amazon FSx (Windows, Lustre, NetApp, OpenZFS...)
      · Replication tasks can be scheduled hourly, daily, weekly
      · File permissions and metadata are preserved (NFS POSIX, SMB...)
      · One agent task can use 10 Gbps, can setup a bandwidth limit
```

### p365 — AWS DataSync  `[content]`

```
AWS DataSync
NFS / SMB to AWS (S3, EFS, FSx...)
                                                  Region
On-Premises
                                                            AWS Storage Resources
                   NFS or SMB                TLS            S3 Standard  S3 Intelligent-  S3 Standard-IA
                                                                             Tiering
NFS or SMB                     AWS DataSync         AWS     S3 One       S3 Glacier         S3 Glacier
   Server                           Agent         DataSync  Zone-IA                       Deep Archive
                                                            AWS EFS                       Amazon FSx
```

### p366 — AWS DataSync  `[content]`

```
AWS DataSync
Transfer between AWS storage services
                          Amazon S3       AWS DataSync             Amazon S3
                         Amazon EFS                                Amazon EFS
                         Amazon FSx      copy data and metadata    Amazon FSx
                                     between AWS Storage Services
```

### p368 — AWS Data Exchange  `[content]`

```
   AWS Data Exchange
     · Find, subscribe to, and use third-party data in the cloud
           · Reuters, who curate data from over 2.2 million unique news stories per year in
             multiple languages
           · Change Healthcare, who process and anonymize more than 14 billion healthcare
             transactions and $1 trillion in claims annually
           · Dun & Bradstreet, who maintain a database of more than 330 million global
             business records;
           · Foursquare, whose location data is derived from 220 million unique consumers
             and includes more than 60 million global commercial venues.
     · Once subscribed to a data product, you can use the AWS Data
       Exchange API to load data directly into Amazon S3 and then analyze it
       with a wide variety of AWS analytics and machine learning services
```

### p369 — AWS Data Exchange  `[content]`

```
AWS Data Exchange
                                      Amazon S3  Amazon SageMaker
                   AWS Data Exchange
```

### p370 — AWS Data Exchange ­ Other Products  `[content]`

```
   AWS Data Exchange ­ Other Products
     · AWS Data Exchange for Redshift
           · Find and subscribe to third-party data in AWS Data Exchange that you can
             query in an Amazon Redshift data warehouse in minutes
           · Easily license your data in Amazon Redshift through AWS Data Exchange
     · AWS Data Exchange for APIs
           · Find and subscribe to third-party APIs with a consistent access using AWS SDKs
           · Consistent AWS-native authentication and governance
```

### p374 — Price of Storage (GB Month)  `[content]`

```
Price of Storage (GB Month)
                   S3 (GB/Month)                       EBS (GB/Month)           EFS (GB/Month)
Class                             Price         Class    Price                  Class            Price
Standard                          $0.023        io1      $0.125 + $0.065/iops   Standard         $0.30
Standard IA                       $0.0125       io2      $0.125 + $0.065/iops   One-Zone         $0.16
One-Zone IA                       $0.01         gp2      $0.10                  Standard IA      $0.025
Intelligent Tiering               $0.023        gp3      $0.08                  One-Zone IA      $0.0133
Glacier Instant Retrieval         $0.004        st1      $0.045
Glacier Flexible Retrieval        $0.0036       sc1      $0.015
Glacier Deep Arcvhive       $0.00099
EBS io2, io1                      EBS gp2, gp3           EFS Standard IA        EFS One-Zone IA
                                                         S3 Standard
expensive            EFS Standard,              EBS st1                EBS sc1                      cheap
                     EFS One-Zone                                               S3 Standard IA, etc...
```

### p378 — CloudFront ­ S3 as an Origin  `[content]`

```
CloudFront ­ S3 as an Origin
                               AWS Cloud
                   Public www               Private AWS
                   Public www
                               Edge                      Private AWS            Edge
                               Los Angeles                                      Mumbai
                               Private AWS                         Private AWS
                                            Origin (S3 bucket)
                                                         OAC
                               Edge                                             Edge
                               São Paulo                                        Melbourne
                                            Origin Access Control
                                            + S3 bucket policy
```

### p379 — CloudFront vs S3 Cross Region Replication  `[content]`

```
   CloudFront vs S3 Cross Region Replication
     · CloudFront:
           · Global Edge network
           · Files are cached for a TTL (maybe a day)
           · Great for static content that must be available everywhere
     · S3 Cross Region Replication:
           · Must be setup for each region you want replication to happen
           · Files are updated in near real-time
           · Read only
           · Great for dynamic content that needs to be available at low-latency in few regions
```

### p403 — Amazon ElastiCache Overview  `[content]`

```
   Amazon ElastiCache Overview
     · The same way RDS is to get managed Relational Databases...
     · ElastiCache is to get managed Redis or Memcached
     · Caches are in-memory databases with really high performance, low
       latency
     · Helps reduce load off of databases for read intensive workloads
     · Helps make your application stateless
     · AWS takes care of OS maintenance / patching, optimizations, setup,
       configuration, monitoring, failure recovery and backups
     · Using ElastiCache involves heavy application code changes
```

### p404 — ElastiCache  `[content]`

```
ElastiCache
Solution Architecture - DB Cache
· Applications queries                                     Amazon
 ElastiCache, if not                                      ElastiCache
 available, get from RDS
 and store in ElastiCache.                Cache hit
· Helps relieve load in RDS               Cache miss
· Cache must have an         application
 invalidation strategy to
 make sure only the most                                  Read from DB
 current data is used in
 there.                                   Write to cache                Amazon
                                                                          RDS
```

### p405 — ElastiCache  `[content]`

```
ElastiCache
Solution Architecture ­ User Session Store
· User logs into any of the                      Write session
 application
                                    application                     Amazon
· The application writes            application                    ElastiCache
 the session data into
 ElastiCache                  User               Retrieve session
· The user hits another             application
 instance of our
 application
· The instance retrieves the
 data and the user is
 already logged in
```

### p406 — ElastiCache ­ Redis vs Memcached  `[content]`

```
ElastiCache ­ Redis vs Memcached
                REDIS                       MEMCACHED
                                · Multi-node for partitioning of
· Multi AZ with Auto-Failover
                                 data (sharding)
· Read Replicas to scale reads  · Non persistent
 and have high availability     · Backup and restore (Serverless)
                                · Multi-threaded architecture
· Persistent, Data Durability:
 Append Only File (AOF),
 backup and restore features
                   Replication   +
                                sharding
```

### p410 — DynamoDB - Basics  `[content]`

```
   DynamoDB - Basics
     · DynamoDB is made of tables
     · Each table has a Primary Key (must be decided at creation time)
     · Each table can have an infinite number of items (= rows)
     · Each item has attributes (can be added over time ­ can be null)
     · Maximum size of a item is 400KB
     · Data types supported are:
           · Scalar Types: String, Number, Binary, Boolean, Null
           · Document Types: List, Map
           · Set Types: String Set, Number Set, Binary Set
```

### p411 — DynamoDB ­ Primary Keys  `[content]`

```
DynamoDB ­ Primary Keys
· Option 1: Partition Key only (HASH)         user_id     First Name         Age
· Partition key must be unique for each     12broiu45     John               46
 item                                       dfi7503df
                                           Partition key  Katie              31
· Partition key must be "diverse" so that    (unique)
 the data is distributed                                         attributes
· Example: user_id for a users table
```

### p412 — DynamoDB ­ Primary Keys  `[content]`

```
DynamoDB ­ Primary Keys
· Option 2: Partition Key + Sort Key     user_id     game_id     Result
· The combination must be unique       12broiu45       1234
· Data is grouped by partition key     12broiu45       3456       win
· Sort key == range key               Partition key               lose
· Example: users-games table                         Sort Key  attributes
    · user_id for the partition key   Partition key
    · game_id for the sort key
· Example good sort key: timestamp
```

### p413 — DynamoDB ­ Indexes  `[content]`

```
   DynamoDB ­ Indexes
      · Object = partition key + optional sort key + attributes
      · LSI ­ Local Secondary Index
            · Keep the same partition key
            · Select an alternative sort key
            · Must be defined at table creation time
      · GSI ­ Global Secondary Index
            · Change the partition key and optionally the sort key
            · Can be defined after the table is created
      · You can only query by PK + sort key on the main table & indexes ( RDS)
```

### p416 — DynamoDB Solution Architecture  `[content]`

```
DynamoDB Solution Architecture
Indexing objects in DynamoDB
                   writes                   Lambda Function  DynamoDB Table
                                 Amazon S3
                                            API for object metadata
                                            - Search by date
                                            - Total storage used by a customer
                                            - List of all objects with certain attributes
                                            - Find all objects uploaded within a date range
```

### p417 — DynamoDB - DAX                                                   applications  `[content]`

```
   DynamoDB - DAX                                                   applications
       · DAX = DynamoDB Accelerator                                              DAX
       · Seamless cache for DynamoDB, no application re-
                                                           Amazon   table  table      table
         write                                            DynamoDB
       · Writes go through DAX to DynamoDB
       · Micro second latency for cached reads & queries
       · Solves the Hot Key problem (too many reads)
       · 5 minutes TTL for cache by default
       · Up to 10 nodes in the cluster
       · Multi AZ (3 nodes minimum recommended for
         production)
       · Secure (Encryption at rest with KMS,VPC, IAM,
         CloudTrail...)
```

### p418 — DynamoDB ­ DAX vs ElastiCache  `[content]`

```
DynamoDB ­ DAX vs ElastiCache
                                       Store Aggregation Result  ElastiCache
                               Client                            DynamoDB
© Stephane Maarek                                 DAX
                                       Individual objects cache
                                       Query / Scan cache
```

### p420 — OpenSearch + OS Dashboards + Logstash  `[content]`

```
   OpenSearch + OS Dashboards + Logstash
     · OpenSearch (ex ElasticSearch): provide search and indexing capability
     · OpenSearch Dashboards (ex Kibana):
           · Provide real-time dashboards on top of the data that sits in OpenSearch
           · Alternative to CloudWatch dashboards (more advanced capabilities)
     · Logstash:
           · Log ingestion mechanism, use the "Logstash Agent"
           · Alternative to CloudWatch Logs (you decide on retention and granularity)
```

### p423 — RDS  `[content]`

```
   RDS
     · Engines: PostgreSQL, MySQL, MariaDB, IBM DB2, Oracle, SQL Server
     · Managed DB: provisioning, backups, patching, monitoring
     · Launched within a VPC, usually in private subnet, control network access
       using security groups (important when using Lambda)
     · Storage by EBS, can increase volume size with auto-scaling
     · Backups: automated with point-in-time recovery. Backups expire
     · Snapshots: manual, can make copies of snapshots cross region
     · RDS Events: get notified via SNS for events (operations, outages...)
```

### p424 — RDS ­ Multi AZ & Read Replicas  `[content]`

```
RDS ­ Multi AZ & Read Replicas
· Multi-AZ: Standby instance for                      · Read Replicas: Increase read
 failover in case of outage                             throughput. Eventual consistency.
                                                        Can be cross-region
                       Application
                   writes       reads                    Application
                                                                   writes
                                                                                         reads
                                                      reads
                   One DNS name ­ automatic failover
                   SYNC                               ASYNC
                   replication                        replication
Standby instance                Master Instance       RDS Read Replica     RDS Instance
AZ ­ B                          AZ ­ A
```

### p425 — RDS ­ Distributing Reads across Replicas  `[content]`

```
RDS ­ Distributing Reads across Replicas
                     + health check                   25%               Read Replica 1
                                                                        Read Replica 2
                                                                   25%  Read Replica 3
                                                                        Read Replica 4
                     requests
                                                                   25%
        Application  Amazon                           25%
© Stephane Maarek    Route 53
                     Weighted Record Set
                                Value         Weight
                     Read Replica 1 Endpoint   25%
                     Read Replica 2 Endpoint   25%
                     Read Replica 3 Endpoint   25%
                     Read Replica 4 Endpoint   25%
```

### p426 — RDS ­ Security (reminder)  `[content]`

```
   RDS ­ Security (reminder)
     · KMS encryption at rest for underlying EBS volumes / snapshots
     · Transparent Data Encryption (TDE) for Oracle and SQL Server
     · SSL encryption to RDS is possible for all DB (in-flight)
     · IAM authentication for MySQL, PostgreSQL and MariaDB
     · Authorization still happens within RDS (not in IAM)
     · Can copy an un-encrypted RDS snapshot into an encrypted one
     · CloudTrail cannot be used to track queries made within RDS
```

### p427 — RDS - IAM Authentication                           EC2 Security group  `[content]`

```
RDS - IAM Authentication                           EC2 Security group
· IAM database authentication works with           IAM Role            API Call        RDS Service
  MariaDB, MySQL and PostgreSQL                    EC2
                                                                       Get Auth Token
· You don't need a password, just an
  authentication token obtained through                            SSL encryption
  IAM & RDS API calls                                              Pass Auth Token
· Auth token has a lifetime of 15 minutes          RDS Security group
· Benefits:
    · Network in/out must be encrypted using SSL
    · IAM to centrally manage users instead of DB
    · Can leverage IAM Roles and EC2 Instance
       profiles for easy integration
```

### p428 — About RDS for Oracle ­ Exam Tips  `[content]`

```
About RDS for Oracle ­ Exam Tips
              Backups                                              · Real Application Clusters (RAC)
· Use RDS Backups for backups & restore                                 · RDS for Oracle does NOT support RAC
  to Amazon RDS for Oracle
                                                                        · RAC is working on Oracle on EC2
· Use Oracle RMAN (Recovery Manager)                                       Instances because you have full control
  for backups & restore to-non RDS (RDS
  not supported)                                                   · RDS for Oracle supports Transparent
                                                                     Data Encryption (TDE) to encrypt
                   backup              restore                       data before it's written to storage
                                                                   · DMS works on Oracle RDS
RDS DB Instance            RDS Backup           RDS DB Instance
                                                                   on-premises                             AWS Cloud
backup                     upload             restore                                   replicate/migrate
RDS DB Instance Oracle RMAN        S3 Bucket           Oracle DB   Oracle DB                               AWS DMS  RDS DB Instance
                           Backup                      (external)  (source)                                              (target)
```

### p429 — About RDS for MySQL  `[content]`

```
About RDS for MySQL
· You can use the native mysqldump to migrate a MySQL RDS DB to non-RDS
· The external MySQL database can run either on-premises in your data
  center, or on an Amazon EC2 instance
                                                           DB Admin  2. Import using mysqldump
                              1. Export using mysqldump
                   AWS Cloud                                         on-premises Data Center
                    RDS MySQL DB      3. Start Replication           MySQL DB Instance
                   Instance (Source)                                        (Target)
                                      4. Stop Replication
                                       after completion
```

### p430 — RDS Proxy for AWS Lambda  `[content]`

```
RDS Proxy for AWS Lambda
· When using Lambda functions with RDS, it                       VPC
  opens and maintains a database connection
                                                                        Lambda functions
· This can result in a "TooManyConnections"                                                          ...
  exception
                                                                  Private subnet
· With RDS Proxy, you no longer need code              IAM
  that handles cleaning up idle connections and  Authentication                        RDS Proxy
managing connection pools                                                                 Aurora
                                                                                       DB Cluster
· Supports IAM authentication or DB
  authentication, auto-scaling
· The Lambda function must be deployed in
  your VPC, because RDS Proxy is never publicly
  accessible
```

### p431 — RDS Solution Architecture  `[content]`

```
RDS Solution Architecture
Cross Region Failover
                          Option 1:              HTTP call
                          /health-db route
RDS Main                                                         Health check
us-east-1                 Option 2:
                          CW Alarm                               CW Alarm linked to Health Check
       Async replication
                                                                 CW Event linked to CW Alarm
RDS Read Replica          Promote Read Replicas         trigger  (Or SNS topic)
us-west-2                                        Update DNS
```

### p432 — Aurora  `[content]`

```
   Aurora
     · DB Engines: PostgreSQL-compatible & MySQL-compatible
     · Storage: automatically grows up to 256 TB, 6 copies of data, multi-AZ
     · Read Replicas: up to 15 RR, reader endpoint to access them all
     · Cross Region RR: entire database is copied (not select tables)
     · Load / Offload data directly from / to S3: efficient use of resources
     · Backup, Snapshots & Restore: same as RDS
```

### p433 — Aurora High Availability and Read Scaling  `[content]`

```
Aurora High Availability and Read Scaling
· 6 copies of your data across 3 AZ:                 AZ 1        AZ 2     AZ 3
    · 4 copies out of 6 needed for writes         W        R  R        R  RR
    · 3 copies out of 6 need for reads
    · Self healing with peer-to-peer replication              Shared storage Volume
    · Storage is striped across 100s of volumes   Replication + Self Healing + Auto Expanding
· Automated failover for master in less
 than 30 seconds
· Master + up to 15 Aurora Read
 Replicas serve reads
· Support for Cross Region Replication
```

### p434 — Aurora DB Cluster  `[content]`

```
Aurora DB Cluster
   Writer Endpoint               client
Pointing to the master
                                                   Reader Endpoint
                                             Connection Load Balancing
                                                                               Auto Scaling
                              W  R  R  R  R                                 R
© Stephane Maarek                   Shared storage Volume ­ Auto Expanding
```

### p435 — Aurora Endpoints  `[content]`

```
   Aurora Endpoints
       · Endpoint = Host Address + Port
       · Cluster Endpoint (Writer Endpoint)
              · Connects to the current primary DB instance in the Aurora cluster
              · Used for all write operations in the DB cluster (inserts, updates, deletes, and queries)
       · Reader Endpoint
              · Provides load-balancing for read only connections to all Aurora Replicas in the Aurora cluster
              · Used only for read operations (queries)
       · Custom Endpoint
              · Represents a set on DB instances that you choose in the Aurora cluster
              · Used when you want to connect to different subsets of DB instances with different capacities and
                 configurations (e.g., different DB parameter group)
       · Instance Endpoint
              · Connects to a specific DB instance in the Aurora cluster
              · Used when you want to diagnosis and fine tune a specific DB instance
```

### p436 — Aurora ­ Custom Endpoints  `[content]`

```
Aurora ­ Custom Endpoints
· Define a subset of Aurora Instances as a Custom Endpoint
· Example: Run analytical queries on specific replicas
· The Reader Endpoint is generally not used after defining Custom Endpoints
                                Client     Queries       Analytical Queries
                                                                               Custom Endpoint
Writer Endpoint                         Reader Endpoint
                             db.r3.large db.r3.large db.r5.2xlarge db.r5.2xlarge
                          W  R          R           R    R
© Stephane Maarek            Shared Storage Volume
```

### p437 — Aurora Logs                                   Amazon Aurora  `[content]`

```
   Aurora Logs                                   Amazon Aurora
     · You can monitor the following types       Log Files  ...
       of Aurora MySQL log files:
                                                 publish    download
           · Error log
           · Slow query log                                                              User
           · General log                         CloudWatch Logs
           · The audit log
     · These log files are either downloaded or
       published to CloudWatch Logs
```

### p438 — Troubleshooting RDS & Aurora Performance  `[content]`

```
Troubleshooting RDS & Aurora Performance
· Performance Insights: find issues by waits, SQL statements, hosts and users
                   SQL Statements              Users
· CloudWatch Metrics: CPU, Memory, Swap Usage
· Enhanced Monitoring Metrics: at host level, process view, per-second metric
· Slow Query logs
```

### p439 — Aurora Serverless                                  Client  `[content]`

```
   Aurora Serverless                                  Client
                                        Proxy Fleet
     · Automated database         (managed by Aurora)
       instantiation and auto-
       scaling based on actual  Shared storage Volume
       usage
     · Good for infrequent,
       intermittent or
       unpredictable workloads
     · No capacity planning
       needed
     · Pay per second, can be
       more cost-effective
```

### p440 — Aurora Serverless ­ Data API                                        Application  `[content]`

```
Aurora Serverless ­ Data API                                        Application
· Access Aurora Serverless DB with a simple        HTTP API Calls
 API endpoint (no JDBC connection needed)          (without DB credentials)
· Secure HTTPS endpoint to run SQL
 statements
· No persistent DB connections management
     · Users must be granted permissions to Data                     transparent
       API and Secrets Manager (where credentials                    allow / deny
       are checked)
                                                    Secrets
© Stephane Maarek                                  Manager
                                                                                 Aurora
                                                                               Serverless
```

### p441 — RDS Proxy for Aurora  `[content]`

```
RDS Proxy for Aurora
Users               Application   Lambda                               RDS Proxy        Aurora
                   Load Balancer  Function                                        Primary Instance
                                                                                   (Read & Write)
· Ability to create an additional read-only endpoint that connects to
 Aurora Read Replicas only
                    Lambda                               RDS Proxy                Aurora Primary Instance
                   Functions                       Read-only endpoint                  (Read & Write)
                                  read only endpoint                                Aurora Read
                                                                                      Replica 1
                                                                                  Aurora Read
                                                                                    Replica 2
```

### p442 — Global Aurora                                                        us-east-1 - PRIMARY region  `[content]`

```
Global Aurora                                                        us-east-1 - PRIMARY region
· Aurora Cross Region Read Replicas                               Applications
                                                                  Read / Write
    · Useful for disaster recovery
    · Simple to put in place                                                          replication
· Aurora Global Database (recommended)                               eu-west-1 - SECONDARY region
    · 1 Primary Region (read / write)                             Applications
    · Up to 10 secondary (read-only) regions, replication lag is  Read Only
      less than 1 second
    · Up to 16 Read Replicas per secondary region
    · Helps for decreasing latency
    · Promoting another region (for disaster recovery) has an
      RTO of < 1 minute
    · Ability to manage the RPO in Aurora for PostgreSQL
```

### p443 — Aurora Global ­ Write Forwarding  `[content]`

```
Aurora Global ­ Write Forwarding
· Enables Secondary DB Clusters to                                           replication
forward SQL statements that                                  eu-central-1
perform write operations to the               write              Secondary
                                                                 DB Cluster
Primary DB Cluster                     Users                    (Read only)
· Data is always changed first on the         forward write
 Primary DB Cluster, then replicated
 to the Secondary DB Clusters
· Primary DB Cluster always has an                           us-east-2
 up-to-date copy of all data
                                                                  Primary
· Reduces the number of endpoints to                            DB Cluster
 manage
```

### p444 — Convert RDS to Aurora  `[content]`

```
Convert RDS to Aurora
                                    snapshot                              restore
                   RDS DB Instance            DB Snapshot                              Aurora DB Instance
                                    New replica                           promote
RDS DB Instance                                      Aurora Read Replica           Aurora DB Instance
```

### p483 — AWS Kinesis Data Firehose  `[content]`

```
   AWS Kinesis Data Firehose
      · Fully Managed Service, no administration
      · Near Real Time (Buffer based on time and size, optionally can be disabled)
      · Load data into Redshift / Amazon S3 / OpenSearch / Splunk
      · Automatic scaling
      · Supports many data formats
      · Data Conversions from JSON to Parquet / ORC (only for S3)
      · Data Transformation through AWS Lambda (ex: CSV => JSON)
      · Supports compression when target is Amazon S3 (GZIP, ZIP, and SNAPPY)
      · Only GZIP is the data is further loaded into Redshift
      · Pay for the amount of data going through Firehose
      · Spark / KCL do not read from KDF
```

### p485 — Firehose Buffer Sizing  `[content]`

```
   Firehose Buffer Sizing
      · Firehose accumulates records in a buffer
      · The buffer is flushed based on time and size rules
      · Buffer Size (ex: 32MB): if that buffer size is reached, it's flushed
      · Buffer Time (ex: 2 minutes): if that time is reached, it's flushed
      · Firehose can automatically increase the buffer size to increase throughput
      · High throughput => Buffer Size will be hit
      · Low throughput => Buffer Time will be hit
```

### p487 — Amazon Managed Service for Apache Flink  `[content]`

```
Amazon Managed Service for Apache Flink
· Previously named: Kinesis Data Analytics for Apache Flink
· Flink (Java, Scala or SQL) is a framework for processing data streams
                   Kinesis Data
                     Streams
                   Amazon MSK      Amazon Managed Service
                   (Apache Kafka)       for Apache Flink
· Run any Apache Flink application on a managed cluster on AWS
· Provisioned compute resources, parallel computation, automatic scaling
· Application backups (implemented as checkpoints and snapshots)
· Use any Apache Flink programming features to transform data
· Important: Flink does not read from Amazon Data Firehose
```

### p488 — Full Data Engineering Pipeline  `[content]`

```
Full Data Engineering Pipeline
Real-Time Layer
                                           Manage Service
                                           for Apache Flink
                   producers                       Amazon EC2
                                   Amazon Kinesis
                                    Data Streams
                   producers                                      Amazon S3          Amazon Redshift
                                                      Amazon
                                                   Data Firehose
                                                                  Amazon OpenSearch
                                                                          Service
```

### p491 — Amazon Managed Streaming for Apache  `[content]`

```
   Amazon Managed Streaming for Apache
   Kafka (Amazon MSK)
     · Alternative to Amazon Kinesis
     · Fully managed Apache Kafka on AWS
           · Allow you to create, update, delete clusters
           · MSK creates & manages Kafka brokers nodes & Zookeeper nodes for you
           · Deploy the MSK cluster in your VPC, multi-AZ (up to 3 for HA)
           · Automatic recovery from common Apache Kafka failures
           · Data is stored on EBS volumes for as long as you want
     · MSK Serverless
           · Run Apache Kafka on MSK without managing the capacity
           · MSK automatically provisions resources and scales compute & storage
```

### p492 — Apache Kafka at a high level  `[content]`

```
Apache Kafka at a high level
                                MSK Cluster                replication                                                                                                                                   EMR
                                                                                                                                                                                                         S3
Kinesis                                         replication  Broker 2                                                                                                                                    SageMaker
    IoT                                                                                                                                                                                                  Kinesis
   RDS             Producers    Write to topic               Poll from topic  Consumers                                                                                                                  RDS
           Etc...  (your code)                                                (your code)                                                                                                        Etc...
                                      Broker 1
                                                             Broker 3
```

### p493 — Kinesis Data Streams vs. Amazon MSK  `[content]`

```
Kinesis Data Streams vs. Amazon MSK
                   Kinesis Data Streams  Amazon MSK
· 1 MB message size limit                · 1MB default, configure for higher (ex: 10MB)
· Data Streams with Shards               · Kafka Topics with Partitions
· Shard Splitting & Merging              · Can only add partitions to a topic
· TLS In-flight encryption               · PLAINTEXT or TLS In-flight Encryption
· KMS at-rest encryption                 · KMS at-rest encryption
```

### p494 — Amazon MSK Consumers  `[content]`

```
Amazon MSK Consumers
                   Amazon MSK   Kinesis Data Analytics
                                for Apache Flink
                                AWS Glue
                                Streaming ETL Jobs
                                Powered by Apache Spark Streaming
                                Lambda
                               Applications Running on
                               Amazon EC2 ECS  EKS
```

### p501 — Amazon EMR  `[content]`

```
   Amazon EMR
     · EMR stands for "Elastic MapReduce"
     · EMR helps creating Hadoop clusters (Big Data) to analyze and process
       vast amount of data
     · The clusters can be made of hundreds of EC2 instances
     · Also supports Apache Spark, HBase, Presto, Flink...
     · EMR takes care of all the provisioning and configuration of EC2
     · Auto-scaling with CloudWatch
     · Use cases: data processing, machine learning, web indexing, big data...
```

### p502 — EMR ­ Integrations  `[content]`

```
EMR ­ Integrations
EMR
                                                Read from DynamoDB    DynamoDB
                   EC2                EC2                             S3 (EMRFS)
                                                                      Permanent Storage
                               EBS Volume       EMRFS                 Server-side encryption
                               (HDFS)           (native integration)
                   EBS Volume
                   (HDFS)
                   Temporary Storage
                               VPC ­ Single AZ
```

### p503 — Amazon EMR ­ Node types & purchasing  `[content]`

```
   Amazon EMR ­ Node types & purchasing
     · Master Node: Manage the cluster, coordinate, manage health ­ long running
     · Core Node: Run tasks and store data ­ long running
     · Task Node (optional): Just to run tasks ­ usually Spot
     · Purchasing options:
           · On-demand: reliable, predictable, won't be terminated
           · Reserved (min 1 year): cost savings (EMR will automatically use if available)
           · Spot Instances: cheaper, can be terminated, less reliable
     · Can have long-running cluster, or transient (temporary) cluster
```

### p504 — Amazon EMR ­ Instance Configuration  `[content]`

```
Amazon EMR ­ Instance Configuration
· Uniform instance groups: select  · Instance fleet: select target
 a single instance type and         capacity, mix instance types and
 purchasing option for each         purchasing options
 node
```

### p506 — AWS Glue  `[content]`

```
AWS Glue
· Managed extract, transform, and load (ETL) service
· Useful to prepare and transform data for analytics
· Fully serverless service
                   S3 Bucket           Glue ETL
                              Extract             Load
Amazon RDS                             Transform        Redshift
                                                        Data Warehouse
```

### p507 — Glue Data Catalog  `[content]`

```
Glue Data Catalog
         · Glue Data Catalog: catalog of datasets
                                      Glue Jobs (ETL)
         Amazon S3      Writes Metadata                                        Amazon Athena
         Amazon RDS                                             Data discovery
     Amazon DynamoDB
                         AWS Glue            AWS Glue           Amazon
                  JDBC  Data Crawler       Data Catalog         Redshift
                                                                Spectrum
© Stephane Maarek                        Database Database
                                         Tables        Tables
                                         (Metadata) (Metadata)
                                                                Amazon EMR
```

### p508 — Redshift Overview  `[content]`

```
   Redshift Overview
     · Redshift is based on PostgreSQL, but it's not used for OLTP
     · It's OLAP ­ online analytical processing (analytics and data warehousing)
     · 10x better performance than other data warehouses, scale to PBs of data
     · Columnar storage of data (instead of row based)
     · Massively Parallel Query Execution (MPP)
     · Two modes: Provisioned cluster or Serverless cluster
     · Has a SQL interface for performing the queries
     · BI tools such as AWS Quicksight or Tableau integrate with it
```

### p509 — Redshift Continued...  `[content]`

```
   Redshift Continued...
     · Data is loaded from S3, Kinesis Firehose, DynamoDB, DMS...
     · Based on node type: up to 100+ nodes, up to 16 TB of space per node
     · Can provision multiple nodes, with Multi-AZ only for some clusters
     · Leader node: for query planning, results aggregation
     · Compute node: for performing the queries, send results to leader
     · Backup & Restore, Security VPC / IAM / KMS, Monitoring
     · Redshift Enhanced VPC Routing: COPY / UNLOAD goes through VPC
     · Redshift is provisioned, so it's worth it when you have a sustained usage
       (use Athena if the queries are sporadic instead)
```

### p510 — Redshift ­ Snapshots & DR  `[content]`

```
   Redshift ­ Snapshots & DR
     · Snapshots are point-in-time backups of a cluster, stored internally in S3
     · Snapshots are incremental (only what has changed is saved)
     · You can restore a snapshot into a new cluster
     · Automated: every 8 hours, every 5 GB, or on a schedule. Set retention
     · Manual: snapshot is retained until you delete it
     · You can configure Amazon Redshift to automatically copy snapshots
       (automated or manual) of a cluster to another AWS Region
```

### p511 — Cross-Region Snapshot Copy for an KMS-  `[content]`

```
Cross-Region Snapshot Copy for an KMS-
Encrypted Redshift
                            Source      copy to         Destination
                                       eu-west-2
                   us-east-1                      eu-west-2
                             Redshift                       Redshift
                   Redshift Snapshot                           Redshift Snapshot
                       (encrypted)                                 (encrypted)
                   KMS Key - A                    KMS Key - B
                                                     snapshot copy grant
                   Enables Redshift to perform encryption operations in the destination Region
```

### p512 — Redshift Spectrum                                      Query  SELECT COUNT (*), ...  `[content]`

```
Redshift Spectrum                                      Query  SELECT COUNT (*), ...
                                                              FROM S3.EXT_TABLE
                                                              GROUP BY ...
                                                          JDBC/ODBC
· Query data that is already in                        Amazon Redshift Cluster
 S3 without loading it
                                                              Leader Node
· Must have a Redshift cluster
 available to start the query
· The query is then submitted Compute Nodes
to thousands of Redshift
Spectrum nodes                   Redshift Spectrum     2      ....
                                                    1                           N
                                 Amazon S3
```

### p513 — Redshift Workload Management (WLM)  `[content]`

```
Redshift Workload Management (WLM)
      · Enables you to flexibly manage queries'                Admin                   User
        priorities within workloads
                                                      system          short-running
      · Example: prevent short, fast-running queries  queries            queries
        from getting stuck behind long-running
        queries                                                       Long-running
                                                                          query
      · Define multiple query queues (Superuser
        queue, User-defined queues)                                   Amazon Redshift
      · Route queries to the appropriate queues at    Superuser       Short-running Long-running
        runtime                                         Queue
                                                                      Queue            Queue
      · Automatic WLM ­ queues and resources
        managed by Redshift                                           WLM
      · Manual WLM ­ queues and resources
        managed by you
```

### p514 — Redshift Concurrency Scaling                Users  `[content]`

```
Redshift Concurrency Scaling                Users
· Enables you to provide consistently fast  Amazon Redshift
 performance with virtually unlimited
 concurrent users and queries               Redshift Cluster  Concurrency-Scaling
                                                 Nodes                Cluster
· Redshift automatically adds additional
 cluster capacity (Concurrency-Scaling                                Nodes
 Cluster) to process an increase in
 requests                                                                  ...
· Ability to decide which queries sent to
 the concurrency-Scaling Cluster using
 WLM
· Charged per second
```

### p515 — DocumentDB  `[content]`

```
   DocumentDB
     · Aurora is an "AWS-implementation" of PostgreSQL / MySQL ...
     · DocumentDB is the same for MongoDB (which is a NoSQL database)
     · MongoDB is used to store, query, and index JSON data
     · Similar "deployment concepts" as Aurora
     · Fully Managed, highly available with replication across 3 AZ
     · DocumentDB storage automatically grows in increments of 10GB
     · Automatically scales to workloads with millions of requests per seconds
```

### p516 — DocumentDB ­ Pricing                                    1. On-demand Instances  `[content]`

```
   DocumentDB ­ Pricing                                    1. On-demand Instances
     · Pay for what you use, no upfront costs  Instance    Instance    Instance
     · On-demand Instances (per second with     (replica)   (replica)  (primary)
       minimum of 10 minutes)
                                               2. Database I/O
     · Database I/O ­ amount of I/O used                             3. Database Storage
       when read and write (per million I/Os)
                                                       Database Storage
     · Database Storage (per GB/month)
     · Backup Storage (per GB/month)                                 4. Backup Storage
© Stephane Maarek                                          Amazon S3
```

### p519 — Amazon Athena                                                                      load data  `[content]`

```
   Amazon Athena                                                                      load data
      · Serverless query service to analyze data stored in Amazon S3         S3 Bucket
      · Uses standard SQL language to query the files (built on Presto)
      · Supports CSV, JSON, ORC, Avro, and Parquet                                    Query & Analyze
      · Pricing: $5.00 per TB of data scanned
      · Commonly used with Amazon Quicksight for                                         Amazon
                                                                                         Athena
        repor ting/dashboards
                                                                                      Reporting & Dashboards
      · Use cases: Business intelligence / analytics / reporting, analyze &
        query VPC Flow Logs, ELB Logs, CloudTrail trails, etc...                           Amazon
                                                                                         QuickSight
      · Exam Tip: analyze data in S3 using serverless SQL, use Athena
```

### p520 — Amazon Athena ­ Performance Improvement  `[content]`

```
   Amazon Athena ­ Performance Improvement
      · Use columnar data for cost-savings (less scan)
            · Apache Parquet or ORC is recommended
            · Huge performance improvement
            · Use Glue to convert your data to Parquet or ORC
      · Compress data for smaller retrievals (bzip2, gzip, lz4, snappy, zlip, zstd...)
      · Partition datasets in S3 for easy querying on virtual columns
            · s3://yourBucket/pathToTable
                                /<PARTITION_COLUMN_NAME>=<VALUE>
                                  /<PARTITION_COLUMN_NAME>=<VALUE>
                                     /<PARTITION_COLUMN_NAME>=<VALUE>
                                       /etc...
            · Example: s3://athena-examples/flight/parquet/year=1991/month=1/day=1/
      · Use larger files (> 128 MB) to minimize overhead
```

### p521 — Amazon Athena ­ Federated Query  `[content]`

```
Amazon Athena ­ Federated Query
· Allows you to run SQL queries across                     S3 Bucket       Amazon
 data stored in relational, non-relational,   ElastiCache                   Athena
 object, and custom data sources (AWS        DocumentDB
 or on-premises)                              DynamoDB                      Lambda
· Uses Data Source Connectors that run                                      (Data Source
 on AWS Lambda to run Federated                                              Connector)
 Queries (e.g., CloudWatch Logs,
 DynamoDB, RDS, ...)                                                  HBase in EMR
· Store the results back in Amazon S3                                    Database
                                                                      (On-Premises)
                                             Redshift  Aurora SQL Server MySQL
```

### p522 — Amazon QuickSight  `[content]`

```
   Amazon QuickSight
      · Serverless machine learning-powered business intelligence service to create
         interactive dashboards
      · Fast, automatically scalable, embeddable, with per-session pricing
      · Use cases:
             · Business analytics
             · Building visualizations
             · Perform ad-hoc analysis
             · Get business insights using data
      · Integrated with RDS, Aurora,
        Athena, Redshift, S3...
      · In-memory computation using SPICE
        engine if data is imported into QuickSight
      · Enterprise edition: Possibility to setup
         Column-Level security (CLS)
                                                                                               https://aws.amazon.com/quicksight/
```

### p523 — QuickSight Integrations  `[content]`

```
QuickSight Integrations
Data Sources (AWS Services)
                                  QuickSight                     On-Premises
                                                              Databases (JDBC)
RDS     Aurora Redshift                                Data Sources (Imports)
Athena  S3 OpenSearch                                              ELF & CLF
                                                                 (Log Format)
                                  Data Sources (SaaS)
                      Timestream
```

### p524 — QuickSight ­ Dashboard & Analysis  `[content]`

```
   QuickSight ­ Dashboard & Analysis
     · Define Users (standard versions) and Groups (enterprise version)
           · These users & groups only exist within QuickSight, not IAM !!
     · A dashboard...
           · is a read-only snapshot of an analysis that you can share
           · preserves the configuration of the analysis (filtering, parameters, controls, sort)
     · You can share the analysis or the dashboard with Users or Groups
     · To share a dashboard, you must first publish it
     · Users who see the dashboard can also see the underlying data
```

### p525 — Full Data Engineering Pipeline  `[content]`

```
Full Data Engineering Pipeline
Analytics layer
                                 Hadoop / Spark / Hive...
                   Amazon EMR
                                   Data Warehousing
                        Redshift /
                   Redshift Spectrum
                   Amazon Athena                   Visualization
                       Serverless  Amazon QuickSight
```

### p527 — Comparison of warehousing technologies  `[content]`

```
   Comparison of warehousing technologies
      · EMR
            · Need to use Big Data tools such as Apache Hive, Spark
            · One long-running cluster, many jobs, with auto-scaling, or one cluster per job?
            · Purchasing options ­ Spot, On Demand, Reserved Instances
            · Can access data in DynamoDB and / or S3
            · Scratch data on EBS disks (HDFS) and long term storage in S3 (EMRFS)
      · Athena
            · Simple queries and aggregations, data must live in S3
            · Serverless, simple SQL queries, out-of-the-box queries for many services (cost & billing..)
            · Audit queries through CloudTrail
      · Redshift
            · Advanced SQL queries, must provision servers
            · Can leverage Redshift Spectrum for serverless queries on S3
```

### p618 — Amazon S3 File Gateway  `[content]`

```
Amazon S3 File Gateway
· Configured S3 buckets are accessible using the NFS and SMB protocol
· Most recently used data is cached in the file gateway
· Supports S3 Standard, S3 Standard IA, S3 One Zone A, S3 Intelligent Tiering
· Transition to S3 Glacier using a Lifecycle Policy
· Bucket access using IAM roles for each File Gateway
· SMB Protocol has integration with Active Directory (AD) for user authentication
                   Corporate                                                                   AWS Cloud .
                   Data Center
                                                            S3 Standard             Lifecycle
                                                     HTTPS  S3 Standard-IA          policy
                                                            S3 One Zone-IA
                                NFS or SMB                  S3 Intelligent-Tiering
                   Application              S3 File                                            S3 Glacier
                   Server                   Gateway
```

### p619 — Volume Gateway  `[content]`

```
Volume Gateway
· Block storage using iSCSI protocol backed by S3
· Backed by EBS snapshots which can help restore on-premises volumes!
· Cached volumes: low latency access to most recent data
· Stored volumes: entire dataset is on premise, scheduled backups to S3
                   Corporate                                    AWS Cloud
                   Data Center                                   Region
                                iSCSI                    HTTPS
                   Application           Volume Gateway         S3 Bucket  Amazon EBS
                     Server                                                 Snapshots
```

### p620 — Tape Gateway  `[content]`

```
Tape Gateway
· Some companies have backup processes using physical tapes (!)
· With Tape Gateway, companies use the same processes but, in the cloud
· Virtual Tape Library (VTL) backed by Amazon S3 and Glacier
· Back up data using existing tape-based processes (and iSCSI interface)
· Works with leading backup software vendors
                         Corporate                          AWS Cloud
                         Data Center                         Region
                          iSCSI        Media         HTTPS
                                      Changer
                   Backup
                   Server             Tape     Tape         Virtual Tapes  Archived Tapes
                                                              stored in        stored in
                                      Drive Gateway          Amazon S3
                                                                           Amazon Glacier
```

### p621 — AWS Storage Gateway  `[content]`

```
AWS Storage Gateway
On-Premises                                                                            AWS Cloud
                     NFS/SMB
User/group file shares             File Gateway                                              Amazon S3       Any S3 Storage Class
                                                                                        excluding Glacier &    Including Glacier
                                     local cache                                       Glacier Deep Archive
                        iSCSI                           Encryption in Transit
                                                     Internet or Direct Connect
Application Server                 Volume Gateway                                      Amazon S3                                    AWS EBS
                                                                      Storage Gateway
                                        local cache
                                                                                                     Eject from backup application
                        iSCSI VTL
Backup Application                 Tape Gateway                                        Amazon S3                 Tape Archive
                                                                                       Tape Library                 Glacier &
                                      local cache
                                                                                                             Glacier Deep Archive
Gateway Deployment Options
VM(VMware, Hyper-V, KVM)
```

### p622 — File Gateway: Extensions  `[content]`

```
File Gateway: Extensions
                        Corporate                      Amazon S3    S3 Events  Lambda
                        data center
                                                               CRR             Athena
                           NFS / SMB                   Amazon S3               Redshift Spectrum
                               File Gateway Appliance                          EMR
                        VPC
                          NFS / SMB
                               File Gateway Appliance
```

### p624 — File Gateway: Backup and Lifecycle Policies  `[content]`

```
   File Gateway: Backup and Lifecycle Policies
```

### p625 — File Architectures: Other possibilities  `[content]`

```
   File Architectures: Other possibilities
     · Amazon S3 Object Versioning
           · Ability to store multiple object versions as they are modified
           · Helpful to restore a file to a previous version
           · Could restore an entire file system to a previous version
           · Must use the "RefreshCache" API on the Gateway to be notified of restore
     · Amazon S3 Object Lock
           · Enables to have the File Gateway for Write Once Read Many (WORM) data
           · If there are file modifications or renames in the file share clients, the file gateway
             creates a new version of the object without affecting priori versions, and the
             original locked version will remain unchanged
```

### p631 — DMS ­ Database Migration Service                  Source DB  `[content]`

```
DMS ­ Database Migration Service                  Source DB
· Quickly and securely migrate databases to       EC2 instance
  AWS, resilient, self healing                    Running DMS
· The source database remains available           Target DB
  during the migration
· Supports:
    · Homogeneous migrations: ex Oracle to
       Oracle
    · Heterogeneous migrations: ex Microsoft SQL
       Server to Aurora
· Continuous Data Replication using CDC
· You must create an EC2 instance to
  perform the replication tasks
```

### p632 — DMS Sources and Targets  `[content]`

```
DMS Sources and Targets
SOURCES:                            TARGETS:
                                    · On-premises and EC2 instances
· On-premises and EC2 instances
 databases: Oracle, MS SQL Server,    databases: Oracle, MS SQL Server,
 MySQL, MariaDB, PostgreSQL,          MySQL, MariaDB, PostgreSQL, SAP
 MongoDB, SAP, DB2                  · Amazon RDS including Aurora
                                    · Amazon Redshift
· Azure: Azure SQL Database         · Amazon DynamoDB
                                    · Amazon S3
· Amazon RDS: all including         · OpenSearch Service
 Aurora                             · Kinesis Data Streams
                                    · DocumentDB
· Amazon S3
· DocumentDB
```

### p633 — AWS Schema Conversion Tool (SCT)  `[content]`

```
AWS Schema Conversion Tool (SCT)
· Convert your Database's Schema from one engine to another
· Example OLTP: (SQL Server or Oracle) to MySQL, PostgreSQL, Aurora
· Example OLAP: (Teradata or Oracle) to Amazon Redshift
                   Source DB  DMS + SCT  Target DB (different engine)
· You do not need to use SCT if you are migrating the same DB engine
    · Ex: on-premises PostgreSQL => RDS PostgreSQL
    · The DB engine is still PostgreSQL (RDS is the platform)
```

### p644 — All AWS Multi Region  `[content]`

```
All AWS Multi Region
                   AWS Cloud                active            active  AWS Cloud
                        ELB                         Route 53                ELB
                   EC2 Auto Scaling                                   EC2 Auto Scaling           failover
                     (production)                                       (production)
                                            Data Replication
                   Aurora Global (primary)                            Aurora Global (secondary)
```

### p645 — Disaster Recovery Tips  `[content]`

```
   Disaster Recovery Tips
          · Backup
                   · EBS Snapshots, RDS automated backups / Snapshots, etc...
                   · Regular pushes to S3 / S3 IA / Glacier, Lifecycle Policy, Cross Region Replication
                   · From on-premises: Snowball or Storage Gateway
          · High Availability
                   · Use Route53 to migrate DNS over from Region to Region
                   · RDS Multi-AZ, ElastiCache Multi-AZ, EFS, S3
                   · Site to Site VPN as a recovery from Direct Connect
          · Replication
                   · RDS Replication (Cross Region), AWS Aurora + Global Database
                   · Database replication from on-premises to RDS
                   · Storage Gateway
          · Automation
                   · CloudFormation / Elastic Beanstalk to re-create a whole new environment
                   · Recover / Reboot EC2 instances with CloudWatch if alarms fail
                   · AWS Lambda functions for customized automations
          · Chaos
                   · Netflis has a "simian-army" randomly terminating EC2
```

### p646 — AWS Fault Injection Simulator (FIS)  `[content]`

```
AWS Fault Injection Simulator (FIS)
· A fully managed service for running fault injection experiments on AWS workloads
· Based on Chaos Engineering ­ stressing an application by creating disruptive events
  (e.g., sudden increase in CPU or memory), observing how the system responds, and
  implementing improvements
· Helps you uncover hidden bugs and performance bottlenecks
· Supports the following AWS services: EC2, ECS, EKS, RDS...
· Use pre-built templates that generate the desired disruptions
                                              Resources  Monitoring
                   create              start
                                              EC2  ECS   CloudWatch
AWS Fault Injection        Experiment                                       Stop                    View
      Simluator             Template                                   Experiment                  Results
                                              EKS  RDS   EventBridge  (stop if complete or    (identify performance,
                                                                      an alarm is triggered)       observability,
                                                                                                or resiliency issues)
```

### p653 — AWS Backup  `[content]`

```
   AWS Backup
      · Fully managed service
      · Centrally manage and automate backups across AWS services
      · No need to create custom scripts and manual processes
      · Supported services:
            · Amazon EC2 / Amazon EBS
            · Amazon S3
            · Amazon RDS (all DBs engines) / Amazon Aurora / Amazon DynamoDB
            · Amazon DocumentDB / Amazon Neptune
            · Amazon EFS / Amazon FSx (Lustre & Windows File Server)
            · AWS Storage Gateway (Volume Gateway)
      · Supports cross-region backups
      · Supports cross-account backups
```

### p655 — AWS Backup  `[content]`

```
AWS Backup
                                                 Assign AWS Resources
                                            EC2  EBS                   S3
                   Create Backup Plan       RDS DynamoDB DocumentDB Automatically
                     (frequency, retention                                                           backed up to
                           policy)
AWS Backup                                                                                                         Amazon S3
                                            EFS  Aurora Neptune
                                            FSx  Storage
                                                 Gateway
```

### p656 — AWS Backup Vault Lock                                        backup  `[content]`

```
   AWS Backup Vault Lock                                        backup
      · Enforce a WORM (Write Once Read Many)                  Backup Vault Lock Policy
        state for all the backups that you store in            Backups can't be deleted
        your AWS Backup Vault
      · Additional layer of defense to protect your
        backups against:
            · Inadvertent or malicious delete operations
            · Updates that shorten or alter retention periods
      · Even the root user cannot delete backups
        when enabled
```

### p787 — Question 3 ­ Final Architecture  `[question-diagram]`

```
Question 3 ­ Final Architecture
CORS is a Browser based security
                               CORS to allow calls with Origin [bucketname].s3.website-[region].amazonaws.com
                               Using the header Access-Control-Allow-Origin
                                POST                         API Gateway  Lambda
                                                       [restapi-id].execute-api.amazonaws.com
                                GET
                   Web Browser                                                   Public S3 Bucket
                                                           [bucketname].s3.website-[region].amazonaws.com
Visits [bucketname].s3.website-[region].amazonaws.com
Makes API calls to [restapi-id].execute-api.amazonaws.com
With Origin: [bucketname].s3.website-[region].amazonaws.com
```

### p819 — Option Group 3                                           CORRECT ANSWER F  `[content]`

```
Option Group 3                                           CORRECT ANSWER F
· E) Change the database by using Amazon DynamoDB global tables in the two
  desired Regions.
 us-east-1                                    us-west-2
DynamoDB           Active/active replication             DynamoDB
· F) Use an Aurora global database with write forwarding enabled in the second
  Region.
us-east-1                                     us-west-2
                   Replication
Aurora                                                   Aurora
                   Write forwarding
```

## identity_security — Design identity security architectures (security_gov) · 70 slides

### p10 — IAM ­ What should you know by now  `[content]`

```
   IAM ­ What should you know by now
      · Users: long term credentials
      · Groups
      · Roles: short-term credentials, uses STS
            · EC2 Instance Roles: uses the EC2 metadata service. One role at a time per instance
            · Service Roles: API Gateway, CodeDeploy, etc...
            · Cross Account roles
      · Policies
            · AWS Managed
            · Customer Managed
            · Inline Policies
      · Resource Based Policies (S3 bucket, SQS queue, etc...)
```

### p11 — IAM Policies Deep Dive  `[content]`

```
   IAM Policies Deep Dive
      · Anatomy of a policy: JSON doc with Effect,
        Action, Resource, Conditions, Policy Variables
      · Explicit DENY has precedence over ALLOW
      · Best practice: use least privilege for
        maximum security
             · Access Advisor: See permissions granted and
                when last accessed
             · Access Analyzer: Analyze resources that are
                shared with external entity
      · Navigate Examples at:
        https://docs.aws.amazon.com/IAM/latest/User
        Guide/access_policies_examples.html
```

### p12 — IAM AWS Managed Policies  `[content]`

```
   IAM AWS Managed Policies
                                 AdministratorAccess
                                                   {
                                                      "Version": "2012-10-17",
                                                      "Statement": [
                                                         {
                                                           "Effect": "Allow",
                                                           "Action": "*",
                                                           "Resource": "*"
                                                         }
                                                      ]
                                                   }
```

### p13 — IAM AWS Managed Policies  `[content]`

```
IAM AWS Managed Policies
PowerUserAccess
                       {                                   ...{
                          "Version": "2012-10-17",            "Effect": "Allow",
                          "Statement": [                      "Action": [
                             {                                   "iam:CreateServiceLinkedRole",
                                "Effect": "Allow",               "iam:DeleteServiceLinkedRole",
                                "NotAction": [                   "iam:ListRoles",
                                  "iam:*",                       "organizations:DescribeOrganization",
                                  "organizations:*",             "account:ListRegions"
                                  "account:*"                 ],
                                ],                            "Resource": "*"
                                "Resource": "*"
                             },...                         }
                                                        ]
© Stephane Maarek                                     }
                                                                             Note how "NotAction" is used instead of Deny
```

### p14 — IAM Policies Conditions  `[content]`

```
   IAM Policies Conditions
      "Condition" : { "{condition-operator}" : { "{condition-key}" : "{condition-value}" }}
      Operators:
        · String (StringEquals, StringNotEquals, StringLike...)
                  · "Condition": {"StringEquals": {"aws:PrincipalTag/job-category": "iamuser-admin"}}
                  · "Condition": {"StringLike": {"s3:prefix": [ "", "home/", "home/${aws:username}/" ]}}
        · Numeric (NumericEquals, NumericNotEquals, NumericLessThan...)
        · Date (DateEquals, DateNotEquals, DateLessThan...)
        · Boolean (Bool):
                  · "Condition": {"Bool": {"aws:SecureTransport": "true"}}
                  · "Condition": {"Bool": {"aws:MultiFactorAuthPresent": "true"}}
        · (Not)IpAddress:
                  · "Condition": {"IpAddress": {"aws:SourceIp": "203.0.113.0/24"}}
        · ArnEquals, ArnLike
        · Null: "Condition":{"Null":{"aws:TokenIssueTime":"true"}}
```

### p15 — IAM Policies Variables and Tags  `[content]`

```
   IAM Policies Variables and Tags
      Example: ${aws:username}
             · "Resource": ["arn:aws:s3:::mybucket/${aws:username}/*"]
      AWS Specific:
      · aws:CurrentTime, aws:TokenIssueTime, aws:principaltype, aws:SecureTransport,
        aws:SourceIp, aws:userid, ec2:SourceInstanceARN
      Service Specific:
      · s3:prefix, s3:max-keys, s3:x-amz-acl, sns:Endpoint, sns:Protocol...
      Tag Based:
      · iam:ResourceTag/key-name, aws:PrincipalTag/key-name...
```

### p16 — IAM Roles vs Resource Based Policies  `[content]`

```
IAM Roles vs Resource Based Policies
· Attach a policy to a resource (example: S3 bucket policy) versus
 attaching of a using a role as a proxy
   User                            Role
Account A                       Account B
                                                      Amazon S3
                                                      Account B
                         User              S3 Bucket
                     Account A               Policy
© Stephane Maarek                                     Amazon S3
                                                      Account B
```

### p17 — IAM Roles vs Resource Based Policies  `[content]`

```
   IAM Roles vs Resource Based Policies
      · When you assume a role (user, application or service), you give up your original
        permissions and take the permissions assigned to the role
      · When using a resource-based policy, the principal doesn't have to give up any
        permissions
      · Example: User in account A needs to scan a DynamoDB table in Account A
        and dump it in an S3 bucket in Account B.
      · Supported by: Amazon S3 buckets, SNS topics, SQS queues, Lambda
        functions, ECR, Backup, EFS, Glacier, AWS Artifact, Secrets Manager, ACM,
        KMS, CloudWatch Logs, API Gateway, EventBridge etc...
```

### p18 — IAM Permission Boundaries  `[content]`

```
IAM Permission Boundaries
· IAM Permission Boundaries are supported for users and roles (not groups)
· Advanced feature to use a managed policy to set the maximum permissions
  an IAM entity can get.
Example:                                    +                      = No Permissions
                   IAM Permission Boundary     IAM Permissions
                                               Through IAM Policy
```

### p19 — IAM Permission Boundaries  `[content]`

```
IAM Permission Boundaries
· Can be used in combinations of                                                  Use cases
 AWS Organizations SCP                                                            · Delegate responsibilities to non
                                                                                    administrators within their permission
                                                                                    boundaries, for example create new IAM
                                                                                    users
                                                                                  · Allow developers to self-assign policies
                                                                                    and manage their own permissions, while
                                                                                    making sure they can't "escalate" their
                                                                                    privileges (= make themselves admin)
https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html  · Useful to restrict one specific user
                                                                                    (instead of a whole account using
                                                                                    Organizations & SCP)
```

### p20 — IAM Access Analyzer  `[content]`

```
IAM Access Analyzer
· Find out which resources are shared        Zone of trust         User    Account
 externally                                               Role  S3 Bucket
                                                                           External
    · S3 Buckets                                        VPC                 Client
    · IAM Roles                                     Endpoints
    · KMS Keys
    · Lambda Functions and Layers
    · SQS queues
    · Secrets Manager Secrets
· Define Zone of Trust = AWS Account or
 AWS Organization
· Access outside zone of trusts => findings
```

### p21 — IAM Access Analyzer                                              Kinesis Data                S3 Bucket  `[content]`

```
   IAM Access Analyzer                                              Kinesis Data                S3 Bucket
                                                                      Streams
     · IAM Access Analyzer Policy Validation
                                                                                     API Calls
           · Validates your policy against IAM policy grammar and
             best practices                                         API Calls Logged
           · General warnings, security warnings, errors,           CloudTrail                  Lambda
             suggestions                                                                        Function
                                                                             review
           · Provides actionable recommendations                               logs
     · IAM Access Analyzer Policy Generation                                         generate
           · Generates IAM policy based on access activity          IAM Access                  IAM Policy
           · CloudTrail logs is reviewed to generate the policy      Analyzer
             with the fine-grained permissions and the appropriate
             Actions and Services
           · Reviews CloudTrail logs for up to 90 days
```

### p22 — Using STS to Assume a Role  `[content]`

```
Using STS to Assume a Role
      · Define an IAM Role within your                        AssumeRole API
        account or cross-account
                                              user                            AWS STS
      · Define which principals can access                                            permissions
        this IAM Role                                         temporary
                                                               security
      · Use AWS STS (Security Token                           credential
        Service) to retrieve credentials and
        impersonate the IAM Role you          Role (same or
        have access to (AssumeRole API)
                                              other account)                  IAM
      · Temporary credentials can be valid
        between 15 minutes to 12 hour
```

### p23 — Assuming a Role with STS  `[content]`

```
   Assuming a Role with STS
      · Provide access for an IAM user in one AWS account that you own to access
        resources in another account that you own
      · Provide access to IAM users in AWS accounts owned by third parties
      · Provide access for services offered by AWS to AWS resources
      · Provide access for externally authenticated users (identity federation)
      · Ability to revoke active sessions and credentials for a role
        (by adding a policy using a time statement ­ AWSRevokeOlderSessions)
      When you assume a role (user, application or service), you give up your original
      permissions and take the permissions assigned to the role
```

### p24 — Providing Access to an IAM User in Your or  `[content]`

```
Providing Access to an IAM User in Your or
Another AWS Account That You Own
· You can grant your IAM users permission to switch to roles within your AWS
  account or to roles defined in other AWS accounts that you own.
                      User        Role    Terminate EC2 Instance
                   Account A  Account A*
· Benefits:
    · You must explicitly grant your users permission to assume the role.
    · Your users must actively switch to the role using the AWS Management Console or
       assume the role using the AWS CLI or AWS API
    · You can add multi-factor authentication (MFA) protection to the role so that only users
       who sign in with an MFA device can assume the role
    · Least privilege + auditing using CloudTrail
```

### p26 — Providing Access to AWS Accounts Owned by  `[content]`

```
   Providing Access to AWS Accounts Owned by
   Third Parties
     · Zone of trust = accounts, organizations that you own
     · Outside Zone of Trust = 3rd parties
     · Use IAM Access Analyzer to find out which resources are exposed
     · For granting access to a 3rd party:
           · The 3rd party AWS account ID
           · An External ID (secret between you and the 3rd party)
                  · To uniquely associate with the role between you and 3rd party
                  · Must be provided when defining the trust and when assuming the role
                  · Must be chosen by the 3rd party
           · Define permissions in the IAM policy
```

### p27 — The confused deputy  `[content]`

```
The confused deputy
```

### p28 — Session Tags in STS  `[content]`

```
Session Tags in STS
· Tags that you pass when you assume an IAM Role or federate user in STS
· aws:PrincipalTag Condition
    · Compares the tags attached to the principal making the request with the tag you
      specified in the policy
    · Example: allow a principal to pass session tags only if the principal making the
      request has the specified tags
                                    sts:AssumeRole
                         with Session Tag Department=HR
User               temporary security
                       credentials
                                       S3 Bucket
                                         (hr-docs)
```

### p29 — STS Important APIs  `[content]`

```
   STS Important APIs
     · AssumeRole: access a role within your account or cross-account
     · AssumeRoleWithSAML: return credentials for users logged with SAML
     · AssumeRoleWithWebIdentity: return creds for users logged with an IdP
           · Example providers include Amazon Cognito, Login with Amazon, Facebook,
             Google, or any OpenID Connect-compatible identity provider
           · AWS recommends using Cognito instead
     · GetSessionToken: for MFA, from a user or AWS account root user
     · GetFederationToken: obtain temporary creds for a federated user,
       usually a proxy app that will give the creds to a distributed app inside a
       corporate network
```

### p30 — Identity Federation in AWS                                               login  `[content]`

```
Identity Federation in AWS                                               login
                                                                      credentials
· Give users outside of AWS permissions to access
  AWS resources in your account                               User                 Identity
                                                                                   Provider
· You don't need to create IAM Users (user
  management is outside AWS)                                  access      trust
                                                                      relationship
· Use cases:
     · A corporate has its own identity system (e.g., Active
        Directory)
     · Web/Mobile application that needs access to AWS
        resources
· Identity Federation can have many flavors:
     · SAML 2.0
     · Custom Identity Broker
     · Web Identity Federation With(out) Amazon Cognito
     · IAM Identity Center
```

### p31 — SAML 2.0 Federation  `[content]`

```
   SAML 2.0 Federation
      · Security Assertion Markup Language 2.0 (SAML 2.0)
      · Open standard used by many identity providers (e.g., ADFS)
             · Supports integration with Microsoft Active Directory Federations Services (ADFS)
             · Or any SAML 2.0­compatible IdPs with AWS
      · Access to AWS Console, AWS CLI, or AWS API using temporary credentials
             · No need to create IAM Users for each of your employees
             · Need to setup a trust between AWS IAM and SAML 2.0 Identity Provider (both ways)
      · Under-the-hood: Uses the STS API AssumeRoleWithSAML
      · SAML 2.0 Federation is the "old way", IAM Identity Center Federation is the new
        managed and simpler way
             · https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html
```

### p32 — SAML 2.0 Federation ­ AWS API Access  `[content]`

```
SAML 2.0 Federation ­ AWS API Access
Corporate (Identity Provider)                                                    AWS Cloud
Portal/Identity    1. App makes Auth. Request         4. AssumeRoleWithSAML API           Security Token
Provider (IdP)           3. SAML Assertion                                                  Service (STS)
                                                          5. Temporary Security
                                                User            Credentials                S3 Bucket
2. Authenticate
                                                      6. Access AWS APIs
 LDAP-based
Identity Store
```

### p33 — SAML 2.0 Federation ­ AWS Console Access  `[content]`

```
SAML 2.0 Federation ­ AWS Console Access
Corporate (Identity Provider)                                              AWS Cloud
                                                                                                 IAM Role
                   1. User Logs into Portal        4. Post to AWS Sign-in
                     3. SAML Assertion
Portal/Identity                                    6. Sign-in URL for            AWS Sign-in Endpointfor SAML
Provider (IdP)                                       AWS Console
                                                                                   (https://signin.aws.amazon.com/saml)
                                             User
                                                                           5. Request Temporary
                                                                           Security Credentials
2. Authenticate                                                                                  Security Token
                                                                                                  Service (STS)
 LDAP-based                                        7. Redirect
Identity Store
```

### p34 — SAML 2.0 Federation ­  `[content]`

```
SAML 2.0 Federation ­
Active Directory FS (ADFS)
Corporate (Identity Provider)                                                         AWS Cloud
                              1. User Logs into Portal                                                      IAM Role
                                 3. SAML Assertion
                                                              4. Post to AWS Sign-in
                                                        User  6. Sign-in URL for            AWS Sign-in Endpointfor SAML
                                                                AWS Console
                                                                                              (https://signin.aws.amazon.com/saml)
                                                                                      5. Request Temporary
                                                                                      Security Credentials
2. Authenticate                                                                                             Security Token
                                                                                                             Service (STS)
                                                              7. Redirect
```

### p35 — Custom Identity Broker Application  `[content]`

```
Custom Identity Broker Application
· Use only if Identity Provider is NOT compatible with SAML 2.0
· The Identity Broker Authenticates users & requests temporary credentials from AWS
· The Identity Broker must determine the appropriate IAM Role
· Uses the STS API AssumeRole or GetFederationToken
                                                                                             AWS Cloud
                   Corporate (Identity Provider)  3. Request Temporary Security Credentials   Security Token
                                                                                                Service (STS)
    Custom              1. User browse to a URL         5. Access AWS APIs
Identity Broker               4. Token or URL                 5. Redirect                    AWS Services
       2. Authenticate                            User                                                     ...
 LDAP-based
Identity Store
```

### p36 — Web Identity Federation ­ Without Cognito  `[content]`

```
Web Identity Federation ­ Without Cognito
· Not recommended by AWS      Client 3. AssumeRoleWithWebIdentity API             AWS Cloud
 ­ use Cognito instead
                                             4. Temporary Security Credentials           Security Token
                                                                                          Service (STS)
                              1. Login  2. Web Identity  5. Access AWS resources
                                             Token                                       AWS Services
                          3rd Party Identity Provider                                                 ...
                          or            OpenID Connect
                                        Compatible IdP
```

### p37 — Web Identity Federation ­ With Cognito  `[content]`

```
Web Identity Federation ­ With Cognito
· Preferred over for Web             Client                                                                                       AWS Cloud
  Identity Federation
                                                                  3. ID Token                                                              Amazon
     · Create IAM Roles using                                 4. Cognito Token                                                             Cognito
        Cognito with the least
        privilege needed                                      6.  Tempor5a.ryC7oS.geAnccuictreoistsTyoACkWreeSndreesnotuiarclses          Security Token
                                                                                                                                           Service (STS)
     · Build trust between the      1. Login 2. ID Token
        OIDC IdP and AWS                                                                                                                 AWS Services
                                 3rd Party Identity Provider
· Cognito benefits:
                                                                                                                                  ...
     · Supports anonymous users
     · Supports MFA              or  OpenID Connect
     · Data Synchronization          Compatible IdP
· Cognito replaces a Token
  Vending Machine (TVM)
```

### p38 — Web Identity Federation ­ IAM Policy  `[content]`

```
   Web Identity Federation ­ IAM Policy
     · After being authenticated with
       Web Identity Federation, you
       can identify the user with an
       IAM policy variable
     · Examples:
           · cognito-
             identity.amazonaws.com:sub
           · www.amazon.com:user_id
           · graph.facebook.com:id
           · accounts.google.com:sub
```

### p40 — What is ADFS (AD Federation Services)?  `[content]`

```
What is ADFS (AD Federation Services)?
· ADFS provides Single Sign-On across applications
· SAML across 3rd party: AWS Console, Dropbox, Office365, etc...
                   Corporate (Identity Provider)                                4. POST to AWS Sign-in     AWS Cloud
                                                                                5. Sign-in URL for AWS
                                                 1. User browse to a URL        Management Console      AWS Sign-in Endpoint for SAML
                                                       3. SAML Token
                                                                                      6. Redirect        (https://signin.aws.amazon.com/saml)
                     2. Authenticate
                                                                          User
```

### p41 — AWS Directory Services  `[content]`

```
AWS Directory Services
· AWS Managed Microsoft AD                          auth        trust                auth
    · Create your own AD in AWS, manage users       On-prem AD         AWS Managed AD
       locally, supports MFA
    · Establish "trust" connections with your on-
       premises AD
· AD Connector                                                  proxy                auth
    · Directory Gateway (proxy) to redirect to on-  On-prem AD         AD Connector
       premises AD, supports MFA
    · Users are managed on the on-premises AD
· Simple AD
    · AD-compatible managed directory on AWS
    · Cannot be joined with on-premises AD
                                                                       Simple AD
```

### p42 — AWS Directory Services                                            VPC  `[content]`

```
   AWS Directory Services                                            VPC
   AWS Managed Microsoft AD                                                         Availability Zone
       · Managed Service: Microsoft AD in your AWS VPC               Apps Domain Controllers
       · EC2 Windows Instances:
                                                                                 Availability Zone
              · EC2 Windows instances can join the domain and run
                traditional AD applications (sharepoint, etc)        Apps  AD DC AD DC
              · Seamlessly Domain Join Amazon EC2 Instances from
                Multiple Accounts & VPCs
       · Integrations:
              · RDS for SQL Server, AWS Workspaces, Quicksight...
              · AWS SSO to provide access to 3rd party applications
       · Standalone repository in AWS or joined to on-
         premises AD
       · Multi AZ deployment of AD in 2 AZ, # of DC
         (Domain Controllers) can be increased for scaling
       · Automated backups
       · Automated Multi-Region replication of your
         director y
```

### p43 — AWS Microsoft Managed AD - Integrations  `[content]`

```
AWS Microsoft Managed AD - Integrations
 RDS for             Amazon     Amazon       Amazon         Amazon  AWS              SAML
SQL Server         WorkSpaces  Quicksight    Connect                                           Through AWS SSO
                                                            WorkDocs Single-Sign On
                               AD two-way
                               Forest trust
Extend On Premise AD                        AWS Managed                        Traditional AD Applications
                                           Microsoft AD DC          .NET Apps SharePoint SQL Server
```

### p44 — Connect to on-premises AD  `[content]`

```
Connect to on-premises AD
· Ability to connect your on-      on-premises                                          VPC
  premises Active Directory to     Microsoft AD
  AWS Managed Microsoft AD                       Site-to-Site VPN
                                                 Or Direct Connect
· Must establish a Direct Connect
  (DX) or VPN connection                                                  AWS Managed
                                                                        Microsoft AD DC
· Can setup three kinds of forest                        trust
  trust:
                                                   trust                  Seamless
     · One-way trust:                                                     domain join
        AWS => on-premises         Faowr rseAqDu.emsyticnogrp.com domain
     · One-way trust:                                                                      EC2
        on-premises => AWS         Traditional AD app
     · Two-way forest trust:
        AWS ó on-premises
· Forest trust is different than
  synchronization
```

### p45 — Solution Architecture:  `[content]`

```
Solution Architecture:
Active Directory Replication
· You may want to create a replica of your AD on EC2 in the cloud to
 minimize latency of in case DX or VPN goes down
· Establish trust between the AWS Managed Microsoft AD and EC2
on-premises                                        VPC                AWS Managed
Microsoft AD                                                         Microsoft AD DC
                                        Microsoft AD on EC2
                                        Self Managed Replica  trust
                                                              trust
                      replication
         Domain:               Domain:                                      Domain:
onpremAD.example.com  onpremAD.example.com                           awsAD.example.com
```

### p46 — AWS Directory Services                                        Corporate Office  `[content]`

```
   AWS Directory Services                                        Corporate Office
   AD Connector
                                                                                                   User
     · AD Connector is a directory
        gateway to redirect directory         3. LDAP                         VPN or               1. User Credentials
        requests to your on-premises             Authentication           Direct Connect                (over SSL)
        Microsoft Active Directory
                                                                 AWS Cloud
     · No caching capability
     · Manage users solely on-premises,                                            Region
        no possibility of setting up a trust                              4. STS (AssumeRole)            Custom
     · VPN or Direct Connect                                                                          Sign-in Page
     · Doesn't work with SQL Server,                                      5. Temp. Credentials  2
                                                                                                   Availability Zone
        doesn't do seamless joining, can't                       AWS IAM    Availability Zone
        share directory
                                                                                   AD Connector AD Connector
```

### p47 — AWS Directory Services  `[content]`

```
   AWS Directory Services
   Simple AD
     · Simple AD is an inexpensive Active Directory­compatible service with
       the common directory features.
     · Supports joining EC2 instances, manage users and groups
     · Does not support MFA, RDS SQL server, AWS SSO
     · Small: 500 users, large: 5000 users
     · Powered by Samba 4, compatible with Microsoft AD
     · lower cost, low scale, basic AD compatible, or LDAP compatibility
     · No trust relationship
```

### p52 — AWS Organization - Feature Modes  `[content]`

```
   AWS Organization - Feature Modes
     · Consolidated billing features:
           · Consolidated Billing across all accounts - single payment method
           · Pricing benefits from aggregated usage (volume discount for EC2, S3...)
     · All Features (Default):
           · Includes consolidated billing features, SCP
           · Invited accounts must approve enabling all features
           · Ability to apply an SCP to prevent member accounts from leaving the org
           · Can't switch back to Consolidated Billing Features only
```

### p55 — Service Control Policies (SCP)  `[content]`

```
   Service Control Policies (SCP)
      · Define allowlist or blocklist IAM actions
      · Applied at the OU or Account level
      · Does not apply to the Management Account
      · SCP is applied to all the Users and Roles in the account, including Root user
      · The SCP does not affect Service-linked roles
            · Service-linked roles enable other AWS services to integrate with AWS Organizations
              and can't be restricted by SCPs.
      · SCP must have an explicit Allow from the root a each OU in the direct path
        to the target account (does not allow anything by default)
      · Use cases:
            · Restrict access to certain services (for example: can't use EMR)
            · Enforce PCI compliance by explicitly disabling services
```

### p57 — SCP Examples  `[content]`

```
SCP Examples
Blocklist and Allowlist strategies
                   More examples: https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_example-scps.html
```

### p58 — IAM Policy Evaluation Logic  `[content]`

```
IAM Policy Evaluation Logic
                   https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html
```

### p59 — Restricting Tags with IAM Policies                      Match All Keys  `[content]`

```
   Restricting Tags with IAM Policies                      Match All Keys
                                                           Match Any Keys
     · You can restrict specific Tags on AWS
       resources
     · Using the aws:TagKeys Condition Key
           · Validate the Tag Keys attached to a resource
             against the Tag Keys in the IAM Policy
     · Example: allow IAM users to create EBS
       Volumes only if it has the "Env" and
       "CostCenter" Tags
     · Use either ForAllValues (must have all
       keys) or ForAnyValue (must have any of
       these keys at a minimum)
```

### p60 — Using SCP to Deny a Region  `[content]`

```
   Using SCP to Deny a Region
   aws:RequestedRegion
```

### p61 — Using SCP to Restrict Creating Resources  `[content]`

```
   Using SCP to Restrict Creating Resources
   without appropriate Tags
     · Prevent IAM Users/Roles in the
       affected Member accounts from
       creating resources if they don't
       have a specific Tags
     · Example: restrict launching an
       EC2 instance if it doesn't have
       the "Project" and "CostCenter"
       Tags
```

### p65 — AWS IAM Identity Center  `[content]`

```
   AWS IAM Identity Center
   (successor to AWS Single Sign-On)
     · One login (single sign-on) for all your
         · AWS accounts in AWS Organizations
         · Business cloud applications (e.g., Salesforce, Box, Microsoft 365, ...)
         · SAML2.0-enabled applications
         · EC2 Windows Instances
     · Identity providers
         · Built-in identity store in IAM Identity Center
         · 3rd party: Active Directory (AD), OneLogin, Okta...
```

### p66 — AWS IAM Identity Center ­ Login Flow  `[content]`

```
   AWS IAM Identity Center ­ Login Flow
                                                                 AWS IAM Identity Center
```

### p67 — AWS IAM Identity Center  `[content]`

```
AWS IAM Identity Center
                                                                                          AWS Cloud
                        login  AWS IAM Identity Center                                         AWS      Windows
Browser Interface                                                                   SSO   Organization     EC2
                                                                         Permission Sets  Business Cloud Apps
                                  Store / retrieve   IAM Identity Center                  Custom SAML2.0-enabled Apps
                                  User identities    Built-in Identity Store
                                 Active Directory
                                  Users & groups
                               (On-premises, cloud)
```

### p68 — IAM Identity Center  `[content]`

```
IAM Identity Center
                                       AWS Organization
                                       Management Account  IAM Identity Center
                   OU (Development)    OU (Production)     (in Management account)
                        Dev Account A     Prod Account A    Group (Developers)
                        Dev Account B     Prod Account B
                                                              Bob Alice
                                                                          assign assign
                                                                  Permission Set
                                                                   ReadOnlyAccess
                                                                  Permission Set
                                                                       FullAccess
```

### p69 — AWS IAM Identity Center  `[content]`

```
AWS IAM Identity Center
Fine-grained Permissions and Assignments
· Multi-Account Permissions                                                      AWS Organization
     · Manage access across AWS accounts in your AWS Organization        Dev              Prod
     · Permission Sets ­ a collection of one or more IAM Policies      Account          Account
        assigned to users and groups to define AWS access                   RDS Aurora        RDS Aurora
· Application Assignments                                              IAM Role         IAM Role
     · SSO access to many SAML 2.0 business applications (Salesforce,
        Box, Microsoft 365, ...)
     · Provide required URLs, certificates, and metadata
· Attribute-Based Access Control (ABAC)                                assume           Permission Sets
                                                                                         (DB Admins)
     · Fine-grained permissions based on users' attributes stored in
        IAM Identity Center Identity Store                             Permission Sets
     · Example: cost center, title, locale, ...                        (DB Admins)
     · Use case: Define permissions once, then modify AWS access by
                                                                       Database  IAM Identity Center
        changing the attributes                                         Admins
```

### p74 — AWS Resource Access Manager (RAM)  `[content]`

```
   AWS Resource Access Manager (RAM)
      · Share AWS resources that you own with other AWS accounts
      · Share with any account or within your Organization
      · Avoid resource duplication!
      · VPC Subnets
             · Allow to have all the resources launched in the same subnets
             · Must be from the same AWS Organizations.
             · Cannot share default security groups and default VPC
             · Participants can manage their own resources in there
             · Participants can't view, modify, delete resources that belong to other participants or the owner
      · AWS Transit Gateway
      · Route 53 (Resolver Rules, DNS Firewall Rule Groups)
      · License Manager Configurations
```

### p75 — AWS Resource Access Manager (RAM)  `[content]`

```
   AWS Resource Access Manager (RAM)
     · Aurora DB Clusters
     · ACM Private Certificate Authority
     · CodeBuild Project
     · EC2 (Dedicated Hosts, Capacity Reservation)
     · AWS Glue (Catalog, Database,Table)
     · AWS Network Firewall Policies
     · AWS Resource Groups
     · Systems Manager Incident Manager (Contacts, Response Plans)
     · AWS Outposts (Outpost, Site)
```

### p76 — Resource Access Manager ­ VPC example  `[content]`

```
Resource Access Manager ­ VPC example
                   AWS Cloud ­ VPC Owner                           · Each account...
                              VPC
                                 Private subnet                    · is responsible for its own resources
                                                                   · cannot view, modify or delete
                                                                     other resources in other accounts
                                                                   · Network is shared so...
Account 1                                             Account 2 s  · Anything deployed in the VPC can
                                                                     talk to other resources in the VPC
                   EC2 ALB                       EC2
                                                                   · Applications are accessed easily
                                                                     across accounts, using private IP!
                                                                   · Security groups from other
                                                                     accounts can be referenced for
                                                                     maximum security
                                                                   · Use cases
                                                                   · Applications within the same trust
                                                                     boundaries
                                                                   · Applications with a high degree of
                                                                     interconnectivity
```

### p78 — Resource Access Manager  `[content]`

```
Resource Access Manager
Route 53 Outbound Resolver
· Helps you scale forwarding rules to your DNS in case you have
  multiple accounts and VPC
                   AWS Account - A                             AWS Account - B
                   Route 53 Resolver             1. share             VPC
                                                 2. accept                Resolver
                   Forwarding Rules              3. associate
                                                                   Outbound Endpoint
                      Domain Name     Target IP
                   example.com      172.16.0.10
                   acme.example.com 172.16.0.10
```

### p79 — Summary of Identity & Federation  `[content]`

```
   Summary of Identity & Federation
        · Users and Accounts all in AWS
        · AWS Organizations
        · AWS Control Tower to setup secure & complaint multi-account AWS environment (best practices)
        · Federation with SAML
        · Federation without SAML with a custom IdP (GetFederationToken)
        · IAM Identity Center to connect to multiple AWS Accounts (Organization) and SAML apps
        · Web Identity Federation (not recommended)
        · Cognito for most web and mobile applications (has anonymous mode, MFA)
        · AWS Directory Service:
               · Managed Microsoft AD ­ standalone or setup trust AD with on-premises, has MFA, seamless join, RDS integration
               · AD Connector ­ proxy requests to on-premises
               · Simple AD ­ standalone & cheap AD-compatible with no MFA, no advanced capabilities
        · AWS RAM to share resources (example VPC subnets)
```

### p130 — S3 Security  `[content]`

```
   S3 Security
     · User based
           · IAM policies - which API calls should be allowed for a specific user from IAM
             console
     · Resource Based
           · Bucket Policies - bucket wide rules from the S3 console - allows cross account
           · Object Access Control List (ACL) ­ finer grain
           · Bucket Access Control List (ACL) ­ less common
```

### p134 — S3 Object Lock & Glacier Vault Lock  `[content]`

```
S3 Object Lock & Glacier Vault Lock
· S3 Object Lock                                 Object
    · Adopt a WORM (Write Once Read
      Many) model
    · Block an object version deletion for a
      specified amount of time
· Glacier Vault Lock                             Vault Lock Policy
                                                 Object can't be deleted
    · Adopt a WORM (Write Once Read
      Many) model
    · Lock the policy for future edits (can no
      longer be changed)
    · Helpful for compliance and data retention
```

### p135 — S3 ­ Access Points  `[content]`

```
S3 ­ Access Points
  Users                Policy         Finance     S3 Bucket
                                    Access Point
(Finance)          Grant R/W to                                     Simple Bucket
                   /finance prefix      Sales                            Policy
  Users                             Access Point
                       Policy                       /finance/...
  (Sales)                             Analytics
                   Grant R/W to     Access Point    /sales/...
  Users             /sales prefix
(Analytics)            Policy
                     Grant R to
                   entire bucket
· Access Points simplify security management for S3 Buckets
· Each Access Point has:
    · its own DNS name (Internet Origin or VPC Origin)
    · an access point policy (similar to bucket policy) ­ manage security at scale
```

### p166 — IAM Conditions                            aws:RequestedRegion  `[content]`

```
IAM Conditions                            aws:RequestedRegion
                                          restrict the region the
                   aws:SourceIp           API calls are made to
           restrict the client IP from
      which the API calls are being made
```

### p167 — IAM Conditions                        aws:MultiFactorAuthPresent  `[content]`

```
IAM Conditions                        aws:MultiFactorAuthPresent
                                                to force MFA
                 ec2:ResourceTag
              restrict based on tags
```

### p168 — IAM for S3  `[content]`

```
   IAM for S3
     · s3:ListBucket permission applies to
         arn:aws:s3:::test
     · => bucket level permission
     · s3:GetObject, s3:PutObject,
       s3:DeleteObject applies to
         arn:awn:s3:::test/*
     · => object level permission
```

### p761 — Amazon Simple Email Service (Amazon SES)  `[content]`

```
Amazon Simple Email Service (Amazon SES)
· Fully managed service to send emails securely, globally and at scale             Users
· Allows inbound/outbound emails
· Reputation dashboard, performance insights, anti-spam feedback                   bulk emails
· Provides statistics such as email deliveries, bounces, feedback loop
                                                                        Amazon SES
  results, email open
· Supports DomainKeys Identified Mail (DKIM) and Sender Policy                       APIs
                                                                                   or SMTP
  Framework (SPF)
· Flexible IP deployment: shared, dedicated, and customer-owned IPs
· Send emails using your application using AWS Console, APIs, or SMTP
· Use cases: transactional, marketing and bulk email communications
                                                                        Application
```

### p773 — Option A  `[answer-option]`

```
Option A
· Use AWS Organizations to add each AWS account to the master account.
  Create a service control policy (SCP) that uses the `ec2:instanceType` condition
  key to prevent the launch of high-cost instance types in each account.
                              SCP             AWS ORGANIZATION  SCP             SCP
                   AWS Cloud       AWS Cloud                         AWS Cloud
```

### p774 — Option B  `[answer-option]`

```
Option B
· Attach a new customer-managed IAM policy to an IAM group in each
  account that uses the ec2:instanceType condition key to prevent the launch
  of high-cost instance types. Place all of the existing IAM users in each
  group.
                   AWS Cloud  AWS Cloud                           AWS Cloud
                                         Users in a Group Policy
```

### p780 — Note on option A  `[content]`

```
   Note on option A
      · Currently, the sample question PDF says:
      · "A is incorrect because credentials supplied by AWS SSO are temporary, so the
        application would lose permissions and have to re-login"
      · That is wrong.
      · Users created in AWS SSO have a password that doesn't change and must respect
        the password policy defined.
      · Here Option A is wrong because you can't have both users defined in AWS SSO
        and in Active Directory. SSO only allows for one Identity source (SSO, AD or IdP).
```

### p781 — Option B  `[answer-option]`

```
Option B
· Create an AWS IAM role in the organization's master account. Allow the
 AWS account of the third-party monitoring solution to assume the role.
                                   AWS Cloud  AWS Cloud
                                       AWS SSO Role           AWS Cloud
                                   AWS Master Account    3rd party monitoring
                   On Premises AD
```

### p783 — Option D                                                          CORRECT ANSWER  `[answer-option]`

```
Option D                                                          CORRECT ANSWER
· Create an AWS CloudFormation template that defines a new AWS IAM role for
  the third-party monitoring solution with the account of the third party listed in the
  trust policy. Create the IAM role across all linked AWS accounts by using a stack set.
                                              CloudFormation
                                              StackSet To deploy
                                              in all accounts
                                   AWS Cloud           AWS Cloud
                                                                  Assume role thanks to trust
                                              Stack Role
                                              AWS SSO                  AWS Cloud
                                                                  3rd party monitoring
                   On Premises AD
```

### p802 — Option A  `[answer-option]`

```
   Option A
     · In the development account:
           · Create a development IAM group with the ability to create and delete
             application infrastructure.
           · Create an IAM user for each operator and developer and assign them to the
             development group.
     · In the production account:
           · Create an operations IAM group with the ability to create and delete application
             infrastructure.
           · Create an IAM user for each operator and assign them to the operations group.
```

### p803 — Option B  `[answer-option]`

```
   Option B
      · In the development account:
            · Create a development IAM group with the ability to
              create and delete application infrastructure.
            · Create an IAM user for each developer and assign
              them to the development group.
            · Create an IAM user for each operator and assign
              them to the development group and the operations
              group in the production account.
      · In the production account:
            · Create an operations IAM group with the ability to
              create and delete application infrastructure.
```

### p804 — Option C  `[answer-option]`

```
   Option C
     · In the development account:
           · Create a shared IAM role with the ability to create and delete application
             infrastructure in the production account.
           · Create a development IAM group with the ability to create and delete
             application infrastructure.
           · Create an operations IAM group with the ability to assume the shared role.
           · Create an IAM user for each developer and assign them to the development
             group.
           · Create an IAM user for each operator and assign them to the development
             group and the operations group.
```

### p805 — Option D           CORRECT ANSWER  `[answer-option]`

```
Option D           CORRECT ANSWER
· In the development account:
    · Create a development IAM group with the ability to create and delete application
       infrastructure.
    · Create an operations IAM group with the ability to assume the shared role in the
       production account.
    · Create an IAM user for each developer and assign them to the development group.
    · Create an IAM user for each operator and assign them to the development group and
       the operations group.
· In the production account:
    · Create a shared IAM role with the ability to create and delete application infrastructure.
    · Add the development account to the trust policy for the shared role.
```

### p825 — Your AWS Certification journey  `[content]`

```
Your AWS Certification journey
Foundational                                                                Professional
Knowledge-based certification for                                           Role-based certifications that validate advanced skills
foundational understanding of AWS Cloud.                                    and knowledge required to design secure, optimized,
No prior experience needed.                                                 and modernized applications and to automate processes on AWS.
                                                                            2 years of prior AWS Cloud experience recommended.
Associate                                                                   Specialty
Role-based certifications that showcase your knowledge                      Dive deeper and position yourself as a trusted advisor to your
and skills on AWS and build your credibility as an AWS Cloud professional.  stakeholders and/or customers in these strategic areas.
Prior cloud and/or strong on-premises IT experience recommended.            Refer to the exam guides on the exam pages for recommended experience.
```

## encryption_kms — Design encryption and key management (security_gov) · 43 slides

### p88 — CloudTrail ­ Solution Architecture:  `[content]`

```
CloudTrail ­ Solution Architecture:
Delivery to S3
                     Every                                  Lifecycle Policy
                   5 minutes
                                                                              Glacier
                   SSE-S3 (default)
CloudTrail                    or SSE-KMS  S3
Delivery                           S3 Events                S3 Enhancements:
notifications                                               · Enable Versioning
                                                            · MFA Delete Protection
                                          SQS, SNS, Lambda  · S3 Lifecycle Policy (S3 IA, Glacier...)
                                                            · S3 Object Lock
SNS                           SQS                           · SSE-S3 or SSE-KMS encryption
                                                            · Feature to perform CloudTrail Log File Integrity
                                                              validation
                                                              (SHA-256 for hashing and signing)
```

### p93 — AWS KMS (Key Management Service)  `[content]`

```
   AWS KMS (Key Management Service)
      · Anytime you hear "encryption" for an AWS service, it's most likely KMS
      · Easy way to control access to your data, AWS manages keys for us
      · Fully integrated with IAM for authorization
      · Seamlessly integrated into:
            · Amazon EBS: encrypt volumes
            · Amazon S3: Server-side encryption of objects
            · Amazon Redshift: encryption of data
            · Amazon RDS: encryption of data
            · Amazon SSM: Parameter store
            · Etc...
      · KMS Keys are regional, and can only used in the region they're created in
```

### p94 — KMS ­ KMS Key Types  `[content]`

```
   KMS ­ KMS Key Types
     · Symmetric (AES-256 keys)
           · First offering of KMS, single encryption key that is used to Encrypt and Decrypt
           · AWS services that are integrated with KMS use Symmetric KMS keys
           · Necessary for envelope encryption
           · You never get access to the KMS key unencrypted (must call KMS API to use)
     · Asymmetric (RSA & ECC key pairs)
           · Public (Encrypt) and Private Key (Decrypt) pair
           · Used for Encrypt/Decrypt, or Sign/Verify operations
           · The public key is downloadable, but you can't access the Private Key unencrypted
           · Use case: encryption outside of AWS by users who can't call the KMS API
```

### p95 — Types of KMS Keys  `[content]`

```
   Types of KMS Keys
      · Customer Managed Keys
             · Create, manage and use, can enable or disable
             · Possibility of rotation policy (new key generated every year, old key preserved)
             · Can add a Key Policy (resource policy) & audit in CloudTrail
             · Leverage for envelope encryption
      · AWS Managed Keys
             · Used by AWS service (aws/s3, aws/ebs, aws/redshift)
             · Managed by AWS (automatically rotated every 1 year)
             · View Key Policy & audit in CloudTrail
      · AWS Owned Keys
             · Created and managed by AWS, use by some AWS services to protect your resources
             · Used in multiple AWS accounts, but they are not in your AWS account
             · You can't view, use, track, or audit
```

### p96 — Types of KMS Keys  `[content]`

```
Types of KMS Keys
                   KMS Key     Customer Managed Key AWS Managed Key AWS Owned Key
Can view metadata?
Can manage?
Used only for my AWS account?
Automatic Rotation             90 ­ 2560 days (365 default) Required (every 1 year) Varies
On-demand Rotation
```

### p97 — KMS Key Material Origin  `[content]`

```
   KMS Key Material Origin
      · Identifies the source of the key material in the KMS key
      · Can't be changed after creation
      · KMS (AWS_KMS) ­ default
            · AWS KMS creates and manages the key material in its own key store
      · External (EXTERNAL)
            · You import the key material into the KMS key
            · You're responsible for securing and managing this key material outside of AWS
      · Custom Key Store (AWS_CLOUDHSM)
            · AWS KMS creates the key material in a custom key store (CloudHSM Cluster)
```

### p98 — KMS Key Source ­ Custom Key Store  `[content]`

```
KMS Key Source ­ Custom Key Store
 (CloudHSM)                                                                     AWS KMS
· Integrate KMS with CloudHSM cluster as a
 Custom Key Store
· Key materials are stored in a CloudHSM                    View & manage keys    Custom Key
 cluster that you own and manage                                                Store Connector
                                                  User
· The cryptographic operations are performed
in the HSMs                                       VPC
· Use cases:                                      AZ - A                        AZ - B
    · You need direct control over the HSMs            CloudHSM Cluster
    · KMS keys needs to be stored in a dedicated  HSM                           HSM
      HSMs
                                                  At least 2 active HSMs
```

### p99 — KMS Key Source - External  `[content]`

```
KMS Key Source - External
· Import your own key material into KMS key, Bring Your Own Key (BYOK)
· You're responsible for key material's security, availability, and durability outside of AWS
· Supports both Symmetric and Asymmetric KMS keys
· Can't be used with Custom Key Store (CloudHSM)
· Manually rotate your KMS key (Automatic Key Rotation is NOT supported)
3. Encrypt Key Material                         1. Create KMS key
                                                    (EXTERNAL)
Key Material             User                                           Key Material           AWS KMS
                                                    2. Download
           +                              (Public Key & Import Token)    KMS key
 Public Key                                       4. Import
                               (Encrypted Key Material & Import Token)
           =
```

### p100 — KMS Multi-Region Keys                                                                  us-west-2  `[content]`

```
KMS Multi-Region Keys                                                                  us-west-2
                                                                  AWS KMS                 multi-Region Replica key
                       us-east-1                                                arn:aws:kms:us-west-2:111122223333:
                                                                          sync  key/mrk-1234abcd12ab34cd56ef1234567890ab
                          multi-Region Primary key                                     eu-west-1
                   arn:aws:kms:us-east-1:111122223333:                                   multi-Region Replica key
                   key/mrk-1234abcd12ab34cd56ef1234567890ab
                                                                                arn:aws:kms:eu-west-1:111122223333:
                                                                                key/mrk-1234abcd12ab34cd56ef1234567890ab
                                                                                      ap-southeast-2
                                                                                         multi-Region Replica key
                                                                                arn:aws:kms:ap-southeast-2:111122223333:
                                                                                key/mrk-1234abcd12ab34cd56ef1234567890ab
```

### p101 — KMS Multi-Region Keys  `[content]`

```
   KMS Multi-Region Keys
      · A set of identical KMS keys in different AWS Regions that can be used
        interchangeably (~ same KMS key in multiple Regions)
      · Encrypt in one Region and decrypt in other Regions (No need to re-encrypt
        or making cross-Region API calls)
      · Multi-Region keys have the same key ID, key material, automatic rotation, ...
      · KMS Multi-Region are NOT global (Primary + Replicas)
      · Each Multi-Region key is managed independently
      · Only one primary key at a time, can promote replicas into their own primary
      · Use cases: Disaster Recovery, Global Data Management (e.g., DynamoDB
        Global Tables), Active-Active Applications that span multiple Regions,
        Distributed Signing applications, ...
```

### p102 — SSM Parameter Store                               Plaintext            Applications  `[content]`

```
   SSM Parameter Store                               Plaintext            Applications
                                                     configuration
     · Secure storage for configuration and secrets                 Encrypted
     · Optional Seamless Encryption using KMS                       configuration
     · Serverless, scalable, durable, easy SDK
     · Version tracking of configurations / secrets  Check IAM         SSM Parameter
     · Security through IAM                          permissions              Store
     · Notifications with Amazon EventBridge
     · Integration with CloudFormation                              Decryption
                                                                    Service
                                                                       AWS KMS
```

### p103 — SSM Parameter Store Hierarchy  `[content]`

```
SSM Parameter Store Hierarchy
· /my-department/                GetParameters or
                                 GetParametersByPath API
    · my-app/
                                                          Dev Lambda
          · dev/                                             Function
                  · db-url                                Prod Lambda
                  · db-password                             Function
          · prod/
                  · db-url
                  · db-password
    · other-app/
· /other-department/
· /aws/reference/secretsmanager/secret_ID_in_Secrets_Manager
· /aws/service/ami-amazon-linux-latest/amzn2-ami-hvm-x86_64-gp2 (public)
```

### p106 — AWS Secrets Manager                                                    Secrets Manager  `[content]`

```
   AWS Secrets Manager                                                    Secrets Manager
      · Meant for storing secrets (e.g., passwords, API keys, ...)                       Secret
      · Capability to force rotation of secrets every X days                   (Database Password)
                                                                             pull at boot
            · Automate generation of secrets on rotation (uses Lambda)
            · Natively supports Amazon RDS (all supported DB engines),            ECS
              Redshift, DocumentDB                                             ECS Task
            · Support other databases and services (custom Lambda                   Inject secret as
              function)                                                         environment variable
      · Control access to secrets using Resource-based Policy                 access
      · Integration with other AWS services to natively pull
                                                                        RDS
        secrets from Secrets Manager: CloudFormation,
        CodeBuild, ECS, EMR, Fargate, EKS, Parameter Store...
```

### p107 — Secrets Manager ­ with CloudFormation  `[content]`

```
Secrets Manager ­ with CloudFormation
                   secret is generated
                   reference secret in
                    RDS DB instance
                   link the secret to
                   RDS DB instance
```

### p108 — Secrets Manager ­ Sharing Across Accounts  `[content]`

```
Secrets Manager ­ Sharing Across Accounts
Security Account                                                      Dev Account
AWS KMS                                           share using KMS Policy
                                                        "Action": "kms:Decrypt"
                   KMS Key "kms:ViaService": "secretsmanager.{region}.amazonaws.com"
 Secrets                     Share using Resource-based Policy
Manager
                           "Action": "secretsmanager:GetSecretValue"
                   Secret                                                             User
```

### p109 — SSM Parameter Store vs Secrets Manager  `[content]`

```
   SSM Parameter Store vs Secrets Manager
     · Secrets Manager ($$$):
           · Automatic rotation of secrets with AWS Lambda
           · Lambda function is provided for RDS, Redshift, DocumentDB
           · KMS encryption is mandatory
           · Can integration with CloudFormation
     · SSM Parameter Store ($):
           · Simple API
           · No secret rotation (can enable rotation using Lambda triggered by EventBridge)
           · KMS encryption is optional
           · Can integration with CloudFormation
           · Can pull a Secrets Manager secret using the SSM Parameter Store API
```

### p110 — SSM Parameter Store vs. Secrets Manager  `[content]`

```
SSM Parameter Store vs. Secrets Manager
Rotation
                   AWS Secrets Manager  SSM Parameter Store
                   every 30 days        every 30 days
                              invoke                        invoke
AWS Secrets Manager  Lambda Function    Amazon EventBridge                           Lambda Function
                     (can be provided)
                                                                             change                 change
                     change password                                       password                 value
                     Amazon RDS         Amazon RDS                                   SSM Parameter Store
```

### p111 — RDS - Security  `[content]`

```
   RDS - Security
     · KMS encryption at rest for underlying EBS volumes / snapshots
     · Transparent Data Encryption (TDE) for Oracle and SQL Server
     · SSL encryption to RDS is possible for all DB (in-flight)
     · IAM authentication for MySQL, PostgreSQL and MariaDB
     · Authorization still happens within RDS (not in IAM)
     · Can copy an un-encrypted RDS snapshot into an encrypted one
     · CloudTrail cannot be used to track queries made within RDS
```

### p112 — SSL/TLS - Basics  `[content]`

```
   SSL/TLS - Basics
     · SSL refers to Secure Sockets Layer, used to encrypt connections
     · TLS refers to Transport Layer Security, which is a newer version
     · Nowadays, TLS certificates are mainly used, but people still refer as SSL
     · Public SSL certificates are issued by Certificate Authorities (CA)
     · Comodo, Symantec, GoDaddy, GlobalSign, Digicert, Letsencrypt, etc...
     · SSL certificates have an expiration date (you set) and must be renewed
```

### p113 — SSL Encryption ­ How it works  `[content]`

```
SSL Encryption ­ How it works
                    1. Client sends hello, cipher suits & random                                 · Asymmetric
                                                                                                   Encryption is
      Client        2. Server Response with server random &       Server                           expensive (SSL)
                    SSL certificate (Public Key)
3. Client verifies                                                                               · Symmetric
SSL certificate     4. Master key (symmetric) generated and sent                                   encryption is
                                                                                                   cheaper
                    encrypted using the Public Key                5. Server verifies
                                                                                                 · Asymmetric
                                                                  Client SSL cert                  handshake is used to
                                                                                                   exchange a per-
                                                                  (optional)                       client random
                                                                                                   symmetric key
                    7. Secure Symmetric Communication in Place 6. Master key
                                                                              is decrypted       · Possibility of client
                                                                              using Private Key    sending an SSL
                                                                                                   certificate as well
                                                                                                   (two-way certificate)
```

### p115 — SSL ­ Man in the Middle Attacks  `[content]`

```
SSL ­ Man in the Middle Attacks
HTTP                                                                            HTTP
User                                                Pirate Server                          Good Server
                       HTTPS                        (can intercept packets)                Good Server
                                                                                    HTTPS
               User                                 Pirate Server
               If infected, the user may trust the  Send fake SSL cert to User
               "pirate SSL certificate"             Decrypts and
                                                    re-encrypts packets
```

### p116 — SSL ­ Man in the Middle Attack  `[content]`

```
   SSL ­ Man in the Middle Attack
   How to prevent
     1. Don't use public-facing HTTP, use HTTPS (meaning, use SSL/TLS
          cer tificates)
     2. Use a DNS that has DNSSEC
           · To send a client to a pirate server, a DNS response needs to be "forged" by a
             server which intercepts them
           · It is possible to protect your domain name by configuring DNSSEC
           · Amazon Route 53 supports DNSSEC for domain registration.
           · Route 53 supports DNSSEC for DNS service as of December 2020 (using KMS)
           · You could also run a custom DNS server on Amazon EC2 for example (Bind is
             the most popular, dnsmasq, KnotDNS, PowerDNS).
```

### p117 — AWS Certificate Manager (ACM)  `[content]`

```
AWS Certificate Manager (ACM)
      · To host public SSL certificates in AWS, you can:                   Public www     SSL
                                                                           HTTPS Request  termination
             · Buy your own and upload them using the CLI
             · Have ACM provision and renew public SSL                 Provision and
                                                                       Maintain Cert
                certificates for you (free of cost)
                                                                  ACM  Private AWS
      · ACM loads SSL certificates on the following
        integrations:                                                  HTTP Request
             · Load Balancers (including the ones created by EB)  Less CPU cost in EC2
             · CloudFront distributions                           Thanks to SSL termination for the ELB
             · APIs on API Gateways
      · SSL certificates is overall a pain to manually
        manage, so ACM is great to leverage in your
        AWS infrastructure!
```

### p118 — ACM ­ Good to know  `[content]`

```
   ACM ­ Good to know
      · Possibility of creating public certificates
             · Must verify public DNS
             · Must be issued by a trusted public certificate authority (CA)
      · Possibility of creating private certificates
             · For your internal applications
             · You create your own private CA
             · Your applications must trust your private CA
      · Certificate renewal:
             · Automatically done if generated provisioned by ACM
             · Any manually uploaded certificates must be renewed manually and re-uploaded
      · ACM is a regional service
             · To use with a global application (multiple ALB for example), you need to issue an SSL certificate
                in each region where you application is deployed.
             · You cannot copy certs across regions
```

### p119 — CloudHSM  `[content]`

```
   CloudHSM
      · KMS => AWS manages the software for encryption
      · CloudHSM => AWS provisions encryption hardware
      · Dedicated Hardware (HSM = Hardware Security Module)
      · You manage your own encryption keys entirely (not AWS)
      · HSM device is tamper resistant, FIPS 140-2 Level 3 compliance
      · Supports both symmetric and asymmetric encryption (SSL/TLS keys)
      · No free tier available
      · Must use the CloudHSM Client Software
      · Redshift supports CloudHSM for database encryption and key management
      · Good option to use with SSE-C encryption
```

### p120 — CloudHSM Diagram  `[diagram]`

```
CloudHSM Diagram
                                        AWS manages the Hardware
                     SSL Connection
                 User manages the Keys
CloudHSM Client                         AWS CloudHSM
         IAM permissions:               CloudHSM Software:
         · CRUD an HSM Cluster          · Manage the Keys
                                        · Manage the Users
```

### p121 — CloudHSM ­ High Availability  `[content]`

```
CloudHSM ­ High Availability
· CloudHSM clusters are spread across Multi AZ (HA)
· Great for availability and durability
                                                                                                                                             Availability Zone 1
                                                                                                     CloudHSM 1
                   CloudHSM Client  Availability Zone 2
                                          CloudHSM 2
```

### p122 — CloudHSM vs. KMS  `[content]`

```
CloudHSM vs. KMS
      Feature                        AWS KMS                          AWS CloudHSM
Tenancy            Multi-Tenant                        Single-Tenant
Standard                                               FIPS 140-2 Level 3
Master Keys        FIPS 140-2 Level 3                  Customer Managed CMK
Key Types          · AWS Owned Keys                    · Symmetric
                   · AWS Managed Keys                  · Asymmetric
Key Accessibility  · Customer Managed KMS Keys         · Digital Signing & Hashing
                   · Symmetric                         · Deployed and managed in a VPC
Cryptographic      · Asymmetric                        · Can be shared across VPCs (VPC Peering)
Acceleration       · Digital Signing                   · SSL/TLS Acceleration
Access &           Accessible in multiple AWS regions  · Oracle TDE Acceleration
Authentication     KMS Key Replication                 You create users and manage their permissions
                   None
                   AWS IAM
```

### p123 — CloudHSM vs. KMS  `[content]`

```
CloudHSM vs. KMS
      Feature                        AWS KMS                 AWS CloudHSM
High Availability  AWS Managed Service        Add multiple HSMs over different AZs
Audit Capability   · CloudTrail
                   · CloudWatch               · CloudTrail
Free Tier                                     · CloudWatch
                   Yes                        · MFA support
                                              No
```

### p125 — Solution Architecture:  `[content]`

```
Solution Architecture:
SSL on web server EC2 instances
                                    Auto Scaling group          Retrieve SSL private key
                                                                at EC2 boot time
                             HTTPS                              (user data)
                                                                Install certs on EC2
                   TCP       HTTPS
                        NLB  HTTPS Performing SSL encryption /        SSM Parameter Store
                                    decryption can use CPU resources
                                                                      IAM permissions
```

### p126 — Solution Architecture:  `[content]`

```
Solution Architecture:
CloudHSM ­ SSL Offloading
· You can offload SSL to                                Auto
  CloudHSM (SSL                                        Scaling
  Acceleration)                                        group
· Supported by NGINX,                           HTTPS           SSL
  Apache Web servers and                                        offloading
  IIS for Windows Server
                                TCP             HTTPS
· Extra security: the SSL                  NLB  HTTPS
  private key never leaves the
  HSM device                                                    CloudHSM
· Must setup a cryptographic                                    CloudHSM
  user (CU) on the                                              (multi-AZ)
  CloudHSM device
```

### p127 — S3 Encryption for Objects  `[content]`

```
   S3 Encryption for Objects
     · SSE-S3: encrypts S3 objects using keys handled & managed by AWS
     · SSE-KMS: leverage KMS to manage encryption keys
           · Key usage appears in CloudTrail
           · objects made public can never be read
           · On s3:PutObject, make the permission kms:GenerateDataKey is allowed
     · SSE-C: when you want to manage your own encryption keys
     · Client-Side Encryption
     · Glacier: all data is AES-256 encrypted, key under AWS control
```

### p128 — Encryption in transit (SSL / TLS)  `[content]`

```
   Encryption in transit (SSL / TLS)
     · Amazon S3 exposes:
           · HTTP endpoint: non encrypted
           · HTTPS endpoint: encryption in flight
     · You're free to use the endpoint you want, but HTTPS is recommended
     · HTTPS is mandatory for SSE-C
     · To enforce HTTPS, use a Bucket Policy with aws:SecureTransport
```

### p132 — S3 pre-signed URLs  `[content]`

```
   S3 pre-signed URLs
      · Can generate pre-signed URLs using SDK or CLI
            · For downloads (easy, can use the CLI)
            · For uploads (harder, must use the SDK)
      · Valid for a default of 3600 seconds, can change timeout with --expires-in
        [TIME_BY_SECONDS] argument
      · Users given a pre-signed URL inherit the permissions of the person who
        generated the URL for GET / PUT
      · Examples :
            · Allow only logged-in users to download a premium video on your S3 bucket
            · Allow an ever changing list of users to download files by generating URLs dynamically
            · Allow temporarily a user to upload a file to a precise location in our bucket
```

### p137 — S3 ­ Multi-Region Access Points  `[content]`

```
S3 ­ Multi-Region Access Points
· Provide a global endpoint that span                   S3 Multi-Region
  S3 buckets in multiple AWS regions                      Access Point
· Dynamically route requests to the     Bi-directional replication
  nearest S3 bucket (lowest latency)
· Bi-directional S3 bucket replication
  rules are created to keep data in
  sync across regions
· Failover Controls ­ allows you to
  shift requests across S3 buckets in
  different AWS regions within
  minutes (Active-Active or Active-
  Passive)
```

### p138 — S3 ­ Multi-Region Access Points  `[content]`

```
S3 ­ Multi-Region Access Points
                                                               us-east-1                 Bi-directional
                                                          S3 Bucket                      Cross-Region
                                                                                          Replication
                                      request routed to   Bi-directional                      eu-west-1
                                       AWS region with    Cross-Region
                                      the lowest latency   Replication                             S3 Bucket
                   request S3 object                                     ap-southeast-1  Bi-directional
                                                                                         Cross-Region
Application        S3 Multi-Region                                                        Replication
                     Access Point
                                                          S3 Bucket
```

### p139 — Multi-Region Access Points ­ Failover Controls  `[content]`

```
Multi-Region Access Points ­ Failover Controls
Active/Passive Failover Controls                                 Regional traffic  us-east-1
                                                                   disruption
                                                                                         Selected Active
             request S3 object                                                           S3 Bucket
Application  S3 Multi-Region      Failover                                           Bi-directional
               Access Point       initiated                                          Cross-Region
                                                                                      Replication
                                                                                   eu-west-1
                                                                                         Selected Passive
                                                                                         S3 Bucket
              Works with active/active or active/passive setups
```

### p141 — What's a DDOS* Attack?  `[content]`

```
What's a DDOS* Attack?
*Distributed Denial-of-Service
attacker                              normal users
                                               Not accessible
                                               Not responsive
                                       application
                                          server
                   masters
                                bots
```

### p142 — Type of Attacks on your infrastructure  `[content]`

```
   Type of Attacks on your infrastructure
     · Distributed Denial of Service (DDoS):
           · When your service is unavailable because it's receiving too many requests
           · SYN Flood (Layer 4): send too many TCP connection requests
           · UDP Reflection (Layer 4): get other servers to send many big UDP requests
           · DNS flood attack: overwhelm the DNS so legitimate users can't find the site
           · Slow Loris attack: a lot of HTTP connections are opened and maintained
     · Application level attacks:
           · more complex, more specific (HTTP level)
           · Cache bursting strategies: overload the backend database by invalidating cache
```

### p144 — Sample Reference Architecture  `[content]`

```
Sample Reference Architecture
                   https://aws.amazon.com/answers/networking/aws-ddos-attack-mitigation/
```

### p147 — AWS WAF ­ Managed Rules  `[content]`

```
   AWS WAF ­ Managed Rules
      · Library of over 190 managed rules
      · Ready-to-use rules that are managed by AWS and AWS Marketplace Sellers
      · Baseline Rule Groups ­ general protection from common threats
            · AWSManagedRulesCommonRuleSet, AWSManagedRulesAdminProtectionRuleSet, ...
      · Use-case Specific Rule Groups ­ protection for many AWS WAF use cases
            · AWSManagedRulesSQLiRuleSet, AWSManagedRulesWindowsRuleSet,
              AWSManagedRulesPHPRuleSet, AWSManagedRulesWordPressRuleSet, ...
      · IP Reputation Rule Groups ­ block requests based on source (e.g., malicious IPs)
            · AWSManagedRulesAmazonIpReputationList, AWSManagedRulesAnonymousIpList
      · Bot Control Managed Rule Group ­ block and manage requests from bots
            · AWSManagedRulesBotControlRuleSet
```

### p151 — WAF vs. Firewall Manager vs. Shield  `[content]`

```
WAF vs. Firewall Manager vs. Shield
                   AWS WAF  AWS Firewall Manager  AWS Shield
· WAF, Shield and Firewall Manager are used together for comprehensive protection
· Define your Web ACL rules in WAF
· For granular protection of your resources,WAF alone is the correct choice
· If you want to use AWS WAF across accounts, accelerate WAF configuration,
  automate the protection of new resources, use Firewall Manager with AWS WAF
· Shield Advanced adds additional features on top of AWS WAF, such as dedicated
  support from the Shield Response Team (SRT) and advanced reporting.
· If you're prone to frequent DDoS attacks, consider purchasing Shield Advanced
```

### p169 — Resource Policies & aws:PrincipalOrgID  `[content]`

```
Resource Policies & aws:PrincipalOrgID
· aws:PrincipalOrgID can be used in any resource policies to restrict
 access to accounts that are member of an AWS Organization
  AWS Organization                  S3 Bucket
        (o-yyyyyyyyyy)          (2022-financial-data)
                      ...
Member Accounts
     User outside Organization
```

## multiaccount_governance — Design multi-account governance and compliance (security_gov) · 39 slides

### p25 — Cross account access with STS  `[content]`

```
Cross account access with STS
        Production Account                   3. Users requests             Development Account
1. Admin creates role that grants            Access to role
Development account read/write                                                 Group: Testers
access to productionapp bucket               4. STS returns
                                             Role credentials                Group: Developers
        Role: UpdateApp                                              2. Admin grants members of the
                                                                     group Developers permission to
                   S3 bucket: productionapp  5. User can access      assume the UpdateApp Role
                                             the S3 bucket by using
                                             the role credentials
```

### p39 — What is Microsoft Active Directory (AD)?  `[content]`

```
What is Microsoft Active Directory (AD)?
· Found on any Windows Server                 Domain Controller
 with AD Domain Services
                                    John
· Database of objects: User       Password
 Accounts, Computers, Printers,
 File Shares, Security Groups
· Centralized security
 management, create account,
 assign permissions
· Objects are organized in trees
· A group of trees is a forest
```

### p48 — AWS Organizations  `[content]`

```
AWS Organizations
                                    Root Organizational Unit (OU)
                   Management Account
                   OU (Dev)                     OU (Prod)
                                       OU (HR)                     OU (Finance)
                   Member Accounts
```

### p49 — AWS Organizations -  `[content]`

```
AWS Organizations -
OrganizationAccountAccessRole
· IAM role which grants full administrator   AWS Organizations
  permissions in the Member account to the
  Management account
· Used to perform admin tasks in the Member  Management Account
  accounts (e.g., creating IAM users)
· Could be assumed by IAM users in the       create AssumeRole API
  Management account
· Automatically added to all new Member      Member Account
  accounts created with AWS Organizations
· Must be created manually if you invite an               IAM Role
  existing Member account
                                             OrganizationAccountAccessRole
```

### p50 — Multi Account Strategies  `[content]`

```
   Multi Account Strategies
      · Create accounts per department, per cost center, per dev / test / prod,
        based on regulatory restrictions (using SCP), for better resource
        isolation (ex:VPC), to have separate per-account service limits, isolated
        account for logging,
      · Multi Account vs. One Account Multi VPC
      · Use tagging standards for billing purposes
      · Enable CloudTrail on all accounts, send logs to central S3 account
      · Send CloudWatch Logs to central logging account
      · Strategy to create an account for security
```

### p51 — Organizational Units (OU) - Examples  `[content]`

```
Organizational Units (OU) - Examples
            Business Unit                Environmental Lifecycle                     Project-Based
                   Sales OU      Sales               Prod OU     Prod                Project 1  Project 1
                              Account 1                       Account 1                 OU      Account 1
Management         Retail OU     Sales   Management  Dev OU      Prod    Management  Project 2  Project 1
   Account                    Account 2     Account           Account 2     Account     OU      Account 2
                   Finance      Retail               Test OU     Dev                 Project 3  Project 2
                     OU       Account 1                       Account 1                 OU      Account 1
                                Retail                           Dev                            Project 2
                              Account 2                       Account 2                         Account 2
                               Finance                           Test                           Project 3
                              Account 1                       Account 1                         Account 1
                               Finance                           Test                           Project 3
                              Account 2                       Account 2                         Account 2
```

### p53 — AWS Organizations ­ Reserved Instances  `[content]`

```
   AWS Organizations ­ Reserved Instances
      · For billing purposes, the consolidated billing feature of AWS Organizations
        treats all the accounts in the organization as one account.
      · This means that all accounts in the organization can receive the hourly cost
        benefit of Reserved Instances that are purchased by any other account.
      · The payer account (Management account) of an organization can turn off
        Reserved Instance (RI) discount and Savings Plans discount sharing for any
        accounts in that organization, including the payer account
      · This means that RIs and Savings Plans discounts aren't shared between any
        accounts that have sharing turned off.
      · To share an RI or Savings Plans discount with an account, both accounts must
        have sharing turned on
```

### p54 — AWS Organizations ­ Moving Accounts  `[content]`

```
AWS Organizations ­ Moving Accounts
1. Send an invite to the member account from the AWS Organization
2. Accept the invite to the new Organization from the member account
   AWS Organization  1. Invite  AWS Organization
           (Old)     2. Accept         (New)
Member Account                     Member Account
```

### p56 — SCP Hierarchy  `[content]`

```
SCP Hierarchy
       FullAWSAccess                         OU (Root)                  · Management Account
                  Deny Athena  Management Account                              · Can do anything (no SCP apply)
               FullAWSAccess
FullAWSAccess + Deny S3        OU (Sandbox)             OU (Workloads)  · Account A
                                 Account A
                 Allow EC2       Account B                OU (Test)            · Can do anything
  FullAWSAccess + Deny EC2       Account C                   Account D         · EXCEPT S3 (explicit Deny from
               FullAWSAccess                             OU (Prod)                Sandbox OU)
                                                             Account E         · EXCEPT EC2 (explicit Deny)
                                                             Account F
                                                                        · Account B & C
                                                                               · Can do anything
                                                                               · EXCEPT S3 (explicit Deny from
                                                                                  Sandbox OU)
                                                                        · Account D
                                                                               · Can access EC2
                                                                        · Prod OU & Account E & F
                                                                               · Can do anything
```

### p62 — AWS Organizations ­ Tag Policies  `[content]`

```
   AWS Organizations ­ Tag Policies
      · Helps you standardize tags across resources in an
        AWS Organization
      · Ensure consistent tags, audit tagged resources,
        maintain proper resources categorization, ...
      · You define Tag keys and their allowed values
      · Helps with AWS Cost Allocation Tags and
        Attribute-based Access Control
      · Prevent any non-compliant tagging operations on
        specified services and resources
      · Generate a report that lists all tagged/non-
        compliant resources
      · Use Amazon EventBridge to monitor non-
        compliant tags
```

### p63 — AWS Organizations ­ AI Services Opt-out Policies  `[content]`

```
AWS Organizations ­ AI Services Opt-out Policies
· Certain AWS AI services may use your content for      All Services
  continuous improvement of Amazon AI/ML services
· Example: Amazon Lex, Amazon Comprehend,
  Amazon Polly, ...
· You can opt-out of having your content stored or
  used by AWS AI services
· Create an Opt-out Policy that enforces this setting
  across all Member accounts and AWS Regions
· You can opt-out all AI services or selected services
· Can be attached to Organization Root, specific OU,
  or individual Member account
                                                        ONLY Rekognition & Lex
```

### p64 — AWS Organizations ­ Backup Policies  `[content]`

```
   AWS Organizations ­ Backup Policies
      · AWS Backup enables you to create
        Backup Plans that define how to backup
        your AWS resources
      · JSON documents that define Backup
        Plans across an AWS Organization
      · Gives you granular control over backing
        up your resources (e.g., backup frequency,
        time window, backup region, ...)
      · Can be attached to Organization Root,
        specific OU, or individual Member
        account
      · Immutable Backup Plans appear in
        Member accounts (view ONLY)
```

### p70 — AWS Control Tower  `[content]`

```
   AWS Control Tower
     · Easy way to set up and govern a secure and compliant multi-account
       AWS environment based on best practices
     · Benefits:
           · Automate the set up of your environment in a few clicks
           · Automate ongoing policy management using guardrails
           · Detect policy violations and remediate them
           · Monitor compliance through an interactive dashboard
     · AWS Control Tower runs on top of AWS Organizations:
           · It automatically sets up AWS Organizations to organize accounts and implement
             SCPs (Service Control Policies)
```

### p71 — AWS Control Tower ­ Account Factory  `[content]`

```
AWS Control Tower ­ Account Factory
     · Automates account provisioning and               Corporate Datacenter
       deployments
                                                            VPN or                2-way Trust
     · Enables you to create pre-approved               Direct Connect
       baselines and configuration options
       for AWS accounts in your              AWS Cloud
       organization (e.g.,VPC default
       configuration, subnets, region, ...)    Control Tower ­ Landing Zone
                                             (created through Account Factory)
     · Uses AWS Service Catalog to
       provision new AWS accounts                                                authenticate
© Stephane Maarek                                       ...
                                             Member Accounts IAM Identity Center  AWS Managed
                                                                                  Microsoft AD
```

### p72 — AWS Control Tower ­ Detect and Remediate  `[content]`

```
AWS Control Tower ­ Detect and Remediate
Policy Violations
· Guardrail
    · Provides ongoing governance for your Control Tower environment (AWS Accounts)
    · Preventive ­ using SCPs (e.g., Disallow Creation of Access Keys for the Root User)
    · Detective ­ using AWS Config (e.g., Detect Whether MFA for the Root User is Enabled)
    · Example: identify non-compliant resources (e.g., untagged resources)
                            AWS Control Tower          trigger                           notify  Admin
                                               (NON_COMPLIANT)                           invoke  Lambda
                           Guardrail
                                                                          SNS
                            (Detective)
                                                                             remediate
                         AWS Config                                          (add tags)
                        monitor un-tagged
                              resources
                   Member
                   Accounts
```

### p73 — AWS Control Tower ­ Guardrails Levels  `[content]`

```
   AWS Control Tower ­ Guardrails Levels
     · Mandatory
           · Automatically enabled and enforced by AWS Control Tower
           · Example: Disallow public Read access to the Log Archive account
     · Strongly Recommended
           · Based on AWS best practices (optional)
           · Example: Enable encryption for EBS volumes attached to EC2 instances
     · Elective
           · Commonly used by enterprises (optional)
           · Example: Disallow delete actions without MFA in S3 buckets
```

### p77 — Resource Access Manager                                    Account A  `[content]`

```
   Resource Access Manager                                    Account A
   Managed Prefix List
                                                                        Prefix List - A
     · A set of one or more CIDR blocks
     · Makes it easier to configure and maintain                  CIDR 1 ­ 10.0.0.0/16
                                                                  CIDR 2 ­ 192.168.0.0/24
       Security Groups and Route Tables                           CIDR 3 ­ 192.134.1.62/32
     · Customer-Managed Prefix List
                                                                               share
           · Set of CIDRs that you define and manage by you
           · Can be shared with other AWS accounts or AWS     Account B
             Organization                                               Security Group
           · Modify to update many security groups at once
                                                                         Inbound Rules
     · AWS-Managed Prefix List
                                                              Protocol   Port           Source
           · Set of CIDRs for AWS services                      SSH
           · You can't create, modify, share, or delete them             22    Prefix List - A
```

### p81 — AWS CloudTrail  `[content]`

```
   AWS CloudTrail
     · Provides governance, compliance and audit for your AWS Account
     · CloudTrail is enabled by default!
     · Get an history of events / API calls made within your AWS Account by:
           · Console
           · SDK
           · CLI
           · AWS Services
     · Can put logs from CloudTrail into CloudWatch Logs or S3
     · A trail can be applied to All Regions (default) or a single Region.
     · If a resource is deleted in AWS, investigate CloudTrail first!
```

### p82 — CloudTrail Diagram                                           CloudWatch Logs  `[diagram]`

```
CloudTrail Diagram                                           CloudWatch Logs
                                                            S3 Bucket
   SDK
                                        CloudTrail Console
   CLI
        Console    Inspect & Audit
    IAM Users &
    IAM Roles
```

### p83 — CloudTrail Events  `[content]`

```
   CloudTrail Events
        · Management Events:
               · Operations that are performed on resources in your AWS account
               · Examples:
                           · Configuring security (IAM AttachRolePolicy)
                           · Configuring rules for routing data (Amazon EC2 CreateSubnet)
                           · Setting up logging (AWS CloudTrail CreateTrail)
               · By default, trails are configured to log management events.
               · Can separate Read Events (that don't modify resources) from Write Events (that may modify resources)
        · Data Events:
               · By default, data events are not logged (because high volume operations)
               · Amazon S3 object-level activity (ex: GetObject, DeleteObject, PutObject): can separate Read and Write Events
               · AWS Lambda function execution activity (the Invoke API)
        · CloudTrail Insights Events:
               · See next slide J
```

### p84 — CloudTrail Insights  `[content]`

```
CloudTrail Insights
· Enable CloudTrail Insights to detect unusual activity in your account:
     · inaccurate resource provisioning
     · hitting service limits
     · Bursts of AWS IAM actions
     · Gaps in periodic maintenance activity
· CloudTrail Insights analyzes normal management events to create a baseline
· And then continuously analyzes write events to detect unusual patterns  CloudTrail Console
     · Anomalies appear in the CloudTrail console
     · Event is sent to Amazon S3
     · An EventBridge event is generated (for automation needs)
Management Events  Continous analysis  generate
                                                   Insights Events        S3 Bucket
                                                                          EventBridge event
                   CloudTrail Insights
```

### p85 — CloudTrail Events Retention  `[content]`

```
CloudTrail Events Retention
· Events are stored for 90 days in CloudTrail
· To keep events beyond this period, log them to S3 and use Athena
Management Events       CloudTrail                        Athena
           Data Events
                                            log  analyze
       Insights Events
                        90 days          S3 Bucket
                        retention  Long-term retention
```

### p89 — CloudTrail - Solution Architecture:  `[content]`

```
CloudTrail - Solution Architecture:
Multi Account, Multi Region Logging
                          Account A                  Security Account
                    CloudTrail                                                           cloudtrail-bucket/account-A
                                                                                         cloudtrail-bucket/account-B
                          Account B                                                      cloudtrail-bucket/account-C...
                    CloudTrail                                S3
                                                     + S3 Bucket Policy
                                     Observations:
                                     · The S3 bucket policy is necessary for cross-account delivery
                                     · If Account A wants to access its CloudTrail files:
                                           · Option 1: create a cross-account role and assume the role
                                           · Option 2: edit the bucket policy
```

### p90 — CloudTrail - Solution Architecture:  `[content]`

```
CloudTrail - Solution Architecture:
Alert for API calls
                   stream
CloudTrail                 CW Logs  Metric Filters  CW Alarm  SNS
· Log filter metrics can be used to detect a high level of API happening
· Ex: Count occurrences of EC2 TerminateInstances API
· Ex: Count of API calls per user
· Ex: Detect high level of Denied API calls
```

### p91 — CloudTrail ­ Solution Architecture:  `[content]`

```
CloudTrail ­ Solution Architecture:
Organizational Trail
                                           AWS Organizations
                                           (o-exampleorgid)
                                           Management Account
                                                (111111111111)             my-organization-bucket/Logs/o-exampleorgid/111111111111
The Organizational                                                         my-organization-bucket/Logs/o-exampleorgid/222222222222
Trail is created in the                                                    my-organization-bucket/Logs/o-exampleorgid/333333333333
management                                                                 my-organization-bucket/Logs/o-exampleorgid/444444444444
account.
                                                                           my-organization-bucket/Logs/o-exampleorgid/555555555555
                         CloudTrail Trail                       S3 Bucket
                         (MyOrganizationTrail)          (my-organization-bucket)
                         OU (Prod)                              OU (Dev)
                         Member Account Member Account  Member Account Member Account
                         (222222222222) (333333333333)  (444444444444) (555555555555)
```

### p92 — CloudTrail: How to react to events the fastest?  `[content]`

```
   CloudTrail: How to react to events the fastest?
      Overall, CloudTrail may take up to 15 minutes to deliver events
      · EventBridge:
            · Can be triggered for any API call in CloudTrail
            · The fastest, most reactive way
      · CloudTrail Delivery in CloudWatch Logs:
            · Events are streamed
            · Can perform a metric filter to analyze occurrences and detect anomalies
      · CloudTrail Delivery in S3:
            · Events are delivered every 5 minutes
            · Possibility of analyzing logs integrity, deliver cross account, long-term storage
```

### p104 — Standard and advanced parameter tiers  `[content]`

```
Standard and advanced parameter tiers
Total number of parameters    Standard              Advanced
allowed                       10,000                100,000
(per AWS account and
Region)                       4 KB                  8 KB
                              No
Maximum size of a             No additional charge  Yes
parameter value               Free                  Charges apply
                                                    $0.05 per advanced parameter per
Parameter policies available                        month
Cost
Storage Pricing
```

### p159 — AWS Config  `[content]`

```
   AWS Config
      · Helps with auditing and recording compliance of your AWS resources
      · Helps record configurations and changes over time
      · AWS Config Rules does not prevent actions from happening (no deny)
      · Questions that can be solved by AWS Config:
            · Is there unrestricted SSH access to my security groups?
            · Do my buckets have any public access?
            · How has my ALB configuration changed over time?
      · You can receive alerts (SNS notifications) for any changes
      · AWS Config is a per-region service
      · Can be aggregated across regions and accounts
```

### p160 — AWS Config Resource  `[content]`

```
   AWS Config Resource
     · View compliance of a resource over time
     · View configuration of a resource over time
     · View CloudTrail API calls if enabled
```

### p161 — AWS Config Rules  `[content]`

```
   AWS Config Rules
      · Can use AWS managed config rules (over 75)
      · Can make custom config rules (must be defined in AWS Lambda)
            · Evaluate if each EBS disk is of type gp2
            · Evaluate if each EC2 instance is t2.micro
      · Rules can be evaluated / triggered:
            · For each config change
            · And / or: at regular time intervals
      · Trigger Amazon EventBridge if the rule is non-compliant (chain with Lambda)
      · Rules can have auto remediations through SSM Automations
            · If a resource is not compliant, you can trigger an auto remediation
            · Ex: remediate security group rules, stop instances with non-approved tags
```

### p165 — GuardDuty ­ Delegated Administrator  `[content]`

```
GuardDuty ­ Delegated Administrator
· AWS Organization member accounts can be     AWS Organization
 designated to be a GuardDuty Delegated
 Administrator                                                  Management
                                                                   Account
· Have full permissions to enable and manage   GuardDuty          Member
                                                Delegated        Account A
 GuardDuty for all accounts in the            Administrator
 Organization                                                manage
· Can be done only using the Organization     Member Member Member
 Management Account                           Account B Account C Account D
                                              GuardDuty GuardDuty GuardDuty
```

### p170 — EC2 Instance Connect (SendSSHPublicKey API)  `[content]`

```
EC2 Instance Connect (SendSSHPublicKey API)
                                                                             Inbound Rules
                                                     Type Protocol Port                      Source
                   Allows AWS IP Range               SSH TCP                 22 18.206.107.24/29
                                    EC2 Instance         push one-time       Security Group
                                     Connect API          SSH public key
                                                        (valid for 60 secs)  EC2 Instance
                          EC2 Console,
                   EC2 Instance Connect CLI          SendSSHPublicKey API
                                         User                 {
                                    (IPv4: 1.2.3.4)               "ip_prefix": "18.206.107.24/29",
                                                                  "region": "us-east-1",
                                                                  "service": "EC2_INSTANCE_CONNECT",
                                                                  "network_border_group": "us-east-1"
                                                               }
                                                     https://ip-ranges.amazonaws.com/ip-ranges.json
                                                                             Note: All connections are logged in CloudTrail
```

### p171 — AWS Security Hub  `[content]`

```
   AWS Security Hub
       · Central security tool to manage security across several AWS accounts and automate security
         checks
       · Integrated dashboards showing current security and compliance status to quickly take
         actions
       · Automatically aggregates alerts in predefined or personal findings formats from various
         AWS services & AWS partner tools:
              · Config
              · GuardDuty
              · Inspector
              · Macie
              · IAM Access Analyzer
              · AWS Systems Manager
              · AWS Firewall Manager
              · AWS Health
              · AWS Partner Network Solutions
       · Must first enable the AWS Config Service
```

### p172 — AWS Security Hub  `[content]`

```
AWS Security Hub
                   Security Hub                                   Multi                      EventBridge event
                                                                  account
                                                                           generate
                   Macie         GuardDuty  Inspector             Config   Automated checks     Security Hub
                                                                                                   Findings
                   Firewall  IAM Access Systems Manager Health             investigate
                   Manager     Analyzer                                                      Amazon Detective
                             Collect potential issues & findings
```

### p173 — Amazon Detective  `[content]`

```
   Amazon Detective
     · GuardDuty, Macie, and Security Hub are used to identify potential
       security issues, or findings
     · Sometimes security findings require deeper analysis to isolate the root
       cause and take action ­ it's a complex process
     · Amazon Detective analyzes, investigates, and quickly identifies the root
       cause of security issues or suspicious activities (using ML and graphs)
     · Automatically collects and processes events from VPC Flow Logs,
       CloudTrail, GuardDuty and create a unified view
     · Produces visualizations with details and context to get to the root cause
```

### p771 — Question 1  `[question]`

```
   Question 1
     · An enterprise has a large number of AWS accounts owned by separate
       business groups. One of the accounts was recently compromised.The
       attacker launched a large number of instances, resulting in a high bill for
       that account.
     · The security breach was addressed, but management has asked a
       solutions architect to develop a solution to help prevent excessive
       spending in all accounts. Each business group wants to retain full control
       over its AWS account.
     · Which solution should the solutions architect recommend to meet
       these requirements?
```

### p775 — Option C                                                           CORRECT ANSWER  `[answer-option]`

```
Option C                                                           CORRECT ANSWER
· Enable billing alerts on each AWS account. Create Amazon CloudWatch
 alarms that send an Amazon SNS notification to the account
 administrator whenever their account exceeds the spending budget.
                   AWS Cloud  AWS Cloud                            AWS Cloud
                                  Billing Alarm  SNS Notification
```

### p776 — Option D  `[answer-option]`

```
Option D
· Enable AWS Cost Explorer in each account. Regularly review the Cost
 Explorer reports for each account to ensure spending does not
 exceed the planned budget
                   AWS Cloud  AWS Cloud                 AWS Cloud
                                         Cost Explorer
```

### p782 — Option C  `[answer-option]`

```
Option C
· Invite the AWS account of the third-party monitoring solution to join
 the organization. Enable all features
                      AWS Cloud  AWS Cloud
      On Premises AD      AWS SSO                AWS Cloud
© Stephane Maarek     AWS Master Account    3rd party monitoring
                                            AWS Organization
```

## compliance — Design architectures to meet compliance requirements (security_gov) · 1 slides

### p829 — AWS Certification Paths ­ Security  `[content]`

```
AWS Certification Paths ­ Security
             Security                           optional for IT/   recommended for IT/cloud
                                              cloud professionals    professionals to secure
      Cloud Security Engineer                                             AI/ML systems
   Design computer security architecture
and develop detailed cyber security designs.
 Develop, execute, and track performance
of security measures to protect information
            Security                                                                          Dive Deep
                                                                                                   Dive Deep
    Cloud Security Architect
 Design and implement enterprise cloud
solutions applying governance to identify,
communicate, and minimize business and
                 technical risks
                                                optional for IT/   recommended for IT/cloud
                                              cloud professionals    professionals to secure
                                                                          AI/ML systems
```

## pricing_models — Design architectures based on AWS pricing models (cost_optimized) · 10 slides

### p181 — EC2 Instance Launch Types  `[content]`

```
   EC2 Instance Launch Types
     · On Demand Instances: short workload, predictable pricing, reliable
     · Spot Instances: short workloads, for cheap, can lose instances (not reliable)
     · Reserved: (MINIMUM 1 year)
           · Reserved Instances: long workloads
           · Convertible Reserved Instances: long workloads with flexible instances
           · Highest to lowest discount: All Upfront payment, Partial Upfront payment, no Upfront
     · Dedicated Instances: no other customers will share your hardware
     · Dedicated Hosts: book an entire physical server, control instance placement
           · Great for software licenses that operate at the core, or CPU socket level
           · Can define host affinity so that instance reboots are kept on the same host
```

### p182 — EC2 Graviton  `[content]`

```
   EC2 Graviton
     · AWS Graviton Processors deliver the best price performance
     · Supports many Linux OS, Amazon Linux 2, RedHat, SUSE, Ubuntu
     · Not available for Windows instances
     · Graviton2 ­ 40% better price performance over comparable 5th
       generation x86-based instances
     · Graviton3 ­ Up to 3x better performance compared to Graviton2
     · Use cases: app servers, microservices, HPC, CPU-based ML, video
        encoding, gaming, in-memory caches, ...
```

### p187 — Compute and Networking  `[content]`

```
Compute and Networking
· EC2 Instances:
    · CPU optimized, GPU optimized
    · Spot Instances / Spot Fleets for cost savings + Auto Scaling
· EC2 Placement Groups: Cluster for good network performance
                              EC2  EC2  EC2  Placement group
                                             Cluster
                   Same Rack                 Low latency
                   Same AZ                   10Gbps network
                              EC2  EC2  EC2
```

### p201 — EC2 Spot Instances  `[content]`

```
   EC2 Spot Instances
    · Can get a discount of up to 90% compared to On-Demand
    · Define max spot price and get the instance while current spot price < max
         · The hourly spot price varies based on offer and capacity
         · If the current spot price > your max price you can choose to stop or terminate your
           instance with a 2 minutes grace period.
    · Used for batch jobs, data analysis, or workloads that are resilient to failures.
    · Not great for critical jobs or databases
```

### p202 — EC2 Spot Instances  `[content]`

```
EC2 Spot Instances
    User-defined max price  https://us-east-1.console.aws.amazon.com/ec2/home?region=us-east-1#SpotInstances:
```

### p203 — Spot Fleets  `[content]`

```
   Spot Fleets
      · Spot Fleets = set of Spot Instances + (optional) On-Demand Instances
      · The Spot Fleet will try to meet the target capacity with price constraints
            · Define possible launch pools: instance type (m5.large), OS, Availability Zone
            · Can have multiple launch pools, so that the fleet can choose
            · Spot Fleet stops launching instances when reaching capacity or max cost
      · Strategies to allocate Spot Instances:
            · lowestPrice: from the pool with the lowest price (cost optimization, short workload)
            · diversified: distributed across all pools (great for availability, long workloads)
            · capacityOptimized: pool with the optimal capacity for the number of instances
            · priceCapacityOptimized (recommended): pools with highest capacity available, then select the
              pool with the lowest price (best choice for most workloads)
      · Spot Fleets allow us to automatically request Spot Instances with the lowest price
```

### p213 — Amazon ECS ­ Spot Instances  `[content]`

```
   Amazon ECS ­ Spot Instances
     · ECS Classic (EC2 Launch Type)
           · Can have the underlying EC2 instances as Spot Instances (managed by an ASG)
           · Instances may go into draining mode to remove running tasks
           · Good for cost savings, but will impact reliability
     · AWS Fargate
           · Specify minimum of tasks for on-demand baseline workload
           · Add tasks running on FARGATE_SPOT for cost-savings (can be reclaimed by AWS)
           · Regardless of On-demand or Spot, Fargate scales well based on load
```

### p590 — EC2 Instance Launch Types  `[content]`

```
   EC2 Instance Launch Types
     · On Demand Instances: short workload, predictable pricing, reliable
     · Spot Instances: short workloads, for cheap, can lose instances (not reliable)
     · Reserved: (MINIMUM 1 year)
           · Reserved Instances: long workloads
           · Convertible Reserved Instances: long workloads with flexible instances
     · Dedicated Instances: no other customers will share your hardware
     · Dedicated Hosts: book an entire physical server, control instance placement
           · Great for software licenses that operate at the core, or socket level
           · Can define host affinity so that instance reboots are kept on the same host
```

### p591 — AWS Savings Plan  `[content]`

```
   AWS Savings Plan
      · New pricing model to get a discount based on long-term usage
      · Commit to a certain type of usage: ex $10 per hour for 1 to 3 years
      · Any usage beyond the savings plan is billed at the on-demand price
      · EC2 Instance Savings plan (up to 72% - same discount as Standard RIs)
            · Select instance family (e.g. M5, C5...), and locked to a specific region
            · Flexible across size (m5.large to m5.4xlarge), OS (Windows to Linux), tenancy
              (dedicated or default)
      · Compute Savings plan (up to 66% - same discount as Convertible RIs)
            · Ability to move between instance family (move from C5 to M5), region (Ireland to US),
              compute type (EC2, Fargate, Lambda), OS & tenancy
      · SageMaker Savings plan (up to 64% off)
```

### p610 — Reserved Instances  `[content]`

```
   Reserved Instances
     · Reserved Instances in an AWS Organization
           · all accounts share the Reserved Instances and Savings Plan
           · The payer account (Management account) of an organization can turn off
             Reserved Instance (RI) discount and Savings Plans discount sharing for any
             accounts in that organization, including the payer account
     · Renewal of Reserved Instances
           · You can queue (schedule and reserve ahead of time) your reserved instances
           · To renew a RI, just queue an RI purchase whenever the previous one expires
```

## network_cost — Optimize data transfer and network costs (cost_optimized) · 1 slides

### p593 — S3 ­ Other Cost Savings  `[content]`

```
   S3 ­ Other Cost Savings
     · S3 Lifecycle Rules: transition objects between tiers
     · Compress objects to save space
     · S3 Requester Pays:
           · In general, bucket owners pay for all Amazon S3 storage and data transfer costs
             associated with their bucket
           · With Requester Pays buckets, the requester instead of the bucket owner pays
             the cost of the request and the data download from the bucket
           · The bucket owner always pays the cost of storing data
           · Helpful when you want to share large datasets with other accounts
           · If an IAM role is assumed, the owner account of that role pays for the request
```

## cost_allocation — Design cost allocation and visibility solutions (cost_optimized) · 18 slides

### p584 — AWS Cost Allocation Tags  `[content]`

```
   AWS Cost Allocation Tags
      · With Tags we can track resources that relate to each other
      · With Cost Allocation Tags we can enable detailed costing reports
      · Just like Tags, but they show up as columns in Reports
      · AWS Generated Cost Allocation Tags
            · Automatically applied to the resource you create
            · Starts with Prefix aws: (e.g. aws: createdBy)
            · They're not applied to resources created before the activation
      · User tags
            · Defined by the user
            · Starts with Prefix user:
      · Cost Allocation Tags just appear in the Billing Console
      · Takes up to 24 hours for the tags to show up in the report
```

### p585 — AWS Tag Editor  `[content]`

```
   AWS Tag Editor
      · Allows you to manage tags of multiple resources at once
      · You can add/update/delete tags
      · Search tagged/untagged resources in all AWS Regions
```

### p586 — Trusted Advisor  `[content]`

```
   Trusted Advisor
      · No need to install anything ­ high level AWS account assessment
      · Analyze your AWS accounts and provides recommendation:
            · Cost Optimization
            · Performance
            · Security
            · Fault Tolerance
            · Service Limits
            · Operational Excellence
      · Core Checks and recommendations ­ all customers
      · Can enable weekly email notification from the console
      · Full Trusted Advisor ­ Available for Business & Enterprise support plans
            · Ability to set CloudWatch alarms when reaching limits
            · Programmatic Access using AWS Support API
```

### p587 — AWS Support Plans  `[content]`

```
AWS Support Plans
                   Basic Support         Developer              Business                                   Enterprise
                   included for all AWS  Recommended if you       Recommended if you have     Recommended     if you have business
                   customers and free    are experimenting or   production workloads in AWS.  and/or mission  critical workloads in
                                                                                                              AWS.
                                            testing in AWS.
AWS Trusted                                                     Full set of checks            Full set of checks
Advisor Best       7 Core checks         7 Core checks          + Programmatic Access using + Programmatic Access using AWS
Practice Checks                                                 AWS Support API               Support API
                   24x7 access to        Business hours email   24x7 phone, email, and chat   24x7 phone, email, and chat access
                                         access to Cloud        access to Cloud Support       to Cloud Support Engineers
Enhanced           customer service,     Support Associates     Engineers
Technical Support  documentation,
                   whitepapers, and      Unlimited cases / 1                                  Unlimited cases / unlimited
                                         primary contact        Unlimited cases / unlimited   contacts (IAM supported)
                   support forums.                              contacts (IAM supported)
Case Severity /                            General guidance:    General guidance: < 24 hours       General guidance: < 24 hours
Response Times                           < 24 business hours**  System impaired: < 12 hours         System impaired: < 12 hours
                                                                Production system impaired:   Production system impaired: < 4 hours
                                           System impaired:                                     Production system down: < 1 hour
                                         < 12 business hours**              < 4 hours             Business-critical system down:
                                                                  Production system down:
                                                                                                             < 15 minutes
                                                                            < 1 hour
```

### p588 — Trusted Advisor ­ Good to know  `[content]`

```
Trusted Advisor ­ Good to know
                                               Primary Account
· Can check if an S3 bucket is made                                                                     SQS Queue
  public                                                                                                   (DLQ)
    · But cannot check for S3 objects that                                                              SQS Queue Lambda Function DynamoDB
       are public inside of your bucket!                                                                                 (Limit Summarizer) Table
    · Use Amazon EventBridge / S3 Events       Lambda Function Trusted Advisor         EventBridge      SNS Topic
       instead / AWS Config Rules                                                          Rule                          Optional
                                               (TA Refresher)  Checks
· Service Limits                               Service Quotas Lambda Function                           Lambda Function
                                                                       (vCPU Checker)                    (Slack Notifier)
    · Limits can only be monitored in Trusted
       Advisor (cannot be changed)                                                   EventBridge                                    Parameter Store
                                                                                          Bus
    · Cases must be created manually in
       AWS Support Centre to increase limits        Secondary Account
    · OR use the AWS Service Quotas            Lambda Function Trusted Advisor EventBridge
       ser vice
                                               (TA Refresher)  Checks                             Rule
© Stephane Maarek                              Service Quotas Lambda Function
                                                                       (vCPU Checker)
```

### p589 — AWS Service Quotas  `[content]`

```
AWS Service Quotas
· Notify you when you're close to a service quota value threshold
· Create CloudWatch Alarms on the Service Quotas console
· Example: Lambda concurrent executions
· Helps you know if you need to request a quota increase or shutdown resources before limit is reached
AWS Lambda Quota
                monitor    trigger
              AWS Service           CW Alarm
                 Quotas
```

### p595 — S3 Durability and Availability  `[content]`

```
   S3 Durability and Availability
     · Durability:
           · High durability (99.999999999%, 11 9's) of objects across multiple AZ
           · If you store 10,000,000 objects with Amazon S3, you can on average expect to
             incur a loss of a single object once every 10,000 years
           · Same for all storage classes
     · Availability:
           · Measures how readily available a service is
           · Varies depending on storage class
           · Example: S3 standard has 99.99% availability = not available 53 minutes a year
```

### p596 — S3 Standard ­ General Purpose  `[content]`

```
   S3 Standard ­ General Purpose
     · 99.99% Availability
     · Used for frequently accessed data
     · Low latency and high throughput
     · Sustain 2 concurrent facility failures
     · Use Cases: Big Data analytics, mobile & gaming applications, content
       distribution...
```

### p597 — S3 Storage Classes ­ Infrequent Access  `[content]`

```
   S3 Storage Classes ­ Infrequent Access
      · For data that is less frequently accessed, but requires rapid access when needed
      · Lower cost than S3 Standard
      · Amazon S3 Standard-Infrequent Access (S3 Standard-IA)
            · 99.9% Availability
            · Use cases: Disaster Recovery, backups
      · Amazon S3 One Zone-Infrequent Access (S3 One Zone-IA)
            · High durability (99.999999999%) in a single AZ; data lost when AZ is destroyed
            · 99.5% Availability
            · Use Cases: Storing secondary backup copies of on-premise data, or data you can recreate
```

### p599 — S3 Intelligent-Tiering  `[content]`

```
   S3 Intelligent-Tiering
     · Small monthly monitoring and auto-tiering fee
     · Moves objects automatically between Access Tiers based on usage
     · There are no retrieval charges in S3 Intelligent-Tiering
     · Frequent Access tier (automatic): default tier
     · Infrequent Access tier (automatic): objects not accessed for 30 days
     · Archive Instant Access tier (automatic): objects not accessed for 90 days
     · Archive Access tier (optional): configurable from 90 days to 700+ days
     · Deep Archive Access tier (optional): config. from 180 days to 700+ days
```

### p602 — AWS Budgets  `[content]`

```
   AWS Budgets
     · Create budget and send alarms when costs exceeds the budget
     · 4 types of budgets: Usage, Cost, Reservation, Savings Plans
     · For Reserved Instances (RI)
           · Track utilization
           · Supports EC2, ElastiCache, RDS, Redshift
     · Up to 5 SNS notifications per budget
     · Can filter by: Service, Linked Account,Tag, Purchase Option, Instance
       Type, Region, Availability Zone, API Operation, etc...
     · Same options as AWS Cost Explorer!
     · 2 budgets are free, then $0.02/day/budget
```

### p603 — Budget Actions                                                       Root OU  `[content]`

```
Budget Actions                                                       Root OU
                                                                    Management Account
· Run actions on your behalf when a budget
  exceeds a certain cost or usage threshold               Budget threshold breach
                                                       triggers Budget Action to apply
· Supports 3 action types:
                                                         a restrictive SCP on the OU
    · Applying an IAM Policy to a user, group, or IAM
       role                                            AWS Budgets                SCP
    · Applying Service Control Policy (SCP) to an OU                        apply
    · Stop EC2 or RDS Instances
                                                                    Dev OU
· Actions can be executed automatically or
  require a workflow approval process                  Member Accounts
· Reduces unintentional overspending in your
  account
```

### p604 — Centralized Budget Management  `[content]`

```
Centralized Budget Management
                   Management Account                                           Current OU
                   AWS Budgets                                                 Member Account
                                                                                         1. Budget set by Management
Amazon SNS                                                                               account for Member account
                                                                                               using account filter
                            Amazon SNS             2. Budget threshold breach
                                                        sends a notification   Restrictive OU
                       3. Trigger Lambda function
                                                   4a. Move account to         Member Account
                   4b. Send an Email                   restrictive OU
                   about this move                                                                            SCP
                   Lambda Function
```

### p605 — Decentralized Budget Management  `[content]`

```
Decentralized Budget Management
                                                AWS Organization       CloudFormation
                                             Management Account
                                         OU                                 StackSet to deploy Budget
                                                                            configuration to Member accounts
                          Member Account
                                                                             OU
                   Warning Notification      Critical Notification
                                                                       Member Accounts
                   SNS                                            SNS
                   email                     EC2 Instance
```

### p606 — Cost Explorer  `[content]`

```
   Cost Explorer
     · Visualize, understand, and manage your AWS costs and usage over time
     · Create custom reports that analyze cost and usage data.
     · Analyze your data at a high level: total costs and usage across all accounts
     · Or Monthly, hourly, resource level granularity
     · Choose an optimal Savings Plan (to lower prices on your bill)
     · Forecast usage up to 12 months based on previous usage
```

### p607 — Cost Explorer ­ Example  `[content]`

```
Cost Explorer ­ Example
```

### p608 — AWS Compute Optimizer  `[content]`

```
   AWS Compute Optimizer
       · Reduce costs and improve performance by
         recommending optimal AWS resources for your
         workloads
       · Helps you choose optimal configurations and right-
         size your workloads (over/under provisioned)
       · Uses Machine Learning to analyze your resources'
         configurations and their utilization CloudWatch
         metrics
       · Supported resources
              · EC2 instances
              · EC2 Auto Scaling Groups
              · EBS volumes
              · Lambda functions
       · Lower your costs by up to 25%
       · Recommendations can be exported to S3
```

### p609 — Compute Optimizer ­ CloudWatch Agent  `[content]`

```
Compute Optimizer ­ CloudWatch Agent
                                                                                                             EC2 Instances with
                                                                                                       CloudWatch Agent Installed
       · Needed to analyze Memory Utilization  Send Metrics
       · Not needed for CPU, NetworkIn/Out,     (e.g., RAM)
         DiskReadOps, DiskWriteOps, ...                               CloudWatch
© Stephane Maarek                                            analyze
                                                                      Compute
                                                                      Optimizer
```

## storage_db_cost — Optimize storage and database costs (cost_optimized) · 6 slides

### p326 — Local EC2 Instance Store                 Very high IOPS  `[content]`

```
   Local EC2 Instance Store                 Very high IOPS
     · Physical disk attached to the
       physical server where your EC2 is
     · Very High IOPS (because physical)
     · Disks up to 7.5 TiB (can change
       over time), stripped to reach 60
       TiB (can change over time...)
     · Block Storage (just like EBS)
     · Cannot be increased in size
     · Risk of data loss if hardware fails
```

### p592 — S3 Storage Classes  `[content]`

```
   S3 Storage Classes
     · Amazon S3 Standard - General Purpose
     · Amazon S3 Standard-Infrequent Access (IA)
     · Amazon S3 One Zone-Infrequent Access
     · Amazon S3 Glacier Instant Retrieval
     · Amazon S3 Glacier Flexible Retrieval
     · Amazon S3 Glacier Deep Archive
     · Amazon S3 Intelligent Tiering
     · Can move between classes manually or using S3 Lifecycle configurations
```

### p594 — S3 Storage Classes  `[content]`

```
   S3 Storage Classes
     · Amazon S3 Standard - General Purpose
     · Amazon S3 Standard-Infrequent Access (IA)
     · Amazon S3 One Zone-Infrequent Access
     · Amazon S3 Glacier Instant Retrieval
     · Amazon S3 Glacier Flexible Retrieval
     · Amazon S3 Glacier Deep Archive
     · Amazon S3 Intelligent Tiering
     · Can move between classes manually or using S3 Lifecycle configurations
```

### p598 — Amazon S3 Glacier Storage Classes  `[content]`

```
   Amazon S3 Glacier Storage Classes
      · Low-cost object storage meant for archiving / backup
      · Pricing: price for storage + object retrieval cost
      · Amazon S3 Glacier Instant Retrieval
            · Millisecond retrieval, great for data accessed once a quarter
            · Minimum storage duration of 90 days
      · Amazon S3 Glacier Flexible Retrieval (formerly Amazon S3 Glacier):
            · Expedited (1 to 5 minutes), Standard (3 to 5 hours), Bulk (5 to 12 hours) ­ free
            · Minimum storage duration of 90 days
      · Amazon S3 Glacier Deep Archive ­ for long term storage:
            · Standard (12 hours), Bulk (48 hours)
            · Minimum storage duration of 180 days
```

### p600 — S3 Storage Classes Comparison  `[content]`

```
S3 Storage Classes Comparison
                   Standard  Intelligent-  Standard-IA  One Zone-IA  Glacier Instant Glacier Flexible    Glacier Deep
                               Tiering                                                                      Archive
                    99.99%                                                         Retrieval  Retrieval
                    99.9%       99.9%
Durability            >= 3       99%                    99.999999999% == (11 9's)
                     None        >= 3
Availability         None       None       99.9%        99.5%                      99.9%      99.99%     99.99%
                     None
Availability SLA                           99%          99%                        99%        99.9%      99.9%
Availability                               >= 3         1                          >= 3       >= 3       >= 3
Zones
Min. Storage                               30 Days      30 Days                    90 Days    90 Days    180 Days
Duration Charge
Min. Billable                None          128 KB       128 KB                     128 KB     40 KB      40 KB
Object Size                  None
Retrieval Fee                              Per GB retrieved Per GB retrieved Per GB retrieved Per GB retrieved Per GB retrieved
                                                                     https://aws.amazon.com/s3/storage-classes/
```

### p601 — S3 Storage Classes ­ Price Comparison  `[content]`

```
S3 Storage Classes ­ Price Comparison
Example: us-east-1
                    Standard      Intelligent-Tiering  Standard-IA    One Zone-IA  Glacier Instant  Glacier Flexible         Glacier Deep
                     $0.023                                                           Retrieval         Retrieval                Archive
Storage Cost                      $0.0025 - $0.023     $0.0125        $0.01        $0.004               $0.0036                 $0.00099
(per GB per month)
                                                                                                     GET: $0.0004            GET: $0.0004
Retrieval Cost      GET: $0.0004  GET: $0.0004         GET: $0.001 GET: $0.001 GET: $0.01             POST: $0.03             POST: $0.05
                                  POST: $0.005         POST: $0.01 POST: $0.01 POST: $0.02
(per 1000 request) POST: $0.005                                                                     Expedited: $10          Standard: $0.10
                                                                                                    Standard: $0.05           Bulk: $0.025
                                                                                                       Bulk: free
Retrieval Time                                         Instantaneous                                Expedited (1 ­ 5 mins)  Standard (12 hours)
                                                                                                    Standard (3 ­ 5 hours)    Bulk (48 hours)
                                                                                                      Bulk (5 ­ 12 hours)
Monitoring Cost                   $0.0025
(per 1000 objects)
                                                                                   https://aws.amazon.com/s3/pricing/
```

## migration_strategies — Design migration strategies using AWS frameworks (resilience_migration) · 23 slides

### p367 — AWS DataSync  `[content]`

```
AWS DataSync
Private VIF through Direct Connect
     Corporate                      Public VIF   AWS Cloud
     Data Center                    Private VIF      VPC
                   Direct Connect
DataSync Agent                                   PrivateLink    Interface     AWS
                                                              VPC Endpoint  DataSync
```

### p371 — AWS Transfer Family  `[content]`

```
   AWS Transfer Family
      · A fully-managed service for file transfers into and out of Amazon S3 or
        Amazon EFS using the FTP protocol
      · Supported Protocols
            · AWS Transfer for FTP (File Transfer Protocol (FTP))
            · AWS Transfer for FTPS (File Transfer Protocol over SSL (FTPS))
            · AWS Transfer for SFTP (Secure File Transfer Protocol (SFTP))
      · Managed infrastructure, Scalable, Reliable, Highly Available (multi-AZ)
      · Pay per provisioned endpoint per hour + data transfers in GB
      · Store and manage users' credentials within the service
      · Integrate with existing authentication systems (Microsoft Active Directory,
        LDAP, Okta, Amazon Cognito, custom)
      · Usage: sharing files, public datasets, CRM, ERP, ...
```

### p372 — AWS Transfer Family  `[content]`

```
AWS Transfer Family
                   MS Active Directory  authenticate
                   LDAP
                   ...                                AWS Transfer for SFTP
                                                      AWS Transfer for FTPS
                                                                                       Amazon S3
                                                                             IAM Role
                      Users             Route 53      AWS Transfer for FTP
                   (FTP client)         (optional)      (only within VPC)
                                                      AWS Transfer Family              Amazon EFS
```

### p373 — AWS Transfer Family ­ Endpoint Types  `[content]`

```
AWS Transfer Family ­ Endpoint Types
              Public Endpoint       VPC Endpoint with Internal Access      VPC Endpoint with Internet-facing Access
              Internet                              VPC                                     Internet
                  AWS Cloud                                  EC2 Instance  VPC                           EC2 Instance
                                                                           EIP
     · IPs managed by AWS (subject
         to change, use DNS names)      VPN or                                 VPN or
                                    Direct Connect                         Direct Connect
     · Can't setup allow lists by
         source IP addresses               Corporate Data Center                  Corporate Data Center
© Stephane Maarek                   · Static private IPs                   · Static private IPs
                                    · Setup allow lists (SGs & NACLs)      · Static public IPs (EIPs)
                                                                           · Setup Security Groups
```

### p612 — Cloud Migration Strategies:The 7Rs  `[content]`

```
   Cloud Migration Strategies:The 7Rs
                                https://aws.amazon.com/blogs/enterprise-strategy/new-possibilities-seven-strategies-to-accelerate-your-application-migration-to-aws/
```

### p613 — Cloud Migration Strategies:The 7Rs  `[content]`

```
   Cloud Migration Strategies:The 7Rs
     · Retire
           · Turn off things you don't need (maybe as a result of Re-architecting)
           · Helps with reducing the surface areas for attacks (more security)
           · Save cost, maybe up to 10% to 20%
           · Focus your attention on resources that must be maintained
     · Retain
           · Do nothing for now (it's still a decision to make in a Cloud Migration)
           · Security, data compliance, performance, unresolved dependencies
           · No business value to migrate, mainframe or mid-range and non-x86 Unix apps
```

### p614 — Cloud Migration Strategies:The 7Rs  `[content]`

```
   Cloud Migration Strategies:The 7Rs
     · Relocate
           · Move apps from on-premises to its Cloud version
           · Move EC2 instances to a different VPC, AWS account or AWS Region
           · Example: transfer servers from VMware Software-defined Data Center (SSDC) to
             VMware Cloud on AWS
     · Rehost "lift and shift"
           · Simple migrations by re-hosting on AWS (applications, databases, data...)
           · Migrate machines (physical, virtual, another Cloud) to AWS Cloud
           · No cloud optimizations being done, applications is migrated as is
           · Could save as much as 30% on cost
           · Example: Migrate using AWS Application Migration Service
```

### p615 — Cloud Migration Strategies:The 7Rs  `[content]`

```
   Cloud Migration Strategies:The 7Rs
     · Replatform "lift and reshape"
           · Example: migrate your database to RDS
           · Example: migrate your application to Elastic Beanstalk
           · Not changing the core architecture, but leverage some Cloud optimizations
           · Save time and money by moving to a fully managed service or Serverless
     · Repurchase "drop and shop"
           · Moving to a different product while moving to the Cloud
           · Often you move to a SaaS platform
           · Expensive in the short term, but quick to deploy
           · Example: CRM to Salesforce.com, HR to Workday, CMS to Drupal
```

### p616 — Cloud Migration Strategies:The 7Rs  `[content]`

```
   Cloud Migration Strategies:The 7Rs
     · Refactor / Re-architect
           · Reimagining how the application is architected using Cloud Native features
           · Driven by the need of the business to add features and improve scalability,
             performance, security, and agility
           · Move from a monolithic application to micro-services
           · Example: move an application to Serverless architectures, use AWS S3
```

### p623 — File Gateway: Read Only Replicas  `[content]`

```
File Gateway: Read Only Replicas
```

### p626 — AWS Snowball  `[content]`

```
AWS Snowball
· Highly-secure, portable devices to collect and process data at the edge,
 and migrate data into and out of AWS
· Helps migrate up to Petabytes of data
                   Device  Compute         Memory  Storage (SSD)
                                           416 GB      210 TB
Snowball Edge Storage Optimized 104 vCPUs  416 GB      28 TB
Snowball Edge Compute Optimized 104 vCPUs
                                                                  Snowball Edge
```

### p627 — Data Migrations with Snowball  `[content]`

```
Data Migrations with Snowball
                   Time to Transfer           Challenges:
                                              · Limited connectivity
                   100 Mbps 1Gbps    10Gbps   · Limited bandwidth
                                              · High network cost
10 TB              12 days 30 hours 3 hours   · Shared bandwidth (can't
100 TB
1 PB               124 days 12 days 30 hours    maximize the line)
                                              · Connection stability
                   3 years 124 days 12 days
             AWS Snowball: offline devices to perform data migrations
If it takes more than a week to transfer over the network, use Snowball devices!
```

### p628 — Diagrams  `[diagram]`

```
Diagrams
· Direct upload to S3:
                                             www: 10Gbit/s
                             client                    Amazon S3
                                                          bucket
· With Snowball:
                                         ship
                   client AWS                               AWS import/ Amazon S3
                               Snowball
                                                            Snowball export  bucket
```

### p629 — What is Edge Computing?  `[content]`

```
   What is Edge Computing?
      · Process data while it's being created on an edge location
            · A truck on the road, a ship on the sea, a mining station underground...
      · These locations may have limited internet and no access to computing power
      · We setup a Snowball Edge device to do edge computing
            · Snowball Edge Compute Optimized (dedicated for that use case) & Storage Optimized
            · Run EC2 Instances or Lambda functions at the edge
      · Use cases: preprocess data, machine learning, transcoding media
```

### p630 — Snow Family ­ Improving Transfer Performance  `[content]`

```
   Snow Family ­ Improving Transfer Performance
     · Most impactful to least:
           · Perform multiple write operations at one time - from multiple terminals
           · Transfer small files in batches ­ zip up small files until at least 1MB
           · Don't perform other operations on files during transfer
           · Reduce local network use
           · Eliminate unnecessary hops ­ directly connect to the computer
     · The data transfer rate using the file interface is typically between 25
       MB/s and 40 MB/s. If you need to transfer data faster than this, use the
       Amazon S3 Adapter for Snowball, which has a data transfer rate typically
       between 250 MB/s and 400 MB/s
```

### p634 — DMS ­ Good things to know  `[content]`

```
   DMS ­ Good things to know
     · Works over VPC Peering,VPN (site to site, software), Direct Connect
     · Supports Full Load, Full Load + CDC, or CDC only
     · Oracle:
           · Source: Supports TDE for the source using "BinaryReader"
           · Target: Supports BLOBs in tables that have a primary key, and TDE
     · OpenSearch:
           · Source: does not exist
           · Target: possible to migrate from a relational database using DMS
           · Therefore, DMS cannot be used to replicate OpenSearch data
```

### p635 — Snowball + Database Migration Service (DMS)  `[content]`

```
   Snowball + Database Migration Service (DMS)
     · Larger data migrations can include many terabytes of information.
     · Can be limited due to network bandwidth or size of data
     · AWS DMS can use Snowball Edge & Amazon S3 to speed up migration
     · Following stages:
           1. You use the AWS Schema Conversion Tool (AWS SCT) to extract the data
               locally and move it to an Edge device.
           2. You ship the Edge device or devices back to AWS.
           3. After AWS receives your shipment, the Edge device automatically loads its
               data into an Amazon S3 bucket.
           4. AWS DMS takes the files and migrates the data to the target data store. If you
               are using change data capture (CDC), those updates are written to the
               Amazon S3 bucket and then applied to the target data store.
```

### p636 — AWS Cloud Adoption Readiness Tool (CART)  `[content]`

```
   AWS Cloud Adoption Readiness Tool (CART)
       · Helps organizations develop efficient and effective plans for cloud adoption and migrations
       · Transforms your idea of moving to the cloud into a detailed plan that follows AWS best
         practices
       · Answer a set of questions across six perspectives (business, people, process, platform,
         operations, security)
       · Generates a custom report on your level of migration readiness
```

### p647 — AWS Application Discovery Service  `[content]`

```
   AWS Application Discovery Service
      · Plan migration projects by gathering information about on-premises data centers
      · Server utilization data and dependency mapping are important for migrations
      · Agentless Discovery (AWS Agentless Discovery Connector)
             · Open Virtual Appliance (OVA) package that can be deployed to a VMware host
             · VM inventory, configuration, and performance history such as CPU, memory, and disk usage
             · OS agnostic
      · Agent-based Discovery (AWS Application Discovery Agent)
             · System configuration, system performance, running processes, and details of the network
                connections between systems
             · Supports Microsoft Server, Amazon Linux, Ubuntu, RedHat, CentOS, SUSE...
      · Resulting data can be exported as CSV or viewed within AWS Migration Hub
      · Data can be explorer using pre-defined queries in Amazon Athena
```

### p648 — AWS Application Discovery Service ­  `[content]`

```
AWS Application Discovery Service ­
Migration Hub Data Exploration
· Allows you to use Amazon Athena to analyze data                      On-Premises Data Center
  collected from on-premises servers during discovery
                                                         Servers with
· Data is automatically stored in S3 bucket at regular  Agent installed
  inter vals
· Use Pre-defined or custom queries in Amazon Athena    data discovered
  to analyze data                                       & data sources
· Example: type of processes running on each server                      Amazon S3
· Ability to upload additional data sources such as
  Configuration Management Database (CMDB) exports
· Integrate Athena with QuickSight to visualize data
                                                                         Athena
```

### p649 — AWS Application Migration Service (MGN)  `[content]`

```
AWS Application Migration Service (MGN)
· The "AWS evolution" of CloudEndure Migration, replacing AWS Server Migration Service (SMS)
· Lift-and-shift (rehost) solution which simplify migrating applications to AWS
· Converts your physical, virtual, and cloud-based servers to run natively on AWS
· Supports wide range of platforms, Operating Systems, and databases
· Minimal downtime, reduced costs
                   Corporate Data Center / Any cloud                          AWS Cloud
                                                                                     Staging
                     OS                                                                                        Application Migration Service
                   Apps                               continuous replication
                                                                                                                                Production
                     DB
                          Disks                                                                       cutover
                                 AWS Replication                              Low-cost EC2 instances  Target EC2 instances
                                       Agent                                       & EBS volumes         & EBS volumes
```

### p652 — AWS Migration Evaluator  `[content]`

```
AWS Migration Evaluator
· Helps you build a data-driven business case for migration to AWS
· Provides a clear baseline of what your organization is running today
· Install Agentless Collector to conduct broad-based discovery
· Take a snapshot of on-premises foot-print, server dependepncies, ...
· Analyze current state, define target state, then develop migration plan
Install Collector           Gather Data
Download and configure the  Connect to hypervisors and server
on-premises Agentless Collector to gather inventory, resource utilization
                                     Import Data                           AWS Migration      Quick Insights                    Business Case
                                                                              Evaluator
                             Upload existing data from 3rd party                          Review Quick Insights report      Gain expert guidance to build
                            tools or Application Discovery Service                        for customized cost insights  a business case for migration to AWS
```

### p654 — AWS Backup  `[content]`

```
   AWS Backup
     · Supports PITR for supported services
     · On-Demand and Scheduled backups
     · Tag-based backup policies
     · You create backup policies known as Backup Plans
           · Backup frequency (every 12 hours, daily, weekly, monthly, cron expression)
           · Backup window
           · Transition to Cold Storage (Never, Days,Weeks, Months,Years)
           · Retention Period (Always, Days,Weeks, Months,Years)
```

## disaster_recovery — Design disaster recovery architectures (resilience_migration) · 15 slides

### p184 — EC2 Instance Recovery  `[content]`

```
EC2 Instance Recovery
· Status Check:
    · Instance status = check the EC2 VM
    · System status = check the underlying hardware
                                 monitor                            alert
                   EC2 Instance           CloudWatch Alarm                 SNS Topic
                                          StatusCheckFailed_System
                                     EC2 Instance Recovery
· Recovery: Same Private, Public, Elastic IP, metadata, placement group
```

### p197 — Auto Scaling ­ Health Checks  `[content]`

```
Auto Scaling ­ Health Checks
· Health checks available:                    GOOD HEALTH CHECK      BAD HEALTH CHECK
    · EC2 Status Checks                                     ASG                          ASG
    · ELB Health Checks (HTTP)                       (Target Group)               (Target Group)
    · Custom Health Checks ­ send
                                              /health-server         /number-customers
       instance's health to an ASG using AWS
       CLI or AWS SDK (set-instance-health)   EC2 Instance           EC2 Instance
· ASG will launch a new instance after                               DB call
  terminating an unhealthy one
· Make sure the health check is simple
  and checks the correct thing
© Stephane Maarek                                                    RDS DB Instance
```

### p278 — Routing Policies ­ Failover (Active-Passive)  `[content]`

```
Routing Policies ­ Failover (Active-Passive)
                                           Health Check  EC2 Instance
                                           (mandatory)    (Primary)
                   DNS Requests            Failover
Client
                                 Amazon
                                 Route 53
                                                                     EC2 Instance
                                                         (Secondary ­ Disaster Recovery)
```

### p289 — Route 53 ­ Health Checks                                             Health Check   Amazon Route 53  `[content]`

```
   Route 53 ­ Health Checks                                             Health Check   Amazon Route 53
                                                                 us-east-1
      · HTTP Health Checks are only for public                                                DNS Record
        resources                                                     ALB             (latency, geoproximity, ...)
      · Health Check => Automated DNS Failover:                 Auto Scaling group     Health Check
                                                                   EC2 Instance
            1. Health checks that monitor an endpoint                                  eu-west-1
                 (application, server, other AWS resource)
                                                                                             ALB
            2. Health checks that monitor other health
                 checks (Calculated Health Checks)                                    Auto Scaling group
            3. Health checks that monitor CloudWatch                                      EC2 Instance
                 Alarms (full control !!) ­ e.g., throttles of
                 DynamoDB, alarms on RDS, custom metrics,
                 ... (helpful for private resources)
      · Health Checks are integrated with CW
        metrics
```

### p290 — Route 53 ­ Calculated Health Checks  `[content]`

```
Route 53 ­ Calculated Health Checks
· Combine the results of multiple Health               Amazon Route 53
 Checks into a single Health Check
                                                         Health Check
· You can use OR, AND, or NOT                               (Parent)
· Can monitor up to 256 Child Health Checks   Health Check Health Check Health Check
· Specify how many of the health checks need  (Child)  (Child)          (Child)
 to pass to make the parent pass
· Usage: perform maintenance to your website
 without causing all health checks to fail
                                              monitor  monitor  monitor
                                              EC2 Instance EC2 Instance EC2 Instance
```

### p293 — Health Checks Solution Architecture  `[content]`

```
Health Checks Solution Architecture
RDS multi-region failover
                          Option 1:              HTTP call
                          /health-db route
RDS Main                                                         Health check
us-east-1                 Option 2:                              CW Alarm linked to Health Check
                          CW Alarm
       Async replication
RDS Read Replica          Promote Read Replicas         trigger  CW Event linked to CW Alarm
us-west-2                                        Update DNS      (Or SNS topic)
```

### p303 — EC2 with Elastic IP                                    Elastic IP Address  · Quick failover  `[content]`

```
EC2 with Elastic IP                                    Elastic IP Address  · Quick failover
                   Access instance using                                   · The client should not
                   Public IP (Elastic IP                                    see the change
                                                                            happen
User
                                           Public EC2                      · Helpful if the client
                                                                            needs to resolve by
                                        Move Elastic IP                     static Public IP
                                        In case of DR                       address
                   Standby Instance                                        · Does not scale
                                                                           · Cheap
```

### p637 — Disaster Recovery Overview  `[content]`

```
   Disaster Recovery Overview
     · Any event that has a negative impact on a company's business continuity
       or finances is a disaster
     · Disaster recovery (DR) is about preparing for and recovering from a
       disaster
     · What kind of disaster recovery?
           · on-premises => on-premises: traditional DR, and very expensive
           · on-premises => AWS Cloud: hybrid recovery
           · AWS Cloud Region A => AWS Cloud Region B
     · Need to define two terms:
           · RPO: Recovery Point Objective
           · RTO: Recovery Time Objective
```

### p638 — RPO and RTO                                             Downtime  `[content]`

```
RPO and RTO                                             Downtime
                                   Data loss
                              RPO             Disaster            RTO
```

### p639 — Disaster Recovery Strategies  `[content]`

```
   Disaster Recovery Strategies
     · Backup and Restore
     · Pilot Light
     · Warm Standby
     · Hot Site / Multi Site Approach
                                                                 Faster RTO
```

### p640 — Backup and Restore (High RPO)  `[content]`

```
Backup and Restore (High RPO)
                   Corporate data                       AWS Cloud  lifecycle                                                                                                                       AWS Cloud
                   center
                                                                                                                                                                                                   Amazon EC2
                                   AWS Storage Gateway  Amazon S3
                                                                                                                                                                                                        AMI
                                   AWS Snowball         Glacier                                                                                                                                    Amazon RDS
      AWS Cloud                    Scheduled regular
                                   snapshots
     EBS
Redshift                                                Snapshot
  RDS
```

### p641 — Disaster Recovery ­ Pilot Light  `[content]`

```
Disaster Recovery ­ Pilot Light
· A small version of the app is always running in the cloud
· Useful for the critical core (pilot light)
· Very similar to Backup and Restore
· Faster than Backup and Restore as critical systems are already up
                   Corporate data                    AWS Cloud
                   center
                                   Route 53
                                   Data Replication  EC2 (not running)
                                                       RDS (running)
```

### p642 — Warm Standby  `[content]`

```
Warm Standby
· Full system is up and running, but at minimum size
· Upon disaster, we can scale to production load
                         Corporate data  Route 53          AWS Cloud
                         center
                                                                 ELB
                   Reverse
                   proxy
                   App                                     EC2 Auto Scaling         failover
                   Server                                     (minimum)
                   Primary               Data Replication
                   DB
                                                           RDS Secondary (running)
```

### p643 — Multi Site / Hot Site Approach  `[content]`

```
Multi Site / Hot Site Approach
· Very low RTO (minutes or seconds) ­ very expensive
· Full Production Scale is running AWS and On Premise
                         Corporate data  active            active  AWS Cloud
                         center
                                                 Route 53               ELB
                   Reverse
                   proxy
                   App                                             EC2 Auto Scaling         failover
                   Server                                            (production)
                   Primary               Data Replication
                   DB
                                                                   RDS secondary (running)
```

### p650 — AWS Elastic Disaster Recovery (DRS)  `[content]`

```
AWS Elastic Disaster Recovery (DRS)
· Used to be named "CloudEndure Disaster Recovery"
· Quickly and easily recover your physical, virtual, and cloud-based servers into AWS
· Example: protect your most critical databases (including Oracle, MySQL, and SQL Server),
  enterprise apps (SAP), protect your data from ransomware attacks, ...
· Continuous block-level replication for your servers
                   Corporate Data Center / Any cloud                          AWS Cloud
                                                                                     Staging
                     OS                                                                               Elastic Disaster Recovery
                   Apps
                                                                                                                     Production
                     DB
                          Disks  AWS Replication      continuous replication                           failover
                                       Agent                 (seconds)                                (minutes)
                                                              failback        Low-cost EC2 instances             Target EC2 instances
                                                                                   & EBS volumes                    & EBS volumes
```

## iac — Design infrastructure as code (ops_automation) · 13 slides

### p561 — AWS CloudFormation  `[content]`

```
   AWS CloudFormation
     · Infrastructure as code (IaC) in AWS
     · Portability of stacks across multiple accounts and regions
     · Backbone of the Elastic Beanstalk service
     · Backbone of the Service Catalog service
     · Backbone of the SAM (Serverless Application Model) framework
     · Must-know service as a developer / sysops / devops
```

### p562 — Retaining Data on Deletes  `[content]`

```
   Retaining Data on Deletes
      · You can put a DeletionPolicy on any resource to control what happens when
        the CloudFormation template is deleted
      · DeletionPolicy=Retain:
            · Specify on resources to preserve / backup in case of CloudFormation deletes
            · To keep a resource, specify Retain (works for any resource / nested stack)
      · DeletionPolicy=Snapshot:
            · EBS Volume, ElastiCache Cluster, ElastiCache ReplicationGroup
            · RDS DBInstance, RDS DBCluster, Redshift Cluster
      · DeletePolicy=Delete (default behavior):
            · Note: for AWS::RDS::DBCluster resources, the default policy is Snapshot
            · Note: to delete an S3 bucket, you need to first empty the bucket of its content
```

### p563 — CloudFormation Custom Resources (Lambda)  `[content]`

```
CloudFormation Custom Resources (Lambda)
· You can define a Custom Resource in        CloudFormation
  CloudFormation to address any of these     Custom Resource
  use cases:
                                              Create, update, delete
· An AWS resource is not yet supported
  (new service for example)               AWS Lambda Function
                                            API calls
· An on-premises resource
· Emptying an S3 bucket before being       Whatever you want
  deleted
· Fetch an AMI id
· Anything you want...!
```

### p564 — CloudFormation ­ StackSets  `[content]`

```
CloudFormation ­ StackSets
· Create, update, or delete stacks across  CloudFormation StackSet
  multiple accounts and regions with a           Admin Account
  single operation
                                           Account A   Account A   Account B
· Administrator account to create
  StackSets                                 us-east-1  ap-south-1  eu-west-2
· Trusted accounts to create, update,
  delete stack instances from StackSets
· When you update a stack
  set, all associated stack instances are
  updated throughout all accounts and
  regions
· Enable Automatic Deployment feature to
  automatically deploy to accounts in AWS
  Organization or OUs
```

### p565 — CloudFormation Drift Overview  `[content]`

```
CloudFormation Drift Overview
· CloudFormation allows you to create                        SSHSecurityGroup
 infrastructure
                                                    Type Protocol/Port Source
· But it doesn't protect you against manual
 configuration changes                              SSH TCP/22                     10.0.0.115/32
· How do we know if our resources have drifted?                 StackECm2oCdiofynstohlreough
                                                    Type Protocol/Port Source
· We can use CloudFormation Drift!                  SSH TCP/22                     0.0.0.0/0
· Detect drift on an entire stack or on individual  Compare
 resources within a stack
                                                    Template CloudFormation Drift  Drifted!
```

### p566 — CloudFormation ­ Integration with Secrets  `[content]`

```
CloudFormation ­ Integration with Secrets
Manager
                                                                                 secret is generated
                   reference secret in
                    RDS DB instance
                   link the secret to
                   RDS DB instance
```

### p567 — CloudFormation - Resource Import                                                        Template  `[content]`

```
CloudFormation - Resource Import                                                        Template
                                                                              (with resources to import)
· Import existing resources into existing/new stacks
· You don't need to delete and re-create the
  resources as part of a CloudFormation stack
· During import operation, you'll need                                        import resources
    · A template that describes the entire stack (original stack   S3 bucket  CloudFormation
       resources & target resources to import)                    (MyBucket)
    · A Unique identifier for each target resource (ex.                       Stack
       BucketName for S3 buckets)
· Each resource to import must have a DeletionPolicy
  attribute (any value) & Identifier
· Can't import the same resource into multiple stacks
                                               manage through CloudFormation
                                                                               S3 bucket
                                                                              (MyBucket)
```

### p568 — AWS Service Catalog  `[content]`

```
   AWS Service Catalog
     · Users that are new to AWS have too many options, and may create
       stacks that are not compliant / in line with the rest of the organization
     · Some users just want a quick self-service portal to launch a set of
       authorized products pre-defined by admins
     · Includes: virtual machines, databases, storage options, etc...
     · Enter AWS Service Catalog!
```

### p569 — Service Catalog diagram  `[diagram]`

```
Service Catalog diagram
                                      USER TASKS ADMIN TASKS  Product  Portfolio               Control
                        CloudFormation                                 Collection of Products        IAM Permissions to
                            Templates                                       launch                    Access Portfolios
                          Product List                                                         Provisioned Products
                     Authorized by IAM                                                              Ready to use
                                                                                                Properly Configured
                                                                                                  Properly Tagged
```

### p570 — AWS Service Catalog  `[content]`

```
   AWS Service Catalog
      · Create and manage catalogs of IT services that are approved on AWS
      · The "products" are CloudFormation templates
      · Ex:Virtual machine images, Servers, Software, Databases, Regions, IP address ranges
      · CloudFormation helps ensure consistency, and standardization by Admins
      · They are assigned to Portfolios (teams)
      · Teams are presented a self-service portal where they can launch the products
      · All the deployed products are centrally managed deployed services
      · Helps with governance, compliance, and consistency
      · Can give user access to launching products without requiring deep AWS knowledge
      · Integrations with "self-service portals" such as ServiceNow
```

### p573 — AWS Cloud Development Kit (CDK)  `[content]`

```
AWS Cloud Development Kit (CDK)
· Define your cloud infrastructure using a familiar language:
     · JavaScript/TypeScript, Python, Java, and .NET
· The code is "compiled" into a CloudFormation template (JSON/YAML)
· You can therefore deploy infrastructure and application runtime code together
     · Great for Lambda functions
     · Great for Docker containers in ECS / EKS
               CDK Application
                       CDK CLI  CloudFormation                                   CloudFormation
                                    Template
          Programming
          Languages
```

### p574 — CDK Example  `[content]`

```
CDK Example
```

### p582 — AWS Cloud Map  `[content]`

```
AWS Cloud Map
· A fully managed resource discovery                              Without Cloud Map
  service
                                            Frontend service                        Backend service
· Creates a map of the backend                                                                   Version 1
  services/resources that your                 code change
  applications depend on                        is required
· You register your application                                                       Version 2
  components, their locations, attributes,
  and health status with AWS Cloud Map                            With Cloud Map
· Integrated health checking (stop          Frontend service                        Backend service
  sending traffic to unhealthy endpoints)
· Your applications can query AWS           2. Dynamic lookup     3. Connect to v2    Version 1
  Cloud Map using AWS SDK, API, or          to find the location                      Version 2
  DNS
                                                    of v2
                                    AWS Cloud Map                 1. Update endpoint
                                                                      from v1 to v2
```

## cicd_devsecops — Design CI/CD and DevSecOps pipelines (ops_automation) · 12 slides

### p556 — AWS CodeDeploy                            v1  v2  `[content]`

```
   AWS CodeDeploy                            v1  v2
      · We want to deploy our application    v1  v2
        automatically to many EC2 instances
                                             v1  v2
      · These instances are not managed by
        Elastic Beanstalk                    v1  v2
      · There are several ways to handle
        deployments using open source
        tools (Ansible,Terraform, Chef,
        Puppet, etc...)
      · We can use the managed Service
        AWS CodeDeploy
      · CodeDeploy can deploy to:
        EC2, ASG, ECS & Lambda
```

### p557 — CodeDeploy to EC2  `[content]`

```
CodeDeploy to EC2
· Define how to deploy the
application using
appspec.yml + deployment      v1                                            v2  v2  v2
strategy                      Half
                                                                Other Half
· Will do in-place update to  v1                                            v2  v2  v2
your fleet of EC2 instances
· Can use hooks to verify     v1  v1                                        v1      v2
the deployment after each
deployment phase              v1  v1                                        v1      v2
```

### p558 — CodeDeploy to ASG                             ALB  `[content]`

```
   CodeDeploy to ASG                             ALB
     · In place updates:                    Blue/Green deployment
           · Updates current existing EC2              Auto Scaling Group
             instances
                                            EC2 Instances  EC2 Instances
           · Instances newly created by an
             ASG will also get automated    Launch Template v1 Launch Template v2
             deployments
                                            CodeDeploy
     · Blue / green deployment:
           · A new auto-scaling group is
             created (settings are copied)
           · Choose how long to keep the
             old instances
           · Must be using an ELB
```

### p572 — CICD Architecture for SAM                                                     DynamoDB  `[diagram]`

```
CICD Architecture for SAM                                                     DynamoDB
                                                                CodePipeline
                   CodeCommit  CodeBuild CloudFormation                                           v1
                                                                                               Traffic shifting with alias
                               Build, test, package  + SAM                    CodeDeploy v2
                                                                              API Gateway
```

### p743 — Continuous Integration  `[content]`

```
Continuous Integration
· Developers push the code to a code           Tell developer                     Push code
  repository often (GitHub / CodeCommit /      results of build                   often
  Bitbucket / etc...)
                                               Build Server                       Code
· A testing / build server checks the code as                                  Repository
  soon as it's pushed (CodeBuild / Jenkins CI
  / etc...)                                                      Get code
                                                                 build & test
· The developer gets feedback about the
  tests and checks that have passed / failed
· Find bugs early, fix bugs
· Deliver faster as the code is tested
· Deploy often
· Happier developers, as they're unblocked
```

### p744 — Continuous Delivery  `[content]`

```
Continuous Delivery
· Ensure that the software can be released                   Code      Push code
  reliably whenever needed.                              Repository    often
· Ensures deployments happen often and                   Build Server  Get code
  are quick                                                            build & test
· Shift away from "one release every 3                                     Deploy every
  months" to "5 releases a day"                          Deployment passing build
· That usually means automated deployment                   Server
· CodeDeploy                                Application  Application   Application
· Jenkins CD                                 Server v1    Server v1     Server v1
· Spinnaker
· Etc...                                                 Application   Application
                                                          Server v2     Server v2
                                            Application
                                             Server v2
```

### p745 — Technology Stack for CICD  `[content]`

```
Technology Stack for CICD
Code                                 Build  Test              Deploy       Provision
                           AWS          AWS CodeBuild                  AWS Elastic Beanstalk
                      CodeCommit         (no time limit)
                                                                                         User Managed EC2
                         GitHub             Jenkins CI
                       Or 3rd party  Or 3rd party CI servers  AWS CodeDeploy Instances Fleet
                    code repository
                                                                                          (CloudFormation)
                                            Orchestrate: AWS CodePipeline
```

### p746 — CICD Architecture  `[content]`

```
CICD Architecture
                                                          "DEV" CodePipeline
                          DEV BRANCHPull Request & Merge  CodeBuild  CodeDeploy   Elastic Beanstalk
CodeCommit                                                                       DEV Environment
                                                          "PROD" CodePipeline
                                                                                   Elastic Beanstalk
                   PROD BRANCH                                                     PROD Environment
                                                          CodeBuild  CodeDeploy
```

### p748 — Good to know ­ CICD  `[content]`

```
Good to know ­ CICD
· You can use a manual approval stage in CodePipeline
· Running unit tests CodeCommit + CodeBuild + Code Pipeline
                                  CodePipeline
                   CodeCommit                   CodeBuild
                     (Source)                   (Run Tests)
· Build and Store Docker Images: CodeBuild + ECR
                     CodeBuild    Docker image  Amazon ECR
                   (Build Image)                (Store Image)
· Automated CloudFormation deployment: CodePipeline
```

### p749 — CodePipeline ­ GitHub integration  `[content]`

```
CodePipeline ­ GitHub integration
VERSION 1
                   Regular checks                              HTTP Webhooks
                                   CodePipeline                               CodePipeline
VERSION 2
                                   CodeStar Source Connection  CodePipeline
                                            (GitHub App)
```

### p764 — EC2 Image Builder  `[content]`

```
EC2 Image Builder
· Used to automate the creation of Virtual Machines or container images
· => Automate the creation, maintain, validate and test EC2 AMIs
· Can be run on a schedule (weekly, whenever packages are updated, etc...)
· Free service (only pay for the underlying resources)
· Can publish AMI to multiple regions and multiple accounts
                           Build Components applied          Test suite is run
                           (customize software on instance)  (is the AMI working, secure?)
                   create  create                                               AMI is distributed
                                                                                - can be multiple regions
                                                                                - can be multiple accounts
EC2 Image Builder          Builder EC2 Instance New AMI      Test EC2 Instance
```

### p765 — EC2 Image Builder ­ CICD Architecture  `[content]`

```
EC2 Image Builder ­ CICD Architecture
                   Stage 1: Build Code            Stage 2: Build AMI  Stage 3: Rollout
AWS CodePipeline
                   AWS CodeCommit  AWS CodeBuild  AWS CloudFormation  AWS CloudFormation
                                                                              Rolling update
                                                  EC2 Image Builder   Auto Scaling
                                                  AMI                 Instances
```

## observability — Design observability and monitoring solutions (ops_automation) · 21 slides

### p193 — Good metrics to scale on                                          Users  `[content]`

```
Good metrics to scale on                                          Users
· CPUUtilization: Average CPU utilization                                 Application
 across your instances                                                   Load Balancer
· RequestCountPerTarget: to make sure      RequestCountPerTarget
 the number of requests per EC2                 Target Value: 3
 instances is stable
· Average Network In / Out (if you're
 application is network bound)
· Any custom metric (that you push
 using CloudWatch)
                                           Auto Scaling group
```

### p231 — AWS Lambda Logging, Monitoring and Tracing  `[content]`

```
   AWS Lambda Logging, Monitoring and Tracing
     · CloudWatch:
           · AWS Lambda execution logs are stored in AWS CloudWatch Logs
           · AWS Lambda metrics are displayed in AWS CloudWatch Metrics (successful
             invocations, error rates, latency, timeouts, etc...)
           · Make sure your AWS Lambda function has an execution role with an IAM policy
             that authorizes writes to CloudWatch Logs
     · X-Ray:
           · It's possible to trace Lambda with X-Ray
           · Enable in Lambda configuration (runs the X-Ray daemon for you)
           · Use AWS SDK in Code
           · Ensure Lambda Function has correct IAM Execution Role
```

### p292 — Health Checks ­ Private Hosted Zones  `[content]`

```
Health Checks ­ Private Hosted Zones
· Route 53 health checkers are outside the  Health Checker        VPC
 VPC                                          (us-east-1)
                                                                     Private subnet
· They can't access private endpoints                    monitor
 (private VPC or on-premises resource)                                          monitor
· You can create a CloudWatch Metric and                            CloudWatch
 associate a CloudWatch Alarm, then                                     Alarm
 create a Health Check that checks the
 alarm itself
```

### p529 — CloudWatch  `[content]`

```
   CloudWatch
      · CloudWatch Metrics
            · Provided by many AWS services
            · EC2 standard: 5 minutes, detailed monitoring: 1 minute
            · EC2 RAM is not a built-in metric
            · Can create custom metrics: standard resolution 1 minute, high resolution 1 sec
      · CloudWatch Alarms
            · Can trigger actions: EC2 action (reboot, stop, terminate, recover), Auto Scaling, SNS
            · Alarm events can be intercepted by Amazon EventBridge
      · CloudWatch Dashboards
            · Display metrics and alarms
            · Can show metrics of multiple regions
```

### p530 — CloudWatch Alarms integrations  `[content]`

```
CloudWatch Alarms integrations
                   CloudWatch Alarm       Amazon EventBridge      Kinesis
                                                              Step Functions
EC2 Action         Auto Scaling      SNS    SQS               Lambda
                                          Lambda
Stop, Terminate
Reboot, Recover
```

### p531 — CloudWatch Synthetics Canary  `[content]`

```
CloudWatch Synthetics Canary
                                                                                                         Users
· Configurable script that monitor your APIs, URLs,                                                             us-east-1
  Websites, ...
                                                     Route 53
· Reproduce what your customers do
  programmatically to find issues before customers     update                                                        monitor
  are impacted                                       DNS record                                                 trigger
· Checks the availability and latency of your               invoke
  endpoints and can store load time data and
  screenshots of the UI                              Lambda    CloudWatch CloudWatch
                                                     Function     Alarm Synthetics Canary
· Integration with CloudWatch Alarms
· Scripts written in Node.js or Python
· Programmatic access to a headless Google Chrome
  browser
· Can run once or on a regular schedule
                                                                                                                us-west-2
```

### p532 — CloudWatch Synthetics Canary Blueprints  `[content]`

```
   CloudWatch Synthetics Canary Blueprints
      · Heartbeat Monitor ­ load URL, store screenshot and an HTTP archive file
      · API Canary ­ test basic read and write functions of REST APIs
      · Broken Link Checker ­ check all links inside the URL that you are testing
      · Visual Monitoring ­ compare a screenshot taken during a canary run with a baseline
        screenshot
      · Canary Recorder ­ used with CloudWatch Synthetics Recorder (record your
        actions on a website and automatically generates a script for that)
      · GUI Workflow Builder ­ verifies that actions can be taken on your webpage (e.g.,
        test a webpage with a login form)
```

### p533 — AWS CloudWatch Logs - Sources  `[content]`

```
   AWS CloudWatch Logs - Sources
     · SDK, CloudWatch Logs Agent, CloudWatch Unified Agent
     · Elastic Beanstalk: collection of logs from application
     · ECS: collection from containers
     · AWS Lambda: collection from function logs
     · VPC Flow Logs:VPC specific logs
     · API Gateway
     · CloudTrail based on filter
     · CloudWatch log agents: for example on EC2 machines
     · Route53: Log DNS queries
```

### p534 — CloudWatch Logs  `[content]`

```
   CloudWatch Logs
     · Log groups: arbitrary name, usually representing an application
     · Log stream: instances within application / log files / containers
     · Can define log expiration policies (never expire, 30 days, etc..)
     · Optional KMS encryption
     · CloudWatch Logs can send logs to:
           · Amazon S3 (exports)
           · Kinesis Data Streams
           · Kinesis Data Firehose
           · AWS Lambda
           · ElasticSearch
```

### p535 — CloudWatch Logs Metric Filter & Insights  `[content]`

```
   CloudWatch Logs Metric Filter & Insights
     · CloudWatch Logs can use filter expressions
           · For example, find a specific IP inside of a log
           · Or count occurrences of "ERROR" in your logs
           · Metric filters can be used to trigger alarms
     · CloudWatch Logs Insights can be used to query logs and add queries to
       CloudWatch Dashboards
```

### p536 — CloudWatch Logs ­ S3 Export  `[content]`

```
CloudWatch Logs ­ S3 Export
CloudWatch Logs    Amazon S3  · S3 buckets must be encrypted with
                               AES-256 (SSE-S3) or SSE-KMS
                              · Log data can take up to 12 hours to
                               become available for export
                              · The API call is CreateExportTask
                              · Not near-real time or real-time... use
                               Logs Subscriptions instead
```

### p537 — CloudWatch Logs Subscriptions  `[content]`

```
CloudWatch Logs Subscriptions
                                    Lambda Function   Real time
                                    (managed by AWS)
                                                                 Amazon ES
                                                      Near
                                                      Real Time
CloudWatch Logs    Subscription Filter  Kinesis Data Firehose    Amazon S3
                                                                 KDF, KDA, EC2, Lambda...
                   Lambda Function      Kinesis Data Streams
                   (custom)
```

### p538 — CloudWatch Logs Aggregation  `[content]`

```
CloudWatch Logs Aggregation
Multi-Account & Multi Region
ACCOUNT A                   Subscription Filter  Near
REGION 1                    Subscription Filter  Real Time
                            Subscription Filter
           CloudWatch Logs                       Kinesis Data Streams Kinesis Data Firehose  Amazon S3
ACCOUNT B
REGION 2
           CloudWatch Logs
ACCOUNT B
REGION 3
           CloudWatch Logs
```

### p545 — AWS X-Ray  `[content]`

```
   AWS X-Ray
   Visual analysis of our applications
```

### p546 — X-Ray  `[content]`

```
   X-Ray
     · Tracing requests across your microservices (distributed systems)
     · Integrations with:
           · EC2 ­ install the X-Ray agent
           · ECS ­ install the X-Ray agent or Docker container
           · Lambda
           · Beanstalk - agent is automatically installed
           · API Gateway ­ helpful to debug errors (such as 504)
     · The X-Ray agent or services need IAM permissions to X-Ray
```

### p547 — AWS Personal Health Dashboard  `[content]`

```
   AWS Personal Health Dashboard
      · Global service
      · Show how AWS outages directly impact you
      · Show the impact on your resources
      · List issues and actions you can do to remediate them
      · Will show maintenance events from AWS
      · Programmatically accessible through the AWS Health API
      · Aggregations across multiple accounts of an AWS Organization
      · https://phd.aws.amazon.com/
```

### p548 — Health Event Notifications                        AWS Personal  `[content]`

```
Health Event Notifications                        AWS Personal
                                                Health Dashboard
· Use EventBridge (CloudWatch Events) to
 react to changes for AWS Health events in                               trigger
 your AWS account
                                                CloudWatch EventBridge
· Example: receive email notifications when        Events
 EC2 instances in your AWS account are
 scheduled for updates                                       invoke
· Can't be used to return public events from    Lambda SNS                        SQS Kinesis
 the Service Health Dashboard                                                               Data
· Use cases: send notifications, capture event                                            Streams
 information, take corrective action, ...
```

### p755 — Amazon WorkSpaces - Cross Region Redirection  `[content]`

```
Amazon WorkSpaces - Cross Region Redirection
Route 53 desktop.example.com         us-west-1 (Primary Region)
TXT Record                           WorkSpaces AWS Managed
                                      Directory Microsoft AD
Failover type      Connection alias                               Amazon WorkDocs
                                     us-east-2 (Failover Region)   (persistence for
                                                                       user data)
                   Alarm
                   Connection alias
                                     WorkSpaces AD Connector*
                                      Directory
                                             *must use AD Connector, can't use multi-region AWS Managed Microsoft AD
```

### p777 — Question 2  `[question]`

```
   Question 2
     · A company has multiple AWS accounts.The company has integrated its
       on-premises Active Directory (AD) with AWS SSO to grant AD users
       least privilege abilities to manage infrastructure across all the accounts.
     · A solutions architect must integrate a third-party monitoring solution
       that requires read-only access across all AWS accounts.The monitoring
       solutions will run in its own AWS account.
     · How can the monitoring solution be given the required permissions?
```

### p778 — Question 2 - Architecture  `[question-diagram]`

```
Question 2 - Architecture
                                             AWS Cloud           AWS Cloud
                                                        AWS SSO                  AWS Cloud
                                                                            3rd party monitoring
                             On Premises AD
```

### p779 — Option A  `[answer-option]`

```
Option A
· Create a user in an AWS SSO directory and assign a read-only permissions set. Assign
  all AWS accounts to be monitored to the new user. Provide the third-party
  monitoring solution with the user name and password.
                        AWS Cloud           AWS Cloud
                                                       AWS Cloud
                                   AWS SSO             3rd party monitoring
        On Premises AD                      New User
```

## operational_automation — Design operational automation and resilient systems (ops_automation) · 12 slides

### p540 — Amazon EventBridge  `[content]`

```
Amazon EventBridge
(formerly CloudWatch Events)
· Schedule: Cron jobs (scheduled scripts)
                   Schedule Every hour     Trigger script on Lambda function
· Event Pattern: Event rules to react to a service doing something
IAM Root User Sign in Event                SNS Topic with Email Notification
· Trigger Lambda functions, send SQS/SNS messages...
```

### p541 — Amazon EventBridge Rules  `[content]`

```
Amazon EventBridge Rules
                                                                                                                                         Example Destinations
                   Example Source                                                         Maintenance Orchestration Integration Compute
                                                                  JSON                                                                   Lambda AWS Batch ECS Task
   EC2 Instance          CodeBuild                        {
(ex: Start Instance)  (ex: failed build)                    "version": "0",
                                                            "id": "6a7e8feb-b491",
                                           Filter events    "detail-type": "EC2 Instance
                                            (optional)
                                                          State-change Notification",
                                                            ....
                                                          }
                                                                                                                                         SQS  SNS          Kinesis Data
      S3 Event         Trusted Advisor                                                                                                                     Streams
(ex: upload object)   (ex: new Finding)
                                                            Amazon
                                                          EventBridge
                                                                                                                                            Step CodePipeline CodeBuild
                                                                                                                                         Functions
 CloudTrail            Schedule or Cron
(any API call)        (ex: every 4 hours)
                                                                                                                                         SSM  EC2 Actions
```

### p542 — Amazon EventBridge  `[content]`

```
Amazon EventBridge
AWS Services             AWS SaaS   Partner   Custom  Custom
                         Partners  Event Bus   Apps   Event Bus
               Default
              Event Bus
      · Event buses can be accessed by other AWS accounts using Resource-based Policies
      · You can archive events (all/filter) sent to an event bus (indefinitely or set period)
      · Ability to replay archived events
```

### p543 — Amazon EventBridge ­ Schema Registry  `[content]`

```
   Amazon EventBridge ­ Schema Registry
     · EventBridge can analyze the events in
       your bus and infer the schema
     · The Schema Registry allows you to
       generate code for your application, that
       will know in advance how data is
       structured in the event bus
     · Schema can be versioned
```

### p544 — Amazon EventBridge ­ Resource-based Policy  `[content]`

```
Amazon EventBridge ­ Resource-based Policy
· Manage permissions for a specific Event Bus
· Example: allow/deny events from another AWS account or AWS region
· Use case: aggregate all events from your AWS Organization in a single AWS
  account or AWS region
                                                            AWS Account         PutEvents  AWS Account
                                                            (123456789012)                 (111122223333)
                                                           EventBridge Bus                  Lambda function
                                                           (central-event-bus)
                    Allow events from another AWS account
```

### p575 — AWS Systems Manager Overview  `[content]`

```
   AWS Systems Manager Overview
     · Helps you manage your EC2 and on-premises systems at scale
     · Get operational insights about the state of your infrastructure
     · Easily detect problems
     · Patching automation for enhanced compliance
     · Works for both Windows and Linux OS
     · Integrated with CloudWatch metrics / dashboards
     · Integrated with AWS Config
     · Free service
```

### p576 — How Systems Manager works  `[content]`

```
How Systems Manager works
· We need to install the SSM                     Systems Manager
  agent onto the systems we
  control                          SSM Agent     SSM Agent        SSM Agent
· Installed by default on Amazon   EC2 Instance  EC2 Instance On Premise VM
  Linux AMI & some Ubuntu
  AMI
· If an instance can't be
  controlled with Systems
  Manager, it's probably an issue
  with the SSM agent!
· Make sure the EC2 instances
  have a proper IAM role to
  allow Systems Manager actions
```

### p577 — AWS Systems Manager                      Systems Manager  `[content]`

```
   AWS Systems Manager                      Systems Manager
   Run Command
                                                        RunCommand
     · Execute a document (= script) or
       just run a command                       SSM Agent
                                                    Command is run
     · Run command across multiple
       instances (using resource groups)       EC2 Instance
                                          No SSH access needed
     · Rate Control / Error Control
     · Integrated with IAM & CloudTrail
     · No need for SSH
     · Results in the console
```

### p578 — AWS Systems Manager ­ Send Command  `[content]`

```
AWS Systems Manager ­ Send Command
before an ASG Instance is Terminated
· Perform any action before the ASG         SSM Automation                           EventBridge
 terminates an EC2 instance
                                                                            trigger
· Create a ASG Lifecycle Hook that puts
 the instance in Terminating:Wait state     SendCommand         Event
                                                         Terminating:Wait
· Monitor the Terminating:Wait state using
 EventBridge                                                     Auto Scaling Group
                                                         (with Lifecycle Hook configured)
· Trigger a SSM Automation Document to
 perform the actions on the instance                     terminate
 before termination
                                                         EC2 Instances
```

### p579 — Systems Manager Patch Managers ­ Steps  `[content]`

```
Systems Manager Patch Managers ­ Steps
1. Define a patch baseline to use (or multiple if
     you have multiple environments)
2. Define patch groups: define based on tags,
     example different environments (dev, test,
     prod) ­ use tag Patch Group
3. Define Maintenance Windows (schedule,
     duration, registered targets/patch groups and
     registered tasks)
4. Add the AWS-RunPatchBaseline Run Command
     as part of the registered tasks of the
     Maintenance Window (works cross platform
     Linux & Windows)
5. Define Rate Control (concurrency & error
     threshold) for the task
6. Monitor Patch Compliance using SSM Inventory
                   https://aws.amazon.com/blogs/mt/patching-your-windows-ec2-instances-using-aws-systems-manager-patch-manager/
```

### p580 — Systems Manager Session Manager  `[content]`

```
Systems Manager Session Manager
· Allows you to start a secure shell on your EC2  CloudWatch              Amazon S3
  and on-premises servers                             Logs
· Access through AWS Console, AWS CLI, or         session log data                     IAM Instance
  Session Manager SDK                                                                      Profile
· Does not need SSH access, bastion hosts, or                 Session
  SSH keys                                                    Manager
· Supports Linux, macOS, and Windows                    AWS Console,                   EC2 Instance
· Log connections to your instances and                    AWS CLI,
                                                                                        (SSM Agent)
  executed commands                               or Session Manager SDK
· Session log data can be sent to S3 or                                       IAM
                                                                          Permissions
  CloudWatch Logs
· CloudTrail can intercept StartSession events
                                                              User
```

### p581 — Systems Manager OpsCenter  `[content]`

```
   Systems Manager OpsCenter
     · Resolve Operational Issues (OpsItems) related to AWS resources
     · OpsItems ­ issues, events and alerts
     · Aggregates information to resolve issues on each OpsItems such as:
           · AWS Config changes and relationships
           · CloudTrail Logs
           · CloudWatch Alarms
           · CloudFormation Stack information
     · Provides Automation Runbooks that you can use to resolve issues
     · EventBridge or CloudWatch Alarms can create OpsItems
```

## (front matter / dividers / unassigned) · 26 slides

### p1 — AWS Certified Solutions Architect Professional  `[content]`

```
AWS Certified Solutions Architect Professional
                    By Stéphane Maarek
https://links.data                                            https://links.dat
cumulus.com/aw
                                                              acumulus.com/
  s-certified-sa-
                                                                aws-certified-
 pro-couhponttps://links.da
                                                                  sa-pro-pt-
   tacumulus.com                                                   coupon
    /aws-certified-                                         httpEs:X/T/lRinAkPsR.dAaCtaTcICuEmEuXlAusM.cSom/aws
                                                                -certified-sa-pro-pt-coupon
    sa-pro-coupon
                   COURSE https://links.datacumulus.com/aw
                        s-certified-sa-pro-coupon
```

### p2 — Disclaimer: These slides are copyrighted and  `[content]`

```
   Disclaimer: These slides are copyrighted and
   strictly for personal use only
      · This document is reserved for people enrolled into the
        Ultimate AWS Certified Solutions Architect Professional course
      · Please do not share this document, it is intended for personal use and exam
        preparation only, thank you.
      · If you've obtained these slides for free on a website that is not the course's
        website, please reach out to piracy@datacumulus.com.Thanks!
      · Best of luck for the exam and happy learning!
```

### p3 — Table of Contents  `[content]`

```
   Table of Contents
      · Identity & Federation
      · Security
      · Compute & Load Balancing
      · Storage
      · Caching
      · Databases
      · Service Communication
      · Data Engineering
      · Monitoring
      · Deployment & Instance Management
```

### p4 — Table of Contents  `[content]`

```
   Table of Contents
     · Cost Control
     · Migrations
     · Amazon VPC
     · Machine Learning
     · Other Services
     · Exam Preparation
     · Congratulations
```

### p5 — AWS Certified Solutions  `[content]`

```
        AWS Certified Solutions
     Architect Professional Course
                    SAP-C02
```

### p6 — Setting the right expectations for this course  `[content]`

```
   Setting the right expectations for this course
     · This course is all slides based
           · I'm assuming you have experience using AWS
           · No hands-on will come with the course.You should know the basics
           · It's fast paced.Your time is valuable. Feel free to slow me down to 0.75x
     · If you just passed the AWS Certified Solutions Architect Associate cert
           · I recommend you go through AWS Certified Developer, SysOps & DevOps
           · I know you are eager to get the SAP certification, but take your time
     · The AWS knowledge needed for the SA Pro exam
           · Is extremely similar to the knowledge for SAA
           · The questions are more complex, and knowing details is very important
           · It's possible that multiple answers are correct, but one is the most appropriate
```

### p7 — The AWS Certified Solutions Architect  `[content]`

```
   The AWS Certified Solutions Architect
   Professional Exam
     · Is HARD
     · Tests real AWS experience
     · Will test you on some very subtle service features
     · I have included quizzes for every single section BUT...
           · The quizzes are not "scenario based" / "exam-like"
           · They only help you extract some important notions out of what you're learning
           · This is my optimal way of teaching you about specific topics
           · Please trust my teaching process
```

### p8 — Practice Exams  `[content]`

```
   Practice Exams
     · This course does not come with practice exams
           · Practice Exams come separately
           · I really want to focus this course on the knowledge needed
     · Warning:
           · This course is on the NEW CERTIFICATION (SAP-C02)
           · You may see outdated content in other practice exams, other courses, etc...
           · This course is not incomplete, it's more targeted towards the knowledge you
             actually need to know to pass the exam
```

### p9 — Identity & Federation  `[divider]`

```
Identity & Federation
```

### p80 — Security  `[divider]`

```
Security
```

### p174 — Compute & Load Balancing  `[divider]`

```
Compute & Load Balancing
```

### p318 — Storage  `[divider]`

```
Storage
```

### p375 — Caching  `[divider]`

```
Caching
```

### p408 — Databases  `[divider]`

```
Databases
```

### p445 — Service Communication  `[divider]`

```
Service Communication
```

### p478 — Data Engineering  `[divider]`

```
Data Engineering
```

### p528 — Monitoring  `[divider]`

```
Monitoring
```

### p549 — Deployment & Instance  `[divider]`

```
Deployment & Instance
   Management
```

### p583 — Cost Control  `[divider]`

```
Cost Control
```

### p611 — Migrations  `[divider]`

```
Migrations
```

### p657 — Amazon VPC  `[divider]`

```
Amazon VPC
```

### p724 — Machine Learning  `[divider]`

```
Machine Learning
```

### p742 — Other Services  `[divider]`

```
Other Services
```

### p769 — Exam Preparation  `[divider]`

```
Exam Preparation
```

### p833 — Congratulations  `[divider]`

```
Congratulations
```

### p834 — Next steps  `[content]`

```
   Next steps
     · Congratulations, you have covered all the domains!
     · Make sure you revisit the lectures as much as possible
     · The AWS Certified SA Pro exam is hard, and tests experience...
     · Make sure you master every single concept outlined in this course
     · For Hands On experience, have a look at the AWS Solutions Architect
       Associate, Developer Associate, SysOps Adminsitrator Associate,
       DevOps Professional courses
```
