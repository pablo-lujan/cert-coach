/* udemy-extractor.js — v4 (2026-11-16)
 *
 * Pasted into the DevTools console on a SIGNED-IN Udemy / Udemy Business lecture page.
 * It reads the course you already pay for — curriculum, per-lecture AI summaries, article
 * bodies, and every video's caption track — and downloads ONE json file.
 *
 * WHY A CONSOLE SCRIPT AND NOT A DRIVEN BROWSER
 *   Playwright-launched Chrome is detected by Cloudflare on nter.udemy.com and loops on the
 *   "Just a moment…" challenge (measured 2026-11-16). Same reason engine/examprepper-extractor.js
 *   exists as a console script ("Code 21"). This runs inside your real, already-authenticated
 *   session: no automation flags, no login, no credential anywhere.
 *
 * v2 — v1 assumed the course page embeds the curriculum JSON, as the public www.udemy.com page
 *   does. The enterprise tenant (nter.udemy.com) reported "open a lecture page" while already on
 *   a lecture page, so v2 tries three sources and prints a DIAGNOSTIC first:
 *     A. the RSC stream (self.__next_f.push chunks, re-joined — a chunk can split a key mid-token)
 *     B. the raw HTML (escaped JSON — what the public page uses)
 *     C. the API (/api-2.0/courses/<id>/subscriber-curriculum-items/ — needs no page payload)
 *   Diagnose without fetching anything:  udemyCapture.diagnose()
 *
 * v3 — v2 proved the curriculum API works on this tenant (19 sections / 220 items) but then went
 *   silent, because get() had no request timeout and one hung fetch stalled the loop. v3 adds a
 *   20 s AbortController timeout per request, logs each item BEFORE fetching it, and probes three
 *   lecture endpoint spellings up front, printing which one answers and whether it carries
 *   captions. PROBE_ONLY = true runs just that probe (~10 s).
 *   If every endpoint reports answered:false, a privacy/ad-blocking extension is filtering
 *   api-2.0 on this host — pause it for nter.udemy.com and re-paste.
 *
 * HOW TO RUN
 *   1. Open the course in Chrome, signed in:  https://<host>/course/<slug>/learn/lecture/<id>
 *   2. F12 → Console → paste this whole file → Enter
 *   3. Watch it count lectures. It finishes with a download: udemy-capture-<ts>.json
 *   4. Move that file into  C:\palujan\10_projects\certs\SAPC03\research\udemy\  and run
 *        node engine/tools/authoring/udemy_import.mjs <path-to-json>
 *
 * RESUMABLE: partial results sit in localStorage under 'udemy-capture:<courseId>', so a reload
 * and a re-paste continues instead of restarting. Clear it with:  udemyCapture.clear()
 *
 * CONTROL: set ONLY to a list of lecture numbers to fetch just those; MAX to stop early.
 */
(() => {
  const ONLY = null;        // e.g. [1, 174, 182]
  const MAX = null;         // e.g. 5
  const PROBE_ONLY = false; // true = probe the 3 lecture endpoints and stop (~10s, no bulk fetching)
  const DISCOVER = false;   // true = dump the REAL object shapes (caption/transcript/duration/summary) and stop
  const BASE_DELAY_MS = 500;
  const COOLDOWN_MS = 45000; // on 429, the extractor playbook's cooldown

  const host = location.host;
  const key = (id) => `udemy-capture:${id}`;
  const log = (...a) => console.log("%c[udemy]", "color:#0aa", ...a);
  const warn = (...a) => console.warn("[udemy]", ...a);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- parse the curriculum out of the page's own embedded JSON ---------- */
  function embeddedHtml() {
    const scripts = [...document.querySelectorAll("script")].map((s) => s.textContent || "").join("\n");
    return document.documentElement.outerHTML + "\n" + scripts;
  }

  function extractCurriculum(html) {
    const markers = ['\\"curriculum\\":{', '"curriculum":{'];
    let i = -1;
    for (const m of markers) {
      i = html.indexOf(m);
      if (i >= 0) break;
    }
    if (i < 0) return null;
    const slice = html.slice(i, i + 900000);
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
      else if (c === "}") { depth--; if (depth === 0) { end = k; break; } }
    }
    if (end < 0) return null;
    const obj = JSON.parse(s.slice(start, end + 1));
    const items = [];
    let n = 0;
    for (const sec of obj.sections || []) {
      for (const it of sec.items || []) {
        n++;
        items.push({
          n, section: sec.title, id: it.id, type: it.type, title: it.title,
          seconds: it.durationInSeconds || 0,
          aiSummary: it.aiSummary && !String(it.aiSummary).startsWith("$") ? it.aiSummary : null,
        });
      }
    }
    return { sections: (obj.sections || []).length, items };
  }

  /* ============ v2: diagnostics, RSC stream, and the API fallback ============ */
  function diagnostics() {
    const scripts = [...document.querySelectorAll("script")];
    const text = scripts.map((s) => s.textContent || "").join("\n");
    const pageHtml = document.documentElement.outerHTML;
    const html = pageHtml + "\n" + text;
    const count = (hay, needle) => hay.split(needle).length - 1;
    const d = {
      host,
      path: location.pathname + location.hash,
      htmlKB: Math.round(pageHtml.length / 1024),
      scriptTags: scripts.length,
      rscPushes: (text.match(/self\.__next_f\.push/g) || []).length,
      nextData: !!document.getElementById("__NEXT_DATA__"),
      apollo: typeof window.__APOLLO_STATE__ !== "undefined",
      curriculumEscaped: count(pageHtml, '\\"curriculum\\"'),
      curriculumRaw: count(pageHtml, '"curriculum"'),
      curriculumItems: count(pageHtml, "curriculum-items"),
      courseIdKeys: count(pageHtml, '"courseId"') + count(pageHtml, '"course_id"'),
    };
    console.log("%c[udemy] DIAGNOSTIC", "color:#0aa;font-weight:bold", d);
    return { html, text };
  }

  /* A. RSC stream: re-join self.__next_f.push chunks — they can split a key mid-token */
  function rscStream(text) {
    const parts = [];
    const re = /self\.__next_f\.push\(\[\s*1\s*,\s*("(?:[^"\\]|\\.)*")\s*\]\)/g;
    let m;
    while ((m = re.exec(text))) {
      try {
        parts.push(JSON.parse(m[1]));
      } catch {
        /* not a plain string chunk — skip */
      }
    }
    return parts.join("");
  }

  function parseCurriculumAt(src, marker) {
    const i = src.indexOf(marker);
    if (i < 0) return null;
    const at = src.indexOf('"curriculum"', i);
    const start = src.indexOf("{", at >= 0 ? at : i);
    if (start < 0) return null;
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let k = start; k < src.length; k++) {
      const c = src[k];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}") { depth--; if (depth === 0) { end = k; break; } }
    }
    if (end < 0) return null;
    let obj;
    try {
      obj = JSON.parse(src.slice(start, end + 1));
    } catch {
      return null;
    }
    const items = [];
    let n = 0;
    for (const sec of obj.sections || []) {
      for (const it of sec.items || []) {
        n++;
        items.push({
          n,
          section: sec.title || sec.name || "—",
          id: it.id,
          type: it.type,
          title: it.title,
          seconds: it.durationInSeconds || it.seconds || 0,
          aiSummary: it.aiSummary && !String(it.aiSummary).startsWith("$") ? it.aiSummary : null,
        });
      }
    }
    return items.length ? { sections: (obj.sections || []).length, items, via: "RSC/embedded curriculum JSON" } : null;
  }

  function curriculumFromPage(html, text) {
    if (/self\.__next_f\.push/.test(text)) {
      const got = parseCurriculumAt(rscStream(text), '"curriculum"');
      if (got) return got;
    }
    const nd = document.getElementById("__NEXT_DATA__");
    if (nd && nd.textContent) {
      const got = parseCurriculumAt(nd.textContent, '"curriculum"');
      if (got) return got;
    }
    const viaRaw = extractCurriculum(html);
    if (viaRaw) viaRaw.via = "raw HTML curriculum JSON";
    return viaRaw;
  }

  /* C. curriculum from the API — needs no page payload at all */
  function mapType(r) {
    const at = (r.asset && (r.asset.asset_type || r.asset.type)) || "";
    if (r._class === "quiz" || /quiz|practice/i.test(at)) return "QUIZ";
    if (/video/i.test(at)) return "VIDEO_LECTURE";
    if (/article|e-book|ebook|presentation/i.test(at)) return "ARTICLE_LECTURE";
    if (r._class === "lecture") return "VIDEO_LECTURE";
    return "OTHER";
  }

  async function curriculumFromApi(courseId) {
    let url =
      `https://${host}/api-2.0/courses/${courseId}/subscriber-curriculum-items/` +
      `?page_size=200&fields[lecture]=title,object_index,duration,asset&fields[chapter]=title,object_index` +
      `&fields[asset]=title,asset_type,duration`;
    const sections = [];
    let guard = 0;
    let results = 0;
    while (url && guard++ < 50) {
      const page = await get(url);
      if (!page || !Array.isArray(page.results)) return null;
      for (const r of page.results) {
        results++;
        if (r._class === "chapter") {
          sections.push({ title: r.title || `Section ${sections.length + 1}`, items: [] });
          continue;
        }
        if (!sections.length) sections.push({ title: "Course", items: [] });
        sections[sections.length - 1].items.push({
          id: r.id,
          type: mapType(r),
          title: r.title,
          seconds: r.duration || (r.asset && r.asset.duration) || 0,
          aiSummary: null,
        });
      }
      url = page.next ? new URL(page.next, `https://${host}`).href : null;
      await sleep(delay);
    }
    if (!results) return null;
    const items = [];
    let n = 0;
    for (const sec of sections) {
      for (const it of sec.items) {
        n++;
        items.push({ ...it, n, section: sec.title });
      }
    }
    return { sections: sections.length, items, via: "API subscriber-curriculum-items" };
  }

  /* ---------- vtt -> plain text ---------- */
  function vttToText(vtt) {
    const out = [];
    const seen = new Set();
    for (const raw of String(vtt).split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (/^WEBVTT|^NOTE|^Kind:|^Language:|^X-TIMESTAMP/i.test(line)) continue;
      if (/^\d+$/.test(line)) continue;
      if (/-->/.test(line)) continue;
      if (/^(align|position|line|size):/i.test(line)) continue;
      const text = line.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      if (!text || seen.has(text)) continue;
      seen.add(text);
      out.push(text);
    }
    return out.join(" ").replace(/\s+/g, " ").trim();
  }

  /* ---------- the exam version the course was written for (description only) ---------- */
  function writtenFor(html) {
    const d =
      (/<meta[^>]+(?:name|property)="(?:description|og:description)"[^>]+content="([^"]*)"/i.exec(html) || [])[1] || "";
    const m = /SAP-C0[23]/.exec(d);
    return m ? m[0] : null;
  }

  /* ---------- course id: four sources, most frequent wins ---------- */
  function findCourseId(html) {
    const cands = [];
    const pats = [
      /"courseId"\s*:\s*"?(\d{4,10})/g,
      /"course_id"\s*:\s*"?(\d{4,10})/g,
      /udemycdn\.com\/course\/\d+x\d+\/(\d{4,10})_/g,
      /\/course\/[a-z0-9-]+\/(\d{4,10})(?:[/?"]|$)/g,
    ];
    for (const re of pats) {
      let m;
      while ((m = re.exec(html))) cands.push(m[1]);
    }
    if (!cands.length) return null;
    const counts = new Map();
    for (const c of cands) counts.set(c, (counts.get(c) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }

  /* ---------- same-origin fetch with the page's own cookies, and 429 discipline ---------- */
  let delay = BASE_DELAY_MS;

  async function get(url, asText) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 20000);
      let r;
      try {
        r = await fetch(url, { credentials: "include", signal: ctl.signal, headers: { accept: asText ? "*/*" : "application/json" } });
      } catch (e) {
        const why = e && e.name === "AbortError" ? "TIMEOUT after 20s (no response)" : String((e && e.message) || e);
        warn(`fetch failed: ${why} — ${url.slice(0, 110)}`);
        warn("if this repeats, an ad-blocker/privacy extension is blocking api-2.0 on this host — pause it for nter.udemy.com and re-paste");
        if (attempt === 3) return null;
        await sleep(1500 * (attempt + 1));
        continue;
      } finally {
        clearTimeout(timer);
      }
      if (r.status === 429) {
        warn(`429 — cooling down ${COOLDOWN_MS / 1000}s, then delay ×1.6`);
        await sleep(COOLDOWN_MS);
        delay = Math.min(4000, Math.round(delay * 1.6));
        continue;
      }
      if (r.status === 403) {
        warn("403 — the session may have expired; reload, sign in, re-paste");
        return null;
      }
      if (!r.ok) {
        warn(`HTTP ${r.status} ${url.slice(0, 120)}`);
        return null;
      }
      if (attempt > 0) delay = Math.max(BASE_DELAY_MS, Math.round(delay * 0.8));
      return asText ? await r.text() : await r.json();
    }
    return null;
  }

  /* ============ which lecture endpoint does this tenant answer? ============ */
  const SPELLS = [
    ["subscribed-courses", (cid, lid) => `https://${host}/api-2.0/users/me/subscribed-courses/${cid}/lectures/${lid}/?fields[lecture]=id,title,asset,caption&fields[asset]=caption&fields[caption]=url,locale`],
    ["bare-lecture", (lid) => `https://${host}/api-2.0/lectures/${lid}/?fields[lecture]=id,title,asset,caption&fields[asset]=caption&fields[caption]=url,locale`],
    ["curriculum-item", (cid, lid) => `https://${host}/api-2.0/users/me/subscribed-courses/${cid}/curriculum-items/${lid}/?fields[lecture]=id,title,asset,caption&fields[asset]=caption&fields[caption]=url,locale`],
  ];

  async function probeLecture(courseId, lectureId) {
    log(`probing 3 lecture endpoints for lecture ${lectureId}…`);
    const rows = [];
    let chosen = null;
    for (const [name, make] of SPELLS) {
      const r = await get(make(courseId, lectureId));
      const caps = (r && (r.captions || (r.asset && r.asset.captions))) || [];
      const ok = !!r;
      rows.push({ endpoint: name, answered: ok, captions: caps.length, fields: r ? Object.keys(r).join(",") : "—" });
      if (ok && caps.length && !chosen) chosen = name;
      await sleep(delay);
    }
    try {
      console.table(rows);
    } catch {
      log(JSON.stringify(rows));
    }
    log(`lecture endpoint chosen: ${chosen || "NONE — no endpoint returned captions"}`);
    return chosen;
  }

  /* ============ discovery: dump the real object shapes instead of guessing field names ============ */
  const shorten = (v) => {
    if (v == null) return v;
    if (typeof v === "string") return v.length > 220 ? `${v.slice(0, 220)}…(${v.length})` : v;
    if (typeof v === "number" || typeof v === "boolean") return v;
    if (Array.isArray(v)) return { array: v.length, first: v.length ? shorten(v[0]) : null };
    if (typeof v === "object") return { object: Object.keys(v).slice(0, 25) };
    return String(v);
  };

  async function discover(courseId, lectureId) {
    log(`DISCOVER — dumping @all shapes for lecture ${lectureId}`);
    const lecUrl = `https://${host}/api-2.0/users/me/subscribed-courses/${courseId}/lectures/${lectureId}/?fields[lecture]=@all&fields[asset]=@all&fields[caption]=@all`;
    const lec = await get(lecUrl);
    const asset = lec && lec.asset;
    log(`lecture keys: ${lec ? Object.keys(lec).join(",") : "NO RESPONSE"}`);
    log(`asset keys:   ${asset ? Object.keys(asset).join(",") : "none"}`);

    const hits = {};
    const scan = (obj, prefix) => {
      for (const [k, v] of Object.entries(obj || {})) {
        const name = prefix ? `${prefix}.${k}` : k;
        if (/capt|subti|transcript|media|duration|summary|minutes|length/i.test(k)) hits[name] = shorten(v);
        else if (v && typeof v === "object" && !Array.isArray(v)) scan(v, name);
      }
    };
    scan(lec, "");
    try {
      console.table(Object.entries(hits).map(([k, v]) => ({ field: k, value: JSON.stringify(v) })));
    } catch {
      log(JSON.stringify(hits));
    }

    const curUrl =
      `https://${host}/api-2.0/courses/${courseId}/subscriber-curriculum-items/` +
      `?page_size=3&fields[lecture]=@all&fields[chapter]=@all&fields[asset]=@all`;
    const cur = await get(curUrl);
    const sample = cur && Array.isArray(cur.results) ? cur.results.find((r) => r._class !== "chapter") : null;
    log(`curriculum-items sample keys: ${sample ? Object.keys(sample).join(",") : "NO RESPONSE"}`);
    if (sample) log(`curriculum-items sample: ${JSON.stringify(shorten(sample))}`);

    return {
      lectureKeys: lec ? Object.keys(lec) : null,
      assetKeys: asset ? Object.keys(asset) : null,
      fieldHits: hits,
      lectureSample: shorten(lec),
      assetSample: asset ? shorten(asset) : null,
      curriculumSample: sample ? shorten(sample) : null,
    };
  }

  /* ---------- main ---------- */
  (async () => {
    log(`host=${host}`);

    const page = diagnostics();
    const html = page.html;
    const scriptsText = page.text;

    let courseId = findCourseId(html) || findCourseId(scriptsText);
    if (!courseId) {
      const slug = (location.pathname.split("/")[2] || "").trim();
      if (slug) {
        const c = await get(`https://${host}/api-2.0/courses/${slug}/?fields[course]=id,title`);
        if (c && c.id) courseId = String(c.id);
      }
    }
    log(`courseId=${courseId ?? "NOT FOUND"}`);

    let cur = curriculumFromPage(html, scriptsText);
    log(`page payload: ${cur ? `${cur.sections} sections, ${cur.items.length} items (${cur.via})` : "no curriculum JSON"}`);

    if (!cur && courseId) {
      log("falling back to the curriculum API…");
      cur = await curriculumFromApi(courseId);
      log(`curriculum API: ${cur ? `${cur.sections} sections, ${cur.items.length} items` : "FAILED"}`);
    }
    if (!cur) {
      warn("STOPPED: no curriculum from the page payload and none from the API.");
      warn("Send the DIAGNOSTIC line above — it reports what the page really contained.");
      return;
    }

    log(`items ${cur.items.length} · video ${cur.items.filter((x) => x.type === "VIDEO_LECTURE").length} · articles ${cur.items.filter((x) => x.type === "ARTICLE_LECTURE").length}`);
    if (!courseId) {
      warn("could not resolve the course id — the curriculum was read but NO lecture text can be fetched.");
      warn("reload the lecture page and re-paste; the id comes from the page or from /api-2.0/courses/<slug>/");
    }

    const storeKey = key(courseId || "unknown");
    let store = {};
    try {
      store = JSON.parse(localStorage.getItem(storeKey) || "{}");
    } catch { store = {}; }
    const have = Object.keys(store).length;
    if (have) log(`resume: ${have} lecture(s) already captured in localStorage`);

    let todo = cur.items.filter((x) => x.type === "VIDEO_LECTURE" || x.type === "ARTICLE_LECTURE");
    if (ONLY) todo = todo.filter((x) => ONLY.includes(x.n));
    if (MAX) todo = todo.slice(0, MAX);

    /* discovery mode: dump the real shapes, then stop */
    let discoveryData = null;
    if (DISCOVER && courseId) {
      const fv = cur.items.find((x) => x.type === "VIDEO_LECTURE") || cur.items[0];
      discoveryData = await discover(courseId, fv.id);
      log("DISCOVER = true — stopping. Set it to false for the real run.");
      todo = [];
    }

    /* which lecture endpoint answers on this tenant? probe before bulk fetching */
    let spellName = "subscribed-courses";
    if (courseId && !DISCOVER) {
      const firstVideo = cur.items.find((x) => x.type === "VIDEO_LECTURE") || cur.items[0];
      if (firstVideo) {
        const chosen = await probeLecture(courseId, firstVideo.id);
        if (chosen) spellName = chosen;
      }
    }
    const spellBase = (lid) => {
      const make = (SPELLS.find(([n]) => n === spellName) || SPELLS[0])[1];
      return make(courseId, lid).split("?")[0];
    };
    if (PROBE_ONLY) {
      log("PROBE_ONLY = true — stopping after the probe. Set it to false for the real run.");
      todo = [];
    }

    let got = 0, noCap = 0, failed = 0;
    for (const it of todo) {
      if (store[it.id]) { got++; continue; }
      if (!courseId) break;
      log(`  → ${it.n}/${cur.items.length} ${String(it.title).slice(0, 55)}`);
      const base = spellBase(it.id);
      let text = null;

      if (it.type === "ARTICLE_LECTURE") {
        const j = await get(base + "?fields[lecture]=id,title,body");
        if (j && j.body) {
          text = j.body
            .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
            .replace(/<[^>]+>/g, "\n")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
        }
      } else {
        const j = await get(base + "?fields[lecture]=id,title,asset,caption&fields[asset]=caption&fields[caption]=url,locale");
        const caps = (j && (j.captions || (j.asset && j.asset.captions))) || [];
        const en = caps.find((c) => /^en/i.test(c.locale || "")) || caps[0];
        if (en && en.url) {
          const vtt = await get(en.url, true);
          if (vtt) text = vttToText(vtt);
        }
        if (!text) noCap++;
      }

      if (text) {
        store[it.id] = text;
        localStorage.setItem(storeKey, JSON.stringify(store));
        got++;
        log(`  ${it.n}/${cur.items.length} ${it.title.slice(0, 55)} — ${text.length} chars`);
      } else {
        failed++;
      }
      await sleep(delay);
    }

    log(`done: ${got} captured · ${noCap} without captions · ${failed} failed · of ${todo.length} requested`);

    /* ---------- download one json ---------- */
    const payload = {
      captured: new Date().toISOString().slice(0, 19),
      source: location.href,
      host,
      courseId,
      curriculum_via: cur.via,
      exam_version_written_for: writtenFor(html),
      licence_note:
        "Licensed Udemy content, captured from the owner's own subscription for personal study. Never redistribute; never ship in a bank or npm package; never treat as an exam answer key.",
      sections: cur.sections,
      video_seconds: cur.items.filter((x) => x.type === "VIDEO_LECTURE").reduce((a, x) => a + x.seconds, 0),
      ai_summaries: cur.items.filter((x) => x.aiSummary).length,
      discovery: discoveryData,
      items: cur.items.map((x) => ({ ...x, minutes: Math.round((x.seconds / 60) * 10) / 10, text: store[x.id] || null })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `udemy-capture-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    log(`downloaded ${a.download} (${(blob.size / 1024).toFixed(0)} KB) — move it to certs/SAPC03/research/udemy/ and run udemy_import.mjs`);
    log(`to start over: udemyCapture.clear()`);
  })();

  window.udemyCapture = {
    clear() {
      Object.keys(localStorage).filter((k) => k.startsWith("udemy-capture:")).forEach((k) => localStorage.removeItem(k));
      console.log("[udemy] cleared");
    },
    dump() {
      const k = Object.keys(localStorage).find((x) => x.startsWith("udemy-capture:"));
      return k ? JSON.parse(localStorage.getItem(k)) : {};
    },
    diagnose: diagnostics,
  };
})();
