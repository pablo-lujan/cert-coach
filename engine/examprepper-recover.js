/**
 * Examprepper RECOVERY — get back the questions the failed run already collected.
 *
 * The v6 extractor writes its progress to sessionStorage after EVERY page, under
 * the key `ep_state_<examId>`. So even when a 429 replaced the page and the script
 * died mid-crawl, the questions up to that point are still in this tab.
 *
 * Paste this into the console of ANY page on the same site (same tab — the state
 * lives in sessionStorage, which is per-tab). It downloads what was saved.
 */
(() => {
  const keys = Object.keys(sessionStorage).filter((k) => k.startsWith("ep_state_"));
  if (!keys.length) {
    console.log("No saved state found in this tab. sessionStorage is per-tab, so this must be the same tab (and not reloaded into a different tab) as the failed run.");
    return "nothing saved";
  }
  let total = 0;
  keys.forEach((k, idx) => {
    const st = JSON.parse(sessionStorage.getItem(k) || "{}");
    const questions = st.questions || [];
    total += questions.length;
    console.log(`${k}: ${questions.length} questions, ${(st.perPage || []).length} page(s), savedAt ${st.savedAt || "?"}, nextPage ${st.nextPage}`);

    const payload = {
      schema: 1,
      cert: st.cert || "UNKNOWN",
      examVersion: `examprepper exam ${st.examId}`,
      sourceUrl: location.origin + "/exam/" + st.examId,
      extractedAt: new Date().toISOString(),
      pages: { total: null, processed: (st.perPage || []).length, complete: false, full: false, stopReason: "recovered from an interrupted run" },
      perPage: st.perPage || [],
      census: questions.reduce((a, q) => { a[q.type] = (a[q.type] || 0) + 1; if (!q.answer.length) a.withoutAnswer = (a.withoutAnswer || 0) + 1; return a; }, {}),
      warnings: ["Recovered from sessionStorage after an interrupted run."],
      debug: st.debug || [],
      questions: questions.map((q, i) => ({
        id: i + 1,
        md5: null,
        examVersion: `examprepper exam ${st.examId}`,
        question: q.question,
        options: (q.options || []).map((o) => ({ value: o.value, text: o.text, images: [] })),
        answer: q.answer || [],
        correctRaw: (q.answer || []).join(","),
        explanation: q.explanation || "",
        images: [],
        expImages: [],
        selects: [],
        type: q.type || "mcq",
        sourceUrl: location.origin + "/exam/" + st.examId + "/" + q.page,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${String(st.cert || "UNKNOWN").replace(/[^A-Za-z0-9]/g, "")}_examprepper_recovered${idx ? "_" + idx : ""}.json`;
    a.click();
  });
  console.log(`recovered ${total} questions into ${keys.length} file(s)`);
  return `recovered ${total}`;
})();
