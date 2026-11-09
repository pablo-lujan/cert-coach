# SAP-C03 Content Domain 2 — Security, Compliance, and Governance (25%)

Deep theory for the five concept nodes. Every claim below was checked against an official `docs.aws.amazon.com` page before writing. Where a fact is surprising, the URL is inline.

### identity_security
**Unconditional truth:** Every AWS request is authorized by the effective permissions of the IAM principal making it, so identity architecture is always about *how a principal's identity is proven* and *how its permissions are bounded* — federation never bypasses IAM.

- **Workforce SSO → IAM Identity Center.** Federate once against your SAML 2.0 IdP (one certificate), then assign access to accounts and apps. SAML authenticates; [SCIM v2.0](https://docs.aws.amazon.com/singlesignon/latest/userguide/scim-profile-saml.html) provisions, updates, and deprovisions users in sync. Only an **organization instance** manages account access.
- **App auth → Cognito.** A **user pool** authenticates (issues JWTs); an **identity pool** authorizes (exchanges a trusted token for temporary AWS credentials). Use both only when an app signs users in *and* needs direct AWS access.
- **Workload identity → EKS Pod Identity** binds an IAM role to a service account without OIDC providers.
- **Least privilege.** A **permissions boundary** is the *maximum* an identity-based policy can grant; a **session policy** caps one temporary session; **ABAC** keys permissions off tags; an **external ID** defeats the confused-deputy problem.
- **Data perimeter.** IAM Access Analyzer finds resources shared externally; a [VPC endpoint policy](https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-access.html) controls which principals may use an endpoint to reach a service; [AWS Verified Access](https://docs.aws.amazon.com/verified-access/latest/ug/what-is-verified-access.html) grants per-request application access without a VPN; IAM Roles Anywhere issues temp credentials to non-AWS workloads via X.509.

**Trap 1:** treating a user pool as the way to grant AWS credentials — that is the identity pool's job. **Trap 2:** believing a permissions boundary *grants* access; it only intersects/caps.

Source: [What is IAM Identity Center?](https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html)

### encryption_kms
**Unconditional truth:** AWS KMS never lets a KMS key's cryptographic material leave the service unencrypted, and the KMS / ACM / Private CA / CloudHSM choice reduces to one discriminator — *who owns and controls the private key material.*

- **Encryption at rest → KMS customer managed keys.** [Automatic rotation](https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html) applies only to symmetric encryption keys with AWS-generated material (`AWS_KMS` origin) and defaults to yearly; asymmetric, HMAC, and custom-key-store keys rotate only manually. Rotation swaps key material, not the logical key, so apps need no changes.
- **Certificates → ACM vs Private CA.** [ACM](https://docs.aws.amazon.com/acm/latest/userguide/acm-overview.html) manages and auto-renews public/private TLS certs for integrated services (ELB, CloudFront, API Gateway). [AWS Private CA](https://docs.aws.amazon.com/privateca/latest/userguide/PcaWelcome.html) builds your own private root/subordinate CA hierarchy to issue end-entity certs to anything (servers, devices, IoT) — needed when you must be your own trust anchor.
- **Dedicated hardware → CloudHSM.** Single-tenant HSMs, FIPS 140-3 level-3, keys invisible to AWS; you control users outside IAM and bear the operational burden. Use it when regulation mandates *dedicated* HSMs, not KMS's shared managed HSMs.
- **Post-quantum.** [KMS now offers](https://docs.aws.amazon.com/kms/latest/developerguide/pqkeys.html) **ML-DSA** keys (FIPS 204, signing) and **ML-KEM** keys (FIPS 203, key establishment), plus [hybrid ML-KEM TLS](https://docs.aws.amazon.com/kms/latest/developerguide/pqtls.html) for transport.

**Trap 1:** reaching for CloudHSM when a managed KMS key satisfies the requirement — CloudHSM's control is a *cost*, not a default. **Trap 2:** assuming rotation re-encrypts data — it never re-encrypts protected ciphertext.

Source: [Rotate AWS KMS keys](https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html)

### multiaccount_governance
**Unconditional truth:** In an organization, a member-account request succeeds only where the SCP (or the RCP, for a resource) and the principal's own policies all permit it, and every governance tool — Control Tower, landing zone, Account Factory — is an orchestration *on top of* Organizations, not a substitute for it.

- **Structure.** [Organizations](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html) gives accounts, OUs, billing, and policy attachment. [Control Tower](https://docs.aws.amazon.com/controltower/latest/userguide/what-is-control-tower.html) orchestrates Organizations + Service Catalog + Identity Center into a landing zone with preventive/detective/proactive guardrails and an **Account Factory**.
- **Enforcement.** [SCP vs RCP](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_rcps.html) is directional: an **SCP** caps what *principals inside* member accounts may do; an **RCP** caps what *external principals* may do to *resources inside* member accounts. Neither grants — both are intersections; neither touches the management account.
- **Logging/config.** A [CloudTrail organization trail](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/creating-trail-organization.html) logs every account and members cannot modify it; a [Config aggregator](https://docs.aws.amazon.com/config/latest/developerguide/aggregate-data.html) gives a read-only cross-account/cross-Region compliance view; [Security Lake](https://docs.aws.amazon.com/security-lake/latest/userguide/what-is-security-lake.html) normalizes logs into OCSF in a customer-owned S3 lake.
- **Sharing → [AWS RAM](https://docs.aws.amazon.com/ram/latest/userguide/what-is.html)** shares with OUs without enumerating account IDs, and resources appear native in the consumer's console.
- **Scan/patch/CSPM.** Inspector scans continuously; Patch Manager (Quick Setup patch policy) patches across accounts/Regions; Security Hub CSPM checks FSBP/CIS/PCI/NIST and aggregates GuardDuty, Inspector, and Macie findings.

**Trap 1:** using an SCP to fence *external* principals (it can't — SCPs don't affect accounts outside the org). **Trap 2:** expecting SCPs/RCPs to grant access when they only limit it.

Source: [What is AWS Organizations?](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html)

### compliance
**Unconditional truth:** Compliance is a shared responsibility, so your evidence is always two-sided — AWS's attestations (proven via AWS Artifact) plus your own audit trail of configuration, data placement, and API activity — and no single tool supplies both halves.

- **Data protection** (2.4.1) is the recursive composition of the prior nodes: KMS at rest, TLS in transit, least-privilege IAM, and CloudTrail audit logging.
- **Sovereignty / residency.** [AWS does not move customer data between Regions](https://docs.aws.amazon.com/whitepapers/latest/hybrid-architectures-to-address-personal-data-processing-requirements/actions-recommendations-and-best-practices.html); only a customer-initiated action (e.g. S3 CRR) moves it. Region-specific deployment + SCP/deny conditions that block cross-Region copy actions realize residency.
- **Audit trail for regulated/AI workloads.** CloudTrail records every Bedrock API call; guardrail evaluations are captured as `ApplyGuardrail` **data events** — so enable advanced event selectors for `AWS::Bedrock::Guardrail`, `AgentAlias`, and `KnowledgeBase`, not just default management events.
- **Evidence → [AWS Artifact](https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html)** downloads ISO/PCI/SOC reports and lets you review/accept AWS agreements; it proves the *AWS* side only.
- **Risk assessment → threat modeling** ([SEC01-BP07](https://docs.aws.amazon.com/wellarchitected/2025-02-25/framework/sec_securely_operate_threat_model.html)): enumerate threats and mitigations *early* in the lifecycle, because early fixes are far cheaper — shift-left, using STRIDE/OWASP as catalogs.

**Trap 1:** handing an auditor only AWS Artifact and believing the *customer* side is covered. **Trap 2:** assuming CloudTrail's default management events include high-volume Bedrock data-plane activity — model/agent/guardrail data events are opt-in.

Source: [What is AWS Artifact?](https://docs.aws.amazon.com/artifact/latest/ug/what-is-aws-artifact.html)

### responsible_ai
**Unconditional truth:** Responsible-AI controls are applied at inference time by a separate control plane — Guardrails filters content, AgentCore Identity manages agent credentials, Step Functions holds a workflow open for a human — so none of them requires retraining the foundation model.

- **Content filtering → [Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html).** Configurable filters: **content filters** (hate, insults, sexual, violence, misconduct, prompt attack), **denied topics**, **word filters**, **sensitive-information filters** (PII block/mask, custom regex), **contextual grounding checks** (detect hallucination in RAG), and **Automated Reasoning checks** (validate against logical rules). A guardrail is versioned and applied at invocation via the guardrail ID.
- **Agent access → [AgentCore Identity](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/identity.html).** A credential-management service purpose-built for agents: it stores users' OAuth tokens and API keys in a secure vault so an agent can act on a user's behalf with audit trails — inbound (JWT authorizer validating who may call the agent) and outbound (credential providers to reach AWS/third-party services).
- **Human oversight → Step Functions.** The `.waitForTaskToken` callback pattern pauses a workflow until a human returns the task token via `SendTaskSuccess`/`SendTaskFailure` — the canonical approval gate for high-value AI operations (Express Workflows can't do this; they only support Request Response).

**Trap 1:** using GuardDuty, WAF, or Macie to filter *model output* — they protect networks/data lakes, not LLM content. **Trap 2:** assuming an agent stores credentials itself; AgentCore Identity vaults them so the agent's code never holds the secret.

Source: [Detect and filter harmful content by using Amazon Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html)
