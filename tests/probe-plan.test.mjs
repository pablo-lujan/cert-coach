/**
 * The probe sheet's planner (core.planProbe) — the rule that makes the sheet a
 * calibration rather than a quiz: every area represented, unseen first, then the
 * stalest items. Pure: no files, no server, no model.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { planProbe } from "../engine/core/cert-core.mjs";

const D = [
  { id: "d1", name: "One", weight_min: 0.6, weight_max: 0.6 },
  { id: "d2", name: "Two", weight_min: 0.2, weight_max: 0.2 },
  { id: "d3", name: "Three", weight_min: 0.2, weight_max: 0.2 },
];

const q = (id, domain, node, status = "confirmed") => ({
  id,
  domain,
  node,
  gradeable: true,
  type: "mcq",
  stem: `Question ${id}`,
  options: [{ value: "A", text: "a" }, { value: "B", text: "b" }],
  answer: ["A"],
  explanation: "Because A.",
  verification: { status },
});

function cert(domains, items, progressItems = {}) {
  return { meta: { domains }, bank: items, progress: { items: progressItems }, dag: { nodes: [] } };
}

test("probe plan: every area is represented and the heavy area gets the extra slot", () => {
  const items = [];
  for (let i = 0; i < 20; i++) items.push(q(`a${i}`, "d1", "n1"));
  for (let i = 0; i < 5; i++) items.push(q(`b${i}`, "d2", "n2"));
  for (let i = 0; i < 5; i++) items.push(q(`c${i}`, "d3", "n3"));
  const plan = planProbe(cert(D, items), 10);
  assert.equal(plan.items.length, 10);
  // base 3 each, remainder 1 to the heaviest domain
  assert.deepEqual(plan.quotas, { d1: 4, d2: 3, d3: 3 });
  const byArea = {};
  for (const it of plan.items) byArea[it.domain] = (byArea[it.domain] || 0) + 1;
  assert.deepEqual(byArea, { d1: 4, d2: 3, d3: 3 });
  assert.equal(new Set(plan.items.map((x) => x.qid)).size, 10, "no question appears twice");
});

test("probe plan: unseen items come first, and the phase says so", () => {
  const items = [];
  for (let i = 0; i < 6; i++) items.push(q(`a${i}`, "d1", "n1"));
  const seen = { a0: { attempts: 2, last_seen: "2026-11-01T00:00:00Z" }, a1: { attempts: 1, last_seen: "2026-11-01T00:00:00Z" } };
  const plan = planProbe(cert([D[0]], items, seen), 3);
  assert.equal(plan.phase, "unseen");
  assert.equal(plan.items.length, 3);
  for (const it of plan.items) assert.ok(!["a0", "a1"].includes(it.qid), "a seen item was drawn while unseen ones remained");
});

test("probe plan: with nothing unseen left, the stalest items come back", () => {
  const items = [0, 1, 2, 3].map((i) => q(`a${i}`, "d1", "n1"));
  const seen = {
    a0: { attempts: 1, last_seen: "2026-11-01T00:00:00Z" },
    a1: { attempts: 1, last_seen: "2026-11-10T00:00:00Z" },
    a2: { attempts: 1, last_seen: "2026-11-20T00:00:00Z" },
    a3: { attempts: 1, last_seen: "2026-11-24T00:00:00Z" },
  };
  const plan = planProbe(cert([D[0]], items, seen), 2);
  assert.equal(plan.phase, "review");
  assert.deepEqual(plan.items.map((x) => x.qid).sort(), ["a0", "a1"]);
});

test("probe plan: unverified and non-gradeable items are never drawn", () => {
  const items = [q("ok", "d1", "n1"), q("pending", "d1", "n1", "pending"), { ...q("nograde", "d1", "n1"), gradeable: false }];
  const plan = planProbe(cert([D[0]], items), 5);
  assert.deepEqual(plan.items.map((x) => x.qid), ["ok"]);
});

test("probe plan: an empty bank says so instead of pretending", () => {
  const plan = planProbe(cert([D[0]], [q("pending", "d1", "n1", "pending")]), 5);
  assert.deepEqual(plan, { items: [], quotas: {}, phase: "empty" });
});

test("probe plan: a thin area still appears, and the shortfall is filled honestly", () => {
  const items = [];
  for (let i = 0; i < 8; i++) items.push(q(`a${i}`, "d1", "n1"));
  items.push(q("b0", "d2", "n2")); // d2 has a single item
  const plan = planProbe(cert([D[0], D[1]], items), 6);
  assert.equal(plan.items.length, 6);
  assert.ok(plan.items.some((x) => x.qid === "b0"), "the thin area is still represented");
});
