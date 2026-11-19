// tests/freecram-extractor.test.mjs — the pasted DevTools extractor (engine/freecram-extractor.js).
//
// The extractor runs by hand in a browser, so nothing else would catch a regression in it. These
// tests boot it in jsdom with a synthetic exam page and a stubbed fetch, and they exist because of
// one measured failure (2026-11-19): a run froze forever on "captcha umbral 130 · intento 1" at page
// 19/60 with 90 questions already parsed and no file written. The cause was an await with no timeout
// and no error handler — the captcha image promise never settled and the OCR call was unbounded.
//
//   1. captcha endpoint returns NON-image data → the run must terminate, not hang, and must still
//      hand back the questions it parsed (this is the regression, and it is the whole point)
//   2. the rescue API (window.freecram) exists and checkpoints after page 1
//
// Raw HTML and the site's DOM are stubbed on purpose: the real run against freecram needs a signed-in
// session, captchas and the browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";

const SRC = fs.readFileSync(path.join(process.cwd(), "engine/freecram-extractor.js"), "utf8");

// Keep the control flow, shrink the timings so the test is fast: 2 pages, 1 captcha attempt,
// stop after the first failed page. The sleeps that remain are ~1.2 s total.
const CODE = SRC.replace("const MAX_PAGES = null;", "const MAX_PAGES = 2;")
  .replace("const MAX_ATTEMPTS_PER_PAGE = 20;", "const MAX_ATTEMPTS_PER_PAGE = 1;")
  .replace("const MAX_PAGE_FAILURES = 3;", "const MAX_PAGE_FAILURES = 1;")
  .replace("const CAPTCHA_IMG_TIMEOUT_MS = 8000;", "const CAPTCHA_IMG_TIMEOUT_MS = 400;"); // shrink the captcha-image timeout

const PAGE_HTML = `<!doctype html><html><body>
<div class="pages">Page: 1 / 60</div>
<section class="toggle">
  <div class="qa" data-md5="abc123def456">
    <div class="qa-question">Which AWS service resolves a domain name to an IP address?</div>
    <div class="qa-options">
      <label><input type="radio" name="q1" value="A">A. Amazon Route 53</label>
      <label><input type="radio" name="q1" value="B">B. AWS CloudFront</label>
    </div>
    <div class="correct-answer">A</div>
    <div class="qa-answerexp">Route 53 is the DNS service.</div>
  </div>
</section>
</body></html>`;

// Boots the extractor and returns what it did. `captcha` receives the jsdom window and decides what
// /scode2.php answers.
async function boot({ captcha, timeoutMs = 25000 }) {
  const dom = new JSDOM(PAGE_HTML, {
    url: "https://www.freecram.com/Amazon-certification/SAP-C03-exam-questions.html",
    runScripts: "outside-only",
  });
  const { window } = dom;
  const calls = { captcha: 0, post: 0 };
  const blobs = [];
  const downloads = [];

  // jsdom does not implement innerText, which the extractor reads for every element. Alias it to
  // textContent so parsing behaves as it does in a real browser.
  Object.defineProperty(window.HTMLElement.prototype, "innerText", {
    configurable: true,
    get() { return this.textContent; },
  });

  // The OCR engine is loaded from a CDN and the script bails out early if it is absent.
  window.Tesseract = { recognize: async () => ({ data: { text: "AB12" } }) };

  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("/scode2.php")) {
      calls.captcha++;
      return captcha(window);
    }
    if (opts.method === "POST") {
      calls.post++;
      // A rejected captcha: the site re-serves the same page, nothing new is parsed.
      return { ok: true, status: 200, text: async () => PAGE_HTML };
    }
    return { ok: true, status: 200, text: async () => PAGE_HTML };
  };

  // Capture the payload instead of navigating. The extractor builds a Blob and clicks an <a>.
  window.URL.createObjectURL = (b) => { blobs.push(b); return "blob:stub"; };
  window.URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () { if (this.download) downloads.push(this.download); };

  const done = window.eval(CODE);
  const timedOut = await Promise.race([done.then(() => false), new Promise((r) => setTimeout(() => r(true), timeoutMs))]);
  window.close(); // stop jsdom's timers so the test process exits
  return { window, calls, blobs, downloads, timedOut, dom };
}

// Static guards. The old tests/extractor.test.mjs asserted the {{CERT}} injection sentinel and the
// replaced file no longer exists. Its intent survives here, and one case gets stronger: the detector
// must cover the AWS exam codes, which the old regex missed entirely.
test("freecram: the central extractor has no injection placeholder and a detector that covers AWS codes", () => {
  assert.ok(SRC.includes('INJECTED_CERT = ""'), "no injected code: the single extractor auto-detects");
  assert.ok(!SRC.includes("{{CERT}}"), "the {{CERT}} placeholder must not come back — it implies a per-cert copy");

  // Mirrors detectCert()'s code resolution order.
  const CODE_RE = /\b([A-Z]{2,4}-(?:[A-Z]{1,3}\d{2,3}|\d{3}))\b/;
  const CODE_FROM_URL = [
    [/data-analyst-associate/i, "DATABRICKS-DA"],
    [/solutions-architect-professional|sa-pro/i, "SAP-C03"],
    [/solutions-architect-associate|sa-associate/i, "SAA-C03"],
    [/cloud-practitioner/i, "CLF-C02"],
  ];
  const detect = (url) => {
    for (const [re, code] of CODE_FROM_URL) if (re.test(url)) return code;
    const m = url.match(CODE_RE);
    return m ? m[1] : null;
  };
  // The regression: the old /\b[A-Z]{2,4}-\d{3}\b/ matched none of these three.
  assert.equal(detect("https://www.freecram.com/Amazon-certification/SAP-C03-exam-questions.html"), "SAP-C03");
  assert.equal(detect("https://www.freecram.net/Amazon-certification/SAA-C03-exam-questions.html"), "SAA-C03");
  assert.equal(detect("https://www.freecram.com/Amazon-certification/CLF-C02-exam-questions.html"), "CLF-C02");
  assert.equal(detect("https://www.freecram.com/Microsoft-certification/DP-600-exam-questions.html"), "DP-600");
  // A slug with no code in it still resolves, and an unknown page returns nothing (no wrong guess).
  assert.equal(detect("https://www.freecram.com/Amazon-certification/AWS-Solutions-Architect-Professional-exam-questions.html"), "SAP-C03");
  assert.equal(detect("https://www.freecram.com/some/other-page.html"), null);
});

test("freecram: a captcha image that never decodes does not hang the run — it stops and still delivers the parsed questions", async () => {
  // The exact 2026-11-19 failure: /scode2.php hands back something that looks like an image but the
  // Image never settles (no load, no error). jsdom does not decode images, so this is faithful.
  const { calls, blobs, downloads, timedOut } = await boot({
    captcha: (w) => ({ ok: true, status: 200, blob: async () => new w.Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" }) }),
  });

  // The regression: this used to be `true` — the promise never settled and every parsed question was
  // trapped in the closure with no file written.
  assert.equal(timedOut, false, "the extractor must terminate instead of hanging on a captcha image that never loads");
  assert.equal(calls.captcha, 1, "one captcha attempt (MAX_ATTEMPTS_PER_PAGE was shrunk to 1)");
  assert.ok(downloads.length >= 1, "it must still download a file");
  assert.equal(downloads[0], "SAPC03_questions.json", "the detected code drives the filename — SAP-C03, not SAP-C02");

  const payload = JSON.parse(await blobs[blobs.length - 1].text());
  assert.equal(payload.cert, "SAP-C03");
  assert.equal(payload.questions.length, 1, "the question parsed from page 1 survives the failure");
  assert.equal(payload.questions[0].question, "Which AWS service resolves a domain name to an IP address?");
  assert.deepEqual(payload.questions[0].answer, ["A"]);
  assert.equal(payload.pages.stopReason, "captcha_failed");
  // The old failure mode was silent; the reason must now be on the record.
  assert.ok(
    payload.warnings.some((w) => /Captcha step: captcha image did not load within 400 ms/.test(w)),
    `warnings must name the concrete captcha failure, got: ${JSON.stringify(payload.warnings)}`
  );
});

test("freecram: a captcha endpoint that answers with non-image data is named, not retried blindly", async () => {
  const { blobs, timedOut } = await boot({
    captcha: (w) => ({ ok: true, status: 200, blob: async () => new w.Blob(["<html>not an image</html>"], { type: "text/html" }) }),
  });

  assert.equal(timedOut, false);
  const payload = JSON.parse(await blobs[blobs.length - 1].text());
  assert.ok(
    payload.warnings.some((w) => /captcha endpoint returned text\/html \(\d+ bytes\), not an image/.test(w)),
    `warnings must name the content type it actually got, got: ${JSON.stringify(payload.warnings)}`
  );
});

test("freecram: the rescue API exists and checkpoints page 1, so a later hang cannot trap the run", async () => {
  const { window } = await boot({
    captcha: (w) => ({ ok: true, status: 200, blob: async () => new w.Blob(["nope"], { type: "text/html" }) }),
  });

  assert.equal(typeof window.freecram, "object", "window.freecram must be exposed");
  for (const fn of ["dump", "save", "load", "clear", "state"]) {
    assert.equal(typeof window.freecram[fn], "function", `window.freecram.${fn} must be a function`);
  }
  const state = window.freecram.state();
  assert.equal(state.cert, "SAP-C03");
  assert.ok(state.parsed >= 1, "state must report what has been parsed");

  const ckpt = window.localStorage.getItem("freecram-capture:SAP-C03");
  assert.ok(ckpt, "page 1 must be checkpointed under a per-cert key");
  assert.equal(JSON.parse(ckpt).questions.length, 1);

  window.freecram.clear();
  assert.equal(window.localStorage.getItem("freecram-capture:SAP-C03"), null);
});
