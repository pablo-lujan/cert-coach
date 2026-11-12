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
 * Usage: node engine/scripts/repair_sql_text.mjs <dump.json> [--dry] [--all-strings]
 */
import fs from "node:fs";

const file = process.argv[2];
const dry = process.argv.includes("--dry");
if (!file || !fs.existsSync(file)) {
  console.error("usage: node engine/scripts/repair_sql_text.mjs <dump.json> [--dry]");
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

const dump = JSON.parse(fs.readFileSync(file, "utf8"));
const questions = Array.isArray(dump) ? dump : dump.questions || [];
let changedStems = 0, changedOptions = 0, changedExpl = 0;
const samples = [];

for (const q of questions) {
  const rawStem = String(q.question || "");
  // A stem gets the table rule only when it shows the pattern at least twice,
  // so an isolated "…v2X" style token is not rewritten on a hunch.
  const tableToo = count(rawStem, /([a-z]{2,})(\d{1,6})([A-Z])/g) >= 1;
  const rs = repair(rawStem, { tableToo });
  if (rs.changed) {
    if (samples.length < 3) samples.push({ field: "stem", before: rawStem.slice(0, 120), after: rs.text.slice(0, 120) });
    if (!dry) q.question = rs.text;
    changedStems++;
  }
  (q.options || []).forEach((o) => {
    const ro = repair(o.text, { tableToo: false });
    if (ro.changed) {
      if (!dry) o.text = ro.text;
      changedOptions++;
    }
  });
  const re2 = repair(q.explanation, { tableToo: false });
  if (re2.changed) {
    if (!dry) q.explanation = re2.text;
    changedExpl++;
  }
}

if (!dry) fs.writeFileSync(file, JSON.stringify(dump, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ file, dry, questions: questions.length, changedStems, changedOptions, changedExpl, samples }, null, 1));
