# SAP-C03 Domain 5 — Operational Excellence and Automation

Deep theory for Content Domain 5 (20% of the exam). Every fact below was verified against `docs.aws.amazon.com` on 2026-11-05; each section cites its official source. Companion questions: `domain5.questions.json`.

---

### iac
**Unconditional truth:** Infrastructure as code makes deployments repeatable because every resource is defined in a version-controlled template, and the single discriminator between the two main tools is whether you want to declare resources directly (CloudFormation) or express them with programming logic that synthesizes into CloudFormation (CDK).

**CloudFormation vs CDK.** CloudFormation is a declarative JSON/YAML template of the end state; it resolves ordering and rolls back on error. The [AWS CDK](https://docs.aws.amazon.com/cdk/v2/guide/home.html) lets you define the same resources in TypeScript/Python/Java with parameters, conditionals, loops, composition, and inheritance, then *synthesizes* a CloudFormation template and deploys through CloudFormation — so CDK is imperative code producing a declarative template, and both share one deployment engine. Discriminator: need loops/abstraction → CDK; need a raw template other tools consume → CloudFormation.

**Policy as code.** [CloudFormation Hooks](https://docs.aws.amazon.com/cloudformation-cli/latest/hooks-userguide/what-is-cloudformation-hooks.html) inspect resource configuration *before* provisioning (fail or warn); CDK aspects apply cross-cutting validation/mutation to constructs; Config rules and SCPs enforce reactively/at the account boundary. [Drift detection](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-stack-drift.html) finds resources changed outside CloudFormation; remediate by re-syncing or importing.

**Secrets.** Secrets Manager: automatic rotation + cross-region replication. Parameter Store: configuration values (free standard tier), no rotation.

**Multi-account/Region.** [StackSets](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/what-is-cfnstacksets.html) deploy one template across accounts and Regions in a single operation (self-managed or Organizations service-managed).

**Traps:** (1) CDK still deploys through CloudFormation — it is not a separate engine; (2) Parameter Store cannot rotate secrets.

Source: [What is the AWS CDK?](https://docs.aws.amazon.com/cdk/v2/guide/home.html)

---

### cicd_devsecops
**Unconditional truth:** A delivery pipeline is a chain of stages where each stage produces a scannable, signed artifact that only the next stage can consume, and the single discriminator between deployment strategies is how much traffic a new version sees before you can roll it back.

**Orchestration.** [CodePipeline](https://docs.aws.amazon.com/codepipeline/latest/userguide/welcome.html) models/automates Source → Build → Deploy stages; CodeBuild compiles and tests; [CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/welcome.html) deploys to EC2/Lambda/ECS; CodeCommit is the source repository.

**DevSecOps.** [Amazon Inspector](https://docs.aws.amazon.com/inspector/latest/user/what-is-inspector.html) continually scans EC2, ECR images, and Lambda; [ECR Enhanced scanning](https://docs.aws.amazon.com/AmazonECR/latest/userguide/image-scanning.html) integrates with Inspector for continuous OS *and* language-package vulnerabilities. Sign artifacts in the pipeline.

**Cross-account.** Role delegation: the pipeline's service role assumes a role in the target account (trust policy) scoped to the needed deploy/S3/KMS permissions; artifacts are encrypted with a customer-managed KMS key and promoted across stages/accounts.

**AI validation.** [Amazon Bedrock Evaluations](https://docs.aws.amazon.com/bedrock/latest/userguide/evaluation.html): automatic metrics, human review, or an LLM-as-judge that scores responses.

**Deploy strategies.** In-place rolling (min healthy hosts) · blue/green (replacement environment, reroute traffic, roll back by routing back) · canary/linear/all-at-once traffic shifts. CodeDeploy rolls back automatically or manually on error.

**Traps:** (1) ECR Basic scanning is OS-only and on-push; Enhanced/Inspector is continuous and covers language packages; (2) blue/green rollback reroutes traffic, in-place rollback redeploys the old version.

Source: [What is CodeDeploy?](https://docs.aws.amazon.com/codedeploy/latest/userguide/welcome.html)

---

### observability
**Unconditional truth:** Observability is three independent signals — metrics, logs, and traces — and the single discriminator that picks the tool is which signal answers your question: X-Ray for a request's path across services, CloudWatch for aggregate metrics/logs, and OpenTelemetry/ADOT for vendor-neutral instrumentation.

**Signals.** [CloudWatch](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html) for metrics, alarms, dashboards, logs; [X-Ray](https://docs.aws.amazon.com/xray/latest/devguide/aws-xray.html) for traces and the trace map; CloudWatch has native OTLP endpoints, so ADOT/OpenTelemetry sends one instrumentation format.

**Containers.** [Container Insights](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/ContainerInsights.html) aggregates metrics/logs for ECS, EKS, ROSA, and self-managed Kubernetes.

**Multi-account logs.** [Cross-account subscriptions](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CrossAccountSubscriptions.html) stream to Kinesis/Firehose; S3 lifecycle tiers to Glacier for cheap archival.

**Alerting.** Alarms act by SNS notification or a Systems Manager OpsItem/incident.

**AI/ML.** Model/data drift (SageMaker Model Monitor — now closed to new customers); agent response quality via CloudWatch Omni evaluators; inference latency as CloudWatch metrics.

**UX.** Synthetics (canaries, proactive) vs RUM (real user sessions).

**SLOs.** Application Signals auto-collects Latency/Availability → SLOs with error budgets and burn-rate alarms.

**Traps:** (1) Synthetics is proactive scripts, RUM is real user data — never swap; (2) X-Ray shows the request path, logs show the message — not the reverse.

Source: [What is Amazon CloudWatch?](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html)

---

### operational_automation
**Unconditional truth:** Resilient operations come from giving a system explicit safety limits plus automated responses, and the single discriminator between the four failure defenses is what each isolates: a circuit breaker isolates a failing dependency, a rate limit isolates a noisy caller, a bulkhead isolates a failure's blast radius, and backoff isolates retry storms.

**Capacity & response.** CloudWatch alarms → [EventBridge](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html) rules → [SSM Automation](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html) runbooks; [Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html) to monitor utilization and request increases before hitting limits.

**Resilience patterns.** Circuit breaker = fail fast (SDK retry quota returns errors when tokens exhaust); rate limit = client-side rate limiter/adaptive mode, API Gateway throttling; [bulkhead](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_fault_isolation_use_bulkhead.html) = cell-based isolation (REL10-BP03); retry = exponential backoff with full jitter.

**Scaling.** Target tracking (metric → target value; Auto Scaling manages the alarms) vs predictive (forecasts daily/weekly patterns, adds capacity in advance) vs scheduled.

**Failure recovery.** Auto Scaling health checks replace impaired instances; ECS task replacement; Lambda async retries (up to two) + DLQ.

**Runbooks.** SSM Automation: predefined/custom runbooks, EventBridge triggers, approvals, rate controls, multi-account/multi-Region.

**Traps:** (1) dynamic scaling is reactive — only predictive scaling adds capacity in advance; (2) retry without jitter causes the thundering herd.

Source: [AWS Systems Manager Automation](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html)
