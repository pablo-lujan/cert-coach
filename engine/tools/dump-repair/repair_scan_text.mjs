#!/usr/bin/env node
/**
 * repair_scan_text.mjs — the deterministic half of the scan-damage repair.
 *
 * Two dumps in this workspace were digitised from PDFs: every newline became a
 * space, sentence punctuation disappeared, and the OCR misread characters. The
 * rules in engine/core/text-repair.mjs fix the classes that need no judgement
 * (glued keywords, sentence boundaries, vocabulary-checked OCR glyphs). This
 * tool applies them to the bank and to the raw dumps it was built from, then
 * reports what is still damaged so msi_repair_scan.mjs knows what to send to
 * the local model.
 *
 * Usage
 *   node engine/tools/dump-repair/repair_scan_text.mjs SAPC03            report only
 *   node engine/tools/dump-repair/repair_scan_text.mjs SAPC03 --apply    write
 *   node engine/tools/dump-repair/repair_scan_text.mjs SAPC03 --apply --dry-run-report
 *
 * Guarantees: never touches id, md5, node, domain, answer, verification or
 * progress. Text only, and the raw dumps are repaired with the same rules so a
 * later `ingest` reproduces the fixed text instead of re-breaking it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { makeRepairer } from '../../core/text-repair.mjs';
import { detectScanDamage } from '../../core/scan-repair.mjs';

const args = process.argv.slice(2);
const cert = args.find((a) => !a.startsWith('--'));
if (!cert) {
  console.error('usage: repair_scan_text.mjs <CERT> [--apply]');
  process.exit(1);
}
const apply = args.includes('--apply');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const bankPath = path.join(ROOT, cert, 'bank.json');
const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
const items = Array.isArray(bank) ? bank : bank.items;

/* ---- one repairer over the whole corpus: it needs the whole vocabulary ---- */
const corpus = [];
for (const i of items) {
  corpus.push(i.stem, i.explanation);
  for (const o of i.options || []) corpus.push(o.text);
}
const { one } = makeRepairer(corpus);

const changed = { stems: 0, options: 0, explanations: 0 };
let next = items.map((i) => {
  const stem = one(i.stem || '');
  if (stem !== i.stem) changed.stems++;
  const options = (i.options || []).map((o) => {
    const text = one(o.text || '');
    if (text !== o.text) changed.options++;
    return { ...o, text };
  });
  const explanation = one(i.explanation || '');
  if (explanation !== i.explanation) changed.explanations++;
  return { ...i, stem, options, explanation };
});

/* ---- stage 2 was deleted 2026-12-11, on measurement ----
 * It proposed 230 "fixes" over SAP-C03 by replacing an unknown token with its
 * nearest corpus word (levenshtein <= 2). The judge let them through because
 * "the corpus spells this word far more often" cannot tell a damaged token from
 * a legitimate rare one, and the list was mostly wrong in ways that change
 * meaning: redelivery->delivery, unreplicated->replicated, redacts->reacts,
 * chunking->changing, curated->created, fibre->five, hard-->hand, plus en-GB
 * spelling normalisations (visualise->visualize) that are edits, not repairs.
 * The model pass (msi_repair_scan.mjs) sees the sentence, proposes, and the same
 * judge decides; what it refuses is fixed by hand with `origen: ai` in
 * SCAN_REPAIRS.json. Do not resurrect a dictionary-only resolver.
 */

/* ---- what is left, per item, for the model pass ---- */
const residue = [];
const families = {};
for (const i of next) {
  const d = detectScanDamage([i.stem, ...(i.options || []).map((o) => o.text), i.explanation]);
  if (!d.families.length) continue;
  residue.push({ id: i.id, families: d.families, glued: d.glued });
  for (const f of d.families) families[f] = (families[f] || 0) + 1;
}

console.log(`${cert}: ${items.length} items`);
console.log(`deterministic fixes: ${changed.stems} stems, ${changed.options} option texts, ${changed.explanations} explanations`);
console.log(`still damaged: ${residue.length} items ${JSON.stringify(families)}`);

if (!apply) {
  console.log('report only — pass --apply to write');
  process.exit(0);
}

/* ---- write, atomically, with a backup ---- */
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupDir = path.join(ROOT, '_backups');
fs.mkdirSync(backupDir, { recursive: true });

function writeAtomic(file, data) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file); // a concurrent reader (the console) sees old or new, never half
}

/** Keep the file's own indentation so a text repair is not a whole-file diff. */
function indentOf(file) {
  const head = fs.readFileSync(file, 'utf8').slice(0, 200).split('\n')[1] || '';
  return (head.match(/^\s*/) || ['  '])[0].length || 2;
}
const writeJson = (file, data) => writeAtomic(file, JSON.stringify(data, null, indentOf(file)));

fs.copyFileSync(bankPath, path.join(backupDir, `${cert}-bank-${stamp}.json`));
writeJson(bankPath, next);

/* ---- the raw dumps, so ingest reproduces the fix ---- */
const rawDir = path.join(ROOT, cert, 'raw');
let rawTouched = 0;
if (fs.existsSync(rawDir)) {
  for (const f of fs.readdirSync(rawDir)) {
    if (!f.endsWith('.json')) continue;
    const p = path.join(rawDir, f);
    let dump;
    try { dump = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; }
    const qs = Array.isArray(dump) ? dump : dump.questions;
    if (!Array.isArray(qs)) continue;
    let n = 0;
    for (const q of qs) {
      const r = (v) => {
        if (typeof v !== 'string') return v;
        const out = one(v);
        if (out !== v) n++;
        return out;
      };
      q.question = r(q.question);
      for (const o of q.options || []) o.text = r(o.text);
      q.explanation = r(q.explanation);
    }
    if (n) {
      fs.copyFileSync(p, path.join(backupDir, `${cert}-${f}-${stamp}.json`));
      writeJson(p, dump);
      rawTouched++;
      console.log(`raw: ${f} — ${n} strings repaired`);
    }
  }
}

const ledgerPath = path.join(ROOT, cert, 'SCAN_REPAIRS.json');
const prior = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) : {};
fs.writeFileSync(
  ledgerPath,
  JSON.stringify({ ...prior, deterministic: changed, raw_files: rawTouched, residue, deterministic_at: new Date().toISOString(), resolver: 'engine/tools/dump-repair/repair_scan_text.mjs' }, null, 1),
);
console.log(`wrote ${cert}/bank.json (backup ${path.relative(ROOT, path.join(backupDir, `${cert}-bank-${stamp}.json`))})`);
console.log(`wrote ${cert}/SCAN_REPAIRS.json — ${residue.length} items queued for the model pass`);
