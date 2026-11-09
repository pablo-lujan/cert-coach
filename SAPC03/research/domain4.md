# SAP-C03 Domain 4 — Resilience, Migration, and Business Continuity

Deep theory for Content Domain 4 (15% of the exam). Every fact below was verified against `docs.aws.amazon.com` on 2026-11-05; each section cites its official source. Companion questions: `domain4.questions.json`.

---

### migration_strategies
**Unconditional truth:** Every migration is a pick from the 7-Rs spectrum, and the single discriminator is how much change the business will accept to trade migration speed and risk against long-term operational savings.

**7 Rs** — Rehost (lift-and-shift, no changes, fastest, lowest ROI) · Relocate (hypervisor move) · Replatform (lift-and-reshape: some optimization) · Repurchase (move to SaaS) · Refactor/re-architect (rebuild cloud-native) · Retain (leave for later) · Retire (decommission). Discriminator: rehost for speed, replatform for managed services, refactor for long-term agility.

**Discovery & waves** — map dependencies, then group into waves. [DMS Fleet Advisor](https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html) inventories on-prem databases/schemas; [Migration Hub](https://docs.aws.amazon.com/application-discovery/latest/userguide/what-is-appdiscovery.html) groups discovered servers into applications; [Transform MGN](https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html) groups servers → applications → waves. (Application Discovery Service is closed to new customers.)

**Rehost** — [Transform MGN](https://docs.aws.amazon.com/mgn/latest/ug/what-is-mgn.html): continuous block-level replication, cutover windows of minutes.

**Data vs replatform** — [DMS](https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html) migrates relational/warehouse/NoSQL databases; [DataSync](https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html) moves NFS/SMB/object file data. Moving a self-managed DB to RDS/Aurora (no patching/backups) is replatform.

**Refactor** — the [strangler fig](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/strangler-fig.html) wraps the monolith in a proxy and extracts features into microservices one at a time.

**Mainframe** — [Mainframe Modernization](https://docs.aws.amazon.com/m2/latest/userguide/what-is-m2.html) = automated refactor (COBOL/PL/I → Java) or replatform (recompile on a Micro Focus runtime). Closed to new customers.

**Traps:** (1) rehost ≠ replatform — only replatform cuts operational overhead; (2) DMS is for databases, DataSync for files — never swap.

Source: [Paths to the cloud — AWS Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/migration-microsoft-workloads-aws/cloud-paths.html)

---

### disaster_recovery
**Unconditional truth:** Disaster recovery is a cost-versus-time spectrum of four strategies (backup and restore, pilot light, warm standby, multi-site active/active), and the correct choice is always the cheapest option whose recovery time meets the RTO.

Four strategies, cheapest → costliest: **backup and restore** (redeploy via IaC + restore data) · **pilot light** (data + core infra on, app servers off) · **warm standby** (running; serves reduced traffic immediately) · **multi-site active/active** (all Regions serve traffic, near-zero RTO). Discriminator: RPO sets replication frequency, RTO sets what is pre-provisioned — pick the cheapest that meets both.

**Pilot light vs warm standby** — pilot light can't serve requests until switched on and scaled up; warm standby only scales up.

**[Elastic Disaster Recovery](https://docs.aws.amazon.com/drs/latest/userguide/what-is-drs.html)** — continuous block-level replication to a staging-area subnet, point-in-time recovery, minute launch.

**Failover routing** — use data-plane operations. [Route 53 health checks](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover.html) auto DNS failover; [Global Accelerator](https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html) anycast static IPs; [ARC](https://docs.aws.amazon.com/r53recovery/latest/dg/routing-control.html) routing controls (on/off switches) are data plane — weight changes and traffic dials are control plane.

**Assess & recover** — [Resilience Hub](https://docs.aws.amazon.com/resilience-hub/latest/userguide/what-is.html) validates RTO/RPO; [SSM Automation runbooks](https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-automation.html) execute recovery.

**Testing & multi-cluster** — test regularly, non-disruptively; EKS/ECS across clusters/Regions with GitOps + Route 53/Global Accelerator failover.

**Traps:** (1) pilot light can't serve traffic until switched on — warm standby already can; (2) control-plane failover is less resilient than ARC.

Source: [Disaster recovery options in the cloud — Disaster Recovery of Workloads on AWS](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)

---

### business_continuity
**Unconditional truth:** Business continuity separates two different defenses — surviving availability loss (redundancy and self-healing) versus surviving data destruction (immutable backups) — and the discriminator is whether the threat is a failure or an attacker/accident.

**Centralized governance** — [AWS Backup](https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html) centralizes plans and vaults, tag-based assignment, [cross-account backup policies](https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html) via AWS Organizations (fan-in/fan-out), cross-Region copies, Audit Manager evidence.

**Ransomware / accidental deletion (WORM)** — three locks, each with compliance (immutable) vs governance (IAM-overridable) modes:
- [S3 Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html): compliance mode blocks delete/overwrite even by root; governance needs `s3:BypassGovernanceRetention`. Legal holds have no expiry.
- [EBS snapshot lock](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-snapshot-lock.html): a locked snapshot can't be deleted regardless of IAM.
- [Backup Vault Lock](https://docs.aws.amazon.com/aws-backup/latest/devguide/vault-lock.html): WORM on the vault; compliance mode immutable after grace (≥ 3 days).

**Redundancy & self-healing** — multi-AZ plus [EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html) replaces impaired instances and balances across AZs; ELB/Route 53 health checks route only to healthy endpoints.

**Fault injection & failover tests** — [AWS FIS](https://docs.aws.amazon.com/fis/latest/userguide/what-is.html) runs real fault actions to measure recovery times.

**Chaos engineering** — steady-state hypothesis: define expected behavior, inject a controlled failure, observe the deviation; FIS experiment templates (actions/targets/stop conditions) with CloudWatch-alarm stop conditions as the guardrail.

**Traps:** (1) compliance mode has no override, even for root — governance is the bypassable one; (2) continuous replication protects against outage, not corruption.

Source: [What is AWS Backup? — AWS](https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html)
