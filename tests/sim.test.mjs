import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { rng, pCorrect, learnUpdate, forget, trueAccuracy, initialMastery } from "../sim/brain.mjs";
import { resolveSelection, confusability } from "../sim/referee.mjs";
import * as core from "../engine/core/cert-core.mjs";
import { makeWorkspace } from "./fixtures.mjs";

const persona = JSON.parse(fs.readFileSync(path.join(process.cwd(), "sim/personas/b_databricks.json"), "utf8"));

test("the same seed produces the same stream", () => {
  const a = rng(42);
  const b = rng(42);
  const xs = Array.from({ length: 5 }, () => a());
  const ys = Array.from({ length: 5 }, () => b());
  assert.deepEqual(xs, ys);
  assert.notDeepEqual(xs, Array.from({ length: 5 }, () => rng(43)()));
});

test("pCorrect stays a probability and respects slip/guess", () => {
  const c = persona.cognitive;
  assert.equal(pCorrect(0, c), c.guess, "no mastery still guesses");
  assert.equal(pCorrect(1, c), 1 - c.slip, "full mastery can still slip");
  for (const m of [0, 0.3, 0.7, 1]) assert.ok(pCorrect(m, c) >= 0 && pCorrect(m, c) <= 1);
});

test("learning raises mastery, forgetting pulls it back toward the prior", () => {
  const c = persona.cognitive;
  const learned = learnUpdate(0.4, true, c);
  assert.ok(learned > 0.4);
  assert.ok(learnUpdate(0.4, false, c) > 0.4, "feedback teaches even after an error");
  assert.ok(learnUpdate(0.4, true, c) > learnUpdate(0.4, false, c), "a correct answer teaches more");
  const forgotten = forget(0.9, 0.3, c);
  assert.ok(forgotten < 0.9 && forgotten > 0.3, "decays toward the prior, not past it");
});

test("the referee never leaks the key for an error intent", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const q = c.bank.find((x) => x.gradeable && x.options.length > 1);
  const key = q.answer.map((a) => String(a).toUpperCase());
  const next = rng(7);
  for (let i = 0; i < 25; i++) {
    const { selected } = resolveSelection(q, "error", next);
    assert.equal(selected.length, 1);
    assert.ok(!key.includes(selected[0]), "an error intent must submit a wrong option");
  }
  assert.deepEqual(resolveSelection(q, "know", next).selected, key);
});

test("distractors prefer options that echo the stem", () => {
  const stem = "Which Delta Lake feature enables time travel across table versions";
  assert.ok(
    confusability(stem, "Delta Lake time travel across versions") > confusability(stem, "An unrelated dashboard theme setting"),
    "shared vocabulary scores higher, so wrong answers look plausible"
  );
});

test("ground truth is blueprint-weighted and stays in [0,1]", () => {
  const { root } = makeWorkspace();
  const cert = core.loadCert(root, "DP600");
  const weights = core.domainWeights(cert.meta);
  const mastery = initialMastery(persona, cert.dag);
  const t = trueAccuracy(cert, mastery, persona.cognitive, weights);
  assert.ok(t >= 0 && t <= 1);
  const perfect = Object.fromEntries(Object.keys(mastery).map((k) => [k, 1]));
  const poor = Object.fromEntries(Object.keys(mastery).map((k) => [k, 0]));
  assert.ok(trueAccuracy(cert, perfect, persona.cognitive, weights) > t);
  assert.ok(trueAccuracy(cert, poor, persona.cognitive, weights) < t);
});
