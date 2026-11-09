import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as core from "../engine/core/cert-core.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

function seriesWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-series-"));
  const dir = path.join(root, "DP600");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "cert_meta.json"), JSON.stringify({
    schema: 2, code: "DP-600", folder: "DP600", title: "Series Test", verified_at: "2026-01-01",
    exam: { minutes: 100, passing_score: 700, score_scale: 1000 },
    domains: [{ id: "d1", name: "D1", weight_min: 1, weight_max: 1, skills: [], source: "x" }],
  }));
  fs.writeFileSync(path.join(dir, "dag.json"), JSON.stringify({ nodes: [{ id: "n1", title: "N1", domain: "d1", anchor: "n1", summary: "s", doc_url: "x", type: "unconditional_truth", deps: [] }] }));
  fs.writeFileSync(path.join(dir, "theory.md"), "# t\n### n1\nbody\n");
  const opts = [{ value: "A", text: "Yes" }, { value: "B", text: "No" }];
  const mk = (id, stem, series) => ({
    id, domain: "d1", node: "n1", gradeable: true, type: "mcq",
    stem: series ? `Note: This question is part of a series of questions that present the same scenario. After you answer a question in this section, you will NOT be able to return to it. ${stem}` : stem,
    options: opts, answer: ["A"], explanation: "because", verification: { status: "confirmed", source_url: "x" },
  });
  const bank = [mk("s1", "Problem 1?", true), mk("s2", "Problem 2?", true), mk("s3", "Problem 3?", true), mk("p1", "Plain 1?"), mk("p2", "Plain 2?"), mk("p3", "Plain 3?")];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify({ schema: 1, cert: "DP-600", items: {}, sessions: [], readiness: null }));
  return { root, bank };
}

function caseWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-case-"));
  const dir = path.join(root, "DP600");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "cert_meta.json"), JSON.stringify({
    schema: 2, code: "DP-600", folder: "DP600", title: "Case Test", verified_at: "2026-01-01",
    exam: { minutes: 100, passing_score: 700, score_scale: 1000 },
    domains: [{ id: "d1", name: "D1", weight_min: 1, weight_max: 1, skills: [], source: "x" }],
  }));
  fs.writeFileSync(path.join(dir, "dag.json"), JSON.stringify({ nodes: [{ id: "n1", title: "N1", domain: "d1", anchor: "n1", summary: "s", doc_url: "x", type: "unconditional_truth", deps: [] }] }));
  fs.writeFileSync(path.join(dir, "theory.md"), "# t\n### n1\nbody\n");
  const opts = [{ value: "A", text: "Yes" }, { value: "B", text: "No" }];
  const mk = (id, stem) => ({ id, domain: "d1", node: "n1", gradeable: true, type: "mcq", stem, options: opts, answer: ["A"], explanation: "because", verification: { status: "confirmed", source_url: "x" } });
  const scenario = "Case Study 1 - Contoso, Ltd.\nOverview\nContoso makes widgets.\nExisting Environment\nData comes from Azure SQL.";
  const bank = [
    mk("s1", "Note: This question is part of a series of questions that present the same scenario. After you answer a question in this section, you will NOT be able to return to it. Problem 1?"),
    mk("c1", `${scenario}\nYou need to configure the connection. What should you use?`),
    mk("c2", `${scenario}\nYou need to create the model. Which mode should you use?`),
    mk("p1", "Plain question 1?"),
    mk("p2", "Plain question 2?"),
  ];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify({ schema: 1, cert: "DP-600", items: {}, sessions: [], readiness: null }));
  return { root, bank };
}

function examLoop(root) {
  return new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
}

test("exam plans up front, navigates, flags, reviews and scores without progress", async () => {
  const { root, bank } = makeWorkspace();
  const loop = examLoop(root);

  const intro = await loop.examBegin();
  assert.equal(intro.phase, "exam_intro");
  assert.equal(intro.exam.size, 6, "all six fixture questions are drawn (planMock caps by pool)");
  assert.equal(intro.exam.minutes, 100);
  assert.equal(intro.exam.passing, 700);

  const q0 = loop.examStart();
  assert.equal(q0.phase, "question");
  assert.equal(q0.mode, "exam");
  assert.equal(q0.meta.exam.index, 0);
  assert.equal(q0.meta.exam.total, 6);
  assert.equal(q0.meta.exam.palette.length, 6);
  const q0id = q0.q.id;
  const q0bank = bank.find((x) => x.id === q0id);

  // Answer Q0 correctly and move to Q1.
  const q1 = loop.examNav({ index: 1, selected: q0bank.answer, seconds: 5 });
  assert.equal(q1.meta.exam.index, 1);
  assert.equal(q1.meta.exam.answered, false, "Q1 not answered yet");

  // Flag Q1 (a nav onto the same index with a flag toggle).
  const q1flagged = loop.examNav({ index: 1, flagged: true });
  assert.equal(q1flagged.meta.exam.flagged, true);

  // Going back restores the recorded answer for Q0.
  const back = loop.examNav({ index: 0 });
  assert.equal(back.meta.exam.index, 0);
  assert.deepEqual(back.meta.exam.selected, q0bank.answer);
  assert.equal(back.meta.exam.answered, true);
  assert.equal(back.meta.exam.palette[0].state, "current");

  const review = loop.examReview();
  assert.equal(review.phase, "exam_review");
  assert.ok(review.exam.review.flagged.includes(1));
  assert.ok(review.exam.review.unanswered.length >= 4);

  const done = loop.examFinish();
  assert.equal(done.phase, "mock_summary");
  assert.equal(done.mock.completed, 6);
  assert.equal(done.mock.correct, 1, "only Q0 was answered correctly");
  assert.equal(done.mock.answered, 1);
  assert.equal(done.mock.flagged, 1);
  assert.equal(done.mock.unanswered, 5);
  assert.equal(done.mock.pass.passed, false, "1/6 is below the 700 pass mark");

  const p = core.loadCert(root, "DP600").progress;
  assert.equal(p.sessions.length, 0);
  assert.equal(Object.values(p.items).reduce((n, x) => n + x.attempts, 0), 0);
  loop.stop();
});

test("series questions lock once answered and are excluded from review", async () => {
  const { root } = seriesWorkspace();
  const loop = examLoop(root);
  const intro = await loop.examBegin();
  assert.equal(intro.exam.seriesCount, 3, "three series items detected");
  assert.equal(intro.exam.standaloneCount, 3);

  const q0 = loop.examStart();
  assert.equal(q0.meta.exam.index, 0);
  assert.equal(q0.meta.exam.locked, true, "series leads the exam");
  assert.equal(q0.meta.exam.palette[0].locked, true);
  assert.equal(q0.meta.exam.palette[3].locked, false, "standalone items are not locked");

  // Forward within the series is allowed.
  const q1 = loop.examNav({ index: 1, selected: ["A"] });
  assert.equal(q1.meta.exam.locked, true);
  // Back to an answered series question is rejected.
  assert.throws(() => loop.examNav({ index: 0 }), /cannot return/i);

  // Leave the series into the standalone section.
  let s = loop.examNav({ index: 2, selected: ["A"] });
  s = loop.examNav({ index: 3, selected: ["A"] });
  assert.equal(s.meta.exam.index, 3);
  assert.equal(s.meta.exam.locked, false);
  // Series is now sealed: cannot return to it.
  assert.throws(() => loop.examNav({ index: 1 }), /cannot return/i);
  // Back within the standalone section is fine.
  s = loop.examNav({ index: 4, selected: ["A"] });
  s = loop.examNav({ index: 3 });
  assert.equal(s.meta.exam.index, 3);

  const review = loop.examReview();
  assert.equal(review.exam.review.seriesCount, 3);
  assert.equal(review.exam.review.reviewable, 3, "only standalone items are reviewable");
  assert.ok(review.exam.review.unanswered.every((i) => i >= 3), "unanswered only references standalone indices");
  assert.ok(review.exam.review.flagged.every((i) => i >= 3), "flags only reference standalone indices");

  const done = loop.examFinish();
  assert.equal(done.mock.completed, 6, "series questions still count toward the score");
  loop.stop();
});

test("case studies allow free navigation within the case and lock on leave", async () => {
  const { root } = caseWorkspace();
  const loop = examLoop(root);
  const intro = await loop.examBegin();
  assert.equal(intro.exam.caseCount, 2);
  assert.equal(intro.exam.seriesCount, 1);
  assert.equal(intro.exam.standaloneCount, 2);

  const q0 = loop.examStart();
  assert.equal(q0.meta.exam.index, 0);
  assert.equal(q0.meta.exam.caseStudy, true, "case study opens the exam");
  assert.equal(q0.meta.exam.caseName, "Case Study 1 - Contoso, Ltd.");

  // Free within the case: forward then back.
  let s = loop.examNav({ index: 1, selected: ["A"] });
  assert.equal(s.meta.exam.caseStudy, true);
  s = loop.examNav({ index: 0 });
  assert.equal(s.meta.exam.index, 0);

  // Leave the case into the series.
  s = loop.examNav({ index: 2, selected: ["A"] });
  assert.equal(s.meta.exam.series, true);

  // Back into the case from the series is rejected.
  assert.throws(() => loop.examNav({ index: 0 }), /cannot return/i);

  // Leave the series into standalone.
  s = loop.examNav({ index: 3, selected: ["A"] });
  assert.equal(s.meta.exam.locked, false);

  // Back into the case or series from standalone is rejected.
  assert.throws(() => loop.examNav({ index: 1 }), /cannot return/i);
  assert.throws(() => loop.examNav({ index: 2 }), /cannot return/i);

  const review = loop.examReview();
  assert.equal(review.exam.review.caseCount, 2);
  // Case-study questions stay reviewable (you can flag them and come back while
  // still inside the case); only the linear question series is excluded.
  assert.equal(review.exam.review.reviewable, 4, "case-study and standalone items are reviewable; series are not");
  loop.stop();
});

test("HTTP exam begin/start/nav/review/finish flows through the endpoints", async () => {
  const { root, bank } = makeWorkspace();
  const loop = examLoop(root);
  const api = createStudyServer({ root, loop, token: "exam-token" });
  const { url } = await api.listen(0);
  try {
    const page = await fetch(url + "?token=exam-token");
    const cookie = (page.headers.get("set-cookie") || "").split(";")[0];
    const post = (p, body = {}) =>
      fetch(url + p, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });

    const begun = await post("api/exam/begin");
    assert.equal(begun.status, 202);
    let state = (await begun.json()).state;
    assert.equal(state.phase, "exam_intro");

    const started = await post("api/exam/start");
    state = (await started.json()).state;
    assert.equal(state.phase, "question");
    assert.equal(state.mode, "exam");
    const q = bank.find((x) => x.id === state.q.id);

    const nav = await post("api/exam/nav", { index: 1, selected: q.answer, seconds: 3 });
    state = (await nav.json()).state;
    assert.equal(state.meta.exam.index, 1);

    const review = await post("api/exam/review");
    state = (await review.json()).state;
    assert.equal(state.phase, "exam_review");

    const finish = await post("api/exam/finish");
    state = (await finish.json()).state;
    assert.equal(state.phase, "mock_summary");
    assert.equal(state.mock.completed, 6);
    assert.equal(state.mock.correct, 1);
    assert.equal(core.loadCert(root, "DP600").progress.sessions.length, 0);
  } finally {
    await api.close();
    loop.stop();
  }
});

test("examNav preserves the order of ordered formats and the case of diagram ids", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-interactive-exam-"));
  const dir = path.join(root, "DP600");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "cert_meta.json"), JSON.stringify({
    schema: 2, code: "DP-600", folder: "DP600", title: "Interactive Exam", verified_at: "2026-01-01",
    exam: { minutes: 100, passing_score: 700, score_scale: 1000 },
    domains: [{ id: "d1", name: "D1", weight_min: 1, weight_max: 1, skills: [], source: "x" }],
  }));
  fs.writeFileSync(path.join(dir, "dag.json"), JSON.stringify({ nodes: [{ id: "n1", title: "N1", domain: "d1", anchor: "n1", summary: "s", doc_url: "x", type: "unconditional_truth", deps: [] }] }));
  fs.writeFileSync(path.join(dir, "theory.md"), "# t\n### n1\nbody\n");
  const bank = [
    {
      id: "bl1", domain: "d1", node: "n1", gradeable: true, type: "build-list",
      stem: "Place the steps in the correct order for the smoke test.",
      options: [{ value: "A", text: "First" }, { value: "B", text: "Second" }, { value: "C", text: "Third" }],
      answer: ["B", "A", "C"], explanation: "order matters", verification: { status: "confirmed", source_url: "x" },
    },
    {
      id: "ha1", domain: "d1", node: "n1", gradeable: true, type: "hot-area",
      stem: "Select the correct region for the smoke test.",
      svg: "<svg/>", areas: ["directquery", "import"], answer: ["directquery"], explanation: "region", verification: { status: "confirmed", source_url: "x" },
    },
  ];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify({ schema: 1, cert: "DP-600", items: {}, sessions: [], readiness: null }));

  const loop = examLoop(root);
  const intro = await loop.examBegin();
  assert.equal(intro.exam.size, 2, "both interactive items are drawn");

  // Walk the two questions to learn which index holds which id.
  const ids = {};
  let s = loop.examStart();
  ids[s.q.id] = s.meta.exam.index;
  s = loop.examNav({ index: 1 });
  ids[s.q.id] = s.meta.exam.index;
  assert.ok(ids.bl1 != null && ids.ha1 != null, "both items were planned");
  // examNav answers the CURRENT question and then navigates to `index`.
  const go = (i) => (s = loop.examNav({ index: i }));
  const answer = (values, to) => (s = loop.examNav({ index: to, selected: values }));

  // build-list: answer in a NON-alphabetical order, then come back and check.
  go(ids.bl1);
  answer(["B", "A", "C"], ids.ha1);
  go(ids.bl1);
  assert.deepEqual(s.meta.exam.selected, ["B", "A", "C"], "build-list order is preserved");

  // hot-area: the lowercase region id must round-trip unchanged.
  go(ids.ha1);
  answer(["directquery"], ids.bl1);
  go(ids.ha1);
  assert.deepEqual(s.meta.exam.selected, ["directquery"], "hot-area id case is preserved");

  const done = loop.examFinish();
  assert.equal(done.mock.correct, 2, "both interactive answers score correct");
  loop.stop();
});
