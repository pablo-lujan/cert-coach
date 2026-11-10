/**
 * examprepper PROBE 2 — two things at once, from your own tab (no iframe).
 *
 * A) Why only 3 of 5 items parsed: dumps the real text of two accordion items
 *    AFTER clicking their Show Answer buttons, so the option/answer/explan­ation
 *    patterns can be pinned exactly.
 * B) Whether a plain authenticated fetch of a page URL returns the questions and
 *    answers in the server HTML (Next.js often ships them in __NEXT_DATA__).
 *    If it does, the whole extractor becomes a simple fetch loop with no clicks
 *    and no iframes — which also sidesteps the login redirect the iframe hit.
 *
 * It clicks only the "Show Answer" buttons on the page you already have open,
 * and performs one same-origin GET. Nothing is changed, nothing is uploaded.
 */
(async () => {
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const out = { a: {}, b: {} };

  // ── A) what does a revealed item look like? ───────────────────────────────
  const reveal = [...document.querySelectorAll("button,a,[role=button]")].filter((b) =>
    /^show answer$/i.test(clean(b.textContent))
  );
  for (const b of reveal) { try { b.click(); } catch {} }
  await new Promise((r) => setTimeout(r, 1800));

  const items = [...document.querySelectorAll(".chakra-accordion__item")];
  out.a.revealClicked = reveal.length;
  out.a.itemCount = items.length;
  out.a.samples = items.slice(0, 2).map((el, i) => {
    const t = (el.innerText || el.textContent || "").trim();
    return {
      i,
      len: t.length,
      head: t.slice(0, 120),
      // the part that matters: everything from the first option letter onward
      tail: t.slice(-700),
      hasCorrectAnswer: /correct answer/i.test(t),
      hasExplanation: /explanation/i.test(t),
      optionLikeLines: t.split("\n").filter((l) => /^\s*[A-F][.)\]:\-]\s*\S/.test(l)).length,
    };
  });

  // ── B) is the data in the server HTML? ────────────────────────────────────
  const probeUrls = ["/exam/34/1", "/exam/34/2"];
  out.b.pages = [];
  for (const u of probeUrls) {
    try {
      const res = await fetch(u, { credentials: "include" });
      const html = await res.text();
      const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      let nextDataKeys = null;
      let questionsInNextData = null;
      if (nd) {
        try {
          const j = JSON.parse(nd[1]);
          nextDataKeys = Object.keys(j).concat(Object.keys(j.props?.pageProps || {}).map((k) => "pageProps." + k));
          questionsInNextData = JSON.stringify(j).match(/"question/gi)?.length || 0;
        } catch { nextDataKeys = ["<unparsable>"]; }
      }
      out.b.pages.push({
        u,
        status: res.status,
        url: res.url.replace(location.origin, ""),
        htmlLen: html.length,
        hasNextData: !!nd,
        nextDataKeys,
        questionsInNextData,
        correctAnswerInHtml: /correct answer/i.test(html),
        explanationInHtml: /explanation/i.test(html),
        // is the "show answer" text itself in the HTML (i.e. server-rendered)?
        showAnswerInHtml: /show answer/i.test(html),
        snippet: nd ? clean(nd[1]).slice(0, 260) : clean(html).slice(0, 200),
      });
    } catch (e) {
      out.b.pages.push({ u, error: String(e.message || e) });
    }
  }

  const line = "EPPROBE2 " + JSON.stringify(out);
  console.log(line);
  try { copy(line); } catch {}
  console.log("--- readable ---");
  console.log("A: reveal=" + out.a.revealClicked + " items=" + out.a.itemCount);
  out.a.samples.forEach((s) => console.log(`  item ${s.i}: len=${s.len} options=${s.optionLikeLines} answer=${s.hasCorrectAnswer} expl=${s.hasExplanation}\n    tail: ${s.tail.slice(0, 300)}`));
  out.b.pages.forEach((p) => console.log(`B: ${p.u} -> ${p.status} len=${p.htmlLen} nextData=${p.hasNextData} q=${p.questionsInNextData} answerInHtml=${p.correctAnswerInHtml} showAnswerInHtml=${p.showAnswerInHtml}`));
  return "probe 2 done — the EPPROBE2 line is on your clipboard";
})();
