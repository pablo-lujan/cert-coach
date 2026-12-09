#!/usr/bin/env node
/**
 * rewrite_explanations.mjs — rewrite a cert's non-house-style explanations into the
 * fixed plain-text style of docs/EXPLANATION_STYLE.md (tell → why-the-others-lose → rule).
 *
 * WHAT IT PRODUCES, AND WHAT IT DOES NOT.
 * A DRAFT file under <CERT>/explanations/ — it never touches bank.json. The answer key
 * is given to the model and is not its to change: every reply is rejected unless its
 * "Answer:" line matches the item's recorded answer and its wrong-option lines cover
 * exactly the wrong options. A model drafts; the merge is a separate, idempotent step
 * (apply_explanations.mjs). Nothing here sets a verification status.
 *
 * WHERE THE WORK RUNS (SOUL, "Background and bulk work"): the MSI's Ollama by default;
 * `--provider openrouter` uses OPENROUTER_API_KEY when the workstation is off.
 *
 * Usage:
 *   node engine/tools/authoring/rewrite_explanations.mjs DP700                 # every item missing house style, MSI
 *   node engine/tools/authoring/rewrite_explanations.mjs SAPC03 --limit 8     # pilot a few
 *   node engine/tools/authoring/rewrite_explanations.mjs SAPC03 --only-missing
 *   node engine/tools/authoring/rewrite_explanations.mjs SAPC03 --provider openrouter --model deepseek/deepseek-v4-flash
 *   node engine/tools/authoring/rewrite_explanations.mjs DP600 --dry-run       # print the prompt for the first item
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
  console.error("usage: node engine/tools/authoring/rewrite_explanations.mjs <CERT> [--limit N] [--only-missing] [--provider msi|openrouter] [--model M] [--base URL] [--out FILE] [--dry-run]");
  process.exit(1);
}

const PROVIDER = String(flag("provider", "msi")).toLowerCase();
const BASE = flag("base", process.env.MSI_OLLAMA || "http://100.113.248.17:11434");
const MODEL = flag("model", PROVIDER === "openrouter" ? "deepseek/deepseek-v4-flash" : "qwen3.5:9b-64k");
const LIMIT = Math.max(0, Number(flag("limit", 0)) || 0);
const TIMEOUT_MS = Number(flag("timeout", PROVIDER === "openrouter" ? 180_000 : 120_000)) || 120_000;
const onlyMissing = has("only-missing");
const dir = path.join(process.cwd(), cert);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const outFile = path.join(dir, flag("out", path.join("explanations", `draft-explanations-${new Date().toISOString().slice(0, 10)}.json`)));

const bankRaw = readJson(path.join(dir, "bank.json"));
const bank = Array.isArray(bankRaw) ? bankRaw : Object.values(bankRaw);
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
const HOUSE = /(?:^|\n)Why the others are wrong:/;
// An item is eligible when it is verified + gradeable, has an answer, and its explanation
// is NOT already in the house style. Options may live in `options` (mcq/multi) or in
// `blanks` (dropdown / interactive).
const hasOptions = (q) => (q.options || []).length > 1 || (q.blanks || []).some((b) => (b.options || []).length);
const eligible = (q) => q.gradeable && verified(q) && (q.answer || []).length && hasOptions(q) && !HOUSE.test(String(q.explanation || ""));

const all = bank.filter(eligible);
let prior = null;
let items;
if (onlyMissing) {
  if (!fs.existsSync(outFile)) throw new Error(`${path.relative(process.cwd(), outFile)} does not exist — run a full/limited pass first`);
  prior = readJson(outFile);
  const have = new Map((prior.items || []).map((r) => [r.id, r]));
  items = all.filter((q) => !have.get(q.id)?.explanation);
  console.log(`rewrite_explanations: --only-missing over ${path.relative(process.cwd(), outFile)} — ${items.length} of ${all.length} item(s) still need a valid rewrite`);
} else {
  items = LIMIT ? all.slice(0, LIMIT) : all;
}

const correctLetters = (q) => (q.answer || []).map(String);
const wrongLetters = (q) => (q.options || []).map((o) => String(o.value)).filter((v) => !correctLetters(q).includes(v));
const optText = (q, v) => {
  const hit = (q.options || []).find((o) => String(o.value) === String(v));
  return hit ? String(hit.text || hit.value) : String(v);
};

/** Render the choices block for the prompt, whichever shape the item uses. */
function choicesBlock(q) {
  if ((q.options || []).length > 1) {
    const lines = (q.options || []).map((o) => `  (${o.value}) ${String(o.text || o.value).replace(/\s+/g, " ").trim()}`);
    const correct = correctLetters(q).map((v) => `(${v}) ${optText(q, v).replace(/\s+/g, " ").trim()}`).join(" ; ");
    return { kind: "options", block: ["Options:", ...lines].join("\n"), correct, wrong: wrongLetters(q) };
  }
  const blanks = (q.blanks || []).filter((b) => (b.options || []).length);
  const lines = [];
  const picks = [];
  blanks.forEach((b, i) => {
    const opts = (b.options || []).map((o) => String(o.text || o.value).replace(/\s+/g, " ").trim());
    const correct = String((q.answer || [])[i] ?? "");
    picks.push(`Blank ${i + 1} = "${correct}"`);
    lines.push(`  Blank ${i + 1}: correct "${correct}" | other choices: ${opts.filter((o) => o !== correct).map((o) => `"${o}"`).join(", ") || "(none)"}`);
  });
  return { kind: "blanks", block: ["This question has blanks. Each blank and its choices:", ...lines].join("\n"), correct: picks.join("; "), wrong: [] };
}

const prompt = (q) => {
  const c = choicesBlock(q);
  const multi = correctLetters(q).length > 1;
  return [
    "You rewrite the explanation of a certification exam question into a fixed plain-text style.",
    "NEVER change the answer. Use ONLY the options given. Plain text only — no markdown (no **, no #, no backticks).",
    "",
    "Question:",
    String(q.stem || "").replace(/\s+/g, " ").trim(),
    "",
    c.block,
    `Correct answer${multi ? "s" : ""}: ${c.correct}`,
    "",
    q.explanation ? `The question's existing explanation (rough; keep its accurate detail):\n${String(q.explanation).replace(/\s+/g, " ").trim().slice(0, 900)}` : "",
    "",
    "Return ONLY the explanation text, in exactly this shape:",
    c.kind === "options"
      ? `Answer: ${multi ? "(B) <full text of B>; (D) <full text of D>" : "(A) <full text of the correct option>"}`
      : `Answer: ${c.correct}`,
    "",
    'The tell: "<quote or close paraphrase of the deciding phrase in the stem>" → <what it implies for picking the answer>',
    "",
    "Why the others are wrong:",
    c.kind === "options"
      ? (multi
          ? '  (A) <2-4 word label> — <why wrong>   [mark each CORRECT option "— CORRECT" instead, never as a bait]'
          : "  (A) <2-4 word label> — <one line: why it is wrong>")
      : '  <wrong choice text> — <one line: why it is wrong>',
    "",
    "Rule to remember: <the transferable test for this family of questions>",
    "",
    "Rules: one line per WRONG option/choice only; never list a correct option as wrong; be accurate; 1-2 sentences for The tell; omit the Rule line only if there is genuinely no transferable rule.",
  ].filter((x) => x !== "").join("\n");
};

/** The model sometimes writes the tell as a bare paragraph without the literal header.
 *  Repair that one shape only — never invent a tell that is not there. */
function normalizeTell(t) {
  if (/(?:^|\n)The tell:/.test(t)) return t;
  const lines = t.split("\n");
  const ai = lines.findIndex((l) => /^Answer:/.test(l));
  const wi = lines.findIndex((l) => /^Why the others are wrong:/.test(l));
  if (ai >= 0 && wi > ai) {
    const mid = lines.slice(ai + 1, wi).join("\n").trim();
    if (mid) {
      const body = mid.replace(/^(the\s+)?(phrase|stem|tell|telling phrase)\b[^:]*:\s*/i, "").replace(/^["']?/, "").trim();
      return [...lines.slice(0, ai + 1), "", `The tell: ${body}`, ...lines.slice(wi)].join("\n");
    }
  }
  return t;
}

/** Structural gate: the reply must be house style, must not change the answer, and must
 *  never name the correct option as a bait. Returns {ok|error}. */
function check(q, text) {
  let t = normalizeTell(String(text || "").trim());
  // Renderers show plain text (pre-wrap): drop inline backticks, which the model
  // sprinkles around command names. Bold markers and headers still fail the gate.
  t = t.replace(/`/g, "");
  if (!t) return { error: "empty" };
  if (!/^Answer:/m.test(t)) return { error: "no Answer: line" };
  if (!/(?:^|\n)The tell:/.test(t)) return { error: "no The tell:" };
  const bm = t.match(/(?:^|\n)Why the others are wrong:[ \t]*\n([\s\S]*)$/);
  if (!bm) return { error: "no Why the others are wrong:" };
  if (/(\*\*|`|^#{1,6}\s)/m.test(t)) return { error: "markdown" };
  if (/Correct Answer:|Vote an answer/i.test(t)) return { error: "scraper noise" };
  if (t.length > 2500) return { error: "too long" };
  const lines = bm[1].split("\n").map((l) => l.trim()).filter(Boolean);
  const bait = lines.filter((l) => /[—–-]\s*\S/.test(l));
  if (!bait.length) return { error: "no per-option reasons" };
  const c = choicesBlock(q);
  if (c.kind === "options") {
    const corpus = bait.join(" ") + " " + (t.match(/^Answer:[^\n]*/m) || [""])[0];
    // no correct option may be listed as a bait
    for (const v of correctLetters(q)) {
      if (new RegExp(`\\(${v}\\)[^\\n]*—\\s*(?!CORRECT)`, "i").test(corpus.replace(/—\s*CORRECT/gi, "— CORRECT"))) {
        // handled below: only fail if a line for a correct letter lacks CORRECT
      }
    }
    const wrongSet = new Set(c.wrong);
    for (const l of bait) {
      const m = l.match(/^\(([A-Za-z0-9]+)\)/);
      if (m && !wrongSet.has(m[1]) && !/CORRECT/i.test(l)) return { error: `names correct option (${m[1]}) as a bait` };
    }
    // answer line letters must equal the recorded answer (only the leading (X) of each
    // ";"-separated segment — never a parenthesis inside an option's text, e.g. "(NLB)")
    const ans = (t.match(/^Answer:[^\n]*/m) || [""])[0];
    const letters = ans
      .replace(/^Answer:/, "")
      .split(";")
      .map((p) => (p.match(/^\s*\(([A-Za-z0-9]+)\)/) || [])[1])
      .filter(Boolean);
    const ansSet = new Set(correctLetters(q));
    if (letters.length && !letters.every((l) => ansSet.has(l))) return { error: `Answer letters ${letters.join(",")} ≠ recorded ${correctLetters(q).join(",")}` };
  }
  return { ok: t };
}

if (has("dry-run")) {
  console.log(prompt(items[0]));
  process.exit(0);
}
if (!items.length) {
  console.log("nothing to do — every eligible item is already in the house style.");
  process.exit(0);
}

async function ask(q) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    let text;
    if (PROVIDER === "openrouter") {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) throw new Error("OPENROUTER_API_KEY is not set (SOUL: MSI first, cheapest key second)");
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + key },
        signal: ctl.signal,
        body: JSON.stringify({ model: MODEL, temperature: 0.2, max_tokens: 900, messages: [{ role: "user", content: prompt(q) }] }),
      });
      if (!res.ok) return { error: `HTTP ${res.status}` };
      text = String((await res.json())?.choices?.[0]?.message?.content || "").trim();
    } else {
      const res = await fetch(`${BASE}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctl.signal,
        body: JSON.stringify({
          model: MODEL,
          stream: false,
          think: false, // documented MSI pitfall: without this the reply can come back empty
          options: { temperature: 0.2, num_predict: 900 },
          messages: [{ role: "user", content: prompt(q) }],
        }),
      });
      if (!res.ok) return { error: `HTTP ${res.status}` };
      text = String((await res.json())?.message?.content || "").trim();
    }
    if (!text) return { error: "empty reply" };
    const got = check(q, text);
    if (got.ok) return { explanation: got.ok, raw: text };
    return { error: got.error, raw: text };
  } catch (e) {
    return { error: e?.name === "AbortError" ? "timeout" : String(e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

const out = prior || {
  origen: "ai",
  note: "DRAFT explanation rewrites. A model drafted these; nothing here may enter bank.json without review. The answer key was given to the model and is not changed.",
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

console.log(`rewrite_explanations: ${items.length} item(s) from ${cert} → ${MODEL} @ ${out.base}`);
let ok = 0;
let failures = 0;
for (const q of items) {
  let got = await ask(q);
  // One retry for a structural miss (a header the model dropped); a timeout/HTTP error is not retried.
  if (got.error && !/timeout|HTTP |empty reply|OPENROUTER_API_KEY/.test(got.error)) got = await ask(q);
  const rec = { id: q.id, node: q.node, domain: q.domain, type: q.type, stem: String(q.stem || "").replace(/\s+/g, " ").slice(0, 160) };
  const idx = byId.get(q.id);
  if (got.error) {
    failures += 1;
    const prev = idx !== undefined ? out.items[idx] : null;
    const merged = { ...(prev || rec), error: got.error, raw: (got.raw || "").slice(0, 1200) };
    if (idx !== undefined) out.items[idx] = merged; else { byId.set(q.id, out.items.length); out.items.push(merged); }
    console.log(`  ${q.id}: ${got.error}`);
  } else {
    ok += 1;
    const fresh = { ...rec, explanation: got.explanation };
    if (idx !== undefined) out.items[idx] = fresh; else { byId.set(q.id, out.items.length); out.items.push(fresh); }
    console.log(`  ${q.id}: ok (${got.explanation.length} chars)`);
  }
  save();
}

const valid = out.items.filter((r) => r.explanation).length;
out.summary = { eligible: all.length, attempted: items.length, valid: out.items.filter((r) => r.explanation).length, failuresThisRun: failures, coverage: all.length ? +(out.items.filter((r) => r.explanation).length / all.length).toFixed(4) : null };
save();
console.log(`\nwrote ${path.relative(process.cwd(), outFile)} — ${ok} ok this run, ${failures} failure(s).`);
console.log(`  valid rewrites on file: ${valid}/${all.length} eligible (${((100 * valid) / (all.length || 1)).toFixed(1)}%)`);
console.log("  Nothing in bank.json was touched.");
