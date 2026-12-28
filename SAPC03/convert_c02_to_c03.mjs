// Convert the AWS Solutions Architect Professional workspace from SAP-C02 to
// SAP-C03. The C03 guide (fetched 2026-11-04) restructures the exam from four
// domains (26/29/25/20) to FIVE (25/25/15/15/20) and lowers the pass mark to 720.
// This rewrites the blueprint, rebuilds the DAG to the 22 tasks, re-maps the 20
// starter questions, regenerates a theory scaffold, and resets progress.
import fs from "node:fs";

const ROOT = "SAPC03";
const now = new Date().toISOString().slice(0, 10);

// ── Blueprint ────────────────────────────────────────────────────────────────
const DOMAINS = [
  {
    id: "arch_cloud", name: "Architecture Design and Implementation Built for the Cloud",
    weight_min: 0.25, weight_max: 0.25,
    skills: [
      "Design architectures built for the cloud (event-driven, serverless, containers, multi-tenant)",
      "Integrate AI/ML services (Bedrock, SageMaker AI, agent architectures, RAG)",
      "Design hybrid cloud integration patterns (DX, VPN, Transit Gateway, Outposts, EKS/ECS Anywhere)",
      "Design network architectures (multi-VPC, IPv6 dual-stack, global routing)",
      "Design data, storage, and database architectures (data lake/lakehouse, analytics, caching)",
    ],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.md",
  },
  {
    id: "security_gov", name: "Security, Compliance, and Governance",
    weight_min: 0.25, weight_max: 0.25,
    skills: [
      "Design identity security (federation, Cognito, least-privilege, data perimeters, IAM Roles Anywhere)",
      "Encryption and key management (KMS, ACM, CloudHSM, post-quantum ML-DSA/ML-KEM)",
      "Multi-account governance (Organizations, Control Tower, SCPs/RCPs, centralized logging)",
      "Compliance (data residency, AWS Artifact, audit trails, threat modeling)",
      "Security and responsible AI controls (Bedrock Guardrails, AgentCore Identity, human oversight)",
    ],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.md",
  },
  {
    id: "cost_optimized", name: "Cost-Optimized Architecture Design",
    weight_min: 0.15, weight_max: 0.15,
    skills: [
      "Design based on pricing models (Savings Plans, RI, Spot, Graviton, rightsizing)",
      "Optimize data transfer and network costs (CloudFront, PrivateLink, cross-Region inference)",
      "Cost allocation and visibility (tagging, Cost Explorer, chargeback/showback, budgets)",
      "Optimize storage and database costs (Intelligent-Tiering, gp3, Aurora serverless, Backup retention)",
    ],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.md",
  },
  {
    id: "resilience_migration", name: "Resilience, Migration, and Business Continuity",
    weight_min: 0.15, weight_max: 0.15,
    skills: [
      "Migration strategies (rehost, replatform, refactor, strangler fig, mainframe modernization)",
      "Disaster recovery (RTO/RPO, Elastic DR, Resilience Hub, multi-Region, multi-cluster)",
      "Business continuity and resiliency (Backup governance, FIS, S3 Object Lock, chaos engineering)",
    ],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.md",
  },
  {
    id: "ops_automation", name: "Operational Excellence and Automation",
    weight_min: 0.2, weight_max: 0.2,
    skills: [
      "Infrastructure as code (CloudFormation, CDK, StackSets, policy as code, secrets)",
      "CI/CD and DevSecOps (CodePipeline, security scanning, Bedrock Evaluations, blue/green)",
      "Observability (CloudWatch, X-Ray, OpenTelemetry, Container Insights, synthetics, SLOs)",
      "Operational automation and resilient systems (circuit breakers, runbooks, auto scaling, self-healing)",
    ],
    source: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain5.md",
  },
];

// 22 task nodes (id, title, summary) keyed by domain.
const TASKS = {
  arch_cloud: [
    ["arch_cloud_design", "Design architectures built for the cloud",
      "Event-driven messaging (idempotency, ordering), stateless apps with externalized state, serverless pipelines, Step Functions, container orchestration, service mesh, auto scaling, ingress, edge, and multi-tenant isolation."],
    ["ai_ml_integration", "Integrate AI and ML services into architectures",
      "Generative AI via Bedrock, AI agents (AgentCore, Knowledge Bases), SageMaker AI inference, and RAG with vector-store ingestion/retrieval."],
    ["hybrid_integration", "Design hybrid cloud integration patterns",
      "Direct Connect/VPN/TGW redundancy, DataSync/Storage Gateway/TF sync, legacy integration via API GW/Lambda/MQ, hybrid DNS (Route 53 Resolver), and EKS/ECS Anywhere, Outposts, Local Zones."],
    ["network_arch", "Design network architectures",
      "Multi-VPC and PrivateLink connectivity, subnet/IPAM segmentation, Network Firewall/WAF/GWLB/SGs/NACLs, IPv6 dual-stack, and Route 53 + Global Accelerator routing."],
    ["data_storage_db", "Design data, storage, and database architectures",
      "Data lake/lakehouse (S3, Lake Formation, Redshift Spectrum, Iceberg), EMR/MSK/AppFlow analytics, RDS/Aurora/DynamoDB/Redshift selection, HA scaling, S3/EBS/EFS/FSx, and ElastiCache/DAX caching."],
  ],
  security_gov: [
    ["identity_security", "Design identity security architectures",
      "Identity Center/SAML/OIDC/SCIM federation, Cognito, least-privilege cross-account IAM, data perimeters (Access Analyzer, Verified Access), and IAM Roles Anywhere."],
    ["encryption_kms", "Design encryption and key management",
      "KMS CMKs and rotation, TLS/ACM/Private CA, CloudHSM, and post-quantum cryptography (ML-DSA, ML-KEM)."],
    ["multiaccount_governance", "Design multi-account governance and compliance",
      "Organizations/OU/Control Tower/Account Factory, CloudTrail/Config/GuardDuty/Security Lake, RAM sharing, SCPs/RCPs, Config rules, and Inspector/SSM Patch Manager."],
    ["compliance", "Design architectures to meet compliance requirements",
      "Data protection and sovereignty, audit trails (incl. AI), data residency controls, AWS Artifact evidence, and threat modeling/risk assessment."],
    ["responsible_ai", "Design security and responsible AI controls",
      "Bedrock Guardrails content filtering, AgentCore Identity access controls, and Step Functions human-approval oversight workflows."],
  ],
  cost_optimized: [
    ["pricing_models", "Design architectures based on AWS pricing models",
      "Savings Plans/RI/Spot/On-Demand, Graviton, Step Functions/Lambda cost, Compute Optimizer rightsizing, and AI/ML cost tiers with batching/caching."],
    ["network_cost", "Optimize data transfer and network costs",
      "CloudFront + Origin Shield, VPC endpoints/NAT/AZ-aware patterns, cross-Region replication, TGW/PrivateLink pricing, and cross-Region inference routing."],
    ["cost_allocation", "Design cost allocation and visibility solutions",
      "Tagging strategy, Cost Explorer + CUR, SCP/Config tag policies, chargeback/showback (cost categories, Bedrock tokens), Budgets + Cost Anomaly Detection."],
    ["storage_db_cost", "Optimize storage and database costs",
      "S3 Intelligent-Tiering/Lifecycle/Glacier, EFS lifecycle, gp3/IOPS selection, DynamoDB capacity modes/Aurora serverless/RDS RI, Backup/DLM retention, and observability cost control."],
  ],
  resilience_migration: [
    ["migration_strategies", "Design migration strategies using AWS frameworks",
      "Discovery/portfolio assessment, rehost (AWS Transform MGN), DMS/DataSync, replatform (RDS/Aurora/ECS/Lambda), refactor (strangler fig), and mainframe/database modernization."],
    ["disaster_recovery", "Design disaster recovery architectures",
      "RTO/RPO design, Elastic DR replication, Resilience Hub + SSM runbooks, multi-Region (Route 53 health checks, ARC), DR testing, and multi-cluster EKS/ECS HA."],
    ["business_continuity", "Design business continuity and resiliency",
      "Backup governance/cross-account policies, FIS failover tests, redundancy/fault tolerance/self-healing, S3 Object Lock/EBS snapshot lock/Vault Lock, and chaos engineering."],
  ],
  ops_automation: [
    ["iac", "Design infrastructure as code",
      "CloudFormation + CDK, policy as code (Hooks, aspects, Config rules, SCPs), Secrets Manager/Parameter Store, and StackSets for multi-account/Region."],
    ["cicd_devsecops", "Design CI/CD and DevSecOps pipelines",
      "CodePipeline/CodeBuild/CodeDeploy/CodeCommit, Inspector + ECR scanning, cross-account artifact promotion, Bedrock Evaluations, and blue/green/canary/rolling."],
    ["observability", "Design observability and monitoring solutions",
      "CloudWatch/X-Ray/OpenTelemetry, Container Insights, cross-account log aggregation, alarms/SNS/SSM, AI/ML metrics (drift, latency), Synthetics/RUM, and SLOs (Application Signals)."],
    ["operational_automation", "Design operational automation and resilient systems",
      "Health/capacity/response, circuit breakers/bulkheads/retries, target-tracking + predictive scaling, auto-recovery (health checks, ECS replacement, Lambda retry), and automated runbooks."],
  ],
};

// Old SAP-C02 node -> new task (mechanical first-pass mapping).
const NODE_MAP = {
  aws_organizations: "multiaccount_governance",
  control_tower: "multiaccount_governance",
  iam_identity_center: "identity_security",
  multi_account: "multiaccount_governance",
  tgw_networking: "network_arch",
  direct_connect_hybrid: "hybrid_integration",
  route53_resolver: "hybrid_integration",
  centralized_logging: "multiaccount_governance",
  cross_account_access: "identity_security",
  well_architected: "arch_cloud_design",
  compute_selection: "arch_cloud_design",
  storage_selection: "data_storage_db",
  database_selection: "data_storage_db",
  decoupling_event_driven: "arch_cloud_design",
  serverless_architecture: "arch_cloud_design",
  network_design: "network_arch",
  genai_architecture: "ai_ml_integration",
  ha_multi_az: "business_continuity",
  cost_optimization: "pricing_models",
  performance_optimization: "pricing_models",
  monitoring_observability: "observability",
  automation_iac: "iac",
  reliability_dr: "disaster_recovery",
  security_services: "encryption_kms",
  troubleshooting: "observability",
  migration_6rs: "migration_strategies",
  dms_data_migration: "migration_strategies",
  server_migration: "migration_strategies",
  hybrid_outposts: "hybrid_integration",
  modernization_containers: "migration_strategies",
  migration_assessment: "migration_strategies",
};

const taskDomain = {};
for (const [dom, tasks] of Object.entries(TASKS)) for (const [id] of tasks) taskDomain[id] = dom;

// ── cert_meta.json ───────────────────────────────────────────────────────────
const meta = {
  schema: 2,
  code: "SAP-C03",
  folder: "SAPC03",
  title: "AWS Certified Solutions Architect – Professional",
  vendor: "AWS",
  study_guide_url: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html",
  exam_page_url: "https://aws.amazon.com/certification/certified-solutions-architect-professional/",
  verified_at: now,
  exam: {
    minutes: 180,
    question_count: 75,
    scored_question_count: 65,
    unscored_question_count: 10,
    passing_score: 750,
    score_scale: 1000,
    cost_usd: 300,
    validity_years: 3,
    formats: ["multiple-choice", "multiple-response"],
    notes: "180 minutes, 75 delivered (65 scored + 10 unscored, unidentified). Pass 750/1000 (AWS raised it from 720 in late 2026). Compensatory scoring; no penalty for guessing; unanswered = incorrect. Multiple choice = 1 of 4; multiple response = 2+ of 5+, all required.",
  },
  lifecycle: {
    current_version: "SAP-C03",
    in_use_since: "2026-11-17",
    previous_version: "SAP-C02",
    previous_last_test_day: "2026-11-16",
    source: "https://aws.amazon.com/certification/certified-solutions-architect-professional/",
    checked: now,
    note: "Owner chose SAP-C03. C02 retires 2026-11-16. C03 restructures to five domains. The pass mark moved from 720 to 750 in late 2026; do not regenerate the old number.",
  },
  readiness: { minAccuracy: 0.85, minCoverage: 0.5 },
  domains: DOMAINS,
  notes: "SAP-C03 guide (fetched and checked 2026-11-04): FIVE domains 25/25/15/15/20 (C02 had four 26/29/25/20). Pass 720/1000 (was 750). 65 scored + 10 unscored of 75 delivered, 180 min, $300, 3-year validity. Heavy new AI/ML content (Bedrock, SageMaker AI, AgentCore, Guardrails, RAG, responsible AI). Out of scope: OS internals, AI/ML training/fine-tuning, security forensics, app code development.",
  research: {
    official_checked: now,
    exam_page_checked: now,
    blueprint_change: "SAP-C02 (4 domains) -> SAP-C03 (5 domains). New: Security/Governance and Ops/Automation split out; AI/ML (Bedrock/SageMaker/AgentCore/RAG/responsible-AI) added across domains. IoT, EUC, and Media Services removed from scope. See sap-03-comparison.html.",
    sources: [
      "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html",
      "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-comparison.html",
      "https://aws.amazon.com/certification/certified-solutions-architect-professional/",
    ],
    notes: "DAG rebuilt to the 22 C03 tasks; 20 starter questions re-mapped mechanically (needs a content review pass). Thin bank: readiness minCoverage 0.5.",
  },
};

// ── dag.json ─────────────────────────────────────────────────────────────────
const dagNodes = [];
for (const [dom, tasks] of Object.entries(TASKS)) {
  for (const [id, title, summary] of tasks) {
    dagNodes.push({
      id,
      domain: dom,
      title,
      type: "unconditional_truth",
      deps: [],
      summary,
      anchor: id,
      keywords: title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2).slice(0, 8),
      doc_url: DOMAINS.find((d) => d.id === dom).source,
      lab: null,
    });
  }
}

// ── bank.json re-map ─────────────────────────────────────────────────────────
const bank = JSON.parse(fs.readFileSync(`${ROOT}/bank.json`, "utf8").replace(/^\uFEFF/, ""));
let remapped = 0, unmapped = 0;
for (const q of bank) {
  const newTask = NODE_MAP[q.node];
  if (newTask && taskDomain[newTask]) {
    q.cert = "SAP-C03";
    q.exam_version = "SAP-C03";
    q.node = newTask;
    q.domain = taskDomain[newTask];
    remapped++;
  } else {
    console.log("UNMAPPED question node:", q.node, "->", q.id.slice(0, 12));
    unmapped++;
  }
}

// ── theory.md scaffold ───────────────────────────────────────────────────────
let theory = `# AWS Certified Solutions Architect – Professional (SAP-C03)\n\n`;
theory += `Blueprint verified ${now} against the official SAP-C03 exam guide. Five domains: 25 / 25 / 15 / 15 / 20. Pass 750/1000.\n\n`;
theory += `> Scaffold: task summaries below are one-liners. Deep theory per task is a follow-up research pass.\n\n`;
for (const d of DOMAINS) {
  theory += `## ${d.name} (${Math.round(d.weight_min * 100)}%)\n\n`;
  for (const [id, title, summary] of TASKS[d.id]) {
    theory += `### ${id}\n${summary}\n\nSource: ${d.source}\n\n`;
  }
}

// ── progress.json reset ──────────────────────────────────────────────────────
const progress = {
  schema: 2,
  cert: "SAP-C03",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  items: {},
  sessions: [],
  readiness: null,
};
for (const q of bank) {
  progress.items[q.id] = { box: 0, attempts: 0, correct: 0, wrong: 0, streak: 0, due: null, last_seen: null, confidence: null, node: q.node, domain: q.domain };
}

// ── write ────────────────────────────────────────────────────────────────────
fs.writeFileSync(`${ROOT}/cert_meta.json`, JSON.stringify(meta, null, 2) + "\n");
fs.writeFileSync(`${ROOT}/dag.json`, JSON.stringify({ nodes: dagNodes }, null, 2) + "\n");
fs.writeFileSync(`${ROOT}/bank.json`, JSON.stringify(bank, null, 2) + "\n");
fs.writeFileSync(`${ROOT}/theory.md`, theory);
fs.writeFileSync(`${ROOT}/progress.json`, JSON.stringify(progress, null, 2) + "\n");

console.log("cert_meta: 5 domains, pass 750");
console.log("dag:      ", dagNodes.length, "task nodes");
console.log("bank:      remapped", remapped, "| unmapped", unmapped, "| total", bank.length);
console.log("theory:    scaffold written");
console.log("progress:  reset for SAP-C03");
