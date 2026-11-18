#!/usr/bin/env node
/**
 * import_embedded_bank.mjs — turn a single-file HTML exam simulator into a raw
 * question JSON that ingest.mjs can read.
 *
 * Such files carry their data as one JSON blob inside a <script> tag
 * ({"bank":[...]}) with exhibits embedded as base64 `data:` URLs in the question
 * HTML. Left alone, those images make the question unreadable and the bank tens of
 * megabytes, so they are written out to <CERT>/vision_assets/<dir>/NN.png and the
 * question text is rewritten to point at the served path.
 *
 * Usage:
 *   node engine/tools/dump-repair/import_embedded_bank.mjs <CERT> <file.html> [--out name] [--dir name]
 *
 * Writes <CERT>/raw/<name>.json and prints what it kept, what it could not grade,
 * and how many images it materialised. It never invents an answer: items with no
 * answer key are emitted without `answer`, so ingest quarantines them as study-only
 * instead of letting them be graded.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const argv = process.argv.slice(2);
const cert = (argv[0] || "").toUpperCase();
const htmlPath = argv[1];
if (!cert || !htmlPath) {
  console.error("usage: node engine/tools/dump-repair/import_embedded_bank.mjs <CERT> <file.html> [--out name] [--dir name]");
  process.exit(2);
}
const flag = (name, dflt) => {
  const i = argv.indexOf("--" + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};
const outName = flag("out", path.basename(htmlPath).replace(/\.[^.]+$/, ""));
const keepDuplicates = argv.includes("--keep-duplicates");
const assetDir = flag("dir", "sim");
const root = process.cwd();
const certDir = path.join(root, cert);
if (!fs.existsSync(certDir)) {
  console.error(`ERROR: ${cert} workspace not found at ${certDir}`);
  process.exit(1);
}

const text = fs.readFileSync(htmlPath, "utf8");

/** Find the <script> block that holds the bank and parse it. */
function readBank(src) {
  const re = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(src))) {
    const body = m[1].trim();
    if (!body.startsWith("{")) continue;
    if (!body.includes('"bank"')) continue;
    try {
      const parsed = JSON.parse(body);
      if (Array.isArray(parsed.bank)) return parsed;
    } catch {
      /* try the next block */
    }
  }
  return null;
}

const data = readBank(text);
if (!data) {
  console.error("ERROR: no <script> block containing a parsed JSON object with a `bank` array.");
  process.exit(1);
}

const EXT = { png: "png", jpeg: "jpg", jpg: "jpg", webp: "webp", gif: "gif", "svg+xml": "svg" };

/** Strip tags and decode the handful of entities these files actually use. */
function plain(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/**
 * Replace base64 images with served file references.
 * Returns the rewritten HTML plus the image descriptors for the bank item.
 * `seen` de-duplicates the same exhibit repeated in the English and Spanish text.
 */
function extractImages(html, itemId, seen) {
  const images = [];
  const rewritten = String(html || "").replace(
    /<img[^>]*src="data:image\/([a-z+]+);base64,([A-Za-z0-9+/=\s]+)"[^>]*>/gi,
    (_all, subtype, b64) => {
      const ext = EXT[subtype.toLowerCase()] || "png";
      const buf = Buffer.from(b64.replace(/\s+/g, ""), "base64");
      const key = buf.length + ":" + buf.subarray(0, 32).toString("hex");
      if (seen.has(key)) {
        const hit = seen.get(key);
        return `<img src="${hit.src}" alt="exhibit">`;
      }
      const n = String(seen.size + 1).padStart(2, "0");
      // The console resolves exhibits from vision_assets/<bank item id>/, so the
      // folder is named after the id the item will have in the bank.
      const dir = path.join(certDir, "vision_assets", itemId);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${n}.${ext}`), buf);
      seen.set(key, { file: `${n}.${ext}` });
      images.push(`${n}.${ext}`);
      return "";
    },
  );
  return { html: rewritten, images };
}

/** Same normalisation the ingest uses to key stems: lowercase alphanumerics only. */
const normStem = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const md5 = (v) => crypto.createHash("md5").update(v).digest("hex");

/**
 * Stems already present in the other raw sources. The ingest de-duplicates by md5,
 * but an HTML dump's md5 is not reproducible, so the same question arriving from a
 * second file would be counted twice (twice the readiness weight, twice the asks).
 * Matching on the normalised stem catches it.
 */
function existingStems() {
  const stems = new Set();
  const add = (raw) => {
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : null;
    for (const q of arr || []) {
      const stem = normStem(plain(q.question || q.stem || q.q || ""));
      if (stem) stems.add(stem);
    }
  };
  const rootQs = path.join(certDir, "questions.json");
  if (fs.existsSync(rootQs)) add(JSON.parse(fs.readFileSync(rootQs, "utf8")));
  const rawDir = path.join(certDir, "raw");
  for (const f of fs.readdirSync(rawDir)) {
    if (!f.endsWith(".json")) continue;
    if (path.join(rawDir, f) === path.resolve(htmlPath)) continue;
    if (f === `${outName}.json`) continue;
    try {
      add(JSON.parse(fs.readFileSync(path.join(rawDir, f), "utf8").replace(/^\uFEFF/, "")));
    } catch {
      /* not a question source */
    }
  }
  return stems;
}

const items = [];
const stats = { total: data.bank.length, gradable: 0, studyOnly: 0, images: 0, multi: 0, duplicates: 0 };
const known = existingStems();

for (const src of data.bank) {
  // The stem is plain text: the console renders it as text and finds exhibits by id,
  // so any <img> tag is removed here and its bytes are written next to the item id.
  const stem = plain(String(src.q || src.q_es || "").replace(/<img[^>]*>/gi, " "));
  const key = normStem(stem);
  if (!key) continue;
  if (!keepDuplicates && known.has(key)) {
    stats.duplicates++;
    continue;
  }
  const itemMd5 = md5(key);
  const itemId = `q_${itemMd5}`;
  const seen = new Map();
  extractImages(src.q || "", itemId, seen);
  // Some items carry the exhibit only in the Spanish copy; keep that image too.
  extractImages(src.q_es || "", itemId, seen);
  const options = (src.options || []).map((o) => ({
    value: String(o.value),
    text: plain(o.html || o.html_es || "").replace(/^[A-Z]\.\s*/, ""),
  }));
  const answer = (Array.isArray(src.correct) ? src.correct : src.correct ? [src.correct] : [])
    .map((v) => String(v))
    .filter((v) => options.some((o) => o.value === v));
  const explanation = plain(src.note || src.mine || src.orig || "");
  stats.images += [...seen.keys()].length;
  const gradable = options.length >= 2 && answer.length >= 1;
  if (gradable) stats.gradable++;
  else stats.studyOnly++;
  if (answer.length > 1) stats.multi++;
  items.push({
    id: `sim_${String(src.id || items.length).replace(/[^A-Za-z0-9_]/g, "")}`,
    md5: itemMd5,
    question: stem,
    options,
    ...(gradable ? { answer } : {}),
    explanation,
    exhibits: [...seen.values()].map((v) => v.file),
    type: String(src.kind || src.type || "mc"),
    source_domain: src.domain || null,
  });
}

fs.mkdirSync(path.join(certDir, "raw"), { recursive: true });
const outPath = path.join(certDir, "raw", `${outName}.json`);
fs.writeFileSync(outPath, JSON.stringify(items, null, 2) + "\n");

console.log(`source items      ${stats.total}`);
console.log(`gradable (key)    ${stats.gradable}  (${stats.multi} multi-select)`);
console.log(`study-only        ${stats.studyOnly}  (no answer key: emitted without answer)`);
console.log(`images written    ${stats.images} -> ${path.join(cert, "vision_assets", assetDir)}`);
if (stats.duplicates) {
  console.log(`skipped duplicates ${stats.duplicates}  (same normalised stem as another raw source; --keep-duplicates to keep)`);
}
console.log(`wrote             ${path.relative(root, outPath)}`);
console.log("");
console.log(`next: node engine/scripts/ingest.mjs ${cert}`);
console.log("      then verify answers against docs before they can be graded (they are pending).");
