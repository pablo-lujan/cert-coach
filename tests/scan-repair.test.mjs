import { test } from "node:test";
import assert from "node:assert/strict";
import { detectScanDamage, reconcile, buildWordFrequency } from "../engine/core/scan-repair.mjs";

const freq = buildWordFrequency([
  "logs log group", "logs logs", "daily daily daily daily daily daily", "requirements requirements requirements", "replication replication",
  "the company needs that that that that", "CSV CSV CSV export CSV", "replicator",
]);

test("detect: glued punctuation is flagged, an IAM action is not", () => {
  assert.ok(detectScanDamage(["the endpoint in us-east-1.Grant access"]).families.includes("glued_punct"));
  assert.equal(detectScanDamage(["A policy denying s3:DeleteObject to all principals"]).families.length, 0);
});

test("detect: OCR service words and fused words are flagged", () => {
  assert.ok(detectScanDamage(["an NL B in front of the instances"]).families.includes("ocr"));
  assert.ok(detectScanDamage(["from the on-premisesenvironmentThe company needs"]).families.includes("camel"));
  assert.equal(
    detectScanDamage(["Create a Gateway Load Balancer (GWLB) and GWLB endpoints"]).families.length,
    0,
    "GWLB is a service name, not an OCR of NLB",
  );
});

test("reconcile: spacing restored is accepted", () => {
  const r = reconcile("the device will push8 KB every second", "the device will push 8 KB every second", freq);
  assert.equal(r.text, "the device will push 8 KB every second");
  assert.equal(r.rejected.length, 0);
});

test("reconcile: glued sentence boundary gains its punctuation", () => {
  const r = reconcile("Regions.Which solution", "Regions. Which solution", freq);
  assert.equal(r.text, "Regions. Which solution");
});

test("reconcile: case-only correction accepted, rewrite refused in the same text", () => {
  const old = "the solution meets These requirements and is dairy";
  const proposed = "the solution meets these requirements and is daily";
  const r = reconcile(old, proposed, freq);
  assert.equal(r.text, "the solution meets these requirements and is daily");
  const refused = reconcile("strict recovery requirement", "strict recovery requirements", freq);
  assert.equal(refused.text, "strict recovery requirement", "a pluralisation is editorial, not OCR");
  assert.equal(refused.rejected[0].why, "rewrite");
});

test("reconcile: OCR character confusion accepted (I for 1, lowercase service)", () => {
  assert.equal(reconcile("in us-east-I", "in us-east-1", freq).text, "in us-east-1");
  assert.equal(reconcile("Amazon cloudWatch events", "Amazon CloudWatch events", freq).text, "Amazon CloudWatch events");
});

test("reconcile: added content is refused", () => {
  const r = reconcile("Configure S3 replication.", "Configure S3 Cross-Region replication.", freq);
  assert.equal(r.text, "Configure S3 replication.");
  assert.equal(r.rejected[0].why, "added");
});

test("reconcile: deleted content is refused", () => {
  const r = reconcile("Deny all principals from the bucket.", "Deny principals from the bucket.", freq);
  assert.equal(r.text, "Deny all principals from the bucket.");
});

test("reconcile: a runaway proposal is refused whole", () => {
  const old = "A company runs a workload on Amazon EC2 and needs high availability across regions with low cost.";
  const bad = "A firm operates a service on Amazon EC2, demanding resilience across multiple regions at minimal expense and effort.";
  const r = reconcile(old, bad, freq);
  assert.equal(r.text, old);
});

test("reconcile: a misread word the corpus spells another way is accepted", () => {
  assert.equal(reconcile("the data is thai", "the data is that", freq).text, "the data is that");
  assert.equal(reconcile("an xsv file", "an CSV file", freq).text, "an CSV file");
});

test("reconcile: a one-letter substitution with no corpus support is refused", () => {
  assert.equal(reconcile("the m group", "the in group", freq).text, "the m group");
});

test("reconcile: identical text is a no-op", () => {
  const r = reconcile("Same text.", "Same text.", freq);
  assert.equal(r.text, "Same text.");
  assert.equal(r.accepted.length, 0);
});
