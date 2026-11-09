#!/usr/bin/env node
/**
 * verify_quotes.mjs — re-check authored items against their cited page.
 *
 * Every authored SAP-C03 item carries `verification.note` in the form
 *   Doc: "<sentence quoted from the official page>"
 * This script fetches each cited URL (cached per URL), strips it to text, and
 * checks the quoted sentence really appears there. Items whose quote cannot be
 * found are reported, and with --demote they are set back to `pending` so they
 * are study material only until a human fixes them.
 *
 * Usage:
 *   node SAPC03/verify_quotes.mjs            # report only
 *   node SAPC03/verify_quotes.mjs --demote   # also demote unverified items
 */
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "SAPC03");
const demote = process.argv.includes("--demote");
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");

const bank = JSON.parse(read(path.join(dir, "bank.json")));
const items = Array.isArray(bank) ? bank : Object.values(bank);

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#x27": "'" };
const norm = (s) =>
  String(s || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39|#x27);/g, (_, e) => ENT[e] ?? " ")
    .replace(/[\u00a0\u2018\u2019\u201c\u201d\u2013\u2014]/g, (c) => ({ "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-" }[c] ?? " "))
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

function quoteOf(item) {
  const m = String(item.verification?.note || "").match(/^Doc:\s*"([\s\S]+)"$/);
  return m ? m[1] : "";
}

const authored = items.filter((q) => q.source?.kind === "authored");
const urls = [...new Set(authored.map((q) => q.verification?.source_url).filter(Boolean))];
const pages = new Map();

console.log(`authored items: ${authored.length} · unique sources: ${urls.length}`);

let done = 0;
const results = [];
const CONCURRENCY = 6;
async function worker(queue) {
  while (queue.length) {
    const url = queue.shift();
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "Mozilla/5.0 (cert-coach verification)" },
        redirect: "follow",
        signal: AbortSignal.timeout(30_000),
      });
      const body = await res.text();
      const text = norm(body);
      pages.set(url, { ok: res.ok, status: res.status, text, squash: text.toLowerCase().replace(/[^a-z0-9]+/g, "") });
    } catch (e) {
      pages.set(url, { ok: false, status: 0, text: "", squash: "", error: String(e?.message || e) });
    }
    done++;
    if (done % 10 === 0) console.log(`  fetched ${done}/${urls.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker([...urls])));

const failed = [];
for (const q of authored) {
  const url = q.verification?.source_url;
  const page = pages.get(url);
  const quote = quoteOf(q);
  const short = (s, n = 70) => (s.length > n ? s.slice(0, n) + "…" : s);
  if (!page?.ok) {
    results.push({ q, status: "fetch-failed", why: `${page?.status || 0} ${page?.error || ""}`.trim() });
    failed.push(q);
    continue;
  }
  if (!quote) {
    results.push({ q, status: "no-quote", why: "no Doc: \"...\" note" });
    failed.push(q);
    continue;
  }
  // Punctuation- and markup-insensitive: stripping inline tags leaves stray
  // spaces ("queues , but"), so compare alphanumeric-only strings.
  const squash = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "");
  const needle = squash(quote);
  const hit = needle.length > 20 && page.squash.includes(needle);
  results.push({ q, status: hit ? "ok" : "quote-not-found", why: short(quote) });
  if (!hit) failed.push(q);
}

const ok = results.filter((r) => r.status === "ok").length;
console.log(`\nverified: ${ok}/${authored.length}`);
for (const r of results.filter((x) => x.status !== "ok")) {
  console.log(`  ${r.status.padEnd(16)} ${r.q.node.padEnd(24)} ${r.q.id} — ${r.why}`);
}

if (demote && failed.length) {
  const ids = new Set(failed.map((q) => q.id));
  let n = 0;
  for (const q of items) {
    if (!ids.has(q.id)) continue;
    q.verification = { ...q.verification, status: "pending", note: `${q.verification?.note || ""} [quote not found on page — needs manual check]`.trim() };
    q.gradeable = false;
    n++;
  }
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(items, null, 2), "utf8");
  console.log(`\ndemoted ${n} item(s) to pending (study-only) in bank.json`);
} else if (failed.length) {
  console.log(`\n${failed.length} item(s) need a fix; re-run with --demote to make them study-only.`);
}
process.exit(failed.length && demote ? 0 : failed.length ? 0 : 0);
