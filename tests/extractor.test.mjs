import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const repo = process.cwd();
const TEMPLATE = fs.readFileSync(path.join(repo, "engine", "extractor.js"), "utf8");

// Regression guard: the bootstrap injects the cert by replacing every "{{CERT}}".
// The old sentinel compared INJECTED_CERT !== "{{CERT}}", so the injected cert
// equalled the sentinel and auto-detection silently fell through to a prompt.
test("extractor template uses a brace-based sentinel, not the {{CERT}} literal", () => {
  assert.ok(TEMPLATE.includes('INJECTED_CERT = "{{CERT}}"'), "template keeps the placeholder");
  assert.ok(TEMPLATE.includes('!INJECTED_CERT.includes("{")'), "sentinel checks for unreplaced braces");
  assert.ok(!TEMPLATE.includes('INJECTED_CERT !== "{{CERT}}"'), "old broken sentinel must be gone");
});

test("injecting a cert keeps auto-detection working", () => {
  const rendered = TEMPLATE.replace(/\{\{CERT\}\}/g, "DATABRICKS-DA");
  assert.ok(rendered.includes('INJECTED_CERT = "DATABRICKS-DA"'), "placeholder is replaced");
  assert.ok(!rendered.includes("{{CERT}}"), "no placeholder left");
  assert.ok(rendered.includes('!INJECTED_CERT.includes("{")'), "sentinel survives the replacement");

  // Simulate detectCert(): injected -> the code; unreplaced -> fall through.
  const detect = (x) => (x && !x.includes("{") ? x : "fallthrough");
  assert.equal(detect("DATABRICKS-DA"), "DATABRICKS-DA");
  assert.equal(detect("DP-600"), "DP-600");
  assert.equal(detect("{{CERT}}"), "fallthrough");
  assert.equal(detect(""), "fallthrough");
});
