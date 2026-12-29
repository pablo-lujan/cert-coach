import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as core from "../engine/core/cert-core.mjs";
import {
  CoreError,
  computeReadiness,
  evaluateAnswer,
  gradeAnswer,
  isVerified,
  loadCert,
  progressSummary,
  backupProgress,
  wilsonLower,
  resetProgress,
  saveProgress,
  resolveImages,
  selectQuestion,
  teachingCard,
  theorySection,
  toCard,
} from "../engine/core/cert-core.mjs";
import { makeWorkspace } from "./fixtures.mjs";

function makeCert() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-core-"));
  const dir = path.join(root, "DP600");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "cert_meta.json"),
    JSON.stringify({
      title: "DP-600 Fabric Analytics Engineer",
      domains: [
        { id: "prepare_data", name: "Prepare Data", weight_min: 50, weight_max: 50 },
        { id: "semantic_models", name: "Semantic Models", weight_min: 50, weight_max: 50 },
      ],
    })
  );
  fs.writeFileSync(
    path.join(dir, "dag.json"),
    JSON.stringify({
      nodes: [
        {
          id: "node_a",
          title: "Node A",
          domain: "prepare_data",
          anchor: "node_a",
          summary: "Summary A",
          doc_url: "https://learn.microsoft.com/example",
          keywords: ["a"],
        },
        { id: "node_b", title: "Node B", domain: "semantic_models", anchor: "node_b", children: [] },
      ],
    })
  );
  fs.writeFileSync(
    path.join(dir, "theory.md"),
    ["# Theory", "", "### node_a", "Node A body.", "", "Source: https://learn.microsoft.com/example", "", "### node_b", "Node B body.", ""].join(
      "\n"
    )
  );
  const options = [
    { value: "A", text: "Option A" },
    { value: "B", text: "Option B" },
    { value: "C", text: "Option C" },
  ];
  const bank = [
    {
      id: "q_a",
      domain: "prepare_data",
      node: "node_a",
      gradeable: true,
      stem: "Question A",
      options,
      answer: ["B"],
      explanation: "Because B.",
      verification: { status: "confirmed", source_url: "https://learn.microsoft.com/example" },
    },
    {
      id: "q_b",
      domain: "semantic_models",
      node: "node_b",
      gradeable: true,
      stem: "Question B",
      options,
      answer: ["A", "C"],
      explanation: "Because A and C.",
      verification: { status: "corrected", source_url: "https://learn.microsoft.com/example2" },
    },
    {
      id: "q_pending",
      domain: "prepare_data",
      node: "node_a",
      gradeable: true,
      stem: "Question Pending",
      options,
      answer: ["A"],
      explanation: "Pending.",
      verification: { status: "pending" },
    },
    {
      id: "q_bad",
      domain: "prepare_data",
      node: "node_a",
      gradeable: false,
      stem: "Question Bad",
      options,
      answer: ["A"],
      verification: { status: "confirmed" },
    },
    {
      id: "q_remote",
      domain: "prepare_data",
      node: "node_a",
      gradeable: true,
      stem: "Question Remote",
      options,
      answer: ["C"],
      assets: ["https://example.com/exhibit.png"],
      verification: { status: "confirmed" },
    },
  ];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  fs.writeFileSync(
    path.join(dir, "progress.json"),
    JSON.stringify({
      schema: 1,
      cert: "DP-600",
      items: {},
      sessions: [],
      readiness: null,
    })
  );
  return { root, dir };
}

test("isVerified accepts confirmed and corrected, rejects pending", () => {
  assert.equal(isVerified({ verification: { status: "confirmed" } }), true);
  assert.equal(isVerified({ verification: { status: "corrected" } }), true);
  assert.equal(isVerified({ verification: { status: "pending" } }), false);
  assert.equal(isVerified({}), false);
});

test("selectQuestion includes corrected, excludes pending and non-gradeable", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const all = new Set();
  for (const r of [0, 0.3, 0.6, 0.99]) all.add(selectQuestion(c, { mode: "practice", rng: () => r }).q.id);
  assert.ok(all.has("q_a"));
  assert.ok(all.has("q_b"), "corrected item must be selectable");
  assert.ok(!all.has("q_pending"));
  assert.ok(!all.has("q_bad"));
});

test("selectQuestion honors domain/node and excludeIds", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const d2 = selectQuestion(c, { mode: "practice", domain: "semantic_models", rng: () => 0 });
  assert.equal(d2.q.id, "q_b");
  const n1 = selectQuestion(c, { mode: "practice", node: "node_a", rng: () => 0 });
  assert.equal(n1.q.id, "q_a");
  const excluded = selectQuestion(c, { mode: "practice", excludeIds: ["q_a", "q_pending", "q_bad", "q_remote"], rng: () => 0 });
  assert.equal(excluded.q.id, "q_b");
});

test("probe prefers unseen and drill prefers due gaps", () => {
  const { root, dir } = makeCert();
  const c = loadCert(root, "DP600");
  c.progress.items.q_a = { box: 1, attempts: 1, correct: 0, wrong: 1, streak: 0, due: "2000-01-01T00:00:00.000Z" };
  fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify(c.progress));

  const probe = selectQuestion(c, { mode: "probe", node: "node_a", rng: () => 0 });
  assert.equal(probe.q.id, "q_remote"); // q_a seen; q_pending/q_bad unavailable

  const drill = selectQuestion(c, { mode: "drill", node: "node_a", rng: () => 0 });
  assert.equal(drill.q.id, "q_a");
});

test("gradeAnswer commits once, is idempotent by answerId, and updates Leitner", () => {
  const { root, dir } = makeCert();
  const c = loadCert(root, "DP600");
  const q = c.bank.find((x) => x.id === "q_a");

  const first = gradeAnswer(c, q, {
    selected: ["B"],
    confidence: 3,
    seconds: 4,
    mode: "practice",
    answerId: "attempt-1",
  });
  assert.equal(first.correct, true);
  assert.equal(first.box, 2);
  assert.equal(c.progress.items.q_a.attempts, 1);
  assert.equal(c.progress.sessions.length, 1);
  assert.equal(c.progress.sessions[0].answer_id, "attempt-1");

  const second = gradeAnswer(c, q, {
    selected: ["A"],
    confidence: 1,
    seconds: 99,
    mode: "practice",
    answerId: "attempt-1",
  });
  assert.equal(second.duplicate, true);
  assert.equal(second.correct, true);
  assert.equal(c.progress.items.q_a.attempts, 1);
  assert.equal(c.progress.sessions.length, 1);

  const saved = JSON.parse(fs.readFileSync(path.join(dir, "progress.json"), "utf8"));
  assert.equal(saved.items.q_a.attempts, 1);
  assert.equal(saved.sessions.length, 1);
});

test("wrong answers move to box 1 and are due tomorrow", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const q = c.bank.find((x) => x.id === "q_a");
  const r = gradeAnswer(c, q, { selected: ["A"], confidence: 3, seconds: 2, mode: "drill", answerId: "wrong-1" });
  assert.equal(r.correct, false);
  assert.equal(r.box, 1);
  assert.equal(c.progress.items.q_a.wrong, 1);
  assert.equal(String(r.due).slice(0, 10), new Date(Date.now() + 86400000).toISOString().slice(0, 10));
});

test("multi-select compares as a set and rejects unknown options", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const q = c.bank.find((x) => x.id === "q_b");
  const r = gradeAnswer(c, q, { selected: ["C", "A"], confidence: 2, seconds: 1, mode: "practice", answerId: "multi-1" });
  assert.equal(r.correct, true);
  assert.deepEqual(r.selected, ["A", "C"]);

  assert.throws(() => gradeAnswer(c, q, { selected: ["Z"], mode: "practice" }), (e) => e instanceof CoreError && e.code === "INVALID_ANSWER");
  assert.throws(() => gradeAnswer(c, q, { selected: [], mode: "practice" }), /No option selected/);
});

test("single-select rejects multiple values before mutating state", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const q = c.bank.find((x) => x.id === "q_a");
  assert.throws(() => gradeAnswer(c, q, { selected: ["A", "B"], mode: "practice" }), /exactly one option/);
  assert.equal(c.progress.items.q_a, undefined);
});

test("computeReadiness is read-only unless explicitly persisted", () => {
  const { root, dir } = makeCert();
  const c = loadCert(root, "DP600");
  const before = fs.readFileSync(path.join(dir, "progress.json"), "utf8");
  const r = computeReadiness(c);
  const after = fs.readFileSync(path.join(dir, "progress.json"), "utf8");
  assert.equal(before, after);
  assert.equal(r.value, 0);
  assert.equal(r.label, "not_ready");
});

test("computeReadiness defaults the gate to 0.85/0.8 when cert_meta has none", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const r = computeReadiness(c);
  assert.equal(r.gate.minAccuracy, 0.85);
  assert.equal(r.gate.minCoverage, 0.8);
  assert.equal(r.gate.basis, "wilson_lower_bound");
});

test("computeReadiness reads the per-cert readiness gate from cert_meta", () => {
  const { root, dir } = makeCert();
  const metaPath = path.join(dir, "cert_meta.json");
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  meta.readiness = { minAccuracy: 0.9, minCoverage: 0.4 };
  fs.writeFileSync(metaPath, JSON.stringify(meta));
  const c = loadCert(root, "DP600");
  const r = computeReadiness(c);
  assert.equal(r.gate.minAccuracy, 0.9);
  assert.equal(r.gate.minCoverage, 0.4);
});

test("evaluateAnswer is pure and does not mutate progress", () => {
  const { root, dir } = makeCert();
  const c = loadCert(root, "DP600");
  const before = fs.readFileSync(path.join(dir, "progress.json"), "utf8");
  const ev = evaluateAnswer(c.bank.find((x) => x.id === "q_a"), ["B"]);
  assert.equal(ev.correct, true);
  assert.deepEqual(ev.selected, ["B"]);
  assert.equal(fs.readFileSync(path.join(dir, "progress.json"), "utf8"), before);
  assert.deepEqual(c.progress.items, {});
});

test("toCard strips the answer key and dedupes images", () => {
  const { root, dir } = makeCert();
  fs.mkdirSync(path.join(dir, "vision_assets", "q_a"), { recursive: true });
  fs.writeFileSync(path.join(dir, "vision_assets", "q_a", "01.png"), "png");
  fs.writeFileSync(path.join(dir, "vision_assets", "q_a", "sheet.jpg"), "jpg");
  const c = loadCert(root, "DP600");
  const card = toCard(c, c.bank.find((x) => x.id === "q_a"));
  assert.equal(card.id, "q_a");
  assert.equal("answer" in card, false);
  assert.equal("explanation" in card, false);
  assert.equal(card.images.length, 1);
  assert.match(card.images[0].src, /01\.png$/);
  assert.equal(card.verified, true);
});

test("resolveImages uses contact sheet only when no individual images exist", () => {
  const { root, dir } = makeCert();
  fs.mkdirSync(path.join(dir, "vision_assets", "q_a"), { recursive: true });
  fs.writeFileSync(path.join(dir, "vision_assets", "q_a", "sheet.jpg"), "jpg");
  const imgs = resolveImages({ id: "q_a" }, { cert: "DP600", root });
  assert.equal(imgs.length, 1);
  assert.match(imgs[0].src, /sheet\.jpg$/);

  const remote = resolveImages({ id: "nope", assets: ["https://example.com/x.png"] }, { cert: "DP600", root });
  assert.equal(remote.length, 1);
  assert.equal(remote[0].remote, true);
});

test("theory extraction and teaching card use DAG anchors", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  assert.equal(theorySection(c, "node_a"), "Node A body.");
  const teach = teachingCard(c, "node_a", "missed twice");
  assert.equal(teach.title, "Node A");
  assert.equal(teach.section, "Node A body.");
  assert.equal(teach.reason, "missed twice");
});

test("progressSummary reports attempts, attempted items and readiness", async () => {
  const { root } = makeWorkspace();
  const c = loadCert(root, "DP600");
  const empty = progressSummary(c.progress);
  assert.equal(empty.attempts, 0);
  assert.equal(empty.attempted, 0);
  assert.equal(empty.readiness, null, "no readiness before any attempt");

  const q = c.bank.find((x) => x.gradeable);
  c.progress.items[q.id] = { ...(c.progress.items[q.id] || {}), attempts: 3, lastCorrect: true, box: 1 };
  const one = progressSummary(c.progress);
  assert.equal(one.attempts, 3);
  assert.equal(one.attempted, 1);
});

test("resetProgress zeroes attempts but keeps the bank mapping, and drops sessions/readiness", async () => {
  const { root } = makeWorkspace();
  const c = loadCert(root, "DP600");
  const q = c.bank.find((x) => x.gradeable);
  c.progress.items[q.id] = { box: 2, attempts: 4, correct: 1, wrong: 3, streak: 0, due: new Date().toISOString(), last_seen: new Date().toISOString(), confidence: 3, node: q.node, domain: q.domain, lastCorrect: false };
  c.progress.sessions = { s1: { at: new Date().toISOString() } };
  c.progress.readiness = { value: 0.4, coverage: 0.5 };
  saveProgress(c);

  const backup = backupProgress(c.dir);
  assert.ok(fs.existsSync(backup), "a backup file is written");
  assert.ok(backup.includes("_backups"), "backup lives outside the cert dir");
  const before = JSON.parse(fs.readFileSync(backup, "utf8"));
  assert.equal(before.items[q.id].attempts, 4, "backup preserves the original attempts");

  const after = resetProgress(c.dir);
  const item = after.items[q.id];
  assert.equal(item.attempts, 0);
  assert.equal(item.box, 0);
  assert.equal(item.correct, 0);
  assert.equal(item.wrong, 0);
  assert.equal(item.due, null);
  assert.equal(item.last_seen, null);
  assert.equal(item.confidence, null);
  assert.equal(item.lastCorrect, undefined, "stale last-answer flag is removed");
  assert.equal(item.node, q.node, "node mapping survives the reset");
  assert.equal(item.domain, q.domain, "domain mapping survives the reset");
  assert.deepEqual(after.sessions, [], "sessions is an array (the grading code calls .find on it) describing cleared attempts");
  assert.equal(after.readiness, undefined, "cached readiness is dropped");

  const summary = progressSummary(after);
  assert.equal(summary.attempts, 0);
  assert.equal(summary.items, Object.keys(c.progress.items).length, "no items are dropped");
});

test("resetProgress is a no-op on a clean workspace", async () => {
  const { root } = makeWorkspace();
  const c = loadCert(root, "DP600");
  const before = progressSummary(c.progress);
  const after = progressSummary(resetProgress(c.dir));
  assert.equal(before.attempts, 0);
  assert.equal(after.attempts, 0);
});

test("wilsonLower demands more evidence before crediting a high proportion", () => {
  assert.equal(wilsonLower(0.9, 0), 0);
  const small = wilsonLower(0.85, 10, 1.28);
  const large = wilsonLower(0.85, 400, 1.28);
  assert.ok(small < large, "10 observations must earn less credit than 400");
  assert.ok(large < 0.85, "a lower bound is always below the point estimate");
  assert.ok(wilsonLower(1, 40, 1.28) < 1, "even a perfect streak cannot claim certainty");
});

test("the ready gate fires on the lower bound, not the point estimate", () => {
  const { root, dir } = makeCert();
  const metaPath = path.join(dir, "cert_meta.json");
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  meta.readiness = { minAccuracy: 0.85, minCoverage: 0.1 };
  fs.writeFileSync(metaPath, JSON.stringify(meta));
  const c = loadCert(root, "DP600");
  // Two correct items out of two: a point estimate of 100%, but two coin flips
  // is not evidence that anyone is at 85%. This is the lucky-streak case that
  // announced "ready" at a true accuracy of 0.801 in the simulator.
  for (const q of c.bank) {
    c.progress.items[q.id] = { box: 2, attempts: 1, correct: 1, wrong: 0, streak: 1, due: null, last_seen: null, confidence: 3, node: q.node, domain: q.domain, lastCorrect: true, ewma: 1 };
  }
  const r = computeReadiness(c);
  assert.equal(r.value, 1, "point estimate is a perfect score");
  assert.ok(r.lower < 0.85, "but the lower bound does not clear the gate");
  assert.notEqual(r.label, "ready");
});

test("a repeated correct answer raises an item's recency estimate", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const q = c.bank[0];
  gradeAnswer(c, q, { selected: [...q.answer], confidence: 3 });
  const first = c.progress.items[q.id].ewma;
  assert.equal(first, 1, "the first observation is the whole estimate");
  const wrong = [...q.answer] === ["B"] ? ["A"] : [...new Set(["A", "B", "C"].filter((v) => !q.answer.includes(v)))].slice(1);
  gradeAnswer(c, q, { selected: wrong, confidence: 2 });
  // Recency: one wrong answer after a right one must move the estimate down, which
  // `lastCorrect` (a pure event) also does — but the reverse order separates them.
  assert.ok(c.progress.items[q.id].ewma < 1, "a later wrong answer pulls the estimate down");
  gradeAnswer(c, q, { selected: [...q.answer], confidence: 3 });
  assert.ok(c.progress.items[q.id].ewma > 0.5, "and a later right answer pulls it back up, unlike a frozen flag");
});

test("node shrinkage is mean-preserving: it de-noises, it cannot fix bias", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  // Gradeable only: readiness never counts a pending item, so a naive comparison
  // that includes one measures two different denominators.
  const sameNode = c.bank.filter((q) => q.node === c.bank[0].node && q.gradeable);
  for (const q of sameNode) {
    c.progress.items[q.id] = { box: 2, attempts: 1, correct: 1, wrong: 0, streak: 1, due: null, last_seen: null, confidence: 3, node: q.node, domain: q.domain, lastCorrect: true, ewma: 1 };
  }
  Object.assign(c.progress.items[sameNode[0].id], { correct: 0, wrong: 1, lastCorrect: false, ewma: 0 });
  const r = computeReadiness(c);
  const dom = r.by_domain[sameNode[0].domain];
  const naive = (sameNode.length - 1) / sameNode.length;
  // Shrinking toward the node mean moves individual items but leaves their mean
  // where it was. That is the point (no bias is invented) and the limit (no bias
  // is removed): the pessimism has to be fixed by recency, not by smoothing.
  assert.ok(Math.abs(dom.accuracy - naive) < 1e-3, `shrinkage must preserve the mean: ${dom.accuracy} vs ${naive}`);
  assert.equal(dom.seen, sameNode.length);
});

test("planMock allocates a test by blueprint part, not by luck", () => {
  const doms = [
    { id: "d1", weight_min: 0.25, weight_max: 0.3 },
    { id: "d2", weight_min: 0.25, weight_max: 0.3 },
    { id: "d3", weight_min: 0.25, weight_max: 0.3 },
    { id: "d4", weight_min: 0.15, weight_max: 0.2 },
  ];
  // 200 verified items spread evenly, so nothing is capped.
  const bank = [];
  for (const d of doms) {
    for (let i = 0; i < 50; i++) {
      bank.push({
        id: `${d.id}_${i}`, md5: `${d.id}${i}`, gradeable: true, domain: d.id, node: `${d.id}_n`,
        options: [{ value: "A", text: "a" }, { value: "B", text: "b" }], answer: ["A"],
        verification: { status: "confirmed" },
      });
    }
  }
  const meta = { code: "TST", domains: doms, exam: { question_count: "40-60", minutes: 100, passing_score: 700, score_scale: 1000 } };
  const c = { meta, bank, progress: { items: {} } };
  const plan = core.planMock(c, 45);
  assert.equal(plan.total, 45);
  assert.equal(plan.shortfall, 0);
  const sum = Object.values(plan.quotas).reduce((a, b) => a + b, 0);
  assert.equal(sum, 45);
  // three 25-30% parts and one 15-20% part: the small one must get the fewest.
  assert.ok(plan.quotas.d4 < plan.quotas.d1, `d4=${plan.quotas.d4} d1=${plan.quotas.d1}`);
  assert.ok(plan.quotas.d1 >= 11 && plan.quotas.d1 <= 14, `d1=${plan.quotas.d1} near 45*0.275`);
});

test("planMock caps a part by its pool and reports the shortfall", () => {
  const meta = {
    code: "TST",
    domains: [{ id: "d1", weight_min: 0.5, weight_max: 0.5 }, { id: "d2", weight_min: 0.5, weight_max: 0.5 }],
    exam: {},
  };
  const bank = [];
  for (let i = 0; i < 2; i++) bank.push({ id: `a${i}`, gradeable: true, domain: "d1", options: [{ value: "A" }, { value: "B" }], answer: ["A"], verification: { status: "confirmed" } });
  for (let i = 0; i < 20; i++) bank.push({ id: `b${i}`, gradeable: true, domain: "d2", options: [{ value: "A" }, { value: "B" }], answer: ["A"], verification: { status: "confirmed" } });
  const plan = core.planMock({ meta, bank, progress: { items: {} } }, 10);
  assert.equal(plan.quotas.d1, 2, "a part cannot exceed its verified pool");
  assert.equal(plan.total, 10, "the rest is redistributed rather than lost");
  assert.equal(core.planMock({ meta, bank, progress: { items: {} } }, 30).shortfall, 8);
});

test("planMock ignores unverified items unless asked, so a test never grades a guess", () => {
  const meta = { code: "TST", domains: [{ id: "d1", weight_min: 1, weight_max: 1 }], exam: {} };
  const bank = [
    { id: "a", gradeable: true, domain: "d1", options: [{ value: "A" }, { value: "B" }], answer: ["A"], verification: { status: "confirmed" } },
    { id: "b", gradeable: true, domain: "d1", options: [{ value: "A" }, { value: "B" }], answer: ["A"], verification: { status: "pending" } },
  ];
  const c = { meta, bank, progress: { items: {} } };
  assert.equal(core.planMock(c, 5).quotas.d1, 1);
  assert.equal(core.planMock(c, 5, { includeUnverified: true }).quotas.d1, 2);
});

test("evaluateAnswer grades build-list / drag-drop / dropdown by position", () => {
  const bl = { type: "build-list", options: [{ value: "A", text: "a" }, { value: "B", text: "b" }, { value: "C", text: "c" }], answer: ["B", "A", "C"] };
  assert.equal(core.evaluateAnswer(bl, ["B", "A", "C"]).correct, true);
  assert.equal(core.evaluateAnswer(bl, ["A", "B", "C"]).correct, false, "order matters");

  const dd = { type: "drag-drop", options: [{ value: "A", text: "Import" }, { value: "B", text: "DirectQuery" }], targets: [{ value: "1", text: "snapshot" }, { value: "2", text: "live" }], answer: ["1", "2"] };
  assert.equal(core.evaluateAnswer(dd, ["1", "2"]).correct, true);
  assert.equal(core.evaluateAnswer(dd, ["2", "1"]).correct, false);

  const ddsel = { type: "dropdown", options: [{ value: "A", text: "ODBC" }, { value: "B", text: "OData" }], answer: ["A"] };
  assert.equal(core.evaluateAnswer(ddsel, ["A"]).correct, true);
  assert.equal(core.evaluateAnswer(ddsel, ["B"]).correct, false);
});

test("evaluateAnswer grades hot-area as a set and active-screen by order", () => {
  const ha = { type: "hot-area", areas: ["import", "directquery", "dual"], answer: ["directquery"] };
  assert.equal(core.evaluateAnswer(ha, ["directquery"]).correct, true);
  assert.equal(core.evaluateAnswer(ha, ["import"]).correct, false);
  assert.equal(core.evaluateAnswer(ha, ["directquery", "import"]).correct, false, "extra region is wrong");
  // region ids are case-insensitive and order-insensitive for the set compare
  assert.equal(core.evaluateAnswer(ha, ["DirectQuery"]).correct, true);

  const multiArea = { type: "hot-area", areas: ["a", "b", "c"], answer: ["a", "c"] };
  assert.equal(core.evaluateAnswer(multiArea, ["c", "a"]).correct, true, "hot-area set ignores order");

  const as = { type: "active-screen", actions: ["file", "publish", "publish_service", "save"], answer: ["file", "publish", "publish_service"] };
  assert.equal(core.evaluateAnswer(as, ["file", "publish", "publish_service"]).correct, true);
  assert.equal(core.evaluateAnswer(as, ["publish", "file", "publish_service"]).correct, false, "active-screen order matters");
  assert.equal(core.evaluateAnswer(as, ["file", "publish"]).correct, false, "incomplete sequence is wrong");
});

test("evaluateAnswer: yes_no_table is one judgement per row, positionally", () => {
  const t = {
    type: "yes_no_table",
    rows: ["statement one", "statement two", "statement three"],
    options: [{ value: "yes", text: "Yes" }, { value: "no", text: "No" }],
    answer: ["yes", "no", "yes"],
  };
  assert.equal(core.evaluateAnswer(t, ["yes", "no", "yes"]).correct, true);
  // Case-insensitive like the rest of the engine: the format is a judgement, not a spelling test.
  assert.equal(core.evaluateAnswer(t, ["Yes", "No", "Yes"]).correct, true);
  // The array is aligned to the rows, so a swapped judgement is a wrong answer.
  assert.equal(core.evaluateAnswer(t, ["no", "yes", "yes"]).correct, false, "order is the row order");
  // A short or long table is unfinished, never partially right.
  assert.equal(core.evaluateAnswer(t, ["yes", "no"]).correct, false, "short answer is wrong");
  assert.equal(core.evaluateAnswer(t, ["yes", "no", "yes", "no"]).correct, false, "long answer is wrong");
  // No rows means nothing to grade: never accidentally correct.
  assert.equal(core.evaluateAnswer({ type: "yes_no_table", rows: [], answer: [] }, []).correct, false);
});

test("toCard carries the matrix rows but never the answer key", () => {
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const card = toCard(c, {
    id: "q_yn", domain: "prepare_data", node: "n", type: "yes_no_table",
    stem: "For each statement, select Yes or No.",
    rows: ["first", "second"],
    options: [{ value: "yes", text: "Yes" }, { value: "no", text: "No" }],
    answer: ["yes", "no"], explanation: "because", verification: { status: "confirmed" },
  });
  assert.equal(card.type, "yes_no_table");
  assert.deepEqual(card.rows, ["first", "second"]);
  assert.deepEqual(card.options.map((o) => o.value), ["yes", "no"]);
  assert.equal("answer" in card, false);
  assert.equal("explanation" in card, false);
});

test("toCard exposes diagram fields but never the answer key", () => {
  const { root, dir } = makeCert();
  const c = loadCert(root, "DP600");
  const q = {
    id: "q_diagram", domain: "prepare_data", node: "n", type: "hot-area",
    stem: "Select the region.", svg: "<svg><g data-area=\"x\"><rect class=\"region\"/></g></svg>",
    areas: ["x", "y"], answer: ["x"], explanation: "because", verification: { status: "confirmed" },
  };
  const card = toCard(c, q);
  assert.equal(card.type, "hot-area");
  assert.deepEqual(card.areas, ["x", "y"]);
  assert.match(card.svg, /<svg/);
  assert.equal("answer" in card, false);
  assert.equal("explanation" in card, false);

  const as = toCard(c, { id: "q_as", domain: "prepare_data", node: "n", type: "active-screen", stem: "s", svg: "<svg/>", actions: ["a", "b"], answer: ["a", "b"], verification: { status: "confirmed" } });
  assert.equal(as.type, "active-screen");
  assert.deepEqual(as.actions, ["a", "b"]);
  assert.equal("answer" in as, false);
});

test("examDefaults reads the published exam shape", () => {
  assert.deepEqual(core.examDefaults({ exam: { question_count: "40-60 (unofficial)", minutes: 100, passing_score: 700, score_scale: 1000 } }), { size: 50, minutes: 100, passing: 700, scale: 1000 });
  assert.equal(core.examDefaults({ exam: { question_count: 45, minutes: 90 } }).size, 45);
  assert.equal(core.examDefaults({ exam: { question_count: null } }).size, 45, "falls back to a sane number rather than 1");
});

test("coverage ignores items the learner can never be asked", () => {
  // Merging a dump adds pending questions. They are never served by
  // readyCandidates, so if they counted in the denominator, 100% coverage — and
  // therefore the exam gate — would be unreachable.
  const { root } = makeCert();
  const c = loadCert(root, "DP600");
  const verified = (id) => ({
    id, md5: id, domain: "prepare_data", node: "node_a", stem: `q ${id}`, type: "mcq", gradeable: true,
    options: [{ value: "A", text: "a" }, { value: "B", text: "b" }], answer: ["A"],
    explanation: "e", verification: { status: "confirmed" },
  });
  const pending = (id) => ({ ...verified(id), verification: { status: "pending" } });
  c.bank = [verified("a"), verified("b"), pending("c"), pending("d")];
  c.progress = { items: { a: { attempts: 2, lastCorrect: true }, b: { attempts: 2, lastCorrect: true } } };
  const r = computeReadiness(c);
  assert.equal(r.coverage, 1, `2 of 2 answerable items were seen, got ${r.coverage}`);
  assert.notEqual(r.examUnlocked, false, "the gate must not be blocked by unpractisable items");
});

// A directory the process cannot write is a real production state, not a hypothetical:
// on 2026-12-14 the public console's `.cert-coach/state` was owned by a uid the service
// user could not write, the atomic write's temp file could not be created, and the whole
// save died — the learner's probe sheet never armed. Root ignores the mode bits, so these
// two only run where the condition can actually be built.
const asRoot = typeof process.getuid === "function" && process.getuid() === 0;

test("writeJsonAtomic keeps the write when the directory is unwritable but the file is not", { skip: asRoot }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cert-atomic-"));
  const p = path.join(dir, "progress.json");
  fs.writeFileSync(p, '{\n  "old": true\n}\n');
  fs.chmodSync(dir, 0o555); // no new file can be created here; the file itself stays writable
  try {
    core.writeJsonAtomic(p, { old: false, saved: true });
    assert.deepEqual(JSON.parse(fs.readFileSync(p, "utf8")), { old: false, saved: true });
    assert.equal(
      fs.readdirSync(dir).filter((f) => f.endsWith(".tmp")).length,
      0,
      "a failed temp write must not leave a .tmp behind"
    );
  } finally {
    fs.chmodSync(dir, 0o755);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("writeJsonAtomic still throws when neither the directory nor the file can be written", { skip: asRoot }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cert-atomic-ro-"));
  const p = path.join(dir, "progress.json");
  fs.writeFileSync(p, '{\n  "kept": true\n}\n');
  fs.chmodSync(p, 0o444);
  fs.chmodSync(dir, 0o555);
  try {
    assert.throws(() => core.writeJsonAtomic(p, { kept: false }), /EACCES|EPERM/);
    assert.deepEqual(JSON.parse(fs.readFileSync(p, "utf8")), { kept: true }, "the old content is untouched");
  } finally {
    fs.chmodSync(dir, 0o755);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── prediction before teaching ───────────────────────────────────────────────

/** A workspace where one node has a step with a check and one node has none. */
function makePredictWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-predict-"));
  const dir = path.join(root, "DP600");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "cert_meta.json"), JSON.stringify({
    schema: 2,
    code: "DP-600",
    folder: "DP600",
    title: "Predict Test",
    study_guide_url: "https://learn.microsoft.com/example",
    verified_at: "2026-01-01",
    exam: { minutes: 100, passing_score: 700, score_scale: 1000 },
    domains: [{ id: "d1", name: "Domain 1", weight_min: 1, weight_max: 1, skills: [], source: "https://learn.microsoft.com/example" }],
  }));
  fs.writeFileSync(path.join(dir, "dag.json"), JSON.stringify({
    schema: 2,
    nodes: [
      { id: "with_step", title: "With Step", domain: "d1", role: "task", type: "derived", deps: ["root", "no_step"], anchor: "with_step", steps: [{ id: "s1", claim: "the step claim", check: "q_check" }, { id: "s2", claim: "second claim", check: "q_node" }] },
      { id: "no_step", title: "No Step", domain: "d1", role: "task", type: "derived", deps: ["root"], anchor: "no_step", steps: [] },
      { id: "root", title: "Root", domain: "d1", role: "root", type: "unconditional_truth", deps: [], anchor: "root", steps: [] },
    ],
  }));
  fs.writeFileSync(path.join(dir, "theory.md"), ["# Theory", "", "### with_step", "With Step body.", "", "### no_step", "No Step body.", ""].join("\n"));
  const opts = [{ value: "A", text: "A" }, { value: "B", text: "B" }];
  const q = (id, node, ans) => ({ id, domain: "d1", node, gradeable: true, type: "mcq", stem: "s", options: opts, answer: [ans], explanation: "e", verification: { status: "confirmed", source_url: "https://learn.microsoft.com/example" } });
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify([q("q_node", "with_step", "A"), q("q_check", "with_step", "B"), q("q_free", "no_step", "A")]));
  fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify({ schema: 2, cert: "DP-600", items: {}, sessions: [], readiness: null }));
  return { root };
}

test("predictItem resolves the step's check, and falls back to a node item", () => {
  const { root } = makePredictWorkspace();
  const c = loadCert(root, "DP600");
  const withStep = core.predictItem(c, { node: "with_step", step: 0 });
  assert.equal(withStep.q.id, "q_check", "step 1 uses its own authored check");
  assert.equal(withStep.claim, "the step claim");
  assert.equal(withStep.stepCount, 2);
  const step2 = core.predictItem(c, { node: "with_step", step: 1 });
  assert.equal(step2.q.id, "q_node", "step 2 uses ITS OWN check, not step 1's");
  assert.equal(step2.claim, "second claim");
  const noStep = core.predictItem(c, { node: "no_step", step: 0 });
  assert.equal(noStep.q.id, "q_free", "falls back to a not-yet-seen node item");
  assert.equal(core.predictItem(c, { node: "missing", step: 0 }), null, "unknown node resolves to null");
});

test("a prediction is recorded and leaves the Leitner state and readiness untouched", () => {
  const { root } = makePredictWorkspace();
  const c = loadCert(root, "DP600");
  const check = c.bank.find((x) => x.id === "q_check");
  const res = core.recordPrediction(c, check, { selected: ["A"], confidence: 2, seconds: 4, step: 0 });
  assert.equal(res.correct, false, "picked A, the key is B");
  assert.equal(res.boxed, false);
  assert.deepEqual(res.answer, ["B"]);
  assert.equal(c.progress.predicts.length, 1, "the prediction is recorded");
  assert.equal(c.progress.predicts[0].question, "q_check");
  assert.equal(c.progress.predicts[0].step, 0);
  // Not boxed: no Leitner item was created, so no attempt, box or due date.
  assert.equal(c.progress.items.q_check, undefined, "no Leitner entry is created");
  assert.equal(c.progress.readiness, null, "readiness is not recomputed");
  // It survives a reload, and the box is still untouched.
  const again = loadCert(root, "DP600");
  assert.equal(again.progress.predicts.length, 1, "the prediction survives a restart");
  assert.equal(again.progress.items.q_check, undefined, "still unboxed after a restart");
});
