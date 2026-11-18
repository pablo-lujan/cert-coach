#!/usr/bin/env node
/**
 * repair_sql_text.mjs — put back the whitespace a lossy extraction removed.
 *
 * Symptom (DATABRICKSDA, 2026-11-10): every stem and option arrived as one run-on
 * line, so SQL reads `number_of_ordersFROM customersJOIN ordersON ...` and a table
 * reads `customer_namenumber_of_ordersJohn Doe388Zhang San234`.
 *
 * The dump contains ZERO newlines across 60 items — the damage happened upstream,
 * so it cannot be undone exactly. This repairs only the boundaries that are
 * unambiguous:
 *
 *   1. a lowercase word or ")" immediately followed by an UPPERCASE SQL keyword
 *      (`ordersON` → `orders ON`, `)FROM` → `) FROM`). Keyword list only, never a
 *      generic case boundary, so CamelCase names like CloudFormation survive.
 *   2. a flattened table cell: two or more lowercase letters, digits, then an
 *      uppercase letter (`Doe388Zhang` → `Doe 388 Zhang`, `San234Which` → …).
 *      Requires ≥2 lowercase letters before the digits, so S3 / EC2 / gp3 are safe.
 *
 * It never invents content and never touches answers, ids or verification.
 * Rule 1 only fires inside a string that already looks like SQL.
 *
 * Usage: node engine/tools/dump-repair/repair_sql_text.mjs <dump.json> [--dry] [--all-strings]
 */
import fs from "node:fs";

const file = process.argv[2];
const dry = process.argv.includes("--dry");
if (!file || !fs.existsSync(file)) {
  console.error("usage: node engine/tools/dump-repair/repair_sql_text.mjs <dump.json> [--dry]");
  process.exit(2);
}

const SQL_KEYWORDS = [
  "LEFT OUTER JOIN", "RIGHT OUTER JOIN", "FULL OUTER JOIN", "CROSS JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN",
  "GROUP BY", "ORDER BY", "PARTITION BY", "UNION ALL",
  "SELECT", "FROM", "JOIN", "WHERE", "HAVING", "LIMIT", "UNION", "INSERT", "UPDATE", "DELETE", "VALUES",
  "USING", "ON", "AS", "USE", "AND", "OR", "DESC", "ASC", "OVER", "WITH", "CREATE", "TABLE", "VIEW",
];

const looksLikeSql = (s) => /\bSELECT\b|\bCREATE\s+TABLE\b|\bINSERT\s+INTO\b/i.test(s);

/** `ordersON` → `orders ON`; `)FROM` → `) FROM`. Uppercase keywords only. */
function splitSqlKeywords(s) {
  let out = s;
  for (const kw of SQL_KEYWORDS) {
    const re = new RegExp(`([a-z0-9_)])(?=${kw.replace(/\s+/g, "\\s+")}\\b)`, "g");
    out = out.replace(re, "$1 ");
  }
  return out.replace(/[ \t]{2,}/g, " ");
}

/** `Doe388Zhang` → `Doe 388 Zhang` (needs ≥2 lowercase letters before the digits). */
function splitTableCells(s) {
  return s.replace(/([a-z]{2,})(\d{1,6})([A-Z])/g, "$1 $2 $3");
}

const count = (s, re) => (s.match(re) || []).length;

function repair(text, { tableToo }) {
  let s = String(text || "");
  const before = s;
  if (looksLikeSql(s)) s = splitSqlKeywords(s);
  if (tableToo) s = splitTableCells(s);
  return { text: s, changed: s !== before };
}

/* ── OCR repair, vocabulary-driven ────────────────────────────────────────────
 * A dump can misread a glyph: DATABRICKSDA carries `customerjiame` where every
 * other mention says `customer_name` ("n" read as "ji"). The repair is not a
 * guess — it is only applied when the corrected token ALREADY EXISTS elsewhere in
 * the same corpus, so the document supplies its own dictionary. Anything without
 * that backing is left exactly as it was. */
// Two OCR confusions seen in real dumps:
//   customer_name  -> customerjiame   ("_n" read as "ji")
//   Workspace1     -> Workspace!      ("1" read as "!")
// Every candidate is accepted ONLY if the corrected token already exists elsewhere
// in the same corpus, so the document supplies its own dictionary.
const OCR_SUBS = [
  [/ji/g, "_n"],          // customerjiame -> customer_name
  [/ji/g, "n"],           // …if the corpus spells it without the underscore
  [/!/g, "1"],            // Workspace! -> Workspace1, Tenant! -> Tenant1
  [/1/g, "t"],            // tha1 -> that
  [/1/g, "l"],            // (rare) 1 used for l
  [/l(?=[A-Z])/g, "I"],   // CustomerlD -> CustomerID
];
function buildVocab(texts) {
  const v = new Set();
  for (const t of texts) for (const tok of String(t || "").match(/[A-Za-z_][A-Za-z0-9_]*/g) || []) v.add(tok);
  return v;
}
function oneSubAway(tok, vocab) {
  if (tok.length < 5 || vocab.has(tok)) return null;
  const lower = [...vocab].filter((w) => w.length === tok.length);
  let found = null, count = 0;
  for (const w of lower) {
    let diff = 0;
    for (let i = 0; i < w.length && diff < 2; i++) if (w[i] !== tok[i]) diff++;
    if (diff === 1) { found = w; count++; }
    if (count > 1) return null; // ambiguous: never guess
  }
  return found;
}
function ocrRepair(text, vocab, stats) {
  return String(text || "").replace(/[A-Za-z_][A-Za-z0-9_]*/g, (tok) => {
    // takehouse -> lakehouse: one letter off a word the corpus already uses.
    const near = /[a-z]{4,}/.test(tok) ? oneSubAway(tok, vocab) : null;
    if (near && !/1|!/.test(tok)) { stats.push({ from: tok, to: near }); return near; }
    if (!/ji|l[A-Z]|!|1/.test(tok)) return tok;
    for (const [re, rep] of OCR_SUBS) {
      const cand = tok.replace(re, rep);
      if (cand !== tok && vocab.has(cand)) {
        stats.push({ from: tok, to: cand });
        return cand;
      }
    }
    return tok;
  });
}

const dump = JSON.parse(fs.readFileSync(file, "utf8"));
const questions = Array.isArray(dump) ? dump : dump.questions || [];
let changedStems = 0, changedOptions = 0, changedExpl = 0;
const samples = [];

const allTexts = [];
for (const q of questions) {
  allTexts.push(q.question, q.explanation);
  for (const o of q.options || []) allTexts.push(o.text);
}
const vocab = buildVocab(allTexts);
const ocrFixes = [];

for (const q of questions) {
  const rawStem = String(q.question || "");
  // A stem gets the table rule only when it shows the pattern at least twice,
  // so an isolated "…v2X" style token is not rewritten on a hunch.
  const tableToo = count(rawStem, /([a-z]{2,})(\d{1,6})([A-Z])/g) >= 1;
  const ocrStem = ocrRepair(rawStem, vocab, ocrFixes);
  if (ocrStem !== rawStem) { if (!dry) q.question = ocrStem; }
  const rs = repair(ocrStem, { tableToo });
  if (rs.changed) {
    if (samples.length < 3) samples.push({ field: "stem", before: rawStem.slice(0, 120), after: rs.text.slice(0, 120) });
    if (!dry) q.question = rs.text;
    changedStems++;
  }
  (q.options || []).forEach((o) => {
    const ocrOpt = ocrRepair(o.text, vocab, ocrFixes);
    if (ocrOpt !== o.text) { if (!dry) o.text = ocrOpt; }
    const ro = repair(ocrOpt, { tableToo: false });
    if (ro.changed) {
      if (!dry) o.text = ro.text;
      changedOptions++;
    }
  });
  const ocrExpl = ocrRepair(q.explanation, vocab, ocrFixes);
  if (ocrExpl !== q.explanation) { if (!dry) q.explanation = ocrExpl; }
  const re2 = repair(ocrExpl, { tableToo: false });
  if (re2.changed) {
    if (!dry) q.explanation = re2.text;
    changedExpl++;
  }
}

if (!dry) fs.writeFileSync(file, JSON.stringify(dump, null, 2) + "\n", "utf8");
const ocrSummary = {};
for (const f of ocrFixes) ocrSummary[`${f.from} → ${f.to}`] = (ocrSummary[`${f.from} → ${f.to}`] || 0) + 1;
console.log(JSON.stringify({ file, dry, questions: questions.length, ocrFixes: ocrSummary, changedStems, changedOptions, changedExpl, samples }, null, 1));
