import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repo = process.cwd();
const INGEST = path.join(repo, "engine", "scripts", "ingest.mjs");

// 32-char md5-ish ids; distinct on purpose.
const MD5 = {
  mcq: "a".repeat(32),
  dup: "b".repeat(32),
  interactive: "c".repeat(32),
  multi: "d".repeat(32),
  excluded: "e".repeat(32),
};

const DUMP = {
  questions: [
    {
      md5: MD5.mcq,
      domain: "d1",
      question: "alpha beta one",
      options: [
        { value: "A", text: "A. alpha" },
        { value: "B", text: "B. beta" },
        { value: "C", text: "C. gamma" },
      ],
      correct: "B",
      explanation: "Because B.",
    },
    {
      md5: MD5.dup,
      domain: "d1",
      // same normalized stem as MD5.mcq -> duplicate_of
      question: "alpha beta one",
      options: [
        { value: "A", text: "alpha" },
        { value: "B", text: "beta" },
        { value: "C", text: "gamma" },
      ],
      correct: "A",
      explanation: "Because A.",
    },
    {
      md5: MD5.interactive,
      domain: "d1",
      question: "Drag the items into the answer area.",
      options: [],
      correct: "",
      explanation: "",
    },
    {
      md5: MD5.multi,
      domain: "d1",
      question: "multi select alpha beta",
      options: [
        { value: "A", text: "alpha" },
        { value: "B", text: "beta" },
        { value: "C", text: "gamma" },
      ],
      correct: "A,C",
      explanation: "Because A and C.",
    },
    {
      md5: MD5.excluded,
      domain: "d1",
      question: "excluded alpha beta item",
      options: [
        { value: "A", text: "alpha" },
        { value: "B", text: "beta" },
      ],
      correct: "A",
      explanation: "x",
    },
  ],
};

function makeWorkspace({ overrides, questions } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-ingest-"));
  const dir = path.join(root, "INGTEST");
  fs.mkdirSync(path.join(dir, "raw"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "cert_meta.json"),
    JSON.stringify({
      schema: 2,
      code: "IN-TEST",
      folder: "INGTEST",
      domains: [{ id: "d1", name: "D1", weight_min: 1, weight_max: 1, skills: ["s"], source: "https://example.com" }],
    })
  );
  fs.writeFileSync(
    path.join(dir, "dag.json"),
    JSON.stringify({
      nodes: [
        { id: "n1", domain: "d1", title: "Node 1", summary: "s", anchor: "n1", doc_url: "https://example.com/n1", keywords: ["alpha beta"] },
        { id: "n2", domain: "d1", title: "Node 2", summary: "s", anchor: "n2", doc_url: "https://example.com/n2", keywords: ["zeta"] },
      ],
    })
  );
  fs.writeFileSync(path.join(dir, "raw", "dump.json"), JSON.stringify({ questions: questions || DUMP.questions }));
  if (overrides) fs.writeFileSync(path.join(dir, "overrides.json"), JSON.stringify(overrides));
  return { root, dir };
}

function ingest(root) {
  const r = spawnSync(process.execPath, [INGEST, "INGTEST"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, `ingest failed (exit ${r.status}): ${r.stderr || r.stdout}`);
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const bankOf = (dir) => readJson(path.join(dir, "bank.json"));
const itemFrom = (dir, md5) => bankOf(dir).find((q) => q.md5 === md5);

test("ingest: normalizes options, keeps the answer, classifies to a node", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const q = itemFrom(dir, MD5.mcq);
  assert.ok(q, "mcq item present");
  assert.equal(q.type, "mcq");
  assert.equal(q.gradeable, true);
  assert.deepEqual(q.answer, ["B"]);
  // "A. alpha" prefix stripped -> "alpha"
  assert.deepEqual(q.options.map((o) => o.text), ["alpha", "beta", "gamma"]);
  assert.equal(q.node, "n1");
  assert.equal(q.explanation, "Because B.");
});

test("ingest: marks a duplicate stem with duplicate_of", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const q = itemFrom(dir, MD5.dup);
  assert.equal(q.duplicate_of, MD5.mcq);
  assert.ok((q.flags || []).includes("duplicate_stem"));
});

test("ingest: quarantines an item with no key as interactive", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const q = itemFrom(dir, MD5.interactive);
  assert.equal(q.type, "interactive");
  assert.equal(q.gradeable, false);
});

test("ingest: parses a multi-select answer", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const q = itemFrom(dir, MD5.multi);
  assert.equal(q.type, "multi");
  assert.deepEqual(q.answer, ["A", "C"]);
  assert.equal(q.gradeable, true);
});

test("ingest: strips the commenter's vote marker from a community dump's explanation", () => {
  // Real incident (2026-11-30): examprepper has no answer key — its "explanation" is the
  // top comment verbatim, and that comment opens with the commenter's own vote. 85 of
  // DP-700's 127 harvested items read "Selected Answer: C Option C is the best choice…"
  // to the learner. The marker is metadata, not reasoning; the argument must survive.
  const questions = [
    {
      md5: "f".repeat(32),
      domain: "d1",
      question: "community vote one alpha beta",
      options: [
        { value: "A", text: "alpha" },
        { value: "B", text: "beta" },
        { value: "C", text: "gamma" },
      ],
      correct: "C",
      explanation: "Selected Answer: C Option C is the best choice among the given options.",
    },
    {
      md5: "0".repeat(32),
      domain: "d1",
      question: "community vote two alpha beta",
      options: [
        { value: "A", text: "alpha" },
        { value: "B", text: "beta" },
        { value: "C", text: "gamma" },
      ],
      correct: "A,C",
      explanation: "Selected Answer: AC Because both alpha and gamma are needed.",
    },
    {
      md5: "1".repeat(32),
      domain: "d1",
      question: "community vote three alpha beta",
      options: [
        { value: "A", text: "alpha" },
        { value: "B", text: "beta" },
        { value: "C", text: "gamma" },
      ],
      correct: "B",
      // A single letter followed by a word that also starts with A–H must be read as
      // "the letter B, then the word Best" — not as the multi-select set "BB".
      explanation: "Selected Answer: B Best practice says otherwise.",
    },
  ];
  const { root, dir } = makeWorkspace({ questions });
  ingest(root);
  assert.equal(itemFrom(dir, "f".repeat(32)).explanation, "Option C is the best choice among the given options.");
  assert.equal(itemFrom(dir, "0".repeat(32)).explanation, "Because both alpha and gamma are needed.");
  assert.equal(itemFrom(dir, "1".repeat(32)).explanation, "Best practice says otherwise.");
});

test("ingest: preserves the verification ledger on re-ingest", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const bank = bankOf(dir);
  const q = bank.find((x) => x.md5 === MD5.mcq);
  q.verification = { status: "confirmed", source_url: "https://example.com/doc", note: "checked", confidence: "high" };
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank, null, 2) + "\n");
  ingest(root);
  const after = itemFrom(dir, MD5.mcq);
  assert.equal(after.verification.status, "confirmed");
  assert.equal(after.verification.source_url, "https://example.com/doc");
});

test("ingest: a dump's explanation must not overwrite a curated one on a verified item", () => {
  // Real incident (2026-11-19): merging the SAP-C02 dump replaced 455 of SAP-C03's 563 curated,
  // doc-checked explanations with raw freecram prose ("Correct Answer: B … Vote an answer …"),
  // because the prior explanation was kept only when the incoming item had none. A count was
  // reported; the text was gone.
  const { root, dir } = makeWorkspace();
  ingest(root);
  const bank = bankOf(dir);
  const q = bank.find((x) => x.md5 === MD5.mcq);
  // The dump fixture does carry an explanation ("Because B."), which is what makes this a regression.
  assert.ok(q.explanation, "fixture dump supplied an explanation");
  const CURATED = "Answer: (B) beta. The tell: alpha is the distractor. Why the others are wrong: (A) alpha, (C) gamma.";
  q.explanation = CURATED;
  q.verification = { status: "confirmed", source_url: "https://example.com/doc", note: "checked" };
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank, null, 2) + "\n");

  ingest(root);

  const after = itemFrom(dir, MD5.mcq);
  assert.equal(after.explanation, CURATED, "the curated explanation survives the rebuild");
  assert.ok((after.flags || []).includes("explanation_protected"), "the item is flagged");
  const rep = readJson(path.join(dir, "ingest_report.json"));
  assert.ok(
    rep.explanation_protected.some((e) => e.id === after.id),
    "the protection is reported, not silent"
  );

  // And an UNVERIFIED item may still take the dump's explanation — the guard is about settled text.
  const other = bank.find((x) => x.md5 === MD5.multi);
  other.explanation = "curated but unverified";
  other.verification = { status: "pending" };
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank, null, 2) + "\n");
  ingest(root);
  assert.equal(itemFrom(dir, MD5.multi).explanation, "curated but unverified", "prior text still wins when present");
});

test("ingest: applies overrides (node / exclude / distinct)", () => {
  const { root, dir } = makeWorkspace({
    overrides: {
      [MD5.mcq]: "n2", // stop heuristic n1, force n2
      [MD5.excluded]: { exclude: true },
      [MD5.dup]: { distinct: true },
    },
  });
  ingest(root);
  const forced = itemFrom(dir, MD5.mcq);
  assert.equal(forced.node, "n2");
  assert.equal(forced.classification_overridden, true);
  assert.equal(itemFrom(dir, MD5.excluded), undefined, "excluded item dropped");
  assert.equal(itemFrom(dir, MD5.dup).duplicate_of, null, "distinct item not marked duplicate");
});

test("ingest: seeds progress without resetting existing attempts", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const progressPath = path.join(dir, "progress.json");
  const progress = readJson(progressPath);
  progress.items[`q_${MD5.mcq}`].attempts = 3;
  fs.writeFileSync(progressPath, JSON.stringify(progress, null, 2) + "\n");
  ingest(root);
  const after = readJson(progressPath);
  assert.equal(after.items[`q_${MD5.mcq}`].attempts, 3);
});

test("ingest: refuses to delete verified items whose source vanished", () => {
  // Real incident: SAP-C03's 103 authored items lived only in bank.json, and a
  // rebuild from raw/ removed 102 confirmed items. Losing documented truth must
  // never be the default.
  const { root, dir } = makeWorkspace();
  ingest(root);
  const bankPath = path.join(dir, "bank.json");
  const before = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  for (const q of before) q.verification = { status: "confirmed", source_url: "https://example.com" };
  fs.writeFileSync(bankPath, JSON.stringify(before));

  // The dump now contains only ONE of the items, so the rest cannot be rebuilt.
  const keep = DUMP.questions.filter((q) => q.md5 === MD5.multi);
  fs.writeFileSync(path.join(dir, "raw", "dump.json"), JSON.stringify({ questions: keep }));

  const r = spawnSync(process.execPath, [INGEST, "INGTEST"], { cwd: root, encoding: "utf8" });
  assert.notEqual(r.status, 0, "ingest must fail instead of deleting verified work");
  assert.match(r.stderr, /REFUSING TO WRITE/);
  const after = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  assert.equal(after.length, before.length, "bank.json must be untouched");
  assert.equal(after.find((q) => q.md5 === MD5.mcq)?.verification?.status, "confirmed");
});

test("ingest: --force performs the removal when it is intended", () => {
  const { root, dir } = makeWorkspace();
  ingest(root);
  const bankPath = path.join(dir, "bank.json");
  const before = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  for (const q of before) q.verification = { status: "confirmed" };
  fs.writeFileSync(bankPath, JSON.stringify(before));

  const keep = DUMP.questions.filter((q) => q.md5 === MD5.multi);
  fs.writeFileSync(path.join(dir, "raw", "dump.json"), JSON.stringify({ questions: keep }));

  const r = spawnSync(process.execPath, [INGEST, "INGTEST", "--force"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, `--force should proceed: ${r.stderr}`);
  const after = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  assert.ok(after.length < before.length, "--force actually removed the vanished items");
  assert.ok(after.every((q) => q.md5 === MD5.multi), "only the sourced item remains");
});
