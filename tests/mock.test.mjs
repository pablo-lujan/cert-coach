import { test } from "node:test";
import assert from "node:assert/strict";
import * as core from "../engine/core/cert-core.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

function mockLoop(root) {
  return new StudyLoop({ root, cert: "DP600", mode: "mock", mockSize: 3, answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
}

test("mock never mutates progress and withholds feedback until the end", async () => {
  const { root, bank } = makeWorkspace();
  const loop = mockLoop(root);
  let s = await loop.start();
  for (let i = 0; i < 3; i++) {
    const q = bank.find((x) => x.id === s.q.id);
    s = await loop.submit({ runId: s.runId, rev: s.rev, qid: s.q.id, selected: q.answer, confidence: 3, seconds: 1 });
    if (i < 2) {
      assert.equal(s.phase, "question");
      assert.equal(s.feedback, null);
    }
  }
  assert.equal(s.phase, "mock_summary");
  assert.equal(s.mock.requested, 3);
  assert.equal(s.mock.completed, 3);
  assert.equal(s.mock.total, 3);
  assert.equal(s.mock.correct, 3);
  // The report is what makes a test actionable: where the loss was, whether it clears
  // the real pass mark, and what the missed questions wanted.
  assert.ok(Array.isArray(s.mock.byDomain) && s.mock.byDomain.length >= 1);
  const domainTotal = s.mock.byDomain.reduce((n, d) => n + d.total, 0);
  assert.equal(domainTotal, 3, "every answered question is attributed to a domain");
  assert.equal(s.mock.byDomain.reduce((n, d) => n + d.correct, 0), 3);
  assert.ok(s.mock.pass, "DP600 publishes a pass mark, so the report carries it");
  assert.equal(s.mock.pass.passing, 700);
  assert.equal(s.mock.pass.passed, true);
  assert.deepEqual(s.mock.missed, [], "a clean run has nothing to review");
  const p = core.loadCert(root, "DP600").progress;
  assert.equal(p.sessions.length, 0);
  assert.equal(Object.values(p.items).reduce((n, x) => n + x.attempts, 0), 0);
  loop.stop();
});

test("mock time limit ends the run without progress", async () => {
  const { root } = makeWorkspace();
  const loop = new StudyLoop({ root, cert: "DP600", mode: "mock", mockSize: 65, mockMinutes: 0.0001, answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  await loop.start();
  await new Promise((r) => setTimeout(r, 120));
  const s = loop.getState();
  assert.equal(s.phase, "mock_summary");
  assert.equal(s.mock.timedOut, true);
  assert.equal(core.loadCert(root, "DP600").progress.sessions.length, 0);
  loop.stop();
});

test("HTTP mock start/answer ends in summary without progress", async () => {
  const { root, bank } = makeWorkspace();
  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  await loop.start();
  loop.stop("switch to mock");
  const api = createStudyServer({ root, loop, token: "mock-token" });
  const { url } = await api.listen(0);
  try {
    const page = await fetch(url + "?token=mock-token");
    const cookie = (page.headers.get("set-cookie") || "").split(";")[0];
    const started = await fetch(url + "api/start", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ mode: "mock", mock_size: 3 }),
    });
    assert.equal(started.status, 202);
    let state = (await started.json()).state;
    for (let i = 0; i < 3; i++) {
      const q = bank.find((x) => x.id === state.q.id);
      const res = await fetch(url + "api/answer", {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ runId: state.runId, rev: state.rev, qid: state.q.id, selected: q.answer, confidence: 3, seconds: 1 }),
      });
      assert.equal(res.status, 202);
      state = (await res.json()).state;
    }
    assert.equal(state.phase, "mock_summary");
    assert.equal(state.mock.requested, 3);
  assert.equal(state.mock.completed, 3);
    assert.equal(core.loadCert(root, "DP600").progress.sessions.length, 0);
  } finally {
    await api.close();
    loop.stop();
  }
});

test("a missed answer appears in the review with the correct answer and explanation", async () => {
  const { root, bank } = makeWorkspace();
  const loop = mockLoop(root);
  const s = await loop.start();
  const q = bank.find((x) => x.id === s.q.id);
  const wrong = ["A", "B", "C", "D"].find((v) => !q.answer.includes(v));
  const after = await loop.submit({ runId: s.runId, rev: s.rev, qid: s.q.id, selected: [wrong], confidence: 1, seconds: 2 });
  assert.equal(after.phase, "question", "feedback is still withheld mid-run");
  loop.stop();

  // A fresh workspace: the first loop's state file still holds its unfinished run,
  // and resuming that is a different behaviour than starting a 1-question test.
  const fresh = makeWorkspace();
  const other = new StudyLoop({ root: fresh.root, cert: "DP600", mode: "mock", mockSize: 1, answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  const s2 = await other.start();
  const q2 = fresh.bank.find((x) => x.id === s2.q.id);
  const bad2 = ["A", "B", "C", "D"].find((v) => !q2.answer.includes(v));
  const done = await other.submit({ runId: s2.runId, rev: s2.rev, qid: s2.q.id, selected: [bad2], confidence: 1, seconds: 2 });
  assert.equal(done.phase, "mock_summary");
  assert.equal(done.mock.missed.length, 1);
  const miss = done.mock.missed[0];
  assert.equal(miss.qid, q2.id);
  assert.ok(miss.stem, "the review keeps the question text");
  assert.deepEqual(miss.answer, q2.answer);
  assert.equal(done.mock.pass.passed, false);
  other.stop();
});

test("a test covers every blueprint part and reports the plan it used", async () => {
  const { root, bank } = makeWorkspace();
  const loop = mockLoop(root);   // mockSize 3
  let s = await loop.start();
  const parts = new Set();
  for (let i = 0; i < 3; i++) {
    const q = bank.find((x) => x.id === s.q.id);
    parts.add(q.domain);
    s = await loop.submit({ runId: s.runId, rev: s.rev, qid: s.q.id, selected: q.answer, confidence: 3, seconds: 1 });
  }
  assert.equal(s.phase, "mock_summary");
  assert.ok(s.mock.parts, "the report says which parts were allocated");
  assert.equal(s.mock.parts.planned, 3);
  assert.equal(Object.values(s.mock.parts.quotas).reduce((a, b) => a + b, 0), 3);
  assert.ok(parts.size >= 2, "both domains were drawn, not one");
  assert.deepEqual([...parts].sort(), s.mock.byDomain.map((d) => d.domain).sort());
  loop.stop();
});
