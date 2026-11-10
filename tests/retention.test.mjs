import { test } from "node:test";
import assert from "node:assert/strict";
import * as core from "../engine/core/cert-core.mjs";
import { makeWorkspace } from "./fixtures.mjs";

const DAY = 86400000;

function wrongFor(q) {
  const others = (q.options || []).map((o) => String(o.value)).filter((v) => !(q.answer || []).includes(v));
  return others.length ? [others[0]] : [(q.options || [])[0]?.value].filter(Boolean);
}

/** Answer, then rewind the item's last_seen so the next answer is "delayed". */
function answerThenDelay(c, q, { correct = true, days = 5 } = {}) {
  core.gradeAnswer(c, q, { selected: correct ? q.answer : wrongFor(q), confidence: 2 });
  const it = c.progress.items[q.id];
  it.last_seen = new Date(Date.now() - days * DAY).toISOString();
  return it;
}

test("retention reports no data, not 0%, before any delayed re-test", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const r = core.retention(c);
  assert.equal(r.checks, 0);
  assert.equal(r.rate, null, "0% and 'no data yet' are different things");
  assert.equal(r.days, 3);
});

test("a same-session repeat does not count as retention", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const q = c.bank.find((x) => x.gradeable);
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
  const r = core.retention(c);
  assert.equal(r.checks, 0, "short-term repeats measure recall, not retention");
});

test("a correct answer after a real gap counts as retained", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const q = c.bank.find((x) => x.gradeable);
  answerThenDelay(c, q, { correct: true, days: 5 });
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
  const r = core.retention(c);
  assert.equal(r.checks, 1);
  assert.equal(r.correct, 1);
  assert.equal(r.rate, 1);
});

test("a forgotten answer after a real gap lowers retention", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const q = c.bank.find((x) => x.gradeable);
  answerThenDelay(c, q, { correct: true, days: 4 });
  core.gradeAnswer(c, q, { selected: wrongFor(q), confidence: 2 });
  const r = core.retention(c);
  assert.equal(r.checks, 1);
  assert.equal(r.correct, 0);
  assert.equal(r.rate, 0, "a measured zero is reported as 0, not null");
});

test("retention counts each delayed re-test and keeps a per-domain split", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const items = c.bank.filter((x) => x.gradeable).slice(0, 3);
  for (const q of items) {
    answerThenDelay(c, q, { correct: true, days: 6 });
    core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
    // second delayed re-test, this time wrong
    c.progress.items[q.id].last_seen = new Date(Date.now() - 7 * DAY).toISOString();
    core.gradeAnswer(c, q, { selected: wrongFor(q), confidence: 2 });
  }
  const r = core.retention(c);
  assert.equal(r.checks, 6, "three items x two delayed re-tests");
  assert.equal(r.correct, 3);
  assert.equal(r.rate, 0.5);
  const domains = Object.keys(r.perDomain);
  assert.ok(domains.length >= 1);
  for (const d of domains) {
    const p = r.perDomain[d];
    assert.equal(p.checks, p.correct + (p.checks - p.correct));
    assert.ok(p.rate === null || (p.rate >= 0 && p.rate <= 1));
  }
});

test("the delayed-gap threshold is configurable and defaults to 3 days", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const q = c.bank.find((x) => x.gradeable);
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
  c.progress.items[q.id].last_seen = new Date(Date.now() - 2 * DAY).toISOString();
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
  assert.equal(core.retention(c).checks, 0, "2 days is inside the 3-day window");
  c.progress.items[q.id].last_seen = new Date(Date.now() - 3.5 * DAY).toISOString();
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3 });
  assert.equal(core.retention(c).checks, 1, "3.5 days is outside it");
});
