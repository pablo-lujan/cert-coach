/**
 * The probe sheet over HTTP: the sheet the browser renders (no answer key until
 * answered), grading through the sanctioned path (core.gradeAnswer → progress.json),
 * idempotent re-sends, theory on a miss, the run summary, and resume after a
 * restart. The fixture bank is six verified items across two areas.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

async function sheetServer() {
  const { root } = makeWorkspace();
  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  const api = createStudyServer({ root, loop, token: "sheet-token" });
  const addr = await api.listen(0);
  const login = await fetch(addr.url + "?token=sheet-token");
  const cookie = (login.headers.get("set-cookie") || "").split(";")[0];
  const post = async (p, body) => {
    // addr.url already ends in "/" — joining with a leading slash would ask for
    // //api/... and miss every route.
    const res = await fetch(addr.url + p.replace(/^\//, ""), {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  const bank = JSON.parse(fs.readFileSync(path.join(root, "DP600", "bank.json"), "utf8"));
  const keyOf = (qid) => bank.find((b) => b.id === qid).answer;
  return { root, loop, api, post, keyOf };
}

test("probe sheet: the plan reaches the browser without answer keys, area by area", async () => {
  const { api, post } = await sheetServer();
  try {
    const r = await post("/api/probe/start", { size: 6 });
    assert.equal(r.status, 202);
    assert.equal(r.body.state.phase, "probe_sheet");
    const items = r.body.state.probeSheet.items;
    assert.equal(items.length, 6, "the whole verified bank fits in the sheet");
    for (const it of items) {
      assert.ok(it.stem, "a card without a stem");
      assert.ok(it.options.length >= 2);
      assert.ok(!("answer" in it), "the answer key must not reach the browser before the answer");
      assert.notEqual(it.answered, true);
    }
    assert.deepEqual([...new Set(items.map((it) => it.domain))].sort(), ["d1", "d2"], "every area is represented");
  } finally {
    await api.close();
  }
});

test("probe sheet: answers grade and commit as they land; re-sending is one attempt", async () => {
  const { root, api, post, keyOf } = await sheetServer();
  try {
    const start = await post("/api/probe/start", { size: 6 });
    const first = start.body.state.probeSheet.items[0];
    const key = keyOf(first.id)[0];
    const wrong = first.options.find((o) => o.value !== key).value;

    const miss = await post("/api/probe/answer", { runId: start.body.runId, qid: first.id, selected: [wrong] });
    assert.equal(miss.status, 202);
    assert.equal(miss.body.graded.correct, false);
    const card = miss.body.state.probeSheet.items.find((it) => it.id === first.id);
    assert.equal(card.answered, true);
    assert.deepEqual(card.answer, [key], "the reveal carries the key");
    assert.deepEqual(card.selected, [wrong]);
    assert.ok(card.explanation, "the reveal carries the explanation");
    assert.ok(card.theory?.section, "a miss carries the topic's theory");

    const progress = JSON.parse(fs.readFileSync(path.join(root, "DP600", "progress.json"), "utf8"));
    assert.equal(progress.items[first.id].attempts, 1, "the answer was committed through the sanctioned path");

    const again = await post("/api/probe/answer", { runId: start.body.runId, qid: first.id, selected: [wrong] });
    assert.equal(again.body.graded.duplicate, true, "a re-send is the same attempt");
    const after = JSON.parse(fs.readFileSync(path.join(root, "DP600", "progress.json"), "utf8"));
    assert.equal(after.items[first.id].attempts, 1, "the double send did not count twice");

    // The sheet still carries every area, and the answered card keeps its state.
    assert.equal(again.body.state.probeSheet.answered, 1);
  } finally {
    await api.close();
  }
});

test("probe sheet: 'I don't know' is allowed, and an unsheeted question is refused", async () => {
  const { api, post } = await sheetServer();
  try {
    const start = await post("/api/probe/start", { size: 3 });
    const first = start.body.state.probeSheet.items[0];
    const dk = await post("/api/probe/answer", { runId: start.body.runId, qid: first.id, selected: [], dontKnow: true });
    assert.equal(dk.body.graded.correct, false);
    const card = dk.body.state.probeSheet.items.find((it) => it.id === first.id);
    assert.equal(card.dontKnow, true, "the card records that the learner did not guess");

    const outsider = await post("/api/probe/answer", { runId: start.body.runId, qid: "not-in-this-sheet", selected: ["A"] });
    assert.equal(outsider.status, 404, "a question that is not in this sheet is not found here");
    const empty = await post("/api/probe/answer", { runId: start.body.runId, qid: start.body.state.probeSheet.items[1].id, selected: [] });
    assert.equal(empty.status, 400, "no selection and no I-don't-know is a mistake, not an answer");
  } finally {
    await api.close();
  }
});

test("probe sheet: finishing records the run, writes one log line, and the sheet resumes after a restart", async () => {
  const { root, api, post, keyOf } = await sheetServer();
  let restart = null;
  try {
    const start = await post("/api/probe/start", { size: 6 });
    const items = start.body.state.probeSheet.items;
    await post("/api/probe/answer", { runId: start.body.runId, qid: items[0].id, selected: keyOf(items[0].id) });
    // A real wrong pick (an unknown option is refused, not scored as a miss).
    const secondKey = keyOf(items[1].id)[0];
    await post("/api/probe/answer", { runId: start.body.runId, qid: items[1].id, selected: [items[1].options.find((o) => o.value !== secondKey).value] });

    // A restart mid-sheet: a fresh loop over the same workspace resumes it.
    restart = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
    await restart.start(); // what the console does at boot
    assert.equal(restart.getState().phase, "probe_sheet", "the sheet survived the restart");
    assert.equal(restart.status().probeSheet.answered, 2);

    const fin = await post("/api/probe/finish", {});
    assert.equal(fin.status, 200);
    assert.equal(fin.body.state.phase, "idle");
    const run = fin.body.state.meta.probeRun;
    assert.equal(run.total, 2);
    assert.equal(run.correct, 1);
    assert.equal(fin.body.state.meta.probeRuns.length, 1);
    assert.ok(run.byArea.d1 || run.byArea.d2, "the summary is per area");

    const log = fs.readFileSync(path.join(root, "DP600", "study_log.md"), "utf8");
    assert.match(log, /probe sheet \| 1\/2 correct/);

    // And a finished sheet does not keep answering.
    const late = await post("/api/probe/answer", { runId: start.body.runId, qid: items[2].id, selected: ["A"] });
    assert.equal(late.status, 409, "a finished sheet is closed: the loop is idle again");
  } finally {
    restart?.stop("test over");
    await api.close();
  }
});
