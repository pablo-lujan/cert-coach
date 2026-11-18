/**
 * udemy_map.mjs — map a captured Udemy curriculum onto the SAP-C03 node graph.
 *
 * Reads  SAPC03/research/udemy/curriculum.json  (written by udemy_capture.mjs)
 *        SAPC03/dag.json, SAPC03/cert_meta.json
 * Writes SAPC03/research/udemy-mapping.md
 *
 * The lecture -> node assignment is a judgement by title, so it is a table you can argue
 * with, not a measurement. Re-run after a course update; unmapped items are printed.
 *
 *   node engine/tools/authoring/udemy_map.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CERT = "SAPC03";
const RES = path.join(ROOT, CERT, "research");
const CUR = path.join(RES, "udemy", "curriculum.json");
const OUT = path.join(RES, "udemy-mapping.md");

if (!fs.existsSync(CUR)) {
  console.error(`missing ${CUR} — run engine/tools/authoring/udemy_capture.mjs first`);
  process.exit(1);
}

const cur = JSON.parse(fs.readFileSync(CUR, "utf8"));
const dag = JSON.parse(fs.readFileSync(path.join(ROOT, CERT, "dag.json"), "utf8"));
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, CERT, "cert_meta.json"), "utf8"));

/** lecture number -> node id. One owner per lecture, so minutes never double-count. */
const MAP = {
  identity_security: [6, 7, 8, 9, 10, 16, 18, 19, 20, 22, 23, 24, 29, 30, 31, 32, 41, 42],
  multiaccount_governance: [11, 12, 13, 14, 15],
  encryption_kms: [21, 25, 26, 27, 28],
  compliance: [33, 34, 35, 36, 37, 38, 39, 40, 43, 44, 195],
  arch_cloud_design: [46, 47, 48, 49, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 62, 67, 86, 87, 88, 89, 90, 91, 99, 100, 101, 102, 103, 104, 189],
  hybrid_integration: [55, 68, 69, 70],
  network_arch: [63, 64, 65, 66, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172],
  data_storage_db: [72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 93, 94, 95, 96, 97, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120],
  ai_ml_integration: [174, 182, 175, 176, 177, 178, 179, 180, 181, 183, 184, 185, 186],
  observability: [122, 123, 124, 125, 126],
  iac: [130, 131, 132, 133],
  cicd_devsecops: [129, 128, 198],
  operational_automation: [134, 135],
  pricing_models: [139, 140, 141, 144, 145, 146],
  cost_allocation: [137, 138],
  storage_db_cost: [84, 142, 143],
  migration_strategies: [148, 149, 150, 151, 152, 153, 157, 158],
  disaster_recovery: [155, 156, 159],
  business_continuity: [155],
  network_cost: [],
  responsible_ai: [],
};

/** intro, quizzes, exam prep, outro — no teaching content worth mapping. */
const META_ITEMS = new Set([1, 2, 3, 4, 5, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220]);

/** SAP-C03 task additions from docs.aws.amazon.com/.../sap-03-comparison.html, with what covers them. */
const GAPS = [
  ["Multi-tenant isolation (siloed vs pooled, Cognito tenant context, row-level security, tenant-specific keys)", "—", "docs: Well-Architected SaaS Lens; node `arch_cloud_design`"],
  ["Bedrock AgentCore + Knowledge Bases (agents that call tools)", "—", "docs: Bedrock AgentCore UG; node `ai_ml_integration`"],
  ["RAG architectures: ingestion and retrieval, vector stores", "—", "docs: Bedrock Knowledge Bases; node `ai_ml_integration`"],
  ["Bedrock Guardrails (content filtering, denied topics)", "—", "docs; node `responsible_ai`"],
  ["AgentCore Identity / access control for agentic AI", "—", "docs; node `responsible_ai`"],
  ["Post-quantum cryptography: KMS with ML-DSA / ML-KEM", "—", "docs: KMS post-quantum; node `encryption_kms`"],
  ["VPC Lattice / ECS Service Connect (service mesh)", "—", "docs: VPC Lattice; node `arch_cloud_design`"],
  ["IPv6 dual-stack adoption and migration", "—", "docs: VPC IPv6; node `network_arch`"],
  ["Lakehouse: S3 + Lake Formation + Iceberg; cross-account sharing; Clean Rooms", "—", "docs; node `data_storage_db`"],
  ["IAM Roles Anywhere (workload identity, hybrid / multi-cloud)", "—", "docs; node `identity_security`"],
  ["AWS Artifact evidence collection; data-residency controls; threat modelling", "—", "docs; node `compliance`"],
  ["AI/ML cost optimisation: service tiers, batching, caching; cross-Region inference routing", "—", "docs; nodes `pricing_models`, `network_cost`"],
  ["Cost-effective observability: log filtering, metric aggregation, retention", "122, 123 (partial)", "docs; nodes `storage_db_cost`, `observability`"],
  ["CloudWatch Synthetics and CloudWatch RUM", "—", "docs; node `observability`"],
  ["Container Insights for ECS/EKS", "—", "docs; node `observability`"],
  ["AI/ML and agent monitoring: inference latency, model drift", "—", "docs; node `observability`"],
  ["Bedrock Evaluations (validating AI output)", "—", "docs; node `cicd_devsecops`"],
  ["Pipeline security scanning and artifact signing (Inspector, ECR scan)", "37, 53 (partial)", "docs; node `cicd_devsecops`"],
  ["Multi-cluster container DR (EKS/ECS)", "54 (partial)", "docs; node `disaster_recovery`"],
  ["Controlled remediation: circuit breakers, rate limits, bulkhead, backoff", "91 (partial)", "docs; node `operational_automation`"],
  ["Automated runbooks and incident response for patching / remediation / scaling", "134 (partial)", "docs; node `operational_automation`"],
];

const items = new Map(cur.items.map((x) => [x.n, x]));
const owner = new Map();
for (const [node, nums] of Object.entries(MAP)) for (const n of nums) owner.set(n, node);

const perNode = {};
for (const n of dag.nodes) {
  const nums = MAP[n.id] || [];
  perNode[n.id] = {
    nums,
    minutes: nums.reduce((a, k) => a + (items.get(k)?.minutes || 0), 0),
  };
}

const unmapped = cur.items.filter((x) => !owner.has(x.n) && !META_ITEMS.has(x.n)).map((x) => x.n);
const videoMin = cur.video_minutes ?? Math.round(cur.items.filter((x) => x.type === "VIDEO_LECTURE").reduce((a, x) => a + x.minutes, 0));

const L = [];
L.push("# Udemy course → SAP-C03 node map, and where the course is silent", "");
L.push(`**Course:** ${cur.course} — ${cur.items.length} items, ${videoMin} min of video, ${cur.ai_summaries ?? "?"} per-lecture AI summaries.`);
L.push(`**Captured:** ${cur.captured}. Source: ${cur.source}`);
L.push("**Written for:** SAP-C02 — see `exam_version_written_for` in `udemy/curriculum.json`.", "");
L.push("**Status of this map: inference from lecture titles and Udemy's own AI summaries**, not from transcripts.");
L.push("It becomes measured when `udemy_capture.mjs` lands transcripts. Every assignment is a numbered lecture so it can be checked.", "");

L.push("## Coverage by blueprint domain", "");
L.push("| Domain | Weight | Nodes | Lectures | Minutes | Verdict |");
L.push("|---|---:|---:|---:|---:|---|");
for (const d of meta.domains) {
  const nodes = dag.nodes.filter((n) => n.domain === d.id);
  const lec = nodes.reduce((a, n) => a + perNode[n.id].nums.length, 0);
  const mins = Math.round(nodes.reduce((a, n) => a + perNode[n.id].minutes, 0));
  const verdict = mins > 120 ? "dense" : mins > 40 ? "thin" : "**hollow**";
  L.push(`| ${d.name} | ${Math.round(d.weight_min * 100)}% | ${nodes.length} | ${lec} | ${mins} | ${verdict} |`);
}

L.push("", "## Coverage by node", "");
L.push("One owner per lecture, except lecture 155 (Disaster Recovery), counted for both `disaster_recovery` and `business_continuity`.", "Thresholds: **none** = no lecture · hollow <10 min · thin <25 min.", "");
L.push("| Node | Domain | Lectures | Minutes | Course status |");
L.push("|---|---|---:|---:|---|");
for (const n of dag.nodes) {
  const p = perNode[n.id];
  const status = !p.nums.length ? "**none**" : p.minutes < 10 ? "hollow (<10 min)" : p.minutes < 25 ? "thin (<25 min)" : "covered";
  L.push(`| \`${n.id}\` | ${n.domain} | ${p.nums.join(", ") || "—"} | ${Math.round(p.minutes)} | ${status} |`);
}

L.push("");
L.push("> **`ai_ml_integration` is not 'covered' by volume.** 21 of its 30 minutes are legacy service overviews");
L.push("> (Rekognition, Polly, Transcribe, Comprehend, Lex, Kendra…), most of them outside the C03 in-scope list.");
L.push("> Bedrock gets 3 minutes (174), SageMaker 3 (182). AgentCore, Knowledge Bases, RAG and Guardrails get none.");

L.push("", "## The SAP-C03 additions this course does not teach", "");
L.push("Every row is a task-statement addition in the official C02→C03 comparison with no matching lecture.", "");
L.push("| C03 addition | Course lecture | Where to get it instead |");
L.push("|---|---|---|");
for (const [a, b, c] of GAPS) L.push(`| ${a} | ${b} | ${c} |`);

L.push("", "## What the course is genuinely good for", "");
L.push("Dense, exam-shaped blocks, by lecture number:", "");
L.push("- **VPC and hybrid networking** (161–172, 81 min) — the strongest block, and the area with real hands-on experience.");
L.push("- **Security plumbing** (18–44, 114 min): KMS, ACM, CloudHSM, S3 security, Shield/WAF, Config, GuardDuty.");
L.push("- **Compute trade-offs** (46–70, 158 min): ECS vs EKS vs Lambda, load-balancer choice, Route 53 routing, and lecture 67 'Comparison of Solutions Architecture'.");
L.push("- **Migration and DR** (148–159): the 7 Rs, Storage Gateway, DMS, DMS/DR patterns.");
L.push("- **Cost control** (137–146, 28 min) — short, but the 15% domain is largely vocabulary that lands fast here.");
L.push("", "The weak half is precisely the newer half of the two 25% domains: AI/ML integration, and responsible-AI/compliance controls.", "");

L.push("## Unmapped items (review after each course update)", "");
L.push(`Items with no node: ${unmapped.join(", ") || "none"}. Meta items (intro, quizzes, exam prep, outro): ${META_ITEMS.size}.`, "");

fs.writeFileSync(OUT, L.join("\n"), "utf8");
console.log(`wrote ${path.relative(ROOT, OUT)} (${L.length} lines)`);

// The readable course outline is generated here too, so it can never drift from curriculum.json.
const O = [];
O.push("# Udemy SAP-C03 course — captured curriculum", "");
O.push(`**Course:** ${cur.course}`);
O.push(`**Captured:** ${cur.captured} — ${cur.source}`);
O.push(`**Written for:** ${cur.exam_version_written_for ?? "unknown"}`);
O.push(`**Video:** ${videoMin} min across ${cur.items.filter((x) => x.type === "VIDEO_LECTURE").length} lectures · **AI summaries:** ${cur.ai_summaries}`);
O.push("", cur.licence_note ?? "Licensed content, personal study only.", "");
let sec = null;
for (const x of cur.items) {
  if (x.section !== sec) {
    sec = x.section;
    O.push("", `## ${sec}`, "");
  }
  O.push(`| ${x.n} | ${x.type} | ${Math.round(x.minutes)} | ${x.title} |`);
  if (x.aiSummary) O.push(`| | | | <sub>${String(x.aiSummary).replace(/\|/g, "/")}</sub> |`);
}
fs.writeFileSync(path.join(RES, "udemy", "outline.md"), `${O.join("\n")}\n`, "utf8");
console.log(`wrote ${path.relative(ROOT, path.join(RES, "udemy", "outline.md"))}`);
console.log(`mapped ${owner.size} lectures · meta ${META_ITEMS.size} · unmapped ${unmapped.length}: ${unmapped.join(",")}`);
for (const n of dag.nodes) if (!perNode[n.id].nums.length) console.log(`NO LECTURES: ${n.id}`);
