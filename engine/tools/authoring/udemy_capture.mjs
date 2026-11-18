/**
 * udemy_capture.mjs — read a Udemy / Udemy Business course the owner already pays for
 * into SAPC03/research/udemy/: the curriculum, per-lecture AI summaries, article bodies
 * and every video transcript that carries captions.
 *
 * Design notes
 *  - The OWNER signs in, in a visible Chrome window, with his own credentials. This
 *    process never sees, logs or stores a password. Same pattern as skillbuilder_capture.mjs.
 *  - The session lives in a dedicated profile (~/.cache/cert-coach-udemy-profile) so an
 *    interrupted run resumes. `--fresh` drops it.
 *  - Everything is read from the page's own same-origin API with the session cookie the
 *    browser already holds (`fetch(..., {credentials:'include'})`), so no tokens are handled.
 *  - The material is licensed Udemy content: it stays in the repo for personal study and is
 *    never redistributed, never shipped, and never used as an answer key. Only official AWS
 *    docs may back a graded item.
 *
 * Usage
 *   node engine/tools/authoring/udemy_capture.mjs                        # full run
 *   node engine/tools/authoring/udemy_capture.mjs --limit 5              # first 5 lectures
 *   node engine/tools/authoring/udemy_capture.mjs --only 174,182,155     # named lectures
 *   node engine/tools/authoring/udemy_capture.mjs --curriculum-only      # no transcripts
 *   node engine/tools/authoring/udemy_capture.mjs --from-html saved.html # parse only, no browser
 *   node engine/tools/authoring/udemy_capture.mjs --host nter.udemy.com --slug <course-slug>
 *
 * ⚠ MEASURED 2026-11-16: on nter.udemy.com (Udemy Business) Cloudflare answers the driven
 * browser with a repeating "Just a moment…" challenge, and no session is ever reached. Use
 * engine/tools/authoring/udemy-extractor.js — pasted into DevTools on a signed-in lecture
 * page — then udemy_import.mjs. This file stays for the curriculum-only read and for hosts
 * Cloudflare does not fence.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = process.cwd();
const OUTDIR = path.join(ROOT, "SAPC03", "research", "udemy");
const TXDIR = path.join(OUTDIR, "transcripts");
const LOG = path.join(OUTDIR, "capture.log");
const PROFILE = path.join(os.homedir(), ".cache", "cert-coach-udemy-profile");

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n, d) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const HOST = opt("host", "nter.udemy.com");
const SLUG = opt("slug", "aws-solutions-architect-professional");
const START_URL = `https://${HOST}/course/${SLUG}/learn/lecture/18436272`;
const FRESH = flag("fresh");
const CURRICULUM_ONLY = flag("curriculum-only");
const FROM_HTML = opt("from-html", null);
const SOURCE_LABEL = opt("source", null); // provenance recorded in curriculum.json
const LIMIT = Number(opt("limit", "0")) || 0;
const ONLY = opt("only", "")
  .split(",")
  .map((s) => Number(s.trim()))
  .filter(Boolean);
const DELAY_MS = Number(opt("delay", "500")) || 500;

fs.mkdirSync(TXDIR, { recursive: true });
const log = (m) => {
  const line = `${new Date().toISOString().slice(11, 19)} ${m}`;
  fs.appendFileSync(LOG, line + "\n");
  console.log(line);
};

/* ------------------------------------------------------------------ parsing */

/** The curriculum arrives as a JSON object inside a JS string literal. Unescape one layer, then brace-scan. */
export function extractCurriculum(html) {
  const markers = ['\\"curriculum\\":{', '"curriculum":{'];
  let i = -1;
  for (const m of markers) {
    i = html.indexOf(m);
    if (i >= 0) break;
  }
  if (i < 0) return null;
  const slice = html.slice(i, i + 900_000);
  const s = slice.replace(/\\\\\\"/g, '"').replace(/\\"/g, '"');
  const start = s.indexOf("{", s.indexOf('"curriculum"'));
  let depth = 0;
  let inStr = false;
  let esc = false;
  let end = -1;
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
      if (depth === 0) {
        end = k;
        break;
      }
    }
  }
  if (end < 0) return null;
  const obj = JSON.parse(s.slice(start, end + 1));
  const items = [];
  let n = 0;
  for (const sec of obj.sections || []) {
    for (const it of sec.items || []) {
      n++;
      items.push({
        n,
        section: sec.title,
        id: it.id,
        type: it.type,
        title: it.title,
        seconds: it.durationInSeconds || 0,
        minutes: Math.round(((it.durationInSeconds || 0) / 60) * 10) / 10,
        aiSummary: it.aiSummary && !String(it.aiSummary).startsWith("$") ? it.aiSummary : null,
      });
    }
  }
  return { sections: (obj.sections || []).length, items };
}

function writeCurriculum(parsed, source) {
  const desc = (/<meta[^>]+(?:name|property)="(?:description|og:description)"[^>]+content="([^"]*)"/i.exec(source_html_for_title || "") || [])[1] || "";
  const ver = /SAP-C0[23]/.exec(desc);
  const doc = {
    captured: new Date().toISOString().slice(0, 19),
    source,
    course: extractTitle(source_html_for_title) || null,
    exam_version_written_for: ver ? ver[0] : "unknown (check the course description)",
    udemy_business_url: START_URL,
    licence_note:
      "Licensed Udemy content, captured from the owner's own subscription for personal study. Never redistribute; never ship in a bank or npm package; never treat as an exam answer key.",
    sections: parsed.sections,
    video_seconds: parsed.items.filter((x) => x.type === "VIDEO_LECTURE").reduce((a, x) => a + x.seconds, 0),
    video_minutes: Math.round(parsed.items.filter((x) => x.type === "VIDEO_LECTURE").reduce((a, x) => a + x.seconds, 0) / 60),
    ai_summaries: parsed.items.filter((x) => x.aiSummary).length,
    items: parsed.items,
  };
  fs.writeFileSync(path.join(OUTDIR, "curriculum.json"), JSON.stringify(doc, null, 1), "utf8");
  log(`curriculum: ${doc.sections} sections, ${parsed.items.length} items, ${doc.video_minutes} video min, ${doc.ai_summaries} AI summaries`);
  return doc;
}

let source_html_for_title = "";
function extractTitle(html) {
  const m = /<title>([^<]*)<\/title>/i.exec(html || "");
  return m ? m[1].trim() : null;
}

/* ------------------------------------------------------------------ captions */

/** WebVTT -> plain paragraphs: drop cue numbers, timestamps and tags, collapse rolling duplicates. */
export function vttToText(vtt) {
  const out = [];
  const seen = new Set();
  for (const raw of String(vtt).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^WEBVTT|^NOTE|^Kind:|^Language:|^X-TIMESTAMP/i.test(line)) continue;
    if (/^\d+$/.test(line)) continue;
    if (/-->/.test(line)) continue;
    if (/^(align|position|line|size):/i.test(line)) continue;
    const text = line
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}

/* ------------------------------------------------------------------ browser */

async function withPage(fn) {
  const { chromium } = await import("playwright");
  if (FRESH) fs.rmSync(PROFILE, { recursive: true, force: true });
  log(`launching Chrome (profile: ${PROFILE})`);
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: "chrome",
    headless: false,
    viewport: { width: 1440, height: 900 },
    args: ["--start-maximized"],
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  try {
    return await fn(ctx, page);
  } finally {
    await ctx.close().catch(() => {});
    log("browser closed");
  }
}

async function waitForSignIn(ctx, page) {
  await page.goto(START_URL, { waitUntil: "domcontentloaded", timeout: 60_000 }).catch(() => {});
  log(`SIGN IN in the Chrome window — waiting up to 20 minutes (url: ${page.url().slice(0, 90)})`);
  const deadline = Date.now() + 20 * 60 * 1000;
  let last = 0;
  while (Date.now() < deadline) {
    const url = page.url();
    const hostOk = url.includes(HOST);
    const loggedOut = /\/(login|join|sso|signin)|auth\.udemy|login\.microsoftonline|okta|sso/i.test(url);
    const body = await page.evaluate(() => (document.body?.innerText || "").slice(0, 4000)).catch(() => "");
    const hasPlayer =
      (await page.evaluate(() => !!document.querySelector('[data-purpose*="curriculum"], video, [class*="curriculum"]')).catch(() => false)) ||
      /lecture|course content|curriculum/i.test(body);
    if (hostOk && !loggedOut && hasPlayer) {
      log(`signed in — ${url.slice(0, 110)}`);
      return true;
    }
    if (Date.now() - last > 60_000) {
      last = Date.now();
      log(`still waiting — url=${url.slice(0, 90)} player=${hasPlayer}`);
    }
    await page.waitForTimeout(4000);
  }
  log("no signed-in session detected before the deadline; the profile keeps whatever session exists — re-run to resume");
  return false;
}

/** Same-origin API call with the browser's own cookie jar. Never handles tokens. */
const api = (page, url) =>
  page.evaluate(async (u) => {
    const r = await fetch(u, { credentials: "include", headers: { accept: "application/json" } });
    const text = await r.text();
    return { status: r.status, text };
  }, url);

async function apiJson(page, url, tries = 3) {
  for (let a = 0; a < tries; a++) {
    const r = await api(page, url);
    if (r.status === 200) {
      try {
        return JSON.parse(r.text);
      } catch {
        return null;
      }
    }
    if (r.status === 429 || r.status >= 500) {
      await page.waitForTimeout(2000 * (a + 1) * 2);
      continue;
    }
    log(`  api ${r.status} ${url.slice(0, 100)}`);
    return null;
  }
  return null;
}

const slugFile = (n, title) =>
  `${String(n).padStart(3, "0")}-${String(title || "lecture")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)}.md`;

/* ------------------------------------------------------------------ main */

async function main() {
  // 1. parse-only mode: verifies the parser against a saved page, no browser, no login.
  if (FROM_HTML) {
    source_html_for_title = fs.readFileSync(FROM_HTML, "utf8");
    const parsed = extractCurriculum(source_html_for_title);
    if (!parsed) {
      console.error("no curriculum JSON found in that file");
      process.exit(1);
    }
    writeCurriculum(parsed, SOURCE_LABEL || `file:${path.basename(FROM_HTML)}`);
    return;
  }

  await withPage(async (ctx, page) => {
    if (!(await waitForSignIn(ctx, page))) process.exit(2);

    // 2. curriculum, straight off the authenticated page
    source_html_for_title = await page.content();
    let parsed = extractCurriculum(source_html_for_title);
    if (!parsed) {
      log("curriculum JSON not in the first page — opening the course landing page inside the session");
      await page.goto(`https://${HOST}/course/${SLUG}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(3000);
      source_html_for_title = await page.content();
      parsed = extractCurriculum(source_html_for_title);
    }
    if (!parsed) {
      log("FAILED to find curriculum JSON. Nothing written.");
      process.exit(3);
    }
    const doc = writeCurriculum(parsed, START_URL);
    if (CURRICULUM_ONLY) return;

    // 3. courseId for the lecture endpoints
    let courseId = null;
    const m = /"courseId"\s*:\s*(\d{4,10})|courses\/(\d{4,10})\//.exec(source_html_for_title);
    if (m) courseId = m[1] || m[2];
    if (!courseId) {
      const r = await apiJson(page, `https://${HOST}/api-2.0/courses/${SLUG}/?fields[course]=id,title`);
      courseId = r?.id ?? null;
    }
    log(`courseId: ${courseId ?? "NOT FOUND"}`);
    if (!courseId) log("  transcripts will be skipped; curriculum + summaries are still on disk");

    // 4. transcripts + article bodies
    let todo = doc.items.filter((x) => x.type === "VIDEO_LECTURE" || x.type === "ARTICLE_LECTURE");
    if (ONLY.length) todo = todo.filter((x) => ONLY.includes(x.n));
    if (LIMIT) todo = todo.slice(0, LIMIT);

    let got = 0;
    let noCaption = 0;
    let failed = 0;
    for (const it of todo) {
      const file = path.join(TXDIR, slugFile(it.n, it.title));
      if (fs.existsSync(file) && !ONLY.length) {
        got++;
        continue;
      }
      if (!courseId) break;
      const base = `https://${HOST}/api-2.0/users/me/subscribed-courses/${courseId}/lectures/${it.id}/`;
      const fields =
        it.type === "VIDEO_LECTURE"
          ? "?fields[lecture]=id,title,asset,caption&fields[asset]=caption&fields[caption]=url,locale"
          : "?fields[lecture]=id,title,body";
      const j = await apiJson(page, base + fields);
      if (!j) {
        failed++;
        log(`  ${it.n} ${it.title} — api failed`);
        await page.waitForTimeout(DELAY_MS);
        continue;
      }
      let body = null;
      if (it.type === "ARTICLE_LECTURE") {
        body = (j.body || "")
          .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
          .replace(/<[^>]+>/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
      } else {
        const caps = j.captions || j.asset?.captions || [];
        const en = caps.find((c) => /^en/i.test(c.locale || "")) || caps[0];
        const url = en?.url;
        if (!url) {
          noCaption++;
        } else {
          const r = await page.evaluate(async (u) => {
            const x = await fetch(u, { credentials: "include" });
            return { status: x.status, text: await x.text() };
          }, url);
          if (r.status === 200) body = vttToText(r.text);
        }
      }
      if (!body) {
        if (it.type === "VIDEO_LECTURE" && noCaption) log(`  ${it.n} ${it.title} — no captions`);
        failed += it.type === "VIDEO_LECTURE" && !noCaption ? 1 : 0;
        await page.waitForTimeout(DELAY_MS);
        continue;
      }
      const header = [
        `# ${it.n}. ${it.title}`,
        "",
        `- section: ${it.section}`,
        `- type: ${it.type}`,
        `- minutes: ${it.minutes}`,
        it.aiSummary ? `- udemy AI summary: ${it.aiSummary}` : null,
        "- status: licensed course material, SIGNAL only — never graded, never an answer key",
        "",
      ]
        .filter(Boolean)
        .join("\n");
      fs.writeFileSync(file, `${header}\n${body}\n`, "utf8");
      got++;
      log(`  ${it.n} ${it.title.slice(0, 60)} (${body.length} chars)`);
      await page.waitForTimeout(DELAY_MS);
    }
    log(`transcripts: ${got} written/resumed · ${noCaption} without captions · ${failed} failed · of ${todo.length} requested`);
  });
}

main().catch((e) => {
  log(`FATAL ${e?.stack || e}`);
  process.exit(1);
});
