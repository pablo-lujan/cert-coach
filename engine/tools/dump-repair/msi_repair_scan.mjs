#!/usr/bin/env node
/**
 * msi_repair_scan.mjs — the model half of the scan-damage repair.
 *
 * Runs on the MSI's local Ollama (free, no key): qwen3.5:9b-64k reads a question
 * whose text lost spaces, sentence stops and characters to a PDF scan, and
 * proposes the repaired text. The proposal is then judged word by word by
 * engine/core/scan-repair.mjs: only edits that a scanner could physically have
 * made are kept (spacing, punctuation, case, OCR character confusion, a
 * misread word that the corpus spells another way far more often). Everything
 * else — a paraphrase, an added clause, a deleted option, a pluralisation — is
 * refused and the original words stand.
 *
 * The answer key is never sent to the model and never written by this tool.
 *
 * Usage
 *   node engine/tools/dump-repair/msi_repair_scan.mjs SAPC03 --propose            all residue
 *   node engine/tools/dump-repair/msi_repair_scan.mjs SAPC03 --propose --limit 5  a pilot
 *   node engine/tools/dump-repair/msi_repair_scan.mjs SAPC03 --apply <proposals.json>
 *
 * Env: CERT_COACH_MSI (default http://100.113.248.17:11434), CERT_COACH_MSI_MODEL
 * (default qwen3.5:9b-64k). The proposals file is rewritten after every item, so
 * a crash costs one question and a relaunch resumes where it stopped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { makeRepairer } from '../../core/text-repair.mjs';
import { detectScanDamage, buildWordFrequency, reconcile, deterministicPass } from '../../core/scan-repair.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const args = process.argv.slice(2);
const cert = args.find((a) => !a.startsWith('--'));
const flag = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : fallback;
};
const MSI = process.env.CERT_COACH_MSI || 'http://100.113.248.17:11434';
const MODEL = process.env.CERT_COACH_MSI_MODEL || 'qwen3.5:9b-64k';
const limit = Number(flag('--limit', 0)) || Infinity;
const proposalsPath = flag('--out') || path.join(ROOT, cert, 'SCAN_REPAIR_PROPOSALS.json');

if (!cert) {
  console.error('usage: msi_repair_scan.mjs <CERT> --propose [--limit N] | --apply <file>');
  process.exit(1);
}

const bankPath = path.join(ROOT, cert, 'bank.json');
const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
const items = Array.isArray(bank) ? bank : bank.items;

/* ---------- apply mode: merge a reviewed proposals file ---------- */
if (args.includes('--apply')) {
  const file = flag('--apply');
  const prop = JSON.parse(fs.readFileSync(file, 'utf8'));
  const byId = new Map(prop.items.map((p) => [p.id, p]));
  let touched = 0;
  const ledger = [];
  const merged = items.map((i) => {
    const p = byId.get(i.id);
    if (!p || !p.fields) return i;
    const next = { ...i };
    const changes = [];
    for (const f of p.fields) {
      if (!f.accepted.length) continue;
      if (f.field === 'stem') next.stem = f.text;
      else if (f.field === 'explanation') next.explanation = f.text;
      else if (f.field.startsWith('option:')) {
        const v = f.field.slice(7);
        next.options = next.options.map((o) => (o.value === v ? { ...o, text: f.text } : o));
      }
      for (const a of f.accepted) changes.push({ field: f.field, from: a.from, to: a.to, why: a.why });
    }
    if (changes.length) { touched++; ledger.push({ id: i.id, changes }); }
    return next;
  });
  const stamp = new Date().toISOString();
  fs.mkdirSync(path.join(ROOT, '_backups'), { recursive: true });
  fs.copyFileSync(bankPath, path.join(ROOT, '_backups', `${cert}-bank-before-msi-${stamp.replace(/[:.]/g, '-')}.json`));
  /* Keep the file's own indentation: a text repair is not a whole-file diff. */
  const head = fs.readFileSync(bankPath, 'utf8').slice(0, 200).split('\n')[1] || '';
  const indent = (head.match(/^\s*/) || ['  '])[0].length || 2;
  const tmp = `${bankPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(merged, null, indent));
  fs.renameSync(tmp, bankPath);

  /* The raw dumps are NOT replayed from here. An accepted edit is one run of
   * chunks out of a sentence, and replaying it as a global substring loses the
   * anchor: a punctuation repair whose run was the bare word "class" matched
   * every "class" in the dump and appended a period to each. The raw dumps are
   * repaired by repair_scan_text.mjs instead, whose rules are context-free by
   * construction (glued keywords, sentence boundaries, vocabulary-checked OCR
   * glyphs) and therefore safe to apply to every string. A re-ingest therefore
   * reproduces the deterministic repairs, not the model's. */

  const ledgerPath = path.join(ROOT, cert, 'SCAN_REPAIRS.json');
  const prior = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) : {};
  fs.writeFileSync(ledgerPath, JSON.stringify({
    ...prior,
    cert, model: prop.model, applied_at: stamp, source: path.basename(file),
    items_touched: touched, changes: ledger,
    refused_total: prop.items.reduce((n, p) => n + (p.fields || []).reduce((m, f) => m + f.rejected.length, 0), 0),
    resolver: 'engine/tools/dump-repair/msi_repair_scan.mjs',
  }, null, 1));
  console.log(`${cert}: ${touched} items repaired from ${path.basename(file)}; ${ledger.reduce((n, l) => n + l.changes.length, 0)} accepted edits written; ledger in ${cert}/SCAN_REPAIRS.json`);
  process.exit(0);
}

/* ---------- propose mode ---------- */
const corpus = [];
for (const i of items) { corpus.push(i.stem, i.explanation); for (const o of i.options || []) corpus.push(o.text); }
const { one } = makeRepairer(corpus);
const freq = buildWordFrequency(corpus);

// Always start from the deterministic text, so the model never sees damage the
// rules could already have fixed.
const det = new Map(deterministicPass(items, { one }).map((d) => [d.id, d]));

const queue = [];
for (const i of items) {
  const d = det.get(i.id);
  const damage = detectScanDamage([d.stem, ...d.options.map((o) => o.text), d.explanation]);
  if (damage.families.length) queue.push({ item: i, det: d, damage });
}
console.log(`${cert}: ${queue.length} items carry residue; model ${MODEL} at ${MSI}`);

const proposals = fs.existsSync(proposalsPath)
  ? JSON.parse(fs.readFileSync(proposalsPath, 'utf8'))
  : { cert, model: MODEL, msi: MSI, created_at: new Date().toISOString(), items: [] };
const done = new Set(proposals.items.map((p) => p.id));

const SYS = `You repair OCR and PDF-scanning damage in AWS certification exam questions.
The damage is physical only: spaces lost between words, missing sentence punctuation, and characters misread (I for 1, l for 1, O for 0, B for 8, S for 5, T for 7, lowercase c for C, a lowercase letter where the start of a sentence should be capital).
Also merge words that a scan fused together where they read as two words ("on-premisesenvironmentThe" -> "on-premises environment. The"), and fix misread service names (NL B -> NLB, us-east-I -> us-east-1, cloudWatch -> CloudWatch).
Rules: never reword, never add or remove a fact, never change the technical meaning, never reorder options, keep the same option letters and the same number of options.
Output JSON only: {"stem":"...","options":[{"value":"A","text":"..."}],"explanation":"..."}`;

async function proposeFor(entry) {
  const d = entry.det;
  const body = {
    model: MODEL, stream: false, think: false, format: 'json',
    options: { temperature: 0, num_ctx: 8192, num_predict: 1600 },
    messages: [
      { role: 'system', content: SYS },
      { role: 'user', content: JSON.stringify({
        stem: d.stem,
        options: d.options.map((o) => ({ value: o.value, text: o.text })),
        explanation: d.explanation || '',
      }, null, 1) },
    ],
  };
  const res = await fetch(`${MSI}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`MSI ${res.status}`);
  const j = await res.json();
  const raw = (j.message && j.message.content || '').trim();
  const out = JSON.parse(raw);
  const fields = [];
  const judge = (field, oldText, newText) => {
    if (typeof newText !== 'string' || !newText.trim()) return;
    const v = reconcile(oldText, newText, freq);
    if (v.accepted.length || v.rejected.length) fields.push({ field, text: v.text, accepted: v.accepted, rejected: v.rejected });
  };
  judge('stem', d.stem, out.stem);
  const opts = Array.isArray(out.options) ? out.options : [];
  for (const o of d.options) {
    const n = opts.find((x) => x && x.value === o.value);
    if (n) judge(`option:${o.value}`, o.text, n.text);
  }
  if (d.explanation) judge('explanation', d.explanation, out.explanation);
  return { id: entry.item.id, families: entry.damage.families, proposed: out, fields, tokens: j.eval_count || null };
}

const save = () => {
  const tmp = `${proposalsPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(proposals, null, 1));
  fs.renameSync(tmp, proposalsPath);
};

let n = 0, refused = 0, accepted = 0;
for (const entry of queue) {
  if (done.has(entry.item.id)) continue;
  if (n >= limit) break;
  const t0 = Date.now();
  try {
    const p = await proposeFor(entry);
    p.seconds = Number(((Date.now() - t0) / 1000).toFixed(1));
    proposals.items.push(p);
    const a = p.fields.reduce((s, f) => s + f.accepted.length, 0);
    const r = p.fields.reduce((s, f) => s + f.rejected.length, 0);
    accepted += a; refused += r; n++;
    save();
    console.log(`${n}/${Math.min(queue.length - done.size, limit === Infinity ? queue.length : limit)} ${entry.item.id} ${p.seconds}s accepted ${a} refused ${r}`);
  } catch (e) {
    console.log(`FAILED ${entry.item.id}: ${e.message} — kept the original, not retried`);
  }
}
console.log(`\n${n} items proposed · ${accepted} edits accepted · ${refused} refused`);
console.log(`proposals: ${path.relative(ROOT, proposalsPath)}`);
console.log(`next: review the refusals, then --apply ${path.relative(ROOT, proposalsPath)}`);
