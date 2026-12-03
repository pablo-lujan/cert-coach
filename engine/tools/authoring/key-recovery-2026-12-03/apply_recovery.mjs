#!/usr/bin/env node
/**
 * Apply the certified key-recovery batches to DP600/bank.json.
 *
 * Only items that pass the structural checks are applied; the interactive items are
 * rebuilt with flags:[...,"reconstructed_from_vision"] so ingest preserves the
 * options/answer/type across a future rebuild (see ingest.mjs:452).
 *
 * Coach corrections on top of the drafted JSON:
 *  - q_a1faf58c: the recorded key's 2nd value is impossible against the sheet's own
 *    schema (Address has no CustomerID) -> the Address join predicate is A.AddressID = CA.AddressID.
 *  - q_1b350b26, q_f2c50cdf: the draft emitted no `blanks`; their option lists were
 *    recorded verbatim in the draft's evidence field and are rebuilt from there.
 *  - q_0e2185cc: the renderer's build-list must be a permutation of all options, so the
 *    two unused candidates move to the explanation as confusors.
 *  - q_bb0e804a: HELD (the exhibit's shown selection contradicts the recorded key).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BANK = "DP600/bank.json";
// One-off tool: the drafts sit beside this script.
const dir = path.dirname(fileURLToPath(import.meta.url));
const NOW = new Date().toISOString();

const HOLD = new Set(["q_bb0e804a5fb168f9f36e7e007d2d4551"]);

const drafts = new Map();
for (const f of ["key-recovery-A", "key-recovery-B", "key-recovery-C", "key-recovery-D"]) {
  for (const it of JSON.parse(fs.readFileSync(`${dir}/${f}.json`, "utf8"))) drafts.set(it.id, it);
}

// ---- coach corrections -----------------------------------------------------
const a1 = drafts.get("q_a1faf58ca05fe9692341548685f5e943");
a1.answer = ["left outer join", "A.AddressID = CA.AddressID"];
a1.note_correction =
  "CORRECTED the previously recorded key ('C.CustomerID = A.CustomerID'), which is impossible against the sheet's own schema: the Address table has no CustomerID column, and the join is between Address and CustomerAddress, so the predicate is A.AddressID = CA.AddressID.";

const b1 = drafts.get("q_1b350b2694bcf09a96f36d8d9fcafc26");
b1.blanks = [
  { options: ["BEGIN", "BEGIN DISTRIBUTED TRANSACTION", "SET"].map((v) => ({ value: v, text: v })) },
  { options: ["DISTINCT", "GROUP BY", "TOP (100) PERCENT WITH TIES"].map((v) => ({ value: v, text: v })) },
];

const f2 = drafts.get("q_f2c50cdf134a72ef3afe107782049fad");
f2.answer = ["Top (3)", "GROUP BY company", "ORDER BY sum(tripDistance)"];
f2.blanks = [
  { options: ["FETCH NEXT 3 ROWS ONLY", "Limit (3)", "Top (3)"].map((v) => ({ value: v, text: v })) },
  { options: ["GROUP BY company", "GROUP BY TaxiCompany", "ORDER BY tripDistance"].map((v) => ({ value: v, text: v })) },
  { options: ["GROUP BY sum(tripDistance)", "ORDER BY tripDistance", "ORDER BY sum(tripDistance)"].map((v) => ({ value: v, text: v })) },
];
f2.note_correction =
  "Blank 3's option set is partially legible in the exhibit; its two distractors are read literally and the selected value (ORDER BY sum(tripDistance)) is literal from the final statement. Marked medium confidence.";

const bl = drafts.get("q_0e2185cce390807eac4f0b4a2eb50610");
const STEPS = [
  "Group by CustomerID and calculate the max version date per customer ID.",
  "Filter the query where the version date value equals the max version date value.",
  "Remove duplicates based on CustomerID.",
  "Remove the max version date column.",
];
bl.options = STEPS.map((v) => ({ value: v, text: v }));
bl.answer = STEPS;
const DROPPED = [
  "Expand the All Rows detail column.",
  "Group by CustomerID, use the All Rows operation, and calculate the max version date per customer ID.",
];

// ---- structural check (must pass before writing) ---------------------------
const vals = (arr) => (arr || []).map((o) => (typeof o === "string" ? o : o.value));
function check(it) {
  const errs = [];
  const a = it.answer || [];
  if (it.type === "dropdown") {
    const b = it.blanks || [];
    const bopts = (i) => vals((b[i] && (b[i].options || b[i])) || []);
    if (!b.length) errs.push("no blanks");
    if (a.length !== b.length) errs.push(`answer ${a.length} != blanks ${b.length}`);
    a.forEach((v, i) => { if (!bopts(i).includes(v)) errs.push(`answer[${i}] "${v}" not in blank ${i + 1} (${bopts(i).join(" | ").slice(0, 60)})`); });
    const m = (String(it.stem).match(/\[(\d+)\]/g) || []).length;
    if (m !== b.length) errs.push(`stem markers ${m} != blanks ${b.length}`);
  } else if (it.type === "yes_no_table") {
    if (a.length !== (it.rows || []).length) errs.push("answer/rows length");
    a.forEach((v) => { if (!vals(it.options).includes(v)) errs.push(`answer ${v} not an option`); });
  } else if (it.type === "build-list") {
    if (a.slice().sort().join("§") !== vals(it.options).slice().sort().join("§")) errs.push("not a permutation");
  } else if (it.type === "drag-drop") {
    if (a.length !== vals(it.options).length) errs.push(`answer ${a.length} != options ${vals(it.options).length}`);
    a.forEach((v) => { if (!vals(it.targets).includes(v)) errs.push(`answer ${v} not a target`); });
  }
  return errs;
}

// ---- explanations for the two items whose dump carried none -----------------
const FILL = {
  "q_79b30101faf0857faf4421d5ffc26734":
    "Answer: ROW_NUMBER() and WHERE X = 1\n\n" +
    "The tell: keep the latest row per key → number the rows per key, newest first, then keep only the first of each.\n\n" +
    "Why the others are wrong:\n" +
    "  (A) RANK() / DENSE_RANK() — they give ties the same number, so two rows updated in the same instant would both survive.\n" +
    "  (B) Keeping the whole result — it returns every version, not the latest per key.\n\n" +
    "Rule to remember: latest-row-per-key = ROW_NUMBER() OVER (PARTITION BY <key> ORDER BY <date> DESC) and keep rows WHERE the row number = 1.",
  "q_d01e59366d1990a2df5eaf6e70452970":
    "Answer: Fact table = Sales; relationship = Many-to-one\n\n" +
    "The tell: which table holds the transactions, and how it relates to a dimension → the fact table (Sales) joins to a dimension many-to-one (many fact rows to one dimension row).\n\n" +
    "Why the others are wrong:\n" +
    "  (A) A dimension as the fact table — Stores/Customers describe entities, they do not hold the transactions.\n" +
    "  (B) One-to-many — the direction is backwards: it is the fact side that is the 'many'.\n\n" +
    "Rule to remember: a star schema puts the transactions in the fact table, and the fact relates to each dimension many-to-one.",
};

const bank = JSON.parse(fs.readFileSync(BANK, "utf8"));
const items = Array.isArray(bank) ? bank : Object.values(bank);
let applied = 0;
for (const q of items) {
  if (!drafts.has(q.id)) continue;
  if (HOLD.has(q.id)) { console.log("HOLD " + q.id.slice(2, 10) + " (exhibit contradicts the recorded key)"); continue; }
  const d = drafts.get(q.id);
  const errs = check(d);
  if (errs.length) { console.log("SKIP " + q.id.slice(2, 10) + ": " + errs.join("; ")); continue; }

  q.type = d.type;
  q.gradeable = true;
  q.stem = d.stem;
  if (d.type === "dropdown") q.blanks = (d.blanks || []).map((b) => (b && b.options ? b : { options: b }));
  if (d.type === "yes_no_table") { q.rows = d.rows; q.options = d.options; }
  if (d.type === "build-list") q.options = d.options;
  if (d.type === "drag-drop") { q.options = d.options; q.targets = d.targets; }
  q.answer = d.answer;
  if (FILL[d.id] && !String(q.explanation || "").trim()) q.explanation = FILL[d.id];
  q.flags = [...new Set([...(q.flags || []), "reconstructed_from_vision"])];
  q.vision = { ...(q.vision || {}), reconstructed_options: true, source: "sheet contact sheet", at: NOW };
  if (d.note_correction) q.explanation = String(q.explanation || "") + "\n\n" + d.note_correction;
  if (d.type === "build-list") {
    q.explanation = String(q.explanation || "") + "\n\nTwo of the offered actions are never used: \"" + DROPPED[0] + "\" and \"" + DROPPED[1] + "\".";
  }
  q.verification = {
    ...(q.verification || {}),
    status: "confirmed",
    note:
      "Answer area rebuilt from the item's exhibit contact sheet by a vision pass (2026-12-03); the key is the final-state selection shown in the sheet's last panel." +
      (d.note_correction ? " " + d.note_correction : ""),
    confidence: d.confidence === "high" ? "high" : "medium",
    checked_at: NOW,
    pass: "vision-key-recovery",
  };
  applied++;
}
fs.writeFileSync(BANK, JSON.stringify(bank, null, 2) + "\n");
console.log(`applied ${applied} items`);
