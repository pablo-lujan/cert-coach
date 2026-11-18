#!/usr/bin/env node
/**
 * download_assets.mjs — cache question exhibit images locally for a vision pass.
 *
 * Usage: node scripts/download_assets.mjs <CERT> [--only <questionId>]
 *
 * Writes <CERT>/vision_assets/<question-id>/<n>.<ext> and <CERT>/vision_manifest.json.
 * Idempotent: skips files that already exist and are non-empty.
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
if (!cert) {
  console.error("usage: node scripts/download_assets.mjs <CERT> [--only id]");
  process.exit(2);
}
const dir = path.join(root, cert);
const bank = JSON.parse(fs.readFileSync(path.join(dir, "bank.json"), "utf8").replace(/^\uFEFF/, ""));

const extFor = (url, contentType) => {
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("webp")) return "webp";
  if (contentType?.includes("gif")) return "gif";
  const m = url.match(/\.(png|webp|gif|jpe?g)(?:\?|$)/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
};

let downloaded = 0;
let skipped = 0;
let failed = 0;
const manifest = [];

for (const q of bank) {
  if (!q.assets?.length) continue;
  if (only && q.id !== only) continue;
  const qdir = path.join(dir, "vision_assets", q.id);
  fs.mkdirSync(qdir, { recursive: true });
  const local = [];
  for (let i = 0; i < q.assets.length; i++) {
    const url = q.assets[i];
    const guess = path.join(qdir, `${String(i + 1).padStart(2, "0")}.jpg`);
    if (fs.existsSync(guess) && fs.statSync(guess).size > 0) {
      local.push(path.relative(root, guess));
      skipped++;
      continue;
    }
    try {
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new Error("empty body");
      const file = path.join(qdir, `${String(i + 1).padStart(2, "0")}.${extFor(url, res.headers.get("content-type"))}`);
      fs.writeFileSync(file, buf);
      local.push(path.relative(root, file));
      downloaded++;
    } catch (e) {
      failed++;
      console.warn(`  [warn] ${q.id} image ${i + 1}: ${e.message}`);
    }
  }
  manifest.push({ id: q.id, domain: q.domain, node: q.node, stem: q.stem, answer: q.answer, options: q.options, images: local });
}

fs.writeFileSync(path.join(dir, "vision_manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ cert, questions: manifest.length, downloaded, skipped, failed }, null, 2));
