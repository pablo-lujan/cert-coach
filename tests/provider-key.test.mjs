import { test } from "node:test";
import assert from "node:assert/strict";
import { keyFromConfig, NO_KEY_REASON, detectProviderKey } from "../web/server/provider-key.mjs";
import { ChatBridge } from "../web/server/chat.mjs";
import { makeWorkspace } from "./fixtures.mjs";

test("the documented CERT_COACH_FORCE_CHAT escape hatch actually fires", () => {
  // It used to be unreachable: the guard demanded more than eight characters while the
  // accepted values are "1", "true" and "yes" — so a setup without a key could never
  // enable the chat the way its own error message tells it to.
  for (const flag of ["1", "true", "TRUE", "yes", " yes "]) {
    assert.equal(detectProviderKey({ env: { CERT_COACH_FORCE_CHAT: flag }, dir: "/nonexistent" }).found,
      true, `CERT_COACH_FORCE_CHAT=${JSON.stringify(flag)} must enable chat`);
  }
  for (const flag of ["", "0", "no", "maybe"]) {
    assert.equal(detectProviderKey({ env: { CERT_COACH_FORCE_CHAT: flag }, dir: "/nonexistent" }).found,
      false, `CERT_COACH_FORCE_CHAT=${JSON.stringify(flag)} must not`);
  }
});

test("keyFromConfig finds a key in the environment", () => {
  assert.deepEqual(keyFromConfig({ env: { OPENROUTER_API_KEY: "sk-or-v1-abcdef123456" } }), {
    found: true,
    source: "env:OPENROUTER_API_KEY",
  });
  assert.equal(keyFromConfig({ env: { ANTHROPIC_API_KEY: "sk-ant-1234567890" } }).found, true);
});

test("keyFromConfig finds a key persisted in models.json", () => {
  const models = { providers: { openrouter: { apiKey: "sk-or-v1-abcdef123456" } } };
  assert.deepEqual(keyFromConfig({ env: {}, models }), { found: true, source: "models.json:openrouter" });
});

test("keyFromConfig rejects blank and placeholder keys", () => {
  for (const bad of ["", "   ", "sk-or-v1-...", "none", "short"]) {
    assert.equal(keyFromConfig({ env: { OPENROUTER_API_KEY: bad } }).found, false, `"${bad}" is not a key`);
  }
  assert.equal(keyFromConfig({ env: {}, models: { providers: { openrouter: { apiKey: "" } } } }).found, false);
  assert.equal(keyFromConfig({}).found, false);
});

test("a keyless bridge disables chat with an explanation but keeps the error actionable", async () => {
  const { root } = makeWorkspace();
  const chat = new ChatBridge({ root, cert: "DP600", cliPath: "fake-pi.mjs", hasKey: () => false });
  const status = chat.status();
  assert.equal(status.enabled, false, "no key means chat is off");
  assert.equal(status.keyDetected, false);
  assert.equal(status.error, NO_KEY_REASON);
  assert.match(status.error, /works without one/, "the message must say study still works");
  assert.match(status.error, /configure-openrouter/, "the message must say how to enable chat");
  await assert.rejects(chat.prompt("hi", {}), /no model API key/i);
});
