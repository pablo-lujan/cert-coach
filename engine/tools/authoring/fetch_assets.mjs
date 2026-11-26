#!/usr/bin/env node
/**
 * fetch_assets.mjs — harvest a cert's exhibit images into the workspace.
 *
 * An item that depends on an exhibit image is dropped from the standalone unless the
 * image is stored locally (build_coach's honesty rule: a question whose picture is
 * missing must not ship). The dump stores those pictures as public URLs, so the fix
 * is to fetch them once, into <CERT>/vision_assets/<item id>/<original basename> —
 * the same shape build_coach and the console already look for.
 *
 * Idempotent: an image already on disk is not fetched again. It never touches
 * bank.json, and it writes nothing outside the workspace.
 *
 * Usage:
 *   node engine/tools/authoring/fetch_assets.mjs PL300
 *   node engine/tools/authoring/fetch_assets.mjs PL300 --dry-run
 */
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
const cert = String(positional[0] || "").toUpperCase();
const dry = argv.includes("--dry-run");
if (!cert) { console.error("usage: fetch_assets.mjs <CERT> [--dry-run]"); process.exit(1); }

const dir = path.join(process.cwd(), cert);
const raw = JSON.parse(fs.readFileSync(path.join(dir, "bank.json"), "utf8"));
const bank = Array.isArray(raw) ? raw : Object.values(raw);
const verified = (q) => ["confirmed", "corrected"].includes(q?.verification?.status);
const withAssets = bank.filter((q) => (q.assets || []).length && q.gradeable && verified(q));

const wanted = [];
for (const q of withAssets) {
  for (const a of q.assets) {
    const url = String(a);
    const base = decodeURIComponent(url.split("?")[0].split("/").pop() || "");
    if (!base) continue;
    const dest = path.join(dir, "vision_assets", q.id, base);
    if (!fs.existsSync(dest)) wanted.push({ qid: q.id, url, dest });
  }
}

console.log(`fetch_assets: ${withAssets.length} item(s) declare an exhibit · ${wanted.length} image(s) missing on disk`);
if (dry) { wanted.slice(0, 5).forEach((w) => console.log("  " + w.url)); process.exit(0); }

let ok = 0, failed = 0;
for (const w of wanted) {
  try {
    // The URL carries a space in the folder name; encode the path but keep it readable.
    const res = await fetch(encodeURI(w.url), { headers: { "user-agent": "cert-coach/asset-fetch" }, signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const type = String(res.headers.get("content-type") || "");
    if (!/^image\//.test(type)) throw new Error("not an image (" + (type || "no content-type") + ")");
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 200) throw new Error("suspiciously small (" + buf.length + " B)");
    fs.mkdirSync(path.dirname(w.dest), { recursive: true });
    fs.writeFileSync(w.dest, buf);
    ok += 1;
    if (ok % 10 === 0) console.log(`  ${ok}/${wanted.length}`);
  } catch (e) {
    failed += 1;
    console.log(`  ! ${w.url} — ${e.message}`);
  }
}
console.log(`\nfetched ${ok} image(s), ${failed} failed. Nothing in bank.json was touched.`);
console.log("Now rebuild the standalone: node engine/scripts/build_coach.mjs " + cert);
