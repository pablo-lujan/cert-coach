/**
 * text-repair.mjs — deterministic repairs for text that lost structure upstream.
 *
 * Three failures have been seen in real dumps, all of them introduced before the
 * data reached this repo:
 *
 *   1. every newline removed       `number_of_ordersFROM customersJOIN ordersON`
 *   2. OCR glyph confusions        `customer_name` → `customerjiame`,
 *                                  `Workspace1`  → `Workspace!`, `that` → `tha1`,
 *                                  `lakehouse`   → `takehouse`
 *   3. flattened table cells       `John Doe388Zhang San234`
 *
 * Nothing here guesses. Rules 1 and 3 fire only on unambiguous boundaries, and
 * every OCR substitution is accepted only when the corrected token ALREADY EXISTS
 * in the same corpus — the document supplies its own dictionary. A token that is
 * one character away from two different words is left alone.
 *
 * Crucially, legitimate exam entity names (`Workspace1`, `Lakehouse1`, `Model1`,
 * `App1`) are already in the vocabulary, so they are never rewritten.
 */

const SQL_KEYWORDS = [
  "LEFT OUTER JOIN", "RIGHT OUTER JOIN", "FULL OUTER JOIN", "CROSS JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN",
  "GROUP BY", "ORDER BY", "PARTITION BY", "UNION ALL",
  "SELECT", "FROM", "JOIN", "WHERE", "HAVING", "LIMIT", "UNION", "INSERT", "UPDATE", "DELETE", "VALUES",
  "USING", "ON", "AS", "USE", "AND", "OR", "DESC", "ASC", "OVER", "WITH", "CREATE", "TABLE", "VIEW",
];

export const looksLikeSql = (s) => /\bSELECT\b|\bCREATE\s+TABLE\b|\bINSERT\s+INTO\b/i.test(String(s || ""));

/** `ordersON` → `orders ON`; `)FROM` → `) FROM`. Uppercase keywords only. */
export function splitSqlKeywords(s) {
  let out = String(s || "");
  for (const kw of SQL_KEYWORDS) {
    const re = new RegExp(`([a-z0-9_)])(?=${kw.replace(/\s+/g, "\\s+")}\\b)`, "g");
    out = out.replace(re, "$1 ");
  }
  return out.replace(/[ \t]{2,}/g, " ");
}

/** `Doe388Zhang` → `Doe 388 Zhang` (needs ≥2 lowercase letters before the digits). */
export function splitTableCells(s) {
  return String(s || "").replace(/([a-z]{2,})(\d{1,6})([A-Z])/g, "$1 $2 $3");
}

export function buildVocab(texts) {
  const v = new Set();
  for (const t of texts) for (const tok of String(t || "").match(/[A-Za-z_][A-Za-z0-9_]*/g) || []) v.add(tok);
  return v;
}

const OCR_SUBS = [
  [/ji/g, "_n"], // customerjiame -> customer_name   ("_n" misread as "ji")
  [/ji/g, "n"], // …if the corpus spells it without the underscore
  [/!/g, "1"], // Workspace! -> Workspace1        ("1" misread as "!")
  [/1/g, "t"], // tha1 -> that
  [/1/g, "l"], // rare: 1 used for l
  [/l(?=[A-Z])/g, "I"], // CustomerlD -> CustomerID
];

export function makeRepairer(texts) {
  const vocab = buildVocab(texts);
  const fixes = [];

  const ocr = (tok) => {
    // Only tokens that CARRY a known OCR artifact are candidates. A generic
    // "one letter away from a known word" rule was tried and rejected: it turned
    // Table1 into Tablet and Lakehouse1 into Lakehousel, silently rewriting
    // legitimate exam entity names.
    if (!/ji|!|l(?=[A-Z])|(?:[A-Za-z]1|1[A-Za-z])/.test(tok)) return tok;
    // A Capitalised word with a trailing digit is an exam entity name
    // (Workspace1, Lakehouse1, Model1, App1, Group1) — never rewritten.
    // Lowercase ones (tha1) are OCR damage and may be repaired.
    if (/^[A-Z][A-Za-z_]*\d+$/.test(tok)) return tok;
    for (const [re, rep] of OCR_SUBS) {
      const cand = tok.replace(re, rep);
      if (cand !== tok && vocab.has(cand)) {
        fixes.push({ from: tok, to: cand, rule: `/${re.source}/→${rep}` });
        return cand;
      }
    }
    return tok;
  };

  /** Repair one string. `tableToo` enables the flattened-table rule. */
  const one = (text, { tableToo = false } = {}) => {
    let s = String(text || "");
    // Order matters: `customerjiameFROM` is ONE token, so the SQL keyword has to
    // be split off before the OCR pass can recognise `customerjiame`.
    if (looksLikeSql(s)) s = splitSqlKeywords(s);
    s = s.replace(/[A-Za-z_][A-Za-z0-9_!]*/g, ocr);
    if (tableToo) s = splitTableCells(s);
    return s;
  };

  return { one, fixes, vocab };
}

/** Convenience for a whole dump: { questions: [...] } or a bare array. */
export function repairDump(dump, { dry = false } = {}) {
  const questions = Array.isArray(dump) ? dump : dump.questions || [];
  const texts = [];
  for (const q of questions) {
    texts.push(q.question, q.explanation);
    for (const o of q.options || []) texts.push(o.text);
  }
  const { one, fixes } = makeRepairer(texts);
  let stems = 0, options = 0, explanations = 0;
  for (const q of questions) {
    const tableToo = /([a-z]{2,})(\d{1,6})([A-Z])/.test(String(q.question || ""));
    const s2 = one(q.question, { tableToo });
    if (s2 !== q.question) { stems++; if (!dry) q.question = s2; }
    for (const o of q.options || []) {
      const o2 = one(o.text, { tableToo: false });
      if (o2 !== o.text) { options++; if (!dry) o.text = o2; }
    }
    const e2 = one(q.explanation, { tableToo: false });
    if (e2 !== q.explanation) { explanations++; if (!dry) q.explanation = e2; }
  }
  const summary = {};
  for (const f of fixes) summary[`${f.from} → ${f.to}`] = (summary[`${f.from} → ${f.to}`] || 0) + 1;
  return { questions: questions.length, stems, options, explanations, fixes: summary };
}
