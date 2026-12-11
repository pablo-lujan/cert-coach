#!/usr/bin/env node
/**
 * apply_manual_repairs.mjs — the hand half of the scan-damage repair.
 *
 * The model pass (msi_repair_scan.mjs) proposes and engine/core/scan-repair.mjs
 * decides. What the judge refuses — a word the scanner could not have produced
 * on its own (modem→modern, CLCD→CI/CD, principle→principal) — is fixed here, by
 * hand, one exact substring at a time, and recorded with `origen: ai`.
 *
 * Usage
 *   node engine/tools/dump-repair/apply_manual_repairs.mjs SAPC03           report
 *   node engine/tools/dump-repair/apply_manual_repairs.mjs SAPC03 --apply   write
 *
 * Input: <CERT>/MANUAL_REPAIRS.json — [{ id, field, from, to, why }] where
 * `field` is `stem`, `explanation` or `option:<VALUE>`.
 *
 * Guarantees
 *  - every `from` must occur inside its own field, and is replaced there only;
 *  - never touches id, md5, node, domain, answer, verification or progress;
 *  - the raw dumps get the same substitutions, so an `ingest` reproduces the fix;
 *  - a `from` that no longer occurs is reported and skipped, never guessed at.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const cert = args.find((a) => !a.startsWith('--'));
if (!cert) {
  console.error('usage: apply_manual_repairs.mjs <CERT> [--apply]');
  process.exit(1);
}
const apply = args.includes('--apply');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const bankPath = path.join(ROOT, cert, 'bank.json');
const listPath = path.join(ROOT, cert, 'MANUAL_REPAIRS.json');
const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
const items = Array.isArray(bank) ? bank : bank.items;
const fixes = JSON.parse(fs.readFileSync(listPath, 'utf8'));

const byId = new Map(items.map((i) => [i.id, i]));
const countOf = (haystack, needle) => String(haystack || '').split(needle).length - 1;

const applied = [];
const skipped = [];
const already = [];
for (const fix of fixes) {
  const item = byId.get(fix.id);
  if (!item) { skipped.push({ ...fix, reason: 'no such id' }); continue; }
  const read = () => fix.field === 'stem'
    ? item.stem
    : fix.field === 'explanation'
      ? item.explanation
      : (item.options || []).find((o) => o.value === fix.field.slice(7))?.text;
  const before = read();
  const n = countOf(before, fix.from);
  if (n === 0 && fix.to && countOf(before, fix.to) > 0) { already.push({ ...fix }); continue; }
  if (n !== 1) { skipped.push({ ...fix, reason: n === 0 ? 'text not found' : `ambiguous (${n} occurrences)` }); continue; }
  const after = before.split(fix.from).join(fix.to);
  if (fix.field === 'stem') item.stem = after;
  else if (fix.field === 'explanation') item.explanation = after;
  else item.options = item.options.map((o) => (o.value === fix.field.slice(7) ? { ...o, text: after } : o));
  applied.push({ id: fix.id, field: fix.field, from: fix.from, to: fix.to, why: fix.why, origen: 'ai' });
}

console.log(`${cert}: ${fixes.length} hand fixes — ${applied.length} applied, ${already.length} already in place, ${skipped.length} skipped`);
if (already.length) console.log(`  (${already.length} already applied — an idempotent re-run)`);
for (const s of skipped) console.log(`  SKIPPED ${s.id} ${s.field}: ${s.reason} — ${s.from}`);

if (!apply) {
  console.log('report only — pass --apply to write');
  process.exit(skipped.length ? 1 : 0);
}

/* ---- write, atomically, with a backup, keeping the file's own indentation ---- */
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupDir = path.join(ROOT, '_backups');
fs.mkdirSync(backupDir, { recursive: true });
const writeAtomic = (file, data) => {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
};
const indentOf = (file) => {
  const head = fs.readFileSync(file, 'utf8').slice(0, 200).split('\n')[1] || '';
  return (head.match(/^\s*/) || ['  '])[0].length || 2;
};
const writeJson = (file, data) => writeAtomic(file, JSON.stringify(data, null, indentOf(file)));

fs.copyFileSync(bankPath, path.join(backupDir, `${cert}-bank-manual-${stamp}.json`));
writeJson(bankPath, bank);

/* ---- the raw dumps, so ingest reproduces the fix ---- */
const rawDir = path.join(ROOT, cert, 'raw');
let rawStrings = 0;
if (fs.existsSync(rawDir)) {
  for (const f of fs.readdirSync(rawDir)) {
    if (!f.endsWith('.json')) continue;
    const p = path.join(rawDir, f);
    let dump;
    try { dump = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; }
    const qs = Array.isArray(dump) ? dump : dump.questions;
    if (!Array.isArray(qs)) continue;
    let n = 0;
    const sub = (v) => {
      if (typeof v !== 'string') return v;
      let out = v;
      for (const fix of fixes) {
        /* A one-word `from` would lose its anchor and match everywhere (the
         * model half learned this the hard way: "class" → "class."). Every entry
         * here is a phrase; anything shorter is refused rather than sprayed. */
        if (!/\s/.test(fix.from.trim()) && fix.from.length < 12) continue;
        if (out.includes(fix.from)) { out = out.split(fix.from).join(fix.to); n++; }
      }
      return out;
    };
    for (const q of qs) {
      q.question = sub(q.question);
      for (const o of q.options || []) o.text = sub(o.text);
      q.explanation = sub(q.explanation);
    }
    if (n) {
      fs.copyFileSync(p, path.join(backupDir, `${cert}-${f}-manual-${stamp}.json`));
      writeJson(p, dump);
      rawStrings += n;
      console.log(`raw: ${f} — ${n} strings repaired`);
    }
  }
}

/* ---- ledger ---- */
const ledgerPath = path.join(ROOT, cert, 'SCAN_REPAIRS.json');
const ledger = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) : {};
const inBank = new Set([...applied, ...already].map((m) => `${m.id}|${m.field}|${m.from}`));
/* The list file is the record: every hand fix it names, with its state in the bank. */
ledger.manual = fixes.map((f) => ({
  id: f.id, field: f.field, from: f.from, to: f.to, why: f.why, origen: 'ai',
  state: inBank.has(`${f.id}|${f.field}|${f.from}`) ? 'in bank' : 'pending',
}));
ledger.manual_raw_strings = rawStrings;
ledger.manual_at = new Date().toISOString();
ledger.manual_resolver = 'engine/tools/dump-repair/apply_manual_repairs.mjs';
fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 1));

console.log(`wrote ${cert}/bank.json and ${applied.length} ledger entries (origen: ai)`);
