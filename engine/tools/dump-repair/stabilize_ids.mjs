#!/usr/bin/env node
/**
 * stabilize_ids.mjs — give content-hash ids to dump items that have none.
 *
 * `ingest` uses `q.md5` as the item key. An extractor that cannot hash (or a dump
 * built before hashing existed) leaves `md5: null`, and ingest then mints
 * `q_idx_<n>` ids from the ARRAY INDEX. Those ids move whenever the dump changes
 * order, so `overrides.json` entries stop binding and a re-ingest produces a bank
 * where every item looks new.
 *
 * This writes a stable md5 derived from the normalised stem, so:
 *   · ids survive re-extraction and re-ordering
 *   · overrides.json can target an item permanently
 *   · re-ingesting an unchanged dump is a no-op instead of a rewrite
 *
 * Items that already carry an md5 are left untouched, so verified banks are safe.
 *
 * Usage: node engine/tools/dump-repair/stabilize_ids.mjs <dump.json> [--dry]
 */
import fs from "node:fs";
import crypto from "node:crypto";

const file = process.argv[2];
const dry = process.argv.includes("--dry");
if (!file || !fs.existsSync(file)) {
  console.error("usage: node engine/tools/dump-repair/stabilize_ids.mjs <dump.json> [--dry]");
  process.exit(2);
}

const normStem = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const md5 = (s) => crypto.createHash("md5").update(s, "utf8").digest("hex");

const dump = JSON.parse(fs.readFileSync(file, "utf8"));
const questions = Array.isArray(dump) ? dump : dump.questions || [];
let added = 0, kept = 0, empty = 0;
const seen = new Map();

for (const q of questions) {
  if (String(q.md5 || "").trim()) { kept++; continue; }
  const stem = normStem(q.question);
  if (!stem) { empty++; continue; }
  let hash = md5(stem);
  // Collisions are real when a dump repeats a stem: keep both, but make the
  // second distinguishable so ingest does not silently drop it as a duplicate.
  if (seen.has(hash)) {
    const n = seen.get(hash) + 1;
    seen.set(hash, n);
    hash = md5(`${stem}#${n}`);
  } else {
    seen.set(hash, 0);
  }
  q.md5 = hash;
  added++;
}

const out = JSON.stringify(dump, null, 2) + "\n";
if (!dry) fs.writeFileSync(file, out, "utf8");
console.log(JSON.stringify({ file, added, kept, emptyStems: empty, dry, bytes: out.length }, null, 2));
