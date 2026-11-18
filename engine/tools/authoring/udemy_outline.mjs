/**
 * udemy_outline.mjs — measure any PUBLIC Udemy course without logging in.
 *
 * Prints sections, item counts and real video minutes, so three courses can be compared and
 * sequenced before a single minute is watched. Public listing pages embed the whole curriculum.
 *
 *   node engine/tools/authoring/udemy_outline.mjs aws-solutions-architect-professional
 *   node engine/tools/authoring/udemy_outline.mjs https://www.udemy.com/course/<slug>/
 *   node engine/tools/authoring/udemy_outline.mjs <slug> --json SAPC03/research/udemy/<name>.json
 *   node engine/tools/authoring/udemy_outline.mjs --from-html saved.html
 *
 * Private / org-exclusive courses are not measurable this way (no public page): for those, use the
 * curriculum API snippet from udemy-discover.js inside the signed-in session.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const argv = process.argv.slice(2);
const flag = (n) => argv.indexOf(`--${n}`);
const optVal = (n) => {
  const i = flag(n);
  return i >= 0 ? argv[i + 1] : null;
};
const FROM_HTML = optVal("from-html");
const OUT = optVal("json");
const target = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--json" && argv[i - 1] !== "--from-html");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/** Node's fetch is challenged by Cloudflare on www.udemy.com; curl with a real UA is not. Try both. */
async function fetchHtml(url) {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" } });
    if (r.ok) return await r.text();
    console.warn(`  fetch: HTTP ${r.status}, retrying with curl…`);
  } catch (e) {
    console.warn(`  fetch failed (${e.message}), retrying with curl…`);
  }
  try {
    return execFileSync(
      "curl",
      ["-sSL", "--max-time", "60", "-A", UA, "-H", "accept: text/html", url],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
    );
  } catch (e) {
    return null;
  }
}

function slugFrom(t) {
  if (!t) return null;
  const m = /\/course\/([a-z0-9-]+)/i.exec(t);
  if (m) return m[1];
  if (/^[a-z0-9-]+$/i.test(t)) return t;
  return null;
}

/** The curriculum arrives as a JSON object inside a JS string literal; unescape one layer, brace-scan. */
export function extractCurriculum(html) {
  let i = -1;
  for (const m of ['\\"curriculum\\":{', '"curriculum":{']) {
    i = html.indexOf(m);
    if (i >= 0) break;
  }
  if (i < 0) return null;
  const slice = html.slice(i, i + 900_000);
  const s = slice.replace(/\\\\\\"/g, '"').replace(/\\"/g, '"');
  const start = s.indexOf("{", s.indexOf('"curriculum"'));
  let depth = 0, inStr = false, esc = false, end = -1;
  for (let k = start; k < s.length; k++) {
    const c = s[k];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) { end = k; break; }
    }
  }
  if (end < 0) return null;
  const obj = JSON.parse(s.slice(start, end + 1));
  const sections = (obj.sections || []).map((sec) => ({
    title: sec.title,
    items: (sec.items || []).map((it) => ({
      id: it.id,
      type: it.type,
      title: it.title,
      seconds: it.durationInSeconds || 0,
      aiSummary: it.aiSummary && !String(it.aiSummary).startsWith("$") ? it.aiSummary : null,
    })),
  }));
  return { sections };
}

function title(html) {
  const m = /<title>([^<]*)<\/title>/i.exec(html || "");
  return m ? m[1].trim() : null;
}
function writtenFor(html) {
  const d = (/<meta[^>]+(?:name|property)="(?:description|og:description)"[^>]+content="([^"]*)"/i.exec(html || "") || [])[1] || "";
  const m = /SAP-C0[23]|AZ-\d+|DP-\d+|PL-\d+|DATABRICKS/i.exec(d);
  return m ? m[0] : null;
}

async function main() {
  let html;
  let label;
  if (FROM_HTML) {
    html = fs.readFileSync(FROM_HTML, "utf8");
    label = `file:${path.basename(FROM_HTML)}`;
  } else {
    const slug = slugFrom(target);
    if (!slug) {
      console.error("give a course URL or slug (or --from-html <file>)");
      process.exitCode = 1;
      return;
    }
    const url = `https://www.udemy.com/course/${slug}/`;
    label = url;
    html = await fetchHtml(url);
    if (!html) {
      console.error(`could not read ${url} — for an org-exclusive course there is no public page; use the API snippet in udemy-discover.js inside a signed-in session.`);
      process.exitCode = 1;
      return;
    }
  }

  const cur = extractCurriculum(html);
  if (!cur) {
    console.error("no curriculum JSON on that page — not a public course listing?");
    process.exitCode = 1;
    return;
  }

  const all = cur.sections.flatMap((s) => s.items);
  const video = all.filter((x) => x.type === "VIDEO_LECTURE");
  const secs = video.reduce((a, x) => a + x.seconds, 0);
  const kinds = {};
  for (const x of all) kinds[x.type] = (kinds[x.type] || 0) + 1;

  console.log(`\n${title(html) || "?"}`);
  console.log(`  ${label}`);
  console.log(`  written for: ${writtenFor(html) || "unknown"}`);
  console.log(`  ${cur.sections.length} sections · ${all.length} items · ${video.length} video lectures · ${kinds.QUIZ || 0} quizzes`);
  console.log(`  video: ${secs} s = ${(secs / 3600).toFixed(2)} h  (${Math.round(secs / 60)} min)  ·  at 1.25x = ${(secs / 3600 / 1.25).toFixed(1)} h`);
  console.log("\n  per section:");
  for (const s of cur.sections) {
    const v = s.items.filter((x) => x.type === "VIDEO_LECTURE");
    const sec = v.reduce((a, x) => a + x.seconds, 0);
    console.log(`    ${String(Math.round(sec / 60)).padStart(4)} min  ${String(v.length).padStart(3)} lectures  ${s.title}`);
  }

  if (OUT) {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(
      OUT,
      JSON.stringify(
        {
          captured: new Date().toISOString().slice(0, 19),
          source: label,
          course: title(html),
          exam_version_written_for: writtenFor(html),
          sections: cur.sections.length,
          video_seconds: secs,
          video_minutes: Math.round(secs / 60),
          ai_summaries: all.filter((x) => x.aiSummary).length,
          items: all.map((x, i) => ({ n: i + 1, ...x, minutes: Math.round((x.seconds / 60) * 10) / 10 })),
        },
        null,
        1
      ),
      "utf8"
    );
    console.log(`\n  wrote ${OUT}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("udemy_outline.mjs")) {
  await main();
}
