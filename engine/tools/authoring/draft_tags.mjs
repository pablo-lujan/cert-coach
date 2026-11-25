#!/usr/bin/env node
/**
 * draft_tags.mjs — draft *misconception tags* for a cert's distractor options.
 *
 * WHAT IT PRODUCES, AND WHAT IT DOES NOT.
 * For each item it asks a local model, via the MSI's Ollama, what mistaken belief
 * each WRONG option baits. The result is a DRAFT file under <CERT>/tags/ — it
 * never touches bank.json, and nothing here may ever set a verification status.
 * A local model drafts; a human (or a documented check) certifies.
 *
 * Why a fixed output shape: with a small model, constrained output is the
 * cheapest reliability win (docs/plan-2026-11-25/02). We ask for strict JSON, and
 * an unparseable reply is recorded as-is rather than guessed at.
 *
 * Usage:
 *   node engine/tools/authoring/draft_tags.mjs DATABRICKSDA --limit 10
 *   node engine/tools/authoring/draft_tags.mjs PL300 --limit 25 --model qwen3.5:9b-64k
 *
 * Defaults: the MSI's Ollama on the tailnet; 10 items; a draft file next to the
 * cert. `--dry-run` prints the prompt for the first item and exits.
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const cert = String(args[0] || "").toUpperCase();
if (!cert) {
  console.error("usage: node engine/tools/authoring/draft_tags.mjs <CERT> [--limit N] [--model M] [--base URL] [--dry-run]");
  process.exit(1);
}
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const has = (name) => args.includes(`--${name}`);

const BASE = flag("base", process.env.MSI_OLLAMA || "http://100.113.248.17:11434");
const MODEL = flag("model", "qwen3.5:9b-64k");
const LIMIT = Math.max(1, Number(flag("limit", 10)) || 10);
const TIMEOUT_MS = Number(flag("timeout", 90_000)) || 90_000;
const dir = path.join(process.cwd(), cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));

const bankRaw = readJson(path.join(dir, "bank.json"));
const bank = Array.isArray(bankRaw) ? bankRaw : Object.values(bankRaw);
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
const label = (q, value) => {
  const hit = (q.options || []).find((o) => String(o.value) === String(value));
  return hit ? `${hit.value}) ${String(hit.text || hit.value)}` : String(value);
};

/** One item per node where possible, so a 10-item pilot is not 10 views of one topic. */
function pickItems(n) {
  const usable = bank.filter((q) => q.gradeable && verified(q) && (q.answer || []).length && (q.options || []).length > 1);
  const picked = [];
  const usedNodes = new Set();
  for (const q of usable) {
    if (picked.length >= n) break;
    if (usedNodes.has(q.node)) continue;
    usedNodes.add(q.node);
    picked.push(q);
  }
  for (const q of usable) {
    if (picked.length >= n) break;
    if (!picked.includes(q)) picked.push(q);
  }
  return picked;
}

const items = pickItems(LIMIT);

const prompt = (q) => [
  "You tag the WRONG options of a certification exam question with the mistaken belief each one baits.",
  "",
  `Question: ${String(q.stem || "").replace(/\s+/g, " ").trim()}`,
  "Options:",
  ...(q.options || []).map((o) => `  ${label(q, o.value)}`),
  `Correct option(s): ${(q.answer || []).map((a) => label(q, a)).join(" | ")}`,
  q.explanation ? `The verified explanation says: ${String(q.explanation).replace(/\s+/g, " ").slice(0, 600)}` : "",
  "",
  'Return ONLY JSON, exactly this shape: {"tags":[{"option":"B","misconception":"<=140 chars"}]}',
  "Rules: one entry per WRONG option only; never tag a correct option; describe the mistaken belief in plain English, not the option's text; no other keys, no prose around the JSON.",
].filter(Boolean).join("\n");

if (has("dry-run")) {
  console.log(prompt(items[0]));
  process.exit(0);
}

async function ask(q) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: ctl.signal,
      body: JSON.stringify({
        model: MODEL,
        stream: false,
        // Small models on this box can spend the whole reply thinking and return
        // an empty message; the flag is the documented fix (doc 02).
        think: false,
        options: { temperature: 0.2, num_predict: 400 },
        messages: [{ role: "user", content: prompt(q) }],
      }),
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const body = await res.json();
    const text = String(body?.message?.content || body?.response || "").trim();
    if (!text) return { error: "empty reply" };
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    try {
      const parsed = JSON.parse(json);
      const wrongs = new Set((q.options || []).map((o) => String(o.value)).filter((v) => !(q.answer || []).map(String).includes(v)));
      const tags = (Array.isArray(parsed.tags) ? parsed.tags : [])
        .map((t) => ({ option: String(t?.option || "").trim(), misconception: String(t?.misconception || "").trim() }))
        .filter((t) => t.option && t.misconception && wrongs.has(t.option));
      return { tags, raw: text };
    } catch (e) {
      return { error: `unparseable JSON: ${e.message}`, raw: text };
    }
  } catch (e) {
    return { error: e?.name === "AbortError" ? "timeout" : String(e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

const out = {
  origen: "ai",
  note: "DRAFT misconception tags written by a LOCAL model (MSI). Not verified: nothing here may enter bank.json or set a verification status without a documented check.",
  cert,
  model: MODEL,
  base: BASE,
  at: new Date().toISOString(),
  items: [],
};

console.log(`draft_tags: ${items.length} item(s) from ${cert} → ${MODEL} @ ${BASE}`);
let tags = 0;
let failures = 0;
for (const q of items) {
  const got = await ask(q);
  const rec = { id: q.id, node: q.node, domain: q.domain, stem: String(q.stem || "").replace(/\s+/g, " ").slice(0, 200) };
  if (got.error) {
    failures += 1;
    rec.error = got.error;
    if (got.raw) rec.raw = got.raw.slice(0, 1500);
    console.log(`  ${q.id}: ${got.error}`);
  } else {
    tags += got.tags.length;
    rec.tags = got.tags;
    rec.raw = got.raw.slice(0, 1500);
    console.log(`  ${q.id}: ${got.tags.length} tag(s)`);
  }
  out.items.push(rec);
}

out.summary = { items: items.length, tags, failures };
const outFile = path.join(dir, flag("out", path.join("tags", `draft-tags-${new Date().toISOString().slice(0, 10)}.json`)));
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`\nwrote ${path.relative(process.cwd(), outFile)} — ${tags} tag(s), ${failures} failure(s). Nothing in bank.json was touched.`);
