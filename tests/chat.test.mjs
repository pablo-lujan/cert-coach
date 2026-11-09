import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { ChatBridge } from "../web/server/chat.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

const FAKE = path.join(process.cwd(), "tests", "fake-pi.mjs");
const TOKEN = "chat-token";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, ms = 4000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await wait(50);
  }
  return false;
}

async function bridge() {
  const { root } = makeWorkspace();
  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  await loop.start();
  const chat = new ChatBridge({ root, cert: "DP600", cliPath: FAKE, hasKey: () => true });
  return { root, loop, chat };
}

test("ChatBridge streams deltas, tool cards, final message, and history", async () => {
  const { chat } = await bridge();
  const events = [];
  chat.on("event", (e) => events.push(e));
  try {
    const out = await chat.prompt("Please use a tool to teach me", { cert: "DP600", phase: "question", q: { stem: "Q", options: [{ value: "A", text: "A" }] } });
    assert.equal(out.disposition, "started");
    await new Promise((r) => setTimeout(r, 300));
    assert.ok(events.some((e) => e.type === "chat.start"));
    assert.ok(events.some((e) => e.type === "chat.delta"));
    assert.ok(events.some((e) => e.type === "chat.tool" && e.status === "start"));
    assert.ok(events.some((e) => e.type === "chat.tool" && e.status === "end" && /Node 1 body/.test(e.text)));
    assert.ok(events.some((e) => e.type === "chat.message"));
    assert.ok(events.some((e) => e.type === "chat.done"));
    assert.equal(chat.history.at(-1).role, "assistant");
    assert.match(chat.history.at(-1).text, /theory says/i);
  } finally {
    await chat.stop();
  }
});

test("ChatBridge without a CLI returns a clear error", async () => {
  const { root } = makeWorkspace();
  const chat = new ChatBridge({ root, cert: "DP600", cliPath: "", hasKey: () => true });
  await assert.rejects(chat.prompt("hi", {}), /no pi CLI/i);
});

test("ChatBridge rotates the session at the turn limit and carries a recap", async () => {
  const { root } = makeWorkspace();
  const chat = new ChatBridge({ root, cert: "DP600", cliPath: FAKE, hasKey: () => true, maxTurns: 2 });
  const events = [];
  chat.on("event", (e) => events.push(e));
  try {
    await chat.prompt("first question", {});
    await wait(200);
    await chat.prompt("second question", {});
    await wait(200);
    assert.equal(chat.turns, 2);
    assert.equal(chat.rotations, 0);

    await chat.prompt("echo third question", {});
    const lastText = () => chat.history.filter((m) => m.role === "assistant").at(-1)?.text || "";
    assert.ok(await waitFor(() => /Earlier in this session the learner asked/.test(lastText())), "recap should reach the fresh session");

    assert.equal(chat.rotations, 1);
    assert.equal(chat.lastRotateReason, "turn-limit");
    assert.ok(events.some((e) => e.type === "chat.rotated" && e.reason === "turn-limit"));
    assert.equal(chat.recap, "");
    const echoed = lastText();
    assert.match(echoed, /first question/);
    assert.match(echoed, /\[learner\]\necho third question/);
  } finally {
    await chat.stop();
  }
});

test("ChatBridge compacts on a context-overflow exit instead of dead-ending", async () => {
  const { root } = makeWorkspace();
  const chat = new ChatBridge({ root, cert: "DP600", cliPath: FAKE, hasKey: () => true, maxTurns: 99 });
  const events = [];
  chat.on("event", (e) => events.push(e));
  try {
    await chat.prompt("warm up", {});
    await wait(200);

    await chat.prompt("contextfail now", {}).catch(() => {});
    await wait(500);

    assert.ok(events.some((e) => e.type === "chat.rotated" && e.reason === "context-overflow"));
    assert.equal(chat.lastRotateReason, "context-overflow");
    assert.equal(chat.error, null, "an overflow is recoverable, not a hard error");
    assert.ok(chat.status().enabled);

    await chat.prompt("echo still here", {});
    const lastText = () => chat.history.filter((m) => m.role === "assistant").at(-1)?.text || "";
    assert.ok(await waitFor(() => /still here/.test(lastText())), "the respawned child should answer");
  } finally {
    await chat.stop();
  }
});

test("HTTP chat prompt, history, health, and SSE event", async () => {
  const { root, loop, chat } = await bridge();
  const api = createStudyServer({ root, loop, token: TOKEN, chat });
  const addr = await api.listen(0);
  const base = addr.url;
  try {
    const page = await fetch(base + "?token=" + TOKEN);
    const cookie = (page.headers.get("set-cookie") || "").split(";")[0];
    const health = await (await fetch(base + "api/health", { headers: { cookie } })).json();
    assert.equal(health.chat.enabled, true);
    assert.equal(health.chat.running, false);

    const before = await (await fetch(base + "api/chat", { headers: { cookie } })).json();
    assert.deepEqual(before.messages, []);

    const res = await fetch(base + "api/prompt", {
      method: "POST",
      headers: { cookie, "content-type": "application/json", origin: base.replace(/\/$/, "") },
      body: JSON.stringify({ text: "Teach me with a tool" }),
    });
    assert.equal(res.status, 202);
    assert.equal((await res.json()).ok, true);

    let messages = [];
    for (let i = 0; i < 50; i++) {
      await new Promise((r) => setTimeout(r, 50));
      const data = await (await fetch(base + "api/chat", { headers: { cookie } })).json();
      messages = data.messages || [];
      if (messages.some((m) => m.role === "assistant")) break;
    }
    assert.ok(messages.some((m) => m.role === "user"));
    assert.ok(messages.some((m) => m.role === "assistant" && /theory says/i.test(m.text)));

    const after = await (await fetch(base + "api/health", { headers: { cookie } })).json();
    assert.equal(after.chat.running, true);
  } finally {
    await api.close();
    await chat.stop();
  }
});

test("chat HTTP is unavailable without a bridge", async () => {
  const { root, loop } = await bridge();
  const api = createStudyServer({ root, loop, token: TOKEN });
  const addr = await api.listen(0);
  try {
    const page = await fetch(addr.url + "?token=" + TOKEN);
    const cookie = (page.headers.get("set-cookie") || "").split(";")[0];
    const res = await fetch(addr.url + "api/prompt", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ text: "hi" }),
    });
    assert.equal(res.status, 503);
  } finally {
    await api.close();
  }
});
