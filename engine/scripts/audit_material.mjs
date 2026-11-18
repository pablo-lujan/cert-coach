#!/usr/bin/env node
/**
 * audit_material.mjs — one command that reviews every workspace's material.
 *
 * It answers the questions a reviewer actually asks:
 *   · is anything structurally broken? (answers outside options, ambiguous or
 *     truncated options, items with no concept node)
 *   · how much of the bank is trustworthy? (verified / pending / study-only)
 *   · does the theory cover the DAG? (one anchor per node, no orphans)
 *   · what content gaps remain? (empty explanations, items needing an exhibit)
 *
 * Read-only: it never writes to a workspace. Exit code is 1 when a hard defect is
 * found, so it can gate a release.
 *
 *   --write-status   refresh the generated STATUS block in AGENTS.md and in each
 *                    <CERT>/CONTEXT.md (counts live there, nowhere else)
 *   --check-status   exit 1 when any STATUS block disagrees with the data on disk
 *                    (steward's docs-drift check calls this)
 *
 * Usage: node engine/scripts/audit_material.mjs [CERT ...] [--write-status|--check-status]
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const argv = process.argv.slice(2);
const writeStatus = argv.includes("--write-status");
const checkStatus = argv.includes("--check-status");
const want = argv.filter((a) => !a.startsWith("--")).map((c) => c.toUpperCase());
const certs = want.length
  ? want
  : fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, "bank.json"))).sort();

const load = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const itemsOf = (bank) => (Array.isArray(bank) ? bank : bank.questions || []);

const rows = [];
const problems = [];
const gaps = [];

for (const cert of certs) {
  const dir = path.join(root, cert);
  const bankPath = path.join(dir, "bank.json");
  if (!fs.existsSync(bankPath)) continue;
  const items = itemsOf(load(bankPath));
  const meta = fs.existsSync(path.join(dir, "cert_meta.json")) ? load(path.join(dir, "cert_meta.json")) : null;
  const dag = fs.existsSync(path.join(dir, "dag.json")) ? load(path.join(dir, "dag.json")).nodes || [] : [];
  const theoryPath = path.join(dir, "theory.md");
  const theory = fs.existsSync(theoryPath) ? fs.readFileSync(theoryPath, "utf8") : "";

  const status = (s) => items.filter((q) => q.verification?.status === s).length;
  const flagged = (f) => items.filter((q) => (q.flags || []).includes(f)).length;

  // hard defects
  const answerOutside = items.filter((q) => q.answer?.length && !q.answer.every((a) => q.options?.some((o) => o.value === a)));
  const ambiguous = items.filter((q) => (q.flags || []).includes("ambiguous_options"));
  const truncated = items.filter((q) => (q.flags || []).includes("truncated_option"));
  const noNode = items.filter((q) => !q.node);
  const noOptions = items.filter((q) => q.gradeable && (q.options || []).length < 2);
  const emptyStem = items.filter((q) => !String(q.stem || "").trim());

  const hard = [];
  if (answerOutside.length) hard.push(`${answerOutside.length} answer(s) outside the options: ${answerOutside.slice(0, 3).map((q) => q.id).join(", ")}`);
  if (noNode.length) hard.push(`${noNode.length} item(s) with no concept node`);
  if (noOptions.length) hard.push(`${noOptions.length} gradeable item(s) with <2 options`);
  if (emptyStem.length) hard.push(`${emptyStem.length} item(s) with an empty stem`);
  if (hard.length) problems.push({ cert, hard });

  // theory coverage
  const anchors = new Set([...theory.matchAll(/^###\s+(\S+)/gm)].map((m) => m[1]));
  const dagAnchors = new Set(dag.map((n) => n.anchor));
  const missingAnchors = [...dagAnchors].filter((a) => !anchors.has(a));
  const orphanAnchors = [...anchors].filter((a) => !dagAnchors.has(a));

  rows.push({
    cert,
    title: meta?.title || cert,
    items: items.length,
    gradeable: items.filter((q) => q.gradeable).length,
    verified: status("confirmed") + status("corrected"),
    confirmed: status("confirmed"),
    corrected: status("corrected"),
    pending: status("pending"),
    studyOnly: status("unverifiable"),
    interactive: items.filter((q) => q.type === "interactive").length,
    nodes: dag.length || null,
    domains: (meta?.domains || []).map((d) => ({
      id: d.id,
      pct: Math.round((((Number(d.weight_min) || 0) + (Number(d.weight_max) || 0)) / 2) * 100),
    })),
    theoryOk: dag.length ? missingAnchors.length === 0 && orphanAnchors.length === 0 : null,
  });

  const emptyExpl = items.filter((q) => !String(q.explanation || "").trim());
  if (emptyExpl.length) gaps.push({ cert, gap: "no explanation", n: emptyExpl.length, scope: `${emptyExpl.filter((q) => q.verification?.status === "pending").length} of them pending` });
  const needsVision = items.filter((q) => (q.flags || []).includes("needs_vision"));
  if (needsVision.length) gaps.push({ cert, gap: "needs an exhibit image", n: needsVision.length, scope: needsVision.every((q) => !q.gradeable) ? "all study-only" : "some gradeable" });
  if (ambiguous.length) gaps.push({ cert, gap: "ambiguous options (not graded)", n: ambiguous.length, scope: ambiguous.map((q) => q.id).slice(0, 3).join(", ") });
  if (truncated.length) gaps.push({ cert, gap: "option ends in ':' (content lost)", n: truncated.length, scope: truncated.map((q) => q.id).slice(0, 3).join(", ") });
  if (missingAnchors.length) gaps.push({ cert, gap: "DAG node with no theory section", n: missingAnchors.length, scope: missingAnchors.slice(0, 4).join(", ") });
  if (orphanAnchors.length) gaps.push({ cert, gap: "theory section with no DAG node", n: orphanAnchors.length, scope: orphanAnchors.slice(0, 4).join(", ") });
  if (meta && meta.domains) {
    const sum = meta.domains.reduce((a, d) => a + (Number(d.weight_min) + Number(d.weight_max)) / 2, 0);
    if (Math.abs(sum - 1) > 0.05) gaps.push({ cert, gap: "domain weights do not sum to 1", n: Number(sum.toFixed(3)), scope: "check cert_meta.domains" });
  }
}

const pad = (v, w) => String(v ?? "-").padStart(w);

// ── generated STATUS blocks ───────────────────────────────────────────────────
// Counts belong in exactly one place, and that place is generated. Prose drifts
// (the AWS-CORE glossary claimed 16 topics long after there were 21); a block that
// steward re-derives cannot.
const BEGIN = (where) => `<!-- STATUS:BEGIN — generated by \`node engine/scripts/audit_material.mjs --write-status\` (${where}); do not edit by hand -->`;
const END = "<!-- STATUS:END -->";
const MARKERS = /<!-- STATUS:BEGIN[^>]*-->[\s\S]*?<!-- STATUS:END -->/;

function repoTable(rows) {
  const head =
    "| Workspace | Exam | Items | Gradeable | Verified | Pending | Study-only | Nodes | Theory |\n" +
    "|---|---|---:|---:|---:|---:|---:|---:|---|\n";
  const body = rows
    .map((r) => {
      const exam = String(r.title || "").replace(/\s*(\(|—).*$/, "").trim() || r.cert;
      const th = r.theoryOk === null ? "—" : r.theoryOk ? "1:1" : "GAP";
      return `| \`${r.cert}\` | ${exam} | ${r.items} | ${r.gradeable} | **${r.verified}** | ${r.pending} | ${r.studyOnly} | ${r.nodes ?? "—"} | ${th} |`;
    })
    .join("\n");
  const tot = (k) => rows.reduce((a, r) => a + (r[k] || 0), 0);
  const totals = `| **total** | ${rows.length} workspaces | ${tot("items")} | ${tot("gradeable")} | **${tot("verified")}** | ${tot("pending")} | ${tot("studyOnly")} | ${tot("nodes")} | |`;
  return head + body + "\n" + totals;
}

function certTable(r) {
  const doms = r.domains.length ? r.domains.map((d) => `${d.id} ${d.pct}%`).join(" · ") : "—";
  return [
    "| | Value |",
    "|---|---|",
    `| Bank | ${r.items} items · ${r.gradeable} gradeable · **${r.verified} verified** (${r.confirmed} confirmed, ${r.corrected} corrected) |`,
    `| Queue | ${r.pending} pending · ${r.studyOnly} study-only · ${r.interactive} interactive |`,
    `| Concept nodes | ${r.nodes ?? "—"} · theory anchors ${r.theoryOk === null ? "—" : r.theoryOk ? "1:1" : "GAP"} |`,
    `| Domains | ${doms} |`,
  ].join("\n");
}

const statusTargets = [
  { file: path.join(root, "AGENTS.md"), where: "repo table", render: () => repoTable(rows) },
  ...rows
    .filter((r) => fs.existsSync(path.join(root, r.cert, "CONTEXT.md")))
    .map((r) => ({ file: path.join(root, r.cert, "CONTEXT.md"), where: r.cert, render: () => certTable(r) })),
];

if (writeStatus || checkStatus) {
  const stale = [];
  for (const t of statusTargets) {
    if (!fs.existsSync(t.file)) continue;
    const src = fs.readFileSync(t.file, "utf8");
    const block = `${BEGIN(t.where)}\n${t.render()}\n${END}`;
    const rel = path.relative(root, t.file).replace(/\\/g, "/");
    if (MARKERS.test(src)) {
      const next = src.replace(MARKERS, block);
      if (next !== src) stale.push({ rel, block, src, next });
    } else if (!checkStatus) {
      stale.push({ rel, block, src, next: src.replace(/\s*$/, "") + "\n\n## Status (generated)\n\n" + block + "\n" });
    } else {
      stale.push({ rel, block, src, next: src, missing: true });
    }
  }
  if (writeStatus) {
    for (const s of stale) fs.writeFileSync(path.join(root, s.rel), s.next);
    console.log(`status blocks: ${stale.length ? `updated ${stale.map((s) => s.rel).join(", ")}` : "already current"}`);
    if (!checkStatus) process.exit(0);
  }
  if (checkStatus && stale.length) {
    for (const s of stale) console.error(`  ✗ stale STATUS block: ${s.rel}${s.missing ? " (missing)" : ""}`);
    console.error("  run: node engine/scripts/audit_material.mjs --write-status");
    process.exit(1);
  }
  if (checkStatus) process.exit(0);
}
console.log("\nMATERIAL AUDIT");
console.log("cert".padEnd(13) + ["items", "grade", "verified", "pending", "study", "inter", "nodes", "theory"].map((h) => pad(h, 9)).join(""));
for (const r of rows) {
  console.log(
    r.cert.padEnd(13) +
      [r.items, r.gradeable, r.verified, r.pending, r.studyOnly, r.interactive, r.nodes, r.theoryOk === null ? "-" : r.theoryOk ? "ok" : "GAP"].map((v) => pad(v, 9)).join("")
  );
}

console.log(`\nHARD DEFECTS (${problems.length} cert(s))`);
if (!problems.length) console.log("  none");
for (const p of problems) for (const h of p.hard) console.log(`  ✗ ${p.cert}: ${h}`);

console.log(`\nCONTENT GAPS (${gaps.length})`);
if (!gaps.length) console.log("  none");
for (const g of gaps.sort((a, b) => b.n - a.n)) console.log(`  · ${g.cert.padEnd(12)} ${String(g.n).padStart(4)}  ${g.gap}${g.scope ? ` — ${g.scope}` : ""}`);

const blocking = problems.length > 0 || gaps.some((g) => /no concept node|theory section with no DAG|do not sum/.test(g.gap));
console.log(`\n${blocking ? "REVIEW FAILED" : "REVIEW OK"} — ${blocking ? "fix the blocking items above" : "no structural defect; gaps are content work, not errors"}`);
process.exit(blocking ? 1 : 0);
