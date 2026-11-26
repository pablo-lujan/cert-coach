#!/usr/bin/env node
/**
 * repair_stems.mjs — propose fixes for OCR damage in a cert's item stems.
 *
 * WHY. The question dumps were read through an OCR pass that ate characters inside
 * product, table and column names: `named Report '` where the stem later says
 * `Report1`, `DiMCountnes` for `DiMCountries`, `Of Dashboar1`. The damage is in the
 * SOURCE, so it shows up in every edition built from it.
 *
 * WHAT IT PRODUCES, AND WHAT IT DOES NOT. A PROPOSAL file under <CERT>/repair/ —
 * before/after per item plus the list of changes the model claims to have made.
 * `origen: ai`. It never touches bank.json. Stems are verified material: a human
 * reviews the proposal and then runs apply_stem_repairs.mjs, which writes bank.json
 * and says so in the CHANGELOG.
 *
 * The instruction is deliberately narrow: fix mangled NAMES, change nothing else —
 * no reflowing, no grammar, no re-wording, no touching the options or the answer.
 *
 * Usage:
 *   node engine/tools/authoring/repair_stems.mjs PL300 --provider openrouter --model deepseek/deepseek-v4-flash
 *   node engine/tools/authoring/repair_stems.mjs PL300 --only-flagged --limit 5 --dry-run
 */
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const has = (n) => argv.includes("--" + n);
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
const cert = String(positional[0] || "").toUpperCase();
if (!cert) { console.error("usage: repair_stems.mjs <CERT> [--provider msi|openrouter] [--model M] [--limit N] [--dry-run]"); process.exit(1); }

const PROVIDER = String(flag("provider", "msi")).toLowerCase();
const MODEL = flag("model", PROVIDER === "openrouter" ? "deepseek/deepseek-v4-flash" : "qwen3.5:9b-64k");
const BASE = flag("base", process.env.MSI_OLLAMA || "http://100.113.248.17:11434");
const LIMIT = Number(flag("limit", 0)) || 0;
const dir = path.join(process.cwd(), cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const bank = (() => { const raw = readJson(path.join(dir, "bank.json")); return Array.isArray(raw) ? raw : Object.values(raw); })();
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);

/** The damage this bank actually shows. Keep it narrow: a false positive costs a review. */
function damaged(stem) {
  const s = String(stem || "");
  const hits = [];
  if (/[A-Za-z]'\s/.test(s)) hits.push("apostrophe where a digit was (Report ' for Report1)");
  if (/\b[A-Z][a-z]+[0-9]\b/.test(s)) hits.push("digit glued to a word (Dashboar1)");
  for (const tok of ["Countnes", "Dashbo", "DiM", "m a report", "Of Dash"]) if (s.includes(tok)) hits.push("mangled token " + tok);
  if (/\b\w*[A-Z]{2,}\w*[a-z]\w*\b/.test(s) && /\bCountnes|Dashbo/.test(s)) hits.push("mixed-case mangling");
  return hits;
}

const all = bank.filter((q) => q.gradeable && verified(q) && (q.answer || []).length);
const flagged = all.filter((q) => damaged(q.stem).length);
const items = (LIMIT ? flagged.slice(0, LIMIT) : flagged);
console.log(`repair_stems: ${items.length} of ${all.length} verified item(s) show damage by the crude marker`);

const prompt = (q) => [
  "You repair OCR damage in the stem of a certification exam question.",
  "",
  "RULES, in order of importance:",
  "1. Change ONLY characters inside product, table, column, file or menu names that are clearly damaged.",
  "2. Do NOT reword, reflow, shorten, translate, fix grammar, or 'improve' anything else.",
  "3. Do NOT touch the question's meaning, and never mention which option is correct.",
  "4. If the stem is not damaged, return it unchanged and an empty change list.",
  "",
  "Return ONLY JSON: {\"stem\":\"<the full corrected stem>\",\"changes\":[{\"from\":\"...\",\"to\":\"...\",\"why\":\"...\"}]}",
  "",
  "STEM:",
  String(q.stem || ""),
].join("\n");

if (has("dry-run")) { console.log(prompt(items[0])); process.exit(0); }

async function call(text) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), Number(flag("timeout", PROVIDER === "openrouter" ? 180_000 : 120_000)));
  try {
    let out;
    if (PROVIDER === "openrouter") {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) throw new Error("OPENROUTER_API_KEY is not set");
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + key },
        signal: ctl.signal,
        body: JSON.stringify({ model: MODEL, temperature: 0, max_tokens: 4000, messages: [{ role: "user", content: text }] }),
      });
      if (!res.ok) return { error: `HTTP ${res.status}` };
      out = String((await res.json())?.choices?.[0]?.message?.content || "").trim();
    } else {
      const res = await fetch(`${BASE}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctl.signal,
        body: JSON.stringify({ model: MODEL, stream: false, think: false, options: { temperature: 0, num_predict: 2500 }, messages: [{ role: "user", content: text }] }),
      });
      if (!res.ok) return { error: `HTTP ${res.status}` };
      out = String((await res.json())?.message?.content || "").trim();
    }
    if (!out) return { error: "empty reply" };
    const a = out.indexOf("{"), b = out.lastIndexOf("}");
    return { parsed: JSON.parse(out.slice(a, b + 1)) };
  } catch (e) {
    return { error: e?.name === "AbortError" ? "timeout" : String(e?.message || e) };
  } finally { clearTimeout(timer); }
}

const outFile = path.join(dir, flag("out", path.join("repair", `stem-repairs-${new Date().toISOString().slice(0, 10)}.json`)));
const out = fs.existsSync(outFile) ? readJson(outFile) : {
  origen: "ai",
  note: "DRAFT stem repairs proposed by a model (OCR damage in the source dump). Review every before/after pair, then run apply_stem_repairs.mjs.",
  cert, model: MODEL, provider: PROVIDER, at: null, items: [],
};
out.model = MODEL; out.provider = PROVIDER; out.at = new Date().toISOString();
const have = new Set(out.items.map((r) => r.id));
const save = () => { fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n", "utf8"); };

let changed = 0, failures = 0;
for (const q of items) {
  if (have.has(q.id)) continue;
  const got = await call(prompt(q));
  if (got.error) { failures += 1; console.log(`  ${q.id}: ${got.error}`); continue; }
  const before = String(q.stem || "");
  const after = String(got.parsed?.stem || before);
  const changes = Array.isArray(got.parsed?.changes) ? got.parsed.changes : [];
  // Guard: a "repair" that rewrites more than the small share of characters that
  // damage accounts for is a rewrite, and it goes in flagged for the reviewer.
  const lenDelta = Math.abs(after.length - before.length);
  const suspicious = lenDelta > Math.max(40, before.length * 0.15);
  out.items.push({ id: q.id, node: q.node, flagged: damaged(before), before, after, changes, suspicious });
  if (after !== before) changed += 1;
  console.log(`  ${q.id}: ${changes.length} change(s)${suspicious ? "  ⚠ big delta" : ""}`);
  save();
}
out.summary = { scanned: items.length, proposed: changed, failures };
save();
console.log(`\nwrote ${path.relative(process.cwd(), outFile)} — ${changed} item(s) would change, ${failures} failure(s).`);
console.log("Nothing in bank.json was touched. Review, then: node engine/tools/authoring/apply_stem_repairs.mjs " + cert + " " + path.relative(process.cwd(), outFile));
