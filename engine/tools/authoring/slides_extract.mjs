#!/usr/bin/env node
// slides_extract.mjs — turn a licensed course slide PDF into study artefacts for one cert workspace.
//
//   node engine/tools/authoring/slides_extract.mjs --pdf <file.pdf> --cert SAPC03 [--out <dir>]
//                                                    [--scale 1.5] [--no-images]
//
// Emits, under <CERT>/research/slides/  (LICENSED COURSE CONTENT — git-fenced, never shipped):
//   images/slide-NNNN.png   one faithful render per page (diagrams included)
//   index.json              per slide: page, section, kind, node, title, text, image
//   slides-text.md          the whole deck as text, grouped by concept node
//   deck.html               self-contained study deck: node-ordered, searchable, images inline
// and, one level up, the TRACKED map (no licensed text):
//   <CERT>/research/slides-mapping.md
//
// Deps live outside the repo (no native dep in package.json):
//   npm i --prefix "$TMPDIR/pdfrender" pdfjs-dist@3.11.174 canvas
//   NODE_PATH="$TMPDIR/pdfrender/node_modules" node engine/tools/authoring/slides_extract.mjs ...
// Rendering needs a text extractor on PATH (pdftotext, poppler).
//
// Rules this tool obeys (see certs/AGENTS.md): the deck is study material, never an answer key;
// it is licensed to the learner for personal study only; where a slide and an official AWS doc
// disagree, the doc wins.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? (argv[i + 1] ?? true) : d; };
const has = (n) => argv.includes('--' + n);

const pdf = arg('pdf');
const cert = arg('cert');
if (!pdf || !cert) { console.error('usage: --pdf <file> --cert <CERT> [--out dir] [--scale 1.5] [--no-images]'); process.exit(2); }
const repo = process.cwd();
const certDir = path.join(repo, cert);
const outDir = arg('out') || path.join(certDir, 'research', 'slides');
const scale = parseFloat(arg('scale', '1.5'));
// Rebuild metadata, map and deck without re-rendering PNGs; images must already exist.
const skipImages = has('no-images');

// ---- blueprint nodes -------------------------------------------------------
const dag = JSON.parse(fs.readFileSync(path.join(certDir, 'dag.json'), 'utf8'));
const nodes = dag.nodes || dag;
const NODE = new Map(nodes.map(n => [n.id, n]));
const KW = new Map(nodes.map(n => [n.id, (n.keywords || []).map(k => k.toLowerCase())]));

// Section of the course -> the node(s) a slide in it can plausibly land on. Order = priority
// for the no-keyword default. This is a routing prior, not a judgement about the material.
const SECTION_NODES = {
  'Identity & Federation': ['identity_security', 'multiaccount_governance', 'encryption_kms'],
  'Security': ['encryption_kms', 'multiaccount_governance', 'identity_security', 'compliance', 'arch_cloud_design', 'network_arch'],
  'Compute & Load Balancing': ['arch_cloud_design', 'network_arch', 'pricing_models', 'disaster_recovery', 'observability'],
  'Storage': ['data_storage_db', 'storage_db_cost', 'migration_strategies'],
  'Caching': ['data_storage_db', 'network_arch', 'arch_cloud_design'],
  'Databases': ['data_storage_db', 'arch_cloud_design', 'storage_db_cost'],
  'Service Communication': ['arch_cloud_design', 'network_arch'],
  'Data Engineering': ['data_storage_db', 'arch_cloud_design'],
  'Monitoring': ['observability', 'operational_automation', 'ai_ml_integration'],
  'Deployment & Instance Management': ['iac', 'operational_automation', 'cicd_devsecops', 'arch_cloud_design'],
  'Cost Control': ['cost_allocation', 'pricing_models', 'storage_db_cost', 'network_cost'],
  'Migrations': ['migration_strategies', 'hybrid_integration', 'disaster_recovery', 'data_storage_db'],
  'Amazon VPC': ['network_arch', 'hybrid_integration'],
  'Machine Learning': ['ai_ml_integration'],
  'Other Services': ['arch_cloud_design', 'cicd_devsecops', 'iac', 'identity_security', 'data_storage_db', 'observability'],
  'Exam Preparation': ['arch_cloud_design', 'identity_security', 'multiaccount_governance', 'network_arch', 'data_storage_db', 'encryption_kms', 'compliance', 'observability', 'cost_allocation', 'disaster_recovery', 'migration_strategies'],
};

// ---- 1. text ---------------------------------------------------------------
// pdftotext ships inside a WindowsApps package dir on this machine and Node gets EPERM trying to
// spawn it, so the text can be pre-extracted from the shell:  pdftotext -layout <pdf> <txt>
const tmpTxt = arg('text') || path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', `slides-${cert}.txt`);
if (!arg('text')) {
  console.log('· pdftotext');
  const pt = spawnSync('pdftotext', ['-layout', pdf, tmpTxt], { encoding: 'utf8' });
  if (pt.status !== 0) {
    console.error('pdftotext failed (%s). Pre-extract it and pass --text <file> instead.', pt.error || pt.stderr);
    process.exit(1);
  }
} else { console.log('· text:', tmpTxt); }
const rawPages = fs.readFileSync(tmpTxt, 'latin1').split('\f');
if (rawPages.length && !rawPages[rawPages.length - 1].trim()) rawPages.pop();

const HDR = /NOT FOR DISTRIBUTION[^\n]*?datacumulus\.com/;
function clean(pg) {
  const out = [];
  for (const l of pg.replace(/\r\n/g, '\n').split('\n')) {
    let s = l.replace(/\s+$/, '');
    if (!s.trim()) continue;
    if (s.includes('NOT FOR DISTRIBUTION')) { s = s.replace(HDR, '').replace(/\s+$/, ''); if (!s.trim()) continue; }
    if (/^\s*©\s*Stephane Maarek\s*$/.test(s) || /^\s*©\s*Stephane Maarek\s+www\./.test(s)) continue;
    out.push(s);
  }
  return out;
}
const pages = rawPages.map((p, i) => ({ page: i + 1, lines: clean(p) }));
console.log(`  ${pages.length} pages`);

// ---- 2. sections (divider pages) -------------------------------------------
const toc = pages.slice(2, 4).flatMap(p => p.lines)
  .map(l => l.trim().replace(/^[·•]\s*/, '').trim())
  .filter(l => l && !/^Table of Contents/.test(l));
const sectionNames = [...toc];
const dividers = [];
for (const p of pages) {
  if (p.lines.length > 4) continue;
  const joined = p.lines.map(l => l.trim()).join(' ').replace(/\s+/g, ' ').trim();
  const hit = sectionNames.find(s => joined.startsWith(s) && joined.length < s.length + 30);
  if (hit) dividers.push({ page: p.page, name: hit });
}
dividers.sort((a, b) => a.page - b.page);
const sectionOf = (page) => { let s = 'Front matter'; for (const d of dividers) { if (page >= d.page) s = d.name; else break; } return s; };
console.log('· sections:', dividers.length, dividers.map(d => `${d.page}:${d.name}`).join(' '));

// ---- 3. classify -----------------------------------------------------------
const DIVIDER_PAGES = new Set(dividers.map(d => d.page));
const kwRe = (kw) => new RegExp('(?<![a-z0-9])' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])', 'g');
function kwScore(nodeId, text, title) {
  let s = 0; const low = text.toLowerCase(), lt = title.toLowerCase();
  for (const kw of KW.get(nodeId) || []) {
    const n = (low.match(kwRe(kw)) || []).length;
    if (n) { s += n; if (lt.includes(kw)) s += 3; }
  }
  return s;
}
function kindOf(sl) {
  if (DIVIDER_PAGES.has(sl.page)) return 'divider';
  const t = sl.title;
  if (/^Question \d+/.test(t)) return /diagram|Architecture/i.test(t) ? 'question-diagram' : 'question';
  if (/^Option [A-F]/.test(t)) return 'answer-option';
  if (/diagram|architecture /i.test(t)) return 'diagram';
  return 'content';
}
const slides = pages.map(p => {
  const title = (p.lines[0] || '').trim();
  const text = p.lines.join('\n');
  const section = sectionOf(p.page);
  const kind = kindOf({ page: p.page, title });
  let node = null, score = 0;
  const cands = kind === 'divider' ? null : SECTION_NODES[section];
  if (cands) {
    for (const n of cands) { const v = kwScore(n, text, title); if (v > score) { score = v; node = n; } }
    if (!node) node = cands[0];
  }
  return { page: p.page, section, kind, node, title, node_score: score, text,
           image: `images/slide-${String(p.page).padStart(4, '0')}.png` };
});
fs.mkdirSync(outDir, { recursive: true });

// ---- 4. render -------------------------------------------------------------
if (!skipImages) {
  console.log('· render', scale + 'x');
  const require = createRequire(import.meta.url);
  const pdfjs = require('pdfjs-dist/legacy/build/pdf.js');
  const { createCanvas } = require('canvas');
  class CF { create(w, h) { const c = createCanvas(w, h); return { canvas: c, context: c.getContext('2d') }; }
             reset(cc, w, h) { cc.canvas.width = w; cc.canvas.height = h; }
             destroy(cc) { cc.canvas.width = 0; cc.canvas.height = 0; } }
  const imgDir = path.join(outDir, 'images'); fs.mkdirSync(imgDir, { recursive: true });
  const data = new Uint8Array(fs.readFileSync(pdf));
  const doc = await pdfjs.getDocument({ data, canvasFactory: new CF() }).promise;
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale });
    const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    fs.writeFileSync(path.join(imgDir, `slide-${String(n).padStart(4, '0')}.png`), canvas.toBuffer('image/png'));
    if (n % 100 === 0 || n === doc.numPages) console.log('   ..', n, '/', doc.numPages);
  }
}

// ---- 5. artefacts ----------------------------------------------------------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const byNode = new Map(nodes.map(n => [n.id, []]));
const unassigned = [];
for (const s of slides) (s.node && byNode.has(s.node) ? byNode.get(s.node) : unassigned).push(s);

fs.writeFileSync(path.join(outDir, 'index.json'),
  JSON.stringify({ source: path.basename(pdf), pages: slides.length, generated: new Date().toISOString(), slides }, null, 1));

// text digest
{
  const L = [`# ${cert} — course slides as text (licensed course material, personal study only)`,
             ``, `Source: \`${path.basename(pdf)}\` · ${slides.length} slides · generated ${new Date().toISOString().slice(0, 10)}`,
             ``, `Grouped by concept node. Diagram *labels* survive here; the diagram itself is in \`images/\` and \`deck.html\`.`, ``];
  for (const n of nodes) {
    const ss = byNode.get(n.id); if (!ss.length) continue;
    L.push(`## ${n.id} — ${n.title} (${n.domain}) · ${ss.length} slides`, '');
    for (const s of ss) L.push(`### p${s.page} — ${s.title || '(untitled)'}  \`[${s.kind}]\``, '', '```', s.text, '```', '');
  }
  if (unassigned.length) {
    L.push(`## (front matter / dividers / unassigned) · ${unassigned.length} slides`, '');
    for (const s of unassigned) L.push(`### p${s.page} — ${s.title || '(untitled)'}  \`[${s.kind}]\``, '', '```', s.text, '```', '');
  }
  fs.writeFileSync(path.join(outDir, 'slides-text.md'), L.join('\n'));
}

// study deck
{
  const nav = nodes.filter(n => byNode.get(n.id).length)
    .map(n => `<a href="#${n.id}">${esc(n.title)} <b>${byNode.get(n.id).length}</b></a>`).join('');
  const sections = nodes.filter(n => byNode.get(n.id).length).map(n => {
    const cards = byNode.get(n.id).map(s => `<figure class="s" data-t="${esc((s.title + ' ' + s.text).toLowerCase())}">
<figcaption>p${s.page} · <span class="k">${s.kind}</span></figcaption>
${s.image ? `<img loading="lazy" src="${s.image}" alt="">` : ''}
<pre>${esc(s.text)}</pre></figure>`).join('\n');
    return `<section id="${n.id}"><h2>${esc(n.title)} <span class="d">${n.domain}</span> <span class="c">${byNode.get(n.id).length} slides</span></h2>${cards}</section>`;
  }).join('\n');
  fs.writeFileSync(path.join(outDir, 'deck.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${cert} slide deck — course study deck</title><style>
:root{color-scheme:dark}body{margin:0;font:14px/1.5 system-ui,Segoe UI,sans-serif;background:#14181d;color:#e6eaee}
header{position:sticky;top:0;background:#1b2027;padding:8px 16px;border-bottom:1px solid #2c3540;z-index:9}
h1{font-size:15px;margin:0 0 4px}.lic{color:#f0a;font-size:11px;line-height:1.35}
input{width:100%;max-width:380px;padding:5px 8px;background:#0f1318;color:inherit;border:1px solid #2c3540;border-radius:6px;font-size:12px}
nav{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;max-height:74px;overflow:auto}
nav a{background:#232a33;color:#cfe3ff;text-decoration:none;padding:2px 7px;border-radius:10px;font-size:11px;white-space:nowrap}
nav a b{color:#8fb2ff}main{padding:16px;max-width:1180px;margin:auto}
h2{margin:28px 0 10px;font-size:18px;border-bottom:1px solid #2c3540;padding-bottom:5px;scroll-margin-top:150px}
h2 .d{font-size:12px;color:#8fb2ff}h2 .c{font-size:12px;color:#8a97a4;float:right}
figure.s{margin:0 0 16px;background:#1b2027;border:1px solid #2c3540;border-radius:8px;overflow:hidden;scroll-margin-top:150px}
figcaption{padding:6px 10px;font-size:12px;color:#8a97a4;border-bottom:1px solid #2c3540}.k{color:#ffd479}
figure.s img{display:block;width:100%;height:auto;background:#fff}
pre{margin:0;padding:10px;white-space:pre-wrap;font:12px/1.45 ui-monospace,Consolas,monospace;color:#c9d4de;border-top:1px solid #2c3540;max-height:260px;overflow:auto}
.hide{display:none}</style></head><body>
<header><h1>${cert} — course slide deck</h1>
<div class="lic">Licensed course material (Stéphane Maarek / DataCumulus) — personal study only, never redistributed, never an answer key. Where a slide contradicts an official AWS doc, the doc wins.</div>
<input id="q" placeholder="filter slides by text… (e.g. transit gateway, SCP, DAC)">
<nav>${nav}</nav></header><main>${sections}</main>
<script>const q=document.getElementById('q');q.addEventListener('input',()=>{const v=q.value.toLowerCase();
document.querySelectorAll('figure.s').forEach(f=>f.classList.toggle('hide',v&&!f.dataset.t.includes(v)));
document.querySelectorAll('section').forEach(s=>{const any=[...s.querySelectorAll('figure.s')].some(f=>!f.classList.contains('hide'));s.classList.toggle('hide',!any);});});</script>
</body></html>`);
}

// tracked map (metadata only — no licensed text)
{
  const perNode = nodes.map(n => ({ id: n.id, title: n.title, domain: n.domain, total: byNode.get(n.id).length,
    kinds: byNode.get(n.id).reduce((a, s) => (a[s.kind] = (a[s.kind] || 0) + 1, a), {}) }));
  const L = [`# SAP-C03 course slides → concept-node map`, '',
    `**Source:** \`${path.basename(pdf)}\` — Stéphane Maarek / DataCumulus, *Ultimate AWS Certified Solutions Architect Professional* (SAP-C02 edition).`,
    `**Generated:** ${new Date().toISOString()} by \`engine/tools/authoring/slides_extract.mjs\`. **${slides.length} slides.**`, '',
    `Licensed course material: the deck, its images and its text are git-fenced under \`research/slides/\`; this file carries counts only.`,
    `Assignment is keyword-based (dag.json vocabulary + a section prior) — **inference, not measurement**.`, '',
    `## Slides per node`, '', `| Node | Domain | Slides | content | diagram | question | option |`, `|---|---|---:|---:|---:|---:|---:|`];
  for (const n of perNode) L.push(`| \`${n.id}\` | ${n.domain} | ${n.total} | ${n.kinds.content || 0} | ${n.kinds.diagram || 0} | ${(n.kinds.question || 0) + (n.kinds['question-diagram'] || 0)} | ${n.kinds['answer-option'] || 0} |`);
  L.push('', `Unassigned (front matter, dividers, certification-path slides): ${unassigned.length}.`, '');
  L.push('## Sections detected', '', '| Page | Section | Slides |', '|---:|---|---:|');
  for (const d of dividers) {
    const end = (dividers[dividers.indexOf(d) + 1]?.page ?? slides.length + 1) - 1;
    L.push(`| ${d.page} | ${d.name} | ${end - d.page} |`);
  }
  fs.writeFileSync(path.join(certDir, 'research', 'slides-mapping.md'), L.join('\n') + '\n');
}

console.log('· wrote', path.relative(repo, outDir), '+', path.relative(repo, path.join(certDir, 'research', 'slides-mapping.md')));
console.log(JSON.stringify({ pages: slides.length, assigned: slides.length - unassigned.length, unassigned: unassigned.length, perNode: Object.fromEntries([...byNode].map(([k, v]) => [k, v.length])) }, null, 1));
// pdfjs/node-canvas leave a handle that can turn a clean run into a non-zero exit on teardown;
// every write above is synchronous, so exiting explicitly is safe and keeps the exit code meaningful.
process.exit(0);
