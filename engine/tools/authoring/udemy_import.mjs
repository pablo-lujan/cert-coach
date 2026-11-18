/**
 * udemy_import.mjs — take the JSON downloaded by engine/tools/authoring/udemy-extractor.js
 * (the browser-console extractor) and lay it out as repo artefacts.
 *
 *   node engine/tools/authoring/udemy_import.mjs <capture.json|directory>
 *   node engine/tools/authoring/udemy_import.mjs                       # newest udemy-capture-*.json in ./ or ./SAPC03/research/udemy/
 *
 * Writes
 *   SAPC03/research/udemy/curriculum.json      same schema as udemy_capture.mjs
 *   SAPC03/research/udemy/transcripts/NNN-*.md one file per lecture that came back with text
 *   (then run udemy_map.mjs to regenerate the node map and the outline)
 *
 * Refuses to overwrite a transcript whose text would shrink, unless --force.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUTDIR = path.join(ROOT, "SAPC03", "research", "udemy");
const TXDIR = path.join(OUTDIR, "transcripts");
const argv = process.argv.slice(2);
const FORCE = argv.includes("--force");
const arg = argv.find((a) => !a.startsWith("--"));

function newestCapture() {
  const dirs = [process.cwd(), OUTDIR, path.join(process.env.USERPROFILE || process.env.HOME || "", "Downloads")];
  let best = null;
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!/^udemy-capture-.*\.json$/.test(f)) continue;
      const p = path.join(d, f);
      const t = fs.statSync(p).mtimeMs;
      if (!best || t > best.t) best = { p, t };
    }
  }
  return best?.p ?? null;
}

let src = arg;
if (src && fs.existsSync(src) && fs.statSync(src).isDirectory()) src = newestCapture();
if (!src) src = newestCapture();
if (!src || !fs.existsSync(src)) {
  console.error("no capture file found — pass the path to udemy-capture-*.json");
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(src, "utf8"));
if (!Array.isArray(raw.items) || !raw.items.length) {
  console.error(`${src} has no items — did the extractor finish?`);
  process.exit(1);
}

/* If a curriculum already exists, check that item numbers still point at the same lectures:
   research/udemy-mapping.md maps lecture NUMBERS to nodes, so a shifted order silently breaks it. */
const priorPath = path.join(OUTDIR, "curriculum.json");
if (fs.existsSync(priorPath)) {
  try {
    const prior = JSON.parse(fs.readFileSync(priorPath, "utf8"));
    if (Array.isArray(prior.items) && prior.items.length) {
      const before = new Map(prior.items.map((x) => [x.n, x.title]));
      const shift = raw.items.filter((x) => before.has(x.n) && before.get(x.n) !== x.title);
      if (shift.length) {
        console.warn(`\n⚠ ${shift.length} lecture number(s) now point at a DIFFERENT title than the last capture.`);
        console.warn("  research/udemy-mapping.md keys on those numbers, so it is stale until remapped.");
        for (const x of shift.slice(0, 8)) console.warn(`   #${x.n}: "${before.get(x.n)}" -> "${x.title}"`);
      } else {
        console.log(`numbering unchanged against the previous capture (${raw.items.length} items) — node map still valid`);
      }

      /* never replace a richer curriculum with a poorer one by accident */
      const priorSummaries = prior.ai_summaries || 0;
      const newSummaries = raw.ai_summaries || 0;
      const priorTexts = prior.transcripts_with_text || 0;
      const newTexts = raw.items.filter((x) => x.text && x.text.trim()).length;
      if (!FORCE && (newSummaries < priorSummaries || newTexts < priorTexts)) {
        console.error(`\nREFUSING to overwrite: curriculum.json currently holds ${priorSummaries} AI summaries and ${priorTexts} transcripts;`);
        console.error(`this capture carries ${newSummaries} and ${newTexts}. Nothing was written.`);
        console.error("Use --force only if the current file really is the worse one.");
        process.exit(2);
      }
    }
  } catch {
    /* a corrupt prior file must not block an import */
  }
}

const slugFile = (n, title) =>
  `${String(n).padStart(3, "0")}-${String(title || "lecture")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)}.md`;

fs.mkdirSync(TXDIR, { recursive: true });

const withText = raw.items.filter((x) => x.text && x.text.trim());
const videoLectures = raw.items.filter((x) => x.type === "VIDEO_LECTURE");
const videoSeconds = raw.video_seconds ?? videoLectures.reduce((a, x) => a + (x.seconds || 0), 0);

let written = 0;
let skipped = 0;
for (const it of withText) {
  const file = path.join(TXDIR, slugFile(it.n, it.title));
  if (fs.existsSync(file) && !FORCE) {
    const old = fs.readFileSync(file, "utf8");
    if (old.length > it.text.length * 1.05) {
      skipped++;
      continue;
    }
  }
  const header = [
    `# ${it.n}. ${it.title}`,
    "",
    `- section: ${it.section}`,
    `- type: ${it.type}`,
    `- minutes: ${it.minutes ?? Math.round(((it.seconds || 0) / 60) * 10) / 10}`,
    it.aiSummary ? `- udemy AI summary: ${it.aiSummary}` : null,
    `- captured: ${raw.captured} from ${raw.host || "udemy"}`,
    "- status: licensed course material, SIGNAL only — never graded, never an answer key",
    "",
  ]
    .filter(Boolean)
    .join("\n");
  fs.writeFileSync(file, `${header}\n${it.text.trim()}\n`, "utf8");
  written++;
}

const doc = {
  captured: raw.captured,
  source: raw.source,
  host: raw.host,
  course: raw.course || null,
  courseId: raw.courseId ?? null,
  exam_version_written_for: raw.exam_version_written_for || "unknown — check the course description",
  licence_note: raw.licence_note,
  sections: raw.sections,
  video_seconds: videoSeconds,
  video_minutes: Math.round(videoSeconds / 60),
  ai_summaries: raw.ai_summaries ?? raw.items.filter((x) => x.aiSummary).length,
  transcripts_with_text: withText.length,
  items: raw.items.map((x) => ({
    n: x.n,
    section: x.section,
    id: x.id,
    type: x.type,
    title: x.title,
    seconds: x.seconds,
    minutes: x.minutes ?? Math.round(((x.seconds || 0) / 60) * 10) / 10,
    aiSummary: x.aiSummary ?? null,
    hasText: !!(x.text && x.text.trim()),
  })),
};
fs.writeFileSync(path.join(OUTDIR, "curriculum.json"), JSON.stringify(doc, null, 1), "utf8");

console.log(`imported ${src}`);
console.log(`items ${doc.items.length} · video ${doc.video_minutes} min · with text ${withText.length}/${raw.items.length}`);
console.log(`transcripts written ${written} · kept existing ${skipped} · no text ${raw.items.length - withText.length}`);
const noText = raw.items.filter((x) => !x.text && x.type === "VIDEO_LECTURE").map((x) => x.n);
if (noText.length) console.log(`lectures with no captions: ${noText.join(",")}`);
console.log("next: node engine/tools/authoring/udemy_map.mjs");
