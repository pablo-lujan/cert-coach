/**
 * Does this machine have a provider key the teaching chat could use?
 *
 * Why this exists: the console auto-installs the pi CLI, so `ChatBridge` used to
 * report "chat ready" purely because a CLI was found. A colleague with no key
 * then types a question and gets an auth error from the provider. Study itself
 * needs no key at all, so the honest signal is: chat is the one optional,
 * key-gated feature — say so up front.
 *
 * Detection looks where keys actually get stored:
 *   - environment: OPENROUTER_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY
 *   - <agent dir>/models.json -> providers.<name>.apiKey   (what configure-openrouter writes)
 *
 * Escape hatch: CERT_COACH_FORCE_CHAT=1 keeps chat enabled even if detection
 * fails, for setups that keep keys somewhere we do not know about.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ENV_VARS = ["OPENROUTER_API_KEY", "ANTHROPIC_API_KEY", "OPENAI_API_KEY"];
const PLACEHOLDERS = new Set(["", "none", "null", "undefined", "sk-or-v1-...", "your-key-here"]);

function usable(value) {
  const v = String(value ?? "").trim();
  return v.length > 8 && !PLACEHOLDERS.has(v.toLowerCase());
}

/** Pure decision, so it is testable without touching the filesystem. */
export function keyFromConfig({ env = {}, models = null } = {}) {
  for (const name of ENV_VARS) {
    if (usable(env[name])) return { found: true, source: `env:${name}` };
  }
  for (const [provider, cfg] of Object.entries(models?.providers || {})) {
    if (usable(cfg?.apiKey)) return { found: true, source: `models.json:${provider}` };
  }
  return { found: false, source: "none" };
}

export function agentDirPath(env = process.env) {
  return env.PI_CODING_AGENT_DIR || path.join(os.homedir(), ".pi", "agent");
}

/** Filesystem wrapper used by the server at boot. */
export function detectProviderKey({ env = process.env, dir = agentDirPath(env) } = {}) {
  // The escape hatch is a flag, not a key: "1" / "true" / "yes" must pass, so it cannot go
  // through usable() — which demands more than eight characters and made this unreachable.
  const flag = String(env.CERT_COACH_FORCE_CHAT ?? "").trim().toLowerCase();
  if (["1", "true", "yes"].includes(flag)) {
    return { found: true, source: "CERT_COACH_FORCE_CHAT" };
  }
  let models = null;
  try {
    const p = path.join(dir, "models.json");
    if (fs.existsSync(p)) models = JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    /* unreadable or malformed models.json counts as "no key found" */
  }
  return keyFromConfig({ env, models });
}

/** The message a keyless user should see. Study needs nothing; chat is optional. */
export const NO_KEY_REASON =
  "Teaching chat is off: no model API key found. Everything else already works without one — probe, practice, drill, mock, teach cards, Path, Theory. To enable chat, run: node engine/scripts/configure-openrouter.mjs --key sk-or-v1-...";
