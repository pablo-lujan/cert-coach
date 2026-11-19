/**
 * Freecram extractor — THE single copy for the CERT_COACH pipeline.
 *
 * There is one freecram extractor, like the one examprepper extractor
 * (`engine/examprepper-extractor.js`). Do NOT copy it into a <CERT>/ folder:
 * a per-cert copy freezes at creation time, drifts from this file, and gets the
 * exam code wrong when a workspace is renamed (the SAPC03/ copy still said
 * SAPC02 after the workspace moved to SAP-C03).
 *
 * HOW TO USE
 *   1. Open the exam page on freecram (e.g.
 *      https://www.freecram.com/Amazon-certification/SAP-C03-exam-questions.html)
 *      and sign in with the free account.
 *   2. Open DevTools (F12) -> Console. Type "allow pasting" if Chrome blocks paste.
 *   3. Paste this whole file and press Enter.
 *   4. It prints the exam code it detected. If that is wrong, stop it, set
 *      `window.CERT_CODE = "SAP-C03"` and paste again.
 *   5. When it finishes, one file lands in Downloads: <CERT>_questions.json
 *      Move it to <CERT>/raw/ (or let the agent find it in Downloads).
 *
 * The output is a single JSON object:
 *   { cert, examVersion, sourceUrl, extractedAt, pages, complete, questions[] }
 * Each question keeps its image URLs, so image-only items (hotspots, code
 * completion, drag-and-drop) can be read later by a vision-capable agent
 * instead of being silently lost.
 *
 * Personal use only. 
 */
(async () => {
  "use strict";

  // ── configuration ──────────────────────────────────────────────────────────
  const INJECTED_CERT = "";         // "" = auto-detect. Force it with window.CERT_CODE.
  const EXPORT_HTML = false;        // one JSON is enough for the coach
  const MAX_PAGES = null;           // null = free half; set a number to override (e.g. total site pages)
  const MAX_ATTEMPTS_PER_PAGE = 20;
  const MAX_PAGE_FAILURES = 3;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Exam codes this repo actually has workspaces for (cert_meta.code). The AWS
  // codes carry a LETTER after the hyphen — SAP-C03, SAA-C03, CLF-C02 — so the
  // old /\b[A-Z]{2,4}-\d{3}\b/ matched DP-600 and missed every AWS exam.
  const CODE_RE = /\b([A-Z]{2,4}-(?:[A-Z]{1,3}\d{2,3}|\d{3}))\b/;
  const CODE_FROM_URL = [
    [/data-analyst-associate/i, "DATABRICKS-DA"],
    [/solutions-architect-professional|sa-pro/i, "SAP-C03"],
    [/solutions-architect-associate|sa-associate/i, "SAA-C03"],
    [/cloud-practitioner/i, "CLF-C02"],
  ];

  function detectCert() {
    if (INJECTED_CERT && !INJECTED_CERT.includes("{")) return INJECTED_CERT;
    if (window.CERT_CODE) return String(window.CERT_CODE).trim().toUpperCase();
    const url = location.href;
    for (const [re, code] of CODE_FROM_URL) if (re.test(url)) return code;
    const text = `${url} ${document.title} ${document.body?.innerText?.slice(0, 4000) || ""}`;
    const m = text.match(CODE_RE);
    if (m) return m[1];
    const p = window.prompt("Exam code? (e.g. SAP-C03, DP-600, PL-300, DATABRICKS-DA)");
    return (p || "").trim().toUpperCase();
  }

  const certificacion = detectCert();
  if (!certificacion) {
    console.error("No exam code. Set window.CERT_CODE = 'SAP-C03' and run again.");
    return;
  }
  console.log(`%c[freecram] exam code detected: ${certificacion}${window.CERT_CODE ? " (window.CERT_CODE)" : " — wrong? set window.CERT_CODE and re-paste"}`, "color:#89b837;font-weight:bold");
  const certificacionLimpia = certificacion
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_]/g, "");

  // ── OCR engine (only needed for the captcha) ───────────────────────────────
  let ocrReady = false;
  try {
    await new Promise((resolve, reject) => {
      if (window.Tesseract) return resolve();
      const script = document.createElement("script");
      script.src = "https://unpkg.com/tesseract.js@5.1.0/dist/tesseract.min.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Tesseract.js blocked (CSP or network)"));
      document.head.appendChild(script);
      setTimeout(() => reject(new Error("Tesseract.js timeout")), 30000);
    });
    ocrReady = true;
  } catch (e) {
    console.error("OCR engine failed:", e.message);
  }

  // ── page total ────────────────────────────────────────────────────────────
  const pageMatch = document.documentElement.outerHTML.match(/Page:\s*\d+\s*\/\s*(\d+)/);
  const totalSitio = pageMatch ? parseInt(pageMatch[1], 10) : null;
  // Free tier is roughly half. Never claim completeness without the parsed total.
  const freeHalf = totalSitio ? Math.floor(totalSitio / 2) : 20;
  const totalPaginas = MAX_PAGES ? (totalSitio ? Math.min(MAX_PAGES, totalSitio) : MAX_PAGES) : freeHalf;

  // ── UI panel ──────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:20px;right:20px;z-index:99999;background:#1a1e2a;color:#fff;border:3px solid #89b837;padding:20px;border-radius:10px;width:420px;font-family:Arial,sans-serif;box-shadow:0 4px 15px rgba(0,0,0,.5)";
  panel.innerHTML = `
    <h3 style="margin:0 0 8px;color:#89b837;font-size:16px">Extractor ${certificacion}</h3>
    <div id="cc-status" style="font-size:14px;margin-bottom:8px">Iniciando...</div>
    <div id="cc-preview" style="font-size:12px;color:#aaa;font-family:monospace;background:#0d1117;padding:8px;border-radius:4px;max-height:90px;overflow:auto;white-space:pre-wrap"></div>`;
  document.body.appendChild(panel);
  const statusEl = panel.querySelector("#cc-status");
  const previewEl = panel.querySelector("#cc-preview");
  const setStatus = (html) => (statusEl.innerHTML = html);

  if (!ocrReady) {
    setStatus(`❌ No se pudo cargar el OCR.<br><small>Revisa la consola o usa la exportación manual de HTML.</small>`);
    return;
  }

  let csrftoken =
    document.querySelector('input[name="csrftoken"]')?.value ||
    document.querySelector('input[name="__RequestVerificationToken"]')?.value ||
    "";
  const urlBase = location.href.split("?")[0];

  // ── parse one HTML document ───────────────────────────────────────────────
  const preguntasJSON = [];
  const md5Registrados = new Set();
  let bancoSoloPreguntasHTML = "";
  let bancoConSolucionesHTML = "";
  let pagesProcessed = 0;

  function cleanText(s) {
    return String(s || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function answerLetters(raw) {
    const s = String(raw || "").trim().toUpperCase();
    if (!s) return [];
    // A bare letter list, e.g. "B" or "A, E".
    if (/^[A-H](?:\s*[,;/&]\s*[A-H])*$/.test(s)) {
      return [...new Set(s.match(/[A-H]/g) || [])].sort();
    }
    // "Correct Answer: B" / "Correct answers: A, E".
    const labelled = s.match(/CORRECT\s+ANSWERS?\s*:\s*([A-H](?:\s*[,;/&]\s*[A-H])*)/);
    if (labelled) return [...new Set(labelled[1].match(/[A-H]/g) || [])].sort();
    // "B." / "B)" at the start of the answer text.
    const lead = s.match(/^([A-H])(?:[.)\]:\s]|$)/);
    if (lead) return [lead[1]];
    // Never harvest letters out of prose: "the answer is B because A and C..."
    return [];
  }

  function examVersionFrom(html) {
    const m = html.match(/\/([A-Z]{2,4}-?\d{3})\s+V([\d.]+)\//i);
    return m ? `${m[1]} V${m[2]}` : null;
  }

  function procesarHTML(htmlTexto) {
    const doc = new DOMParser().parseFromString(htmlTexto, "text/html");
    const secciones = doc.querySelectorAll("section.toggle");
    let anadidas = 0;

    secciones.forEach((sec) => {
      const qa = sec.querySelector(".qa");
      if (!qa) return;
      const md5 = qa.getAttribute("data-md5");
      if (md5 && md5Registrados.has(md5)) return;
      if (md5) md5Registrados.add(md5);

      const stem = cleanText(sec.querySelector(".qa-question")?.innerText || "");
      if (!stem) return;

      const options = [];
      sec.querySelectorAll(".qa-options label").forEach((label) => {
        const input = label.querySelector("input");
        const value = String(input?.value || "").toUpperCase();
        let text = cleanText(label.innerText || "");
        const prefix = text.match(/^([A-H])\s*[.)\]:-]\s*/);
        if (prefix && prefix[1].toUpperCase() === value) text = text.slice(prefix[0].length).trim();
        options.push({
          value,
          text,
          images: [...label.querySelectorAll("img")].map((i) => i.src).filter(Boolean),
        });
      });

      const images = [...sec.querySelectorAll("img")]
        .map((i) => i.src || i.getAttribute("data-src"))
        .filter(Boolean);

      const correctRaw = cleanText(sec.querySelector(".correct-answer")?.innerText || "");
      const expEl = sec.querySelector(".qa-answerexp");
      const explanation = cleanText(expEl?.innerText || "");
      const expImages = expEl ? [...expEl.querySelectorAll("img")].map((i) => i.src).filter(Boolean) : [];

      // Fallback for pages where the answer span is missing but the text says it.
      let correct = correctRaw;
      if (!correct) {
        const m = explanation.match(/Correct Answers?:\s*([A-H][A-H,\s;]*)/i);
        if (m) correct = m[1];
      }
      const answer = answerLetters(correct);

      // Dropdown / hotspot items often expose <select> elements instead of labels.
      const selects = [...sec.querySelectorAll("select")].map((s) => ({
        name: s.name || null,
        options: [...s.options].map((o) => cleanText(o.text)),
      }));

      const type = options.length >= 2 ? (answer.length > 1 ? "multi" : "mcq") : selects.length ? "dropdown" : images.length ? "image" : "unknown";

      preguntasJSON.push({
        id: preguntasJSON.length + 1,
        md5: md5 || null,
        examVersion: examVersionFrom(htmlTexto),
        question: stem,
        options,
        answer,
        correctRaw,
        explanation,
        images,
        expImages,
        selects,
        type,
        sourceUrl: location.href,
      });
      anadidas++;

      const clone = (keepAnswers) => {
        const c = sec.cloneNode(true);
        c.querySelectorAll("#answerExp, .vote-answer-button, .qa-discussion-button").forEach((el) => el.remove());
        if (keepAnswers) c.querySelectorAll(".qa-answerexp").forEach((el) => (el.style.display = "block"));
        else c.querySelectorAll(".qa-answerexp").forEach((el) => el.remove());
        return c.outerHTML;
      };
      bancoSoloPreguntasHTML += clone(false) + "<br><hr><br>";
      bancoConSolucionesHTML += clone(true) + "<br><hr><br>";
    });

    return { anadidas, doc };
  }

  // ── captcha ───────────────────────────────────────────────────────────────
  // Every await in here is bounded. The previous version had NO timeout and NO error handler on
  // either the captcha image or the OCR call, so a single bad response (e.g. /scode2.php answering
  // with a redirect or an empty body instead of a PNG) hung the whole run forever with every parsed
  // question trapped in this closure — measured 2026-11-19: frozen on "umbral 130 · intento 1" at
  // page 19/60 with 90 questions already parsed and no file written.
  // The timer is cleared when the race settles: an un-cleared timer keeps the page (and any test
  // harness) alive for the full duration long after the work is done.
  const withTimeout = (p, ms, label) => {
    let t;
    const timeout = new Promise((_, rej) => {
      t = setTimeout(() => rej(new Error(`${label} timed out after ${ms} ms`)), ms);
    });
    return Promise.race([p, timeout]).finally(() => clearTimeout(t));
  };

  let captchaDiag = null; // last concrete reason the captcha step failed

  const CAPTCHA_IMG_TIMEOUT_MS = 8000;

  async function preprocesarCaptcha(blob, umbral) {
    return new Promise((resolve) => {
      const img = new Image();
      let settled = false;
      const finish = (v) => { if (!settled) { settled = true; clearTimeout(t); resolve(v); } };
      const t = setTimeout(() => {
        console.warn(`[freecram] captcha image: load timed out (${CAPTCHA_IMG_TIMEOUT_MS} ms)`);
        captchaDiag = `captcha image did not load within ${CAPTCHA_IMG_TIMEOUT_MS} ms`;
        finish(null);
      }, CAPTCHA_IMG_TIMEOUT_MS);
      img.onerror = () => {
        console.warn("[freecram] captcha image: failed to decode — the endpoint did not return an image");
        captchaDiag = "captcha image could not be decoded (endpoint returned non-image data)";
        finish(null);
      };
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          canvas.width = img.width * 3;
          canvas.height = img.height * 3;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const brightness = 0.34 * d[i] + 0.5 * d[i + 1] + 0.16 * d[i + 2];
            const v = brightness < umbral ? 0 : 255;
            d[i] = d[i + 1] = d[i + 2] = v;
          }
          ctx.putImageData(imgData, 0, 0);
          canvas.toBlob((b) => finish(b), "image/png");
        } catch (e) {
          captchaDiag = `captcha preprocessing failed: ${e.message}`;
          finish(null);
        }
      };
      img.src = URL.createObjectURL(blob);
    });
  }

  async function resolverCaptcha(pagina) {
    captchaDiag = null;
    for (let intento = 1; intento <= MAX_ATTEMPTS_PER_PAGE; intento++) {
      let imgBlob = null;
      try {
        const resp = await withTimeout(fetch(`/scode2.php?h=30&t=${Date.now()}`), 10000, "captcha fetch");
        if (!resp.ok) {
          captchaDiag = `captcha endpoint answered HTTP ${resp.status}`;
        } else {
          imgBlob = await withTimeout(resp.blob(), 10000, "captcha body");
        }
      } catch (e) {
        captchaDiag = `captcha fetch failed: ${e.message}`;
      }
      if (!imgBlob || !imgBlob.size || !/^image\//i.test(imgBlob.type || "")) {
        if (imgBlob) captchaDiag = `captcha endpoint returned ${imgBlob.type || "no type"} (${imgBlob.size} bytes), not an image`;
        previewEl.textContent = `Pág ${pagina}/${totalPaginas} · captcha no disponible · intento ${intento}`;
        await sleep(1200);
        continue;
      }

      let codigo = "";
      for (const umbral of [130, 110, 145, 95, 160]) {
        previewEl.textContent = `Pág ${pagina}/${totalPaginas} · captcha umbral ${umbral} · intento ${intento}`;
        const limpia = await preprocesarCaptcha(imgBlob, umbral);
        if (!limpia) break; // no point trying other thresholds on a blob that will not decode
        try {
          const { data } = await withTimeout(
            Tesseract.recognize(limpia, "eng", {
              tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
            }),
            25000,
            "OCR"
          );
          codigo = data.text.trim().replace(/\s/g, "").toUpperCase();
        } catch (e) {
          captchaDiag = `OCR failed: ${e.message}`;
          codigo = "";
        }
        if (codigo.length === 4) break;
      }
      if (codigo.length !== 4) {
        await sleep(1200);
        continue;
      }
      previewEl.textContent = `Pág ${pagina}/${totalPaginas} · código ${codigo} · intento ${intento}`;

      const body = new URLSearchParams();
      body.append("recaptcha", codigo);
      body.append("do", "+");
      if (csrftoken) body.append("csrftoken", csrftoken);

      let htmlData = null;
      try {
        const response = await withTimeout(
          fetch(urlBase, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Requested-With": "XMLHttpRequest" },
            body: body.toString(),
          }),
          20000,
          "captcha POST"
        );
        htmlData = await withTimeout(response.text(), 20000, "captcha POST body");
      } catch (e) {
        captchaDiag = `captcha POST failed: ${e.message}`;
        await sleep(1200);
        continue;
      }
      if (htmlData.includes("login_or_signup") && !htmlData.includes("data-md5")) {
        return { html: null, reason: "login_required" };
      }
      const result = procesarHTML(htmlData);
      if (result.anadidas > 0) {
        const token = result.doc.querySelector('input[name="csrftoken"]')?.value;
        if (token) csrftoken = token;
        return { html: htmlData, added: result.anadidas };
      }
      captchaDiag = codigo.length === 4 ? `code "${codigo}" was rejected by the site` : captchaDiag;
      await sleep(600);
    }
    return { html: null, reason: "captcha_failed", detail: captchaDiag };
  }

  // ── run ───────────────────────────────────────────────────────────────────
  let fallos = 0;
  let stopReason = null;

  function computeCensus() {
    return preguntasJSON.reduce((acc, q) => {
      acc[q.type] = (acc[q.type] || 0) + 1;
      if (!q.answer || !q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
      if (q.images && q.images.length) acc.withImages = (acc.withImages || 0) + 1;
      if (q.selects && q.selects.length) acc.withSelects = (acc.withSelects || 0) + 1;
      return acc;
    }, {});
  }

  function computeWarnings(census) {
    const warnings = [];
    if (!preguntasJSON.length) {
      warnings.push("No questions parsed. Likely causes: this is not a question page (listing/search/login), the exam is not listed on the site yet, or the free account cannot open it.");
    } else if (preguntasJSON.length < 5) {
      warnings.push(`Only ${preguntasJSON.length} question(s) parsed — below the 5 this pipeline expects before a bank is usable.`);
    }
    if (census.withoutAnswer) warnings.push(`${census.withoutAnswer} item(s) have no parsed answer key; they stay study-only until verified or authored.`);
    if (captchaDiag) warnings.push(`Captcha step: ${captchaDiag}`);
    return warnings;
  }

  function buildPayload() {
    const census = computeCensus();
    const warnings = computeWarnings(census);
    const versiones = preguntasJSON.map((q) => q.examVersion).filter(Boolean);
    return {
      schema: 1,
      cert: certificacion,
      examVersion: versiones[0] || null,
      sourceUrl: location.href,
      extractedAt: new Date().toISOString(),
      census,
      warnings,
      pages: {
        total: totalSitio,
        target: totalPaginas,
        processed: pagesProcessed,
        complete: pagesProcessed >= totalPaginas && !stopReason,
        full: totalSitio ? pagesProcessed >= totalSitio : false,
        stopReason,
      },
      questions: preguntasJSON,
    };
  }

  function downloadPayload() {
    const payload = buildPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${certificacionLimpia}_questions.json`;
    a.click();
    return payload;
  }

  // ── checkpoint + rescue ───────────────────────────────────────────────────
  // A run lost everything on a hang: the questions live in this closure and the only save was the
  // final download. Now every page checkpoints to localStorage, and `window.freecram` can dump what
  // has been parsed at any moment — including from a browser session that has already reloaded.
  const CKPT_KEY = `freecram-capture:${certificacion}`;
  function saveCheckpoint() {
    try {
      localStorage.setItem(CKPT_KEY, JSON.stringify({ cert: certificacion, savedAt: new Date().toISOString(), pagesProcessed, questions: preguntasJSON }));
    } catch (e) {
      console.warn("[freecram] checkpoint save failed:", e.message);
    }
  }
  window.freecram = {
    cert: certificacion,
    state: () => ({ cert: certificacion, parsed: preguntasJSON.length, pagesProcessed, totalPaginas, stopReason }),
    dump: () => { const p = downloadPayload(); console.log(`[freecram] dumped ${p.questions.length} questions`); return p; },
    save: () => { saveCheckpoint(); console.log(`[freecram] checkpointed ${preguntasJSON.length} questions under "${CKPT_KEY}"`); },
    load: () => {
      const raw = localStorage.getItem(CKPT_KEY);
      if (!raw) { console.warn(`[freecram] no checkpoint at "${CKPT_KEY}"`); return null; }
      const ck = JSON.parse(raw);
      const payload = { schema: 1, cert: ck.cert, extractedAt: new Date().toISOString(), sourceUrl: location.href, pages: { processed: ck.pagesProcessed, stopReason: "checkpoint" }, questions: ck.questions };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${certificacionLimpia}_questions.json`;
      a.click();
      console.log(`[freecram] restored checkpoint: ${ck.questions.length} questions from ${ck.savedAt}`);
      return ck;
    },
    clear: () => { localStorage.removeItem(CKPT_KEY); console.log("[freecram] checkpoint cleared"); },
  };
  console.log(`%c[freecram] rescue helpers: window.freecram.dump() saves what is parsed right now · .save() · .load() · .clear()`, "color:#8fb2ff");

  const first = procesarHTML(document.documentElement.outerHTML);
  pagesProcessed = 1;
  saveCheckpoint();
  console.log(`Página 1: ${first.anadidas} preguntas`);

  for (let pagina = 2; pagina <= totalPaginas; pagina++) {
    setStatus(`⏳ Página <b>${pagina}/${totalPaginas}</b><br><small>Acumuladas: ${preguntasJSON.length}</small>`);
    let r;
    try {
      // Hard bound on a whole page: even if something inside the captcha step still misbehaves,
      // the run moves on and the parsed questions survive instead of freezing forever.
      r = await withTimeout(resolverCaptcha(pagina), 10 * 60 * 1000, `page ${pagina}`);
    } catch (e) {
      r = { html: null, reason: "page_timeout", detail: e.message };
    }
    if (r.reason === "login_required") {
      stopReason = "login_required";
      setStatus(`❌ Inicia sesión en Freecram (cuenta gratis) y vuelve a ejecutar.`);
      break;
    }
    if (r.html) {
      pagesProcessed++;
      fallos = 0;
      saveCheckpoint();
      console.log(`Página ${pagina}: +${r.added} (total ${preguntasJSON.length})`);
    } else {
      failosNote(r);
      fallos++;
      if (fallos >= MAX_PAGE_FAILURES) {
        stopReason = r.reason || "page_failed";
        console.error(`[freecram] stopping at page ${pagina}: ${r.detail || r.reason}`);
        // Save the partial bank rather than losing it — this is the case that trapped 90 questions.
        downloadPayload();
        break;
      }
      try {
        const html = await (await fetch(urlBase)).text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        const token = doc.querySelector('input[name="csrftoken"]')?.value;
        if (token) csrftoken = token;
      } catch {}
      await sleep(3000);
    }
    await sleep(800);
  }

  function failosNote(r) {
    if (r && r.detail) console.warn(`[freecram] page failed (${r.reason}): ${r.detail}`);
  }

  const targetComplete = pagesProcessed >= totalPaginas && !stopReason;
  const full = totalSitio ? pagesProcessed >= totalSitio : false;
  setStatus(
    targetComplete
      ? full
        ? `✅ Extracción completa: <b>${preguntasJSON.length}</b> preguntas`
        : `✅ Mitad gratuita completa: <b>${preguntasJSON.length}</b> preguntas (${pagesProcessed}/${totalSitio} páginas)`
      : `⚠️ Parcial: <b>${preguntasJSON.length}</b> preguntas (${stopReason || "fin"})`
  );
  previewEl.textContent = `Páginas ${pagesProcessed}/${totalPaginas} · ${preguntasJSON.length} preguntas`;

  const census = computeCensus();
  const warnings = computeWarnings(census);

  if (!preguntasJSON.length) {
    setStatus(`❌ 0 preguntas · ${certificacion}<br><small>${warnings[0]}</small>`);
    console.error(`[${certificacion}] 0 questions parsed.`, { totalSitio, totalPaginas, pagesProcessed, stopReason });
    console.error("Check that you are on a question page of this exam, not a listing or login page.");
    return; // never hand back an empty bank
  }

  downloadPayload();

  if (EXPORT_HTML) {
    const download = (html, name) => {
      const b = new Blob([html], { type: "text/html;charset=utf-8" });
      const l = document.createElement("a");
      l.href = URL.createObjectURL(b);
      l.download = name;
      l.click();
    };
    await sleep(500);
    download(`<meta charset="utf-8"><h1>${certificacion}</h1>${bancoSoloPreguntasHTML}`, `${certificacionLimpia}_Solo_Preguntas.html`);
    await sleep(500);
    download(`<meta charset="utf-8"><h1>${certificacion}</h1>${bancoConSolucionesHTML}`, `${certificacionLimpia}_Con_Soluciones.html`);
  }

  const censusText = Object.entries(census)
    .filter(([k]) => ["mcq", "multi", "dropdown", "image", "unknown"].includes(k))
    .map(([k, v]) => `${k}:${v}`)
    .join(" ");
  console.log(
    `%c${targetComplete ? "COMPLETO" : "PARCIAL"}: ${preguntasJSON.length} preguntas · ${pagesProcessed}/${totalPaginas} páginas · ${certificacion} · ${censusText}`,
    "color:#89b837;font-weight:bold"
  );
  if (warnings.length) console.warn(`[${certificacion}] warnings:`, warnings);
  if (!targetComplete) console.warn("El banco está incompleto. El pipeline lo marcará como parcial; no lo trates como cobertura total.");
  else if (!full) console.warn(`Extracción de la mitad gratuita (${pagesProcessed}/${totalSitio} páginas). Para el examen completo, usa una cuenta con acceso y MAX_PAGES.`);
})();
