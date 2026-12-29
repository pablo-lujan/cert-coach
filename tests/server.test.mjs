import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as core from "../engine/core/cert-core.mjs";
import * as st from "../web/server/page-state.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { acquireLock, readLock } from "../web/server/lock.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace, stateDir } from "./fixtures.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loopFor(root, extra = {}) {
  return new StudyLoop({
    root,
    cert: "DP600",
    mode: "practice",
    answerTimeoutMs: 60_000,
    nextTimeoutMs: 60_000,
    teachGate: false,
    ...extra,
  });
}

function qOf(bank, id) {
  return bank.find((q) => q.id === id);
}

async function answer(loop, state, q, selected = q.answer) {
  return loop.submit({
    runId: state.runId,
    rev: state.rev,
    qid: state.q.id,
    selected,
    confidence: 3,
    seconds: 2,
  });
}

test("loop: start -> question -> submit -> feedback -> next", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root);
  const qState = await loop.start();
  assert.equal(qState.phase, "question");
  assert.equal(qState.runId, loop.runId);
  assert.ok(qState.q.id);
  assert.equal("answer" in qState.q, false);

  const q = qOf(bank, qState.q.id);
  const fb = await answer(loop, qState, q);
  assert.equal(fb.phase, "feedback");
  assert.equal(fb.feedback.correct, true);
  assert.equal(fb.feedback.answer.join(","), q.answer.join(","));
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);

  const next = await loop.next({ runId: fb.runId, rev: fb.rev });
  assert.equal(next.phase, "question");
  assert.notEqual(next.q.id, q.id, "the just-asked item should be excluded");
  loop.stop();
});

test("loop: predict -> resolve -> teach, and the predicted item is left unboxed", async () => {
  const { root } = makeWorkspace();
  const loop = loopFor(root);
  const pred = await loop.predictStart({ node: "n1", step: 0 });
  assert.equal(pred.phase, "predict");
  assert.ok(pred.q.id, "a node without steps predicts on one of its own items");
  assert.equal("answer" in pred.q, false, "the predict card never carries the key");

  const teach = await loop.predictSubmit({ selected: ["A"], confidence: 2, seconds: 3 });
  assert.equal(teach.phase, "teach", "the teaching step follows the prediction");
  assert.equal(teach.teach.prediction.boxed, false);
  assert.equal(typeof teach.teach.prediction.correct, "boolean");

  const c = core.loadCert(root, "DP600");
  assert.equal(c.progress.predicts.length, 1, "the prediction is recorded in progress");
  assert.equal(c.progress.items[pred.q.id], undefined, "the predicted item is NOT boxed");
  loop.stop();
});

test("submit is serialized: two concurrent answers commit exactly once", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root);
  const s = await loop.start();
  const q = qOf(bank, s.q.id);
  const params = { runId: s.runId, rev: s.rev, qid: s.q.id, selected: q.answer, confidence: 3, seconds: 1 };
  const results = await Promise.allSettled([loop.submit(params), loop.submit(params)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.filter((r) => r.status === "rejected").length, 1);
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  loop.stop();
});

test("stale run/rev/qid and invalid options do not mutate progress", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root);
  const s = await loop.start();
  const q = qOf(bank, s.q.id);

  await assert.rejects(
    loop.submit({ runId: "old-run", rev: s.rev, qid: s.q.id, selected: q.answer }),
    /older server run/
  );
  await assert.rejects(
    loop.submit({ runId: s.runId, rev: s.rev + 1, qid: s.q.id, selected: q.answer }),
    /already moved/
  );
  await assert.rejects(
    loop.submit({ runId: s.runId, rev: s.rev, qid: "q_other", selected: q.answer }),
    /another question/
  );
  await assert.rejects(
    loop.submit({ runId: s.runId, rev: s.rev, qid: s.q.id, selected: ["Z"] }),
    /Unknown option/
  );
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id], undefined);

  const fb = await answer(loop, s, q);
  assert.equal(fb.feedback.correct, true);
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  loop.stop();
});

test("restart mid-question resumes the same question", async () => {
  const { root, bank } = makeWorkspace();
  const first = loopFor(root);
  const s1 = await first.start();
  first.running = false;
  first._clearTimers();

  const second = loopFor(root);
  const s2 = await second.start();
  assert.equal(s2.phase, "question");
  assert.equal(s2.q.id, s1.q.id);
  const q = qOf(bank, s2.q.id);
  const fb = await answer(second, s2, q);
  assert.equal(fb.phase, "feedback");
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  second.stop();
});

test("restart from submitted grades idempotently", async () => {
  const { root, bank } = makeWorkspace();
  const first = loopFor(root);
  const s = await first.start();
  const q = qOf(bank, s.q.id);
  st.writeState(root, "DP600", {
    phase: "submitted",
    submitted: { answerId: "crash-submit", selected: q.answer, confidence: 3, seconds: 2, at: new Date().toISOString() },
  });
  first.running = false;
  first._clearTimers();

  const second = loopFor(root);
  const fb = await second.start();
  assert.equal(fb.phase, "feedback");
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  second.stop();
});

test("restart after grade-before-feedback does not double count", async () => {
  const { root, bank } = makeWorkspace();
  const first = loopFor(root);
  const s = await first.start();
  const q = qOf(bank, s.q.id);
  first.running = false;
  first._clearTimers();

  const c = core.loadCert(root, "DP600");
  core.gradeAnswer(c, q, { selected: q.answer, confidence: 3, seconds: 2, mode: "practice", answerId: "crash-grade" });
  st.writeState(root, "DP600", {
    phase: "submitted",
    submitted: { answerId: "crash-grade", selected: q.answer, confidence: 3, seconds: 2, at: new Date().toISOString() },
  });

  const second = loopFor(root);
  const fb = await second.start();
  assert.equal(fb.phase, "feedback");
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  assert.equal(core.loadCert(root, "DP600").progress.sessions.length, 1);
  second.stop();
});

test("restart from feedback waits for next without regrading", async () => {
  const { root, bank } = makeWorkspace();
  const first = loopFor(root);
  const s = await first.start();
  const q = qOf(bank, s.q.id);
  const fb = await answer(first, s, q);
  assert.equal(fb.phase, "feedback");
  first.running = false;
  first._clearTimers();

  const second = loopFor(root);
  const resumed = await second.start();
  assert.equal(resumed.phase, "feedback");
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  const next = await second.next({ runId: resumed.runId, rev: resumed.rev });
  assert.equal(next.phase, "question");
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);
  second.stop();
});

test("no answer/next files are created", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root);
  const s = await loop.start();
  const q = qOf(bank, s.q.id);
  const fb = await answer(loop, s, q);
  await loop.next({ runId: fb.runId, rev: fb.rev });
  const files = fs.readdirSync(stateDir(root));
  assert.ok(files.some((f) => f === "DP600.json"));
  assert.ok(files.some((f) => f === "DP600.status.jsonl"));
  assert.equal(files.some((f) => f.includes(".answer.") || f.includes(".next.")), false);
  loop.stop();
});

test("teach gate pauses and drills the missed node", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root, { teachGate: true, teachThreshold: 0.5, teachMisses: 1 });
  const s = await loop.start();
  const q = qOf(bank, s.q.id);
  const wrong = q.options.map((o) => o.value).find((v) => !q.answer.includes(v));
  const fb = await answer(loop, s, q, [wrong]);
  assert.equal(fb.phase, "teach");
  assert.equal(fb.teach.node, q.node);
  assert.equal(core.loadCert(root, "DP600").progress.items[q.id].attempts, 1);

  const next = await loop.next({ runId: fb.runId, rev: fb.rev });
  assert.equal(next.phase, "question");
  assert.equal(next.q.node, q.node);
  loop.stop();
});

test("probe stops after its configured 20-question diagnostic", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root, { mode: "probe", probeSize: 3 });
  let s = await loop.start();
  for (let i = 0; i < 3; i++) {
    const q = qOf(bank, s.q.id);
    const fb = await answer(loop, s, q);
    assert.equal(fb.phase, "feedback");
    assert.equal(fb.meta.probe.total, 3);
    s = fb;
    if (i < 2) {
      s = await loop.next({ runId: s.runId, rev: s.rev });
      assert.equal(s.phase, "question");
    }
  }
  const done = await loop.next({ runId: s.runId, rev: s.rev });
  assert.equal(done.phase, "idle");
  assert.match(done.meta.note, /probe complete/i);
  assert.equal(core.loadCert(root, "DP600").progress.sessions.length, 3);
  loop.stop();
});

test("answer timeout parks the loop in idle and can restart", async () => {
  const { root } = makeWorkspace();
  const loop = loopFor(root, { answerTimeoutMs: 40 });
  const s = await loop.start();
  assert.equal(s.phase, "question");
  await sleep(100);
  assert.equal(loop.getState().phase, "idle");
  assert.equal(loop.running, false);
  const restarted = await loop.start();
  assert.equal(restarted.phase, "question");
  loop.stop();
});

test("surface lock rejects a live owner and recovers a stale one", () => {
  const { root } = makeWorkspace();
  const a = acquireLock(root, { cert: "DP600", runId: "run-a" });
  assert.throws(() => acquireLock(root, { cert: "DP600", runId: "run-b" }), /already running/);
  a.release();
  assert.equal(readLock(root), null);

  const stale = acquireLock(root, { cert: "DP600", runId: "stale" });
  stale.release();
  fs.writeFileSync(path.join(root, ".cert-coach", "web.lock"), JSON.stringify({ pid: 999999, runId: "dead" }));
  const recovered = acquireLock(root, { cert: "DP600", runId: "run-c" });
  assert.equal(readLock(root).runId, "run-c");
  recovered.release();
});

test("HTTP: answer 5 questions, next, assets, stale runId, stop/start", async () => {
  const { root, bank } = makeWorkspace();
  const loop = loopFor(root, { teachGate: false });
  await loop.start();
  const api = createStudyServer({ root, loop });
  const addr = await api.listen(0);
  const base = addr.url;

  try {
    let state = await (await fetch(base + "api/state")).json();
    assert.equal(state.phase, "question");

    for (let i = 0; i < 5; i++) {
      assert.equal(state.phase, "question");
      const q = qOf(bank, state.q.id);
      const res = await fetch(base + "api/answer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          runId: state.runId,
          rev: state.rev,
          qid: state.q.id,
          selected: q.answer,
          confidence: 3,
          seconds: 1,
        }),
      });
      assert.equal(res.status, 202);
      state = (await res.json()).state;
      assert.equal(state.phase, "feedback");

      const nextRes = await fetch(base + "api/next", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ runId: state.runId, rev: state.rev }),
      });
      assert.equal(nextRes.status, 202);
      state = (await nextRes.json()).state;
    }

    const progress = core.loadCert(root, "DP600").progress;
    assert.equal(progress.sessions.length, 5);
    const items = Object.values(progress.items);
    assert.equal(items.reduce((n, x) => n + x.attempts, 0), 5);

    const files = fs.readdirSync(stateDir(root));
    assert.equal(files.some((f) => f.includes(".answer.") || f.includes(".next.")), false);

    const asset = await fetch(base + "assets/DP600/q1/01.png");
    assert.equal(asset.status, 200);
    assert.equal(asset.headers.get("content-type"), "image/png");
    const sheet = await fetch(base + "assets/DP600/q1/sheet.jpg");
    assert.equal(sheet.status, 200);

    const badRun = await fetch(base + "api/answer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ runId: "wrong", rev: state.rev, qid: state.q.id, selected: ["A"] }),
    });
    assert.equal(badRun.status, 409);

    const stop = await fetch(base + "api/stop", { method: "POST" });
    assert.equal(stop.status, 200);
    assert.equal((await stop.json()).state.phase, "idle");

    const start = await fetch(base + "api/start", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    assert.equal(start.status, 202);
    assert.equal((await start.json()).state.phase, "question");
  } finally {
    await api.close();
    loop.stop();
  }
});

test("HTTP: create a new cert workspace scaffolds raw only — no per-cert extractor copy", async () => {
  const { root } = makeWorkspace();
  const loop = loopFor(root);
  await loop.start();
  const api = createStudyServer({ root, loop });
  const addr = await api.listen(0);
  const base = addr.url;
  try {
    const res = await fetch(base + "api/certs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cert: "AZ-104" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.code, "AZ104");
    assert.ok(fs.existsSync(path.join(root, "AZ104", "raw")));
    // There is ONE freecram extractor (engine/freecram-extractor.js), shared like the examprepper
    // one. A per-cert copy froze at creation time and drifted — 8 copies had reached 4 versions and
    // the SAPC03 one still said SAPC02. So the scaffold must NOT write one, and the next-steps text
    // must point at the central file.
    assert.ok(!fs.existsSync(path.join(root, "AZ104", "extractor.js")));
    assert.ok(body.next.some((line) => line.includes("engine/freecram-extractor.js")));

    // A scaffolded cert has no cert_meta yet, so it is not offered for switching.
    const certs = await (await fetch(base + "api/certs")).json();
    assert.ok(!certs.certs.some((c) => c.code === "AZ104"));

    // Empty code is rejected.
    const bad = await fetch(base + "api/certs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cert: "" }),
    });
    assert.equal(bad.status, 400);
  } finally {
    await api.close();
  }
});

test("HTTP: /api/predict serves a card and /api/predict/answer resolves it unboxed", async () => {
  const { root } = makeWorkspace();
  const loop = loopFor(root, { teachGate: false });
  const api = createStudyServer({ root, loop });
  const addr = await api.listen(0);
  const base = addr.url;
  try {
    const pred = await (await fetch(base + "api/predict", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ node: "n1", step: 0 }),
    })).json();
    assert.equal(pred.phase, "predict");
    assert.ok(pred.state.q.id);
    assert.equal("answer" in pred.state.q, false, "the card never carries the key");

    const resolved = await (await fetch(base + "api/predict/answer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ selected: ["A"], confidence: 2, seconds: 3 }),
    })).json();
    assert.equal(resolved.phase, "teach", "the teaching step follows the prediction");
    assert.equal(resolved.state.teach.prediction.boxed, false);

    const c = core.loadCert(root, "DP600");
    assert.equal(c.progress.predicts.length, 1, "the prediction is recorded");
    assert.equal(c.progress.items[pred.state.q.id], undefined, "the item is not boxed");
  } finally {
    await api.close();
  }
});

test("plan: coverage and the exam gate count the SERVABLE pool, not the whole bank", async () => {
  const { root, bank } = makeWorkspace();
  // One gradeable item whose answer is NOT verified. The console never serves it,
  // so it must not sit in the denominator — this is the PL300 shape, where 151
  // gradeable items are unverified.
  bank.push({
    id: "q_unverified",
    domain: "d1",
    node: "n1",
    gradeable: true,
    type: "mcq",
    stem: "An unverified gradeable item?",
    options: [
      { value: "A", text: "Option A" },
      { value: "B", text: "Option B" },
    ],
    answer: ["A"],
    explanation: "Because A.",
    verification: { status: "pending", source_url: "https://learn.microsoft.com/example" },
  });
  fs.writeFileSync(path.join(root, "DP600", "bank.json"), JSON.stringify(bank));
  const loop = loopFor(root, { teachGate: false });
  const api = createStudyServer({ root, loop });
  const addr = await api.listen(0);
  try {
    const status = await (await fetch(addr.url + "api/status")).json();
    const plan = status.plan;
    assert.ok(plan.pool, "the status carries the pool breakdown");
    assert.equal(plan.pool.total, bank.length);
    assert.equal(plan.pool.gradeable, bank.length, "the unverified item is still gradeable");
    assert.equal(plan.pool.servable, bank.length - 1, "but it is NOT servable");
    assert.equal(plan.pool.pending, 1, "and it is counted as awaiting a documented check");
    assert.equal(plan.examGate.of, plan.pool.servable, "the gate counts the servable pool");
    assert.equal(plan.examGate.seen, 0);
    assert.equal(plan.coverage, 0);
    assert.equal(plan.criteria.includes("servable-question coverage"), true, "the criteria states the honest denominator");
  } finally {
    await api.close();
  }
});
