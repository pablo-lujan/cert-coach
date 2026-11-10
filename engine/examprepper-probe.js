/**
 * examprepper PROBE — paste this into the Chrome console on an exam question
 * page and send back the one JSON line it prints.
 *
 * Why: examprepper's bot protection rejects automated browsers (Cloudflare
 * "Failed to verify your browser — Code 21"), so the extractor cannot be
 * validated from outside. This probe reports the page's real shape in a few
 * hundred characters so the extractor's selectors can be pinned to it.
 *
 * It reads the page only. It does not click anything, fetch anything, or change
 * anything.
 */
(() => {
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const text = clean(document.body?.innerText || "");
  const cls = (el) => (typeof el.className === "string" ? el.className : "").slice(0, 90);

  // Anything that looks like it holds one question.
  const containers = [...document.querySelectorAll("div,section,article,li")]
    .filter((el) => clean(el.textContent).length < 4000 && /question\s*\d+/i.test(clean(el.textContent).slice(0, 120)))
    .slice(0, 5)
    .map((el) => ({ t: el.tagName.toLowerCase(), c: cls(el), n: clean(el.textContent).length }));

  const buttons = [...document.querySelectorAll('button, a, [role="button"], [onclick]')]
    .map((b) => clean(b.textContent))
    .filter((t) => t && t.length <= 30)
    .slice(0, 25);

  const report = {
    url: location.pathname,
    title: document.title.slice(0, 80),
    len: text.length,
    total: (text.match(/question\s*\d+\s*(?:of|\/)\s*\d+/i) || [""])[0],
    answerInDom: /(correct answer|suggested answer|answer:\s*[A-E]|explanation|respuesta correcta)/i.test(text),
    answerSample: (text.match(/.{0,50}(?:correct answer|suggested answer|answer:).{0,90}/i) || [""])[0],
    counts: {
      radio: document.querySelectorAll('input[type=radio]').length,
      check: document.querySelectorAll('input[type=checkbox]').length,
      optionish: document.querySelectorAll('[class*="option" i],[class*="answer" i]').length,
      img: document.querySelectorAll('img').length,
      links: document.querySelectorAll('a[href]').length,
    },
    containers,
    buttons,
    examLinks: [...document.querySelectorAll('a[href]')]
      .filter((a) => /\/exam\/\d+\/\d+/.test(a.getAttribute("href") || ""))
      .slice(0, 6)
      .map((a) => a.getAttribute("href").slice(0, 40)),
    head: text.slice(0, 220),
  };
  const line = "EPPROBE " + JSON.stringify(report);
  console.log(line);
  copy(line); // also on the clipboard, ready to paste
  return "probe done — the JSON line is on your clipboard";
})();
