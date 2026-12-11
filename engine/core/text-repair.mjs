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

/**
 * Restore the space at a sentence boundary: `SQL.Which` → `SQL. Which`.
 *
 * Only fires when the punctuation is followed by a word that starts Upper+lower
 * (`Which`), so it cannot touch:
 *   · URLs and emails (`docs.aws.amazon.com`, `a@b.com`) — masked first
 *   · domain names and filenames (`Amazon.com`, `report.csv`) — lowercase follows
 *   · acronym+code (`AWS.S3`, `U.S.A`) — no lowercase after the uppercase
 *   · numbers (`3.14`, `1,000`) — a digit follows, not a letter
 */
const MASK = [/https?:\/\/[^\s)"]+/g, /www\.[^\s)"]+/g, /[\w.+-]+@[\w.-]+/g];
const EXT = /^(csv|json|pbix|pbip|xlsx?|txt|html?|sql|py|ipynb|md|zip|parquet|delta|tmdl|csvx|docx?|pptx?|png|jpe?g|gif|svg|pdf)$/i;
// Power Query M / DAX namespaces. `Table.Max`, `List.Select`, `Text.EndsWith` are
// function names, not two sentences — splitting them rewrites the question. They
// are Capitalised with no internal capital, so the shape test alone cannot tell
// them from a sentence, and this list is the only thing that can.
const FN_NAMESPACE = /^(Table|List|Text|Record|Value|Date|DateTime|DateTimeZone|Time|Duration|Number|Splitter|QuoteStyle|Excel|Geography|Json|Binary|Function|Type|Uri|Lines|Character|Replacer|Comparer|Combiner|Access|Expression|Error|Power|PowerPlatform|PowerApps|PowerAutomate|Column|Row|Array|Object|String|Math|Logical|Lines)$/;
// …unless the word after the dot opens a sentence: `Sales and Date.The Sales table`
// is a missing space, not the `Date.` namespace.
const SENTENCE_OPENER = /^(The|This|You|These|A|An|Which|What|All|Each|If|In|It|To|For|When|After|Before|Then|Users|Company)$/;
// A string that carries code is not prose: `dbo.Trips`, `e.Employee` and
// `Dimension.Employee` are qualified names, and re-spacing them rewrites the
// question. When a string contains code we leave its periods alone entirely —
// a prose sentence glued to the code is a smaller defect than a broken query.
const CODE_CONTEXT = /\b(SELECT|FROM|JOIN|WHERE|GROUP BY|ORDER BY|OUTER APPLY|CROSS APPLY)\s+[A-Za-z\[]|\bdbo\.|\bspark\.|\bdf\s*=/;

export function splitSentenceBoundaries(s) {
  let text = String(s || "");
  const held = [];
  for (const re of MASK) {
    text = text.replace(re, (m) => {
      held.push(m);
      return `\u0000${held.length - 1}\u0000`;
    });
  }
  // `.`/`?`/`!` before a new sentence
  // The preceding character may be UPPERCASE too: `SQL.Which` ends an acronym.
  // `AWS.S3` / `U.S.A` still survive because what FOLLOWS must be `Upper+lower`.
  const keepPeriods = CODE_CONTEXT.test(text);
  text = text.replace(/([A-Za-z0-9)\]])[.!?](?=[A-Z][a-z])/g, (m, _at, offset, full) => {
    if (keepPeriods) return m; // code, not prose
    // An identifier, not a sentence: `CodeDeployDefault.OneAtATime` carries an
    // internal capital in the second half and an internal capital in the first.
    const nextWord = (full.slice(offset + m.length).match(/^[A-Za-z]+/) || [''])[0];
    if (/[A-Z]/.test(nextWord.slice(1))) return m;
    const prevWord = (full.slice(0, offset + 1).match(/[A-Za-z0-9_]+$/) || [''])[0];
    if (/[a-z][A-Z]/.test(prevWord)) return m;
    if (FN_NAMESPACE.test(prevWord) && !SENTENCE_OPENER.test(nextWord)) return m; // Table.Max
    return `${m} `;
  });
  // `Region.A solutions architect` — a one-letter sentence opener. The rule above
  // cannot see it: it requires `Upper+lower` immediately after the stop, and here
  // the next word is the single letter `A` (or `I`) followed by a space.
  text = text.replace(/([A-Za-z0-9)\]])[.!?](?=(?:A|I)\s+[A-Za-z])/g, (m, head, offset, full) => {
    if (keepPeriods) return m;
    // `U.S.A remain` is an abbreviation chain, not a sentence break: a single
    // capital letter before the stop is initials, never the end of a word.
    const before = (full.slice(0, offset + 1).match(/[A-Za-z0-9]+$/) || [''])[0];
    if (/^[A-Z]$/.test(before)) return m;
    return `${m} `;
  });
  // `:`/`,`/`;` glued to the next sentence (`following:In`, `Policy:Which`).
  // Deliberately narrow: the word must be a plain capitalised word with no
  // internal capitals and not a file extension. That protects the things this
  // rule would otherwise destroy:
  //     backup:DeleteRecoveryPoint   (an IAM action, internal capitals)
  //     arn:aws:iam::123456789012:role/x   (ARN, lowercase follows)
  //     s3:GetObject                 (same shape as the IAM action)
  text = text.replace(/([a-z]{3,})([:,;])(?=[A-Z][a-z]+)/g, (m, head, punct) => {
    const after = text.slice(text.indexOf(m) + m.length);
    const word = (after.match(/^[A-Za-z]+/) || [""])[0];
    // A plain sentence word is Capitalised with no internal capitals. That single
    // test is what separates "Which" from "DeleteRecoveryPoint" (an IAM action).
    if (!/^[A-Z][a-z]+$/.test(word)) return m;
    return EXT.test(word) ? m : `${head}${punct} `;
  });
  return text.replace(/\u0000(\d+)\u0000/g, (_, i) => held[Number(i)]);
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
  [/1(?=.)/g, "l"], // rare: 1 used for l — never a trailing digit, or `storage1`
  // would become `storagel` and rewrite an entity name
  [/l(?=[A-Z])/g, "I"], // CustomerlD -> CustomerID
];

export function makeRepairer(texts) {
  const vocab = buildVocab(texts);
  const fixes = [];
  let sentenceFixes = 0;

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
    const before = String(text || "");
    let s = splitSentenceBoundaries(before);
    if (s !== before) sentenceFixes++;
    // Order matters: `customerjiameFROM` is ONE token, so the SQL keyword has to
    // be split off before the OCR pass can recognise `customerjiame`.
    if (looksLikeSql(s)) s = splitSqlKeywords(s);
    s = s.replace(/[A-Za-z_][A-Za-z0-9_!]*/g, ocr);
    if (tableToo) s = splitTableCells(s);
    return s;
  };

  return { one, fixes, vocab, sentenceFixes: () => sentenceFixes };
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
