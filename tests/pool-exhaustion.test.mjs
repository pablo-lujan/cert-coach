import { test } from "node:test";
import assert from "node:assert/strict";
import * as core from "../engine/core/cert-core.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { makeWorkspace } from "./fixtures.mjs";

/** Build a cert context in memory with every gradeable item already attempted. */
function withBankExhausted() {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  // The fixture starts with an empty progress ledger, so mark every bank item —
  // iterating progress.items would mark nothing.
  for (const q of c.bank) {
    c.progress.items[q.id] = { box: 2, attempts: 1, correct: 1, wrong: 0, streak: 0, due: null, last_seen: new Date().toISOString(), confidence: 2, node: q.node, domain: q.domain, lastCorrect: true };
  }
  return { root, c };
}

test("probe reports no-unseen instead of silently repeating", () => {
  const { c } = withBankExhausted();
  const picked = core.selectQuestion(c, { mode: "probe" });
  assert.ok(picked, "it still returns an item so the loop cannot dead-end");
  assert.equal(picked.fallback, "no-unseen", "the repeat is labelled, not hidden");
  assert.ok(picked.it.attempts > 0, "the returned item really has been seen before");
});

test("a fresh probe has no fallback", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const picked = core.selectQuestion(c, { mode: "probe" });
  assert.ok(picked);
  assert.equal(picked.fallback, "", "unseen items exist, so this is a real probe");
  assert.equal(picked.it.attempts, 0);
});

test("drill reports no-gaps when nothing is a gap or due", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  for (const q of c.bank) {
    c.progress.items[q.id] = { box: 3, attempts: 3, correct: 3, wrong: 0, streak: 3, due: null, last_seen: new Date().toISOString(), confidence: 3, node: q.node, domain: q.domain, lastCorrect: true };
  }
  const picked = core.selectQuestion(c, { mode: "drill" });
  assert.ok(picked);
  assert.equal(picked.fallback, "no-gaps", "serving a mastered item is a fallback, not a drill hit");
});

// The contract changed on 2026-11-09: practice used to be a pure weighted draw
// over the whole bank, which served an item answered minutes earlier and a review
// due in three days. The learner reported exactly that ("questions are being
// repeated"). Practice now prefers never-seen (coverage), then due (retention),
// and only then anything — and it says so instead of repeating silently.
test("practice prefers unseen items over seen ones", () => {
  const { root } = makeWorkspace();
  const c = core.loadCert(root, "DP600");
  const [first, ...rest] = c.bank.filter((q) => q.gradeable);
  c.progress.items[first.id] = { box: 2, attempts: 1, correct: 1, wrong: 0, streak: 0, due: new Date(Date.now() + 3 * 864e5).toISOString(), last_seen: new Date().toISOString(), confidence: 2, node: first.node, domain: first.domain, lastCorrect: true };
  for (let i = 0; i < 20; i++) {
    const picked = core.selectQuestion(c, { mode: "practice" });
    assert.ok(picked);
    assert.notEqual(picked.q.id, first.id, "a seen item that is not due must not be drawn while unseen items remain");
    assert.equal(picked.fallback, "");
  }
  assert.ok(rest.length > 0);
});

test("practice falls back honestly once everything is seen and nothing is due", () => {
  const { c } = withBankExhausted(); // every item box 2, attempts 1, due null
  const picked = core.selectQuestion(c, { mode: "practice" });
  assert.ok(picked, "practice must still serve something");
  assert.equal(picked.fallback, "all-seen", "repeating is reported, not silent");
});

test("a probe that runs out of unseen items completes instead of counting repeats", async () => {
  const { root } = makeWorkspace();
  // Shrink the bank to 3 graded items so the pool empties inside one probe.
  const c = core.loadCert(root, "DP600");
  const keep = c.bank.filter((q) => q.gradeable).slice(0, 3).map((q) => q.id);
  c.bank = c.bank.filter((q) => !q.gradeable || keep.includes(q.id));
  core.writeJson(c.dir + "/bank.json", c.bank);

  const loop = new StudyLoop({ root, cert: "DP600", mode: "probe", probeSize: 10, answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  await loop.start();
  try {
    let state = loop.getState();
    let guard = 0;
    while (state.phase === "question" && guard++ < 12) {
      const q = state.q;
      // The card deliberately omits the key; read it from the bank for the test.
      const key = c.bank.find((x) => x.id === q.id)?.answer;
      assert.ok(key, `no answer key for ${q.id}`);
      const submitted = await loop.submit({ runId: state.runId, rev: state.rev, qid: q.id, selected: key, confidence: 2, seconds: 1 });
      state = submitted.state || loop.getState();
      if (["feedback", "teach"].includes(state.phase)) {
        const next = await loop.next({ runId: state.runId, rev: state.rev });
        state = next.state || loop.getState();
      }
    }
    assert.ok(guard < 12, "the probe must stop on its own, not loop forever");
    assert.equal(loop.probeDone, true, "probe is marked done");
    assert.ok(["idle", "mock_summary"].includes(state.phase), `expected idle, got ${state.phase}`);
    assert.match(String(state.meta?.note || ""), /bank exhausted|unseen questions have been seen/i);
    assert.equal(state.meta?.probe?.exhausted, true, "the exhaustion is reported to the UI");
    assert.ok(loop.asked <= 3, `asked ${loop.asked} questions from a 3-item pool`);
  } finally {
    await loop.stop();
  }
});

test("a mock draws without replacement and finishes early on a thin bank", async () => {
  const { root } = makeWorkspace(); // 6 gradeable questions
  const c = core.loadCert(root, "DP600");
  const loop = new StudyLoop({ root, cert: "DP600", mode: "mock", mockSize: 10, mockMinutes: 0, answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  await loop.start();
  try {
    const asked = [];
    let state = loop.getState();
    let guard = 0;
    while (state.phase === "question" && guard++ < 20) {
      asked.push(state.q.id);
      const key = c.bank.find((x) => x.id === state.q.id)?.answer;
      assert.ok(key, `no answer key for ${state.q.id}`);
      const submitted = await loop.submit({ runId: state.runId, rev: state.rev, qid: state.q.id, selected: key, confidence: 2, seconds: 1 });
      state = submitted.state || loop.getState();
      if (["feedback", "teach"].includes(state.phase)) {
        const next = await loop.next({ runId: state.runId, rev: state.rev });
        state = next.state || loop.getState();
      }
    }
    assert.equal(asked.length, 6, "asks each question once, not 10 with repeats");
    assert.equal(new Set(asked).size, asked.length, "no question is asked twice in one mock");
    assert.equal(state.phase, "mock_summary");
    assert.equal(state.mock.requested, 10, "the request is remembered");
    assert.equal(state.mock.completed, 6, "the shortfall is reported, not hidden behind repeats");
  } finally {
    await loop.stop();
  }
});
