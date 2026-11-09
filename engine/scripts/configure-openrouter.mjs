#!/usr/bin/env node
/**
 * Configure pi to use a free OpenRouter model, so the teaching chat works
 * without a paid provider. Run once, after creating a free OpenRouter key.
 *
 * Usage:
 *   node engine/scripts/configure-openrouter.mjs --key sk-or-v1-...
 *   node engine/scripts/configure-openrouter.mjs --key sk-or-v1-... --model "deepseek/deepseek-chat-v3-0324:free"
 *   OPENROUTER_API_KEY=sk-or-v1-... node engine/scripts/configure-openrouter.mjs
 *
 * Writes two files under the pi agent dir (~/.pi/agent, or PI_CODING_AGENT_DIR):
 *   settings.json  -> defaultModel (a free OpenRouter model)
 *   models.json    -> providers.openrouter.apiKey (persists the key, no env var)
 *
 * OpenRouter steps (manual, if you prefer):
 *   1. Sign up free at https://openrouter.ai and create an API key (Keys page).
 *   2. Copy the key (starts with "sk-or-v1-").
 *   3. Run this script with --key, OR set OPENROUTER_API_KEY in your environment.
 *   4. Optionally pick another free model: any OpenRouter id ending in ":free".
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const arg = (flag) => {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const FREE_MODEL = "deepseek/deepseek-chat-v3-0324:free";
const key = arg("--key") || process.env.OPENROUTER_API_KEY || "";
const model = arg("--model") || FREE_MODEL;
const agentDir = arg("--agent-dir") || process.env.PI_CODING_AGENT_DIR || path.join(os.homedir(), ".pi", "agent");

if (!key) {
  console.error(
    "No API key. Pass --key sk-or-v1-... or set OPENROUTER_API_KEY.\n" +
    "Get one free at https://openrouter.ai/keys (sign up, then Create Key).",
  );
  process.exit(2);
}
if (!/^sk-or-v1-/.test(key)) {
  console.error("That does not look like an OpenRouter key (expected sk-or-v1-...).");
  process.exit(2);
}

fs.mkdirSync(agentDir, { recursive: true });

const readJson = (p) => {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return {};
  }
};

// settings.json — default model for new sessions. Do NOT clobber an existing
// (possibly paid) default unless the user passes --force. This keeps a paid
// setup like deepseek-v4-pro untouched; only the OpenRouter key is added.
const force = process.argv.includes("--force");
const settingsPath = path.join(agentDir, "settings.json");
const settings = readJson(settingsPath);
const existingDefault = settings.defaultModel;
let defaultNote;
if (!existingDefault || existingDefault === model || force) {
  settings.defaultModel = model;
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n", "utf8");
  defaultNote = `defaultModel -> ${model}`;
} else {
  defaultNote = `defaultModel left as "${existingDefault}" (pass --force to switch to ${model})`;
}

// models.json — persist the key against the built-in openrouter provider.
const modelsPath = path.join(agentDir, "models.json");
const models = readJson(modelsPath);
models.providers = models.providers || {};
models.providers.openrouter = models.providers.openrouter || {};
models.providers.openrouter.apiKey = key;
fs.writeFileSync(modelsPath, JSON.stringify(models, null, 2) + "\n", "utf8");

console.log(`OpenRouter configured for pi.`);
console.log(`  agent dir:    ${agentDir}`);
console.log(`  ${defaultNote}`);
console.log(`  key:          ${key.slice(0, 12)}… (stored in models.json -> providers.openrouter.apiKey)`);
console.log("");
console.log("Next: restart pi, then /model to confirm. Free models are rate-limited;");
console.log("for a paid default, edit defaultModel in settings.json.");
