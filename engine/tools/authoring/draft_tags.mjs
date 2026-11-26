#!/usr/bin/env node
/**
 * draft_tags.mjs — draft *misconception tags* for a cert's distractor options.
 *
 * WHAT IT PRODUCES, AND WHAT IT DOES NOT.
 * For each item it asks a model what mistaken belief each WRONG option baits. The
 * result is a DRAFT file under <CERT>/tags/ — it never touches bank.json, and
 * nothing here may ever set a verification status. A model drafts; a human (or a
 * documented check) certifies.
 *
 * WHY THE OUTPUT SHAPE IS FIXED: with a small model, constrained output is the
 * cheapest reliability win (docs/plan-2026-11-25/02). We ask for strict JSON, and
 * an unparseable reply is recorded as-is rather than guessed at.
 *
 * WHERE THE WORK RUNS (SOUL, "Background and bulk work"): the MSI's Ollama by
 * default; `--provider openrouter` uses OPENROUTER_API_KEY when the workstation is
 * off. Neither path depends on the other.
 *
 * Usage:
 *   node engine/tools/authoring/draft_tags.mjs DATABRICKSDA                      # every verified item, MSI
 *   node engine/tools/authoring/draft_tags.mjs PL300 --limit 25 --model qwen3.5:9b-64k
 *   node engine/tools/authoring/draft_tags.mjs DATABRICKSDA --provider openrouter --model deepseek/deepseek-v4-flash
 *
 *   # second pass: re-ask ONLY the items whose wrong options are not all tagged,
 *   # and merge the answers into the draft that is already there.
 *   node engine/tools/authoring/draft_tags.mjs DATABRICKSDA --only-missing --provider openrouter
 *
 * `--dry-run` prints the prompt for the first selected item and exits.
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const has = (name) => args.includes(`--${name}`);
const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const cert = String(positional[0] || "").toUpperCase();
if (!cert) {
  console.error("usage: node engine/tools/authoring/draft_tags.mjs <CERT> [--limit N] [--provider msi|openrouter] [--model M] [--base URL] [--only-missing] [--out FILE] [--dry-run]");
  process.exit(1);
}

const PROVIDER = String(flag("provider", "msi")).toLowerCase();
const BASE = flag("base", process.env.MSI_OLLAMA || "http://100.113.248.17:11434");
const MODEL = flag("model", PROVIDER === "openrouter" ? "deepseek/deepseek-v4-flash" : "qwen3.5:9b-64k");
// 0 means "every verified item" — the full bank is the normal target, not a pilot.
const LIMIT = Math.max(0, Number(flag("limit", 0)) || 0);
const TIMEOUT_MS = Number(flag("timeout", PROVIDER === "openrouter" ? 180_000 : 90_000)) || 90_000;
const onlyMissing = has("only-missing");
const dir = path.join(process.cwd(), cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const outFile = path.join(dir, flag("out", path.join("tags", `draft-tags-${new Date().toISOString().slice(0, 10)}.json`)));

const bankRaw = readJson(path.join(dir, "bank.json"));
const bank = Array.isArray(bankRaw) ? bankRaw : Object.values(bankRaw);
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
const usable = (q) => q.gradeable && verified(q) && (q.answer || []).length && (q.options || []).length > 1;
const label = (q, value) => {
  const hit = (q.options || []).find((o) => String(o.value) === String(value));
  return hit ? `${hit.value}) ${String(hit.text || hit.value)}` : String(value);
};
const wrongOptions = (q) => (q.options || []).map((o) => String(o.value)).filter((v) => !(q.answer || []).map(String).includes(v));

/** One item per node where possible, so a small run is not many views of one topic. */
function spread(list, n) {
  const picked = [];
  const usedNodes = new Set();
  for (const q of list) {
    if (n && picked.length >= n) return picked;
    if (usedNodes.has(q.node)) continue;
    usedNodes.add(q.node);
    picked.push(q);
  }
  for (const q of list) {
    if (n && picked.length >= n) break;
    if (!picked.includes(q)) picked.push(q);
  }
  return picked;
}

/* ── what to ask, and what a previous draft already answered ─────────── */
const all = bank.filter(usable);
let prior = null;
let items;
if (onlyMissing) {
  if (!fs.existsSync(outFile)) throw new Error(`${path.relative(process.cwd(), outFile)} does not exist — run the full pass first`);
  prior = readJson(outFile);
  const have = new Map((prior.items || []).map((r) => [r.id, r]));
  items = all.filter((q) => {
    const rec = have.get(q.id);
    const got = new Set(((rec && rec.tags) || []).map((t) => t.option));
    return wrongOptions(q).some((v) => !got.has(v));
  });
  console.log(`draft_tags: --only-missing over ${path.relative(process.cwd(), outFile)} — ${items.length} of ${all.length} item(s) still have an untagged wrong option`);
} else {
  items = spread(all, LIMIT);
}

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
if (!items.length) {
  console.log(onlyMissing ? "nothing left untagged — the draft is complete for every wrong option." : "no usable item found.");
  process.exit(0);
}

async function ask(q) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    let text;
    if (PROVIDER === "openrouter") {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) throw new Error("OPENROUTER_API_KEY is not set (SOUL: MSI first, cheapest OpenRouter key second)");
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + key },
        signal: ctl.signal,
        body: JSON.stringify({ model: MODEL, temperature: 0.2, max_tokens: 700, messages: [{ role: "user", content: prompt(q) }] }),
      });
      if (!res.ok) return { error: `HTTP ${res.status}` };
      const body = await res.json();
      text = String(body?.choices?.[0]?.message?.content || "").trim();
    } else {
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
      text = String(body?.message?.content || body?.response || "").trim();
    }
    if (!text) return { error: "empty reply" };
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    try {
      const parsed = JSON.parse(json);
      const wrongs = new Set(wrongOptions(q));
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

const out = prior || {
  origen: "ai",
  note: "DRAFT misconception tags written by a model. Not verified: nothing here may enter bank.json or set a verification status without a documented check.",
  cert,
  model: MODEL,
  base: BASE,
  at: null,
  items: [],
};
out.cert = cert;
out.model = MODEL;
out.provider = PROVIDER;
out.base = PROVIDER === "openrouter" ? "https://openrouter.ai/api/v1" : BASE;
out.at = new Date().toISOString();
const byId = new Map((out.items || []).map((r, i) => [r.id, i]));
const save = () => { fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n", "utf8"); };

console.log(`draft_tags: ${items.length} item(s) from ${cert} → ${MODEL} @ ${out.base}`);
let added = 0;
let failures = 0;
for (const q of items) {
  const got = await ask(q);
  const rec = { id: q.id, node: q.node, domain: q.domain, stem: String(q.stem || "").replace(/\s+/g, " ").slice(0, 200) };
  if (got.error) {
    failures += 1;
    console.log(`  ${q.id}: ${got.error}`);
    if (!byId.has(q.id)) { rec.error = got.error; byId.set(q.id, out.items.length); out.items.push(rec); }
    continue;
  }
  const prev = byId.has(q.id) ? out.items[byId.get(q.id)] : null;
  // Merge, never shrink: a second pass may only add an option the first one missed.
  const merged = [];
  const seen = new Set();
  for (const t of [...((prev && prev.tags) || []), ...got.tags]) {
    if (seen.has(t.option)) continue;
    seen.add(t.option);
    merged.push(t);
  }
  const fresh = { id: q.id, node: q.node, domain: q.domain, stem: rec.stem, tags: merged, raw: got.raw.slice(0, 1500) };
  if (prev) out.items[byId.get(q.id)] = fresh;
  else { byId.set(q.id, out.items.length); out.items.push(fresh); }
  added += got.tags.filter((t) => !((prev && prev.tags) || []).some((x) => x.option === t.option)).length;
  console.log(`  ${q.id}: ${got.tags.length} tag(s) (now ${merged.length})`);
  save();
}

/* ── the honest summary, measured against the bank, not against the run ── */
let wrongs = 0, tagged = 0, complete = 0, partial = [];
for (const q of all) {
  const want = wrongOptions(q);
  const got = new Set((((out.items || []).find((r) => r.id === q.id) || {}).tags || []).map((t) => t.option));
  const hit = want.filter((v) => got.has(v));
  wrongs += want.length;
  tagged += hit.length;
  if (want.length && hit.length === want.length) complete++;
  else partial.push(q.id);
}
out.summary = { items: all.length, wrongOptions: wrongs, tagged, coverage: wrongs ? +(tagged / wrongs).toFixed(4) : null, completeItems: complete, partialItems: partial.length, newTagsThisRun: added, failures };
save();
console.log(`\nwrote ${path.relative(process.cwd(), outFile)} — +${added} tag(s) this run, ${failures} failure(s).`);
console.log(`  coverage now ${tagged}/${wrongs} wrong options (${(100 * tagged / wrongs).toFixed(1)}%) · ${complete} item(s) complete · ${partial.length} partial`);
console.log("  Nothing in bank.json was touched.");
