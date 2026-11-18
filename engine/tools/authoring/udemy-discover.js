/* udemy-discover.js — paste-and-run, NOTHING to edit. Answers one question:
 * what does this tenant actually expose for a lecture — captions, transcript, duration, summary?
 *
 * Use it on a signed-in Udemy Business lecture page (…/learn/lecture/<id>).
 * It fetches ONE lecture (plus a 3-item curriculum sample), prints a compact report and copies the
 * full report to the clipboard, so you can paste it straight into chat.
 *
 * It is read-only: no downloads, no storage, no writes.
 */
(async () => {
  const host = location.host;
  const origin = location.origin;
  const html = document.documentElement.outerHTML;
  const log = (...a) => console.log("%c[discover]", "color:#0aa", ...a);

  // course id: several sources, most frequent wins (CDN image paths carry it)
  const cands = [];
  for (const re of [
    /"courseId"\s*:\s*"?(\d{4,10})/g,
    /udemycdn\.com\/course\/\d+x\d+\/(\d{4,10})_/g,
    /\/course\/[a-z0-9-]+\/(\d{4,10})(?:[/?"#]|$)/g,
  ]) {
    let m;
    while ((m = re.exec(html))) cands.push(m[1]);
  }
  const counts = new Map();
  for (const c of cands) counts.set(c, (counts.get(c) || 0) + 1);
  const courseId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const lectureId = (/\/learn\/lecture\/(\d+)/.exec(location.pathname) || [])[1] || null;

  const short = (v) => {
    if (v == null) return v;
    if (typeof v === "string") return v.length > 200 ? `${v.slice(0, 200)}…(${v.length})` : v;
    if (typeof v === "number" || typeof v === "boolean") return v;
    if (Array.isArray(v)) return { array: v.length, first: v.length ? short(v[0]) : null };
    if (typeof v === "object") return { object: Object.keys(v) };
    return String(v);
  };

  const getJson = async (url) => {
    try {
      const r = await fetch(url, { credentials: "include" });
      const text = await r.text();
      let body = null;
      try { body = JSON.parse(text); } catch { body = text.slice(0, 200); }
      return { status: r.status, body };
    } catch (e) {
      return { status: "fetch-error", body: String(e && e.message) };
    }
  };

  log(`courseId=${courseId} lectureId=${lectureId} host=${host}`);
  const report = { host, courseId, lectureId, page: location.href };

  // 1. the lecture object, every field
  if (courseId && lectureId) {
    const r = await getJson(
      `${origin}/api-2.0/users/me/subscribed-courses/${courseId}/lectures/${lectureId}/` +
        `?fields[lecture]=@all&fields[asset]=@all&fields[caption]=@all`
    );
    report.lecture = { status: r.status, keys: r.body && typeof r.body === "object" ? Object.keys(r.body) : r.body };
    if (r.body && typeof r.body === "object") {
      const asset = r.body.asset || {};
      report.lecture.assetKeys = Object.keys(asset);
      report.lecture.asset = Object.fromEntries(Object.entries(asset).map(([k, v]) => [k, short(v)]));
      const hits = {};
      const scan = (o, p) => {
        for (const [k, v] of Object.entries(o || {})) {
          const name = p ? `${p}.${k}` : k;
          if (/capt|subti|transcript|media|duration|summary|minutes|length|source/i.test(k)) hits[name] = short(v);
          else if (v && typeof v === "object" && !Array.isArray(v)) scan(v, name);
        }
      };
      scan(asset, "asset");
      scan(r.body, "lecture");
      report.lecture.interesting = hits;
    }
  }

  // 2. a curriculum sample with every field (duration / summary live here if anywhere)
  if (courseId) {
    const r = await getJson(
      `${origin}/api-2.0/courses/${courseId}/subscriber-curriculum-items/?page_size=3` +
        `&fields[lecture]=@all&fields[chapter]=@all&fields[asset]=@all`
    );
    const sample = r.body && Array.isArray(r.body.results) ? r.body.results.find((x) => x._class !== "chapter") : null;
    report.curriculum = {
      status: r.status,
      sampleKeys: sample ? Object.keys(sample) : null,
      sample: sample ? Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, short(v)])) : null,
    };
  }

  // 3. other endpoint spellings worth knowing the status of
  if (courseId && lectureId) {
    report.endpoints = {};
    for (const [name, url] of Object.entries({
      "lecture-caption-field": `${origin}/api-2.0/users/me/subscribed-courses/${courseId}/lectures/${lectureId}/?fields[lecture]=caption`,
      "course-lecture": `${origin}/api-2.0/courses/${courseId}/lectures/${lectureId}/?fields[lecture]=asset,caption`,
      "lecture-transcript": `${origin}/api-2.0/users/me/subscribed-courses/${courseId}/lectures/${lectureId}/transcript/`,
      "lecture-min": `${origin}/api-2.0/users/me/subscribed-courses/${courseId}/lectures/${lectureId}/?fields[lecture]=@min`,
    })) {
      const r = await getJson(url);
      report.endpoints[name] = { status: r.status, sample: short(r.body) };
    }
  }

  // 4. does the player itself carry a caption track in the DOM?
  report.domTracks = [...document.querySelectorAll("video track, track[src], [data-purpose*='caption' i]")]
    .slice(0, 10)
    .map((el) => ({ tag: el.tagName, kind: el.getAttribute && el.getAttribute("kind"), src: el.getAttribute && (el.getAttribute("src") || "") }));

  console.log("%c[discover] REPORT", "color:#0aa;font-weight:bold", report);
  try {
    copy(JSON.stringify(report, null, 1));
    log("full report copied to your clipboard — paste it into chat");
  } catch {
    log("clipboard blocked — send the console REPORT line instead");
  }
})();
