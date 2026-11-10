/**
 * Freecram personal extractor for the CERT_COACH pipeline.
 *
 * HOW TO USE
 *   1. Open the exam page on freecram.net and sign in with the free account.
 *   2. Open DevTools (F12) -> Console. Type "allow pasting" if Chrome blocks paste.
 *   3. Paste this whole file and press Enter.
 *   4. When it finishes, one file lands in Downloads: <CERT>_questions.json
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
  const INJECTED_CERT = "DP-700"; // replaced by the bootstrap; "" = auto-detect
  const EXPORT_HTML = false;        // one JSON is enough for the coach
  const MAX_PAGES = null;           // null = free half; set a number to override (e.g. total site pages)
  const MAX_ATTEMPTS_PER_PAGE = 20;
  const MAX_PAGE_FAILURES = 3;

  // ── exam profile (reporting only; classification happens at ingest) ───────
  // Source: Microsoft Learn study guide, verified 2026-11-10. Used to say out
  // loud whether the extracted material looks like THIS exam, instead of
  // silently handing back a thin or empty bank.
  const PROFILE = {
    code: "DP-700",
    title: "Implementing Data Engineering Solutions Using Microsoft Fabric",
    passed: 700,
    scale: 1000,
    domains: [
      { id: "analytics_solution", name: "Implement and manage an analytics solution", min: 0.30, max: 0.35 },
      { id: "ingest_transform", name: "Ingest and transform data", min: 0.30, max: 0.35 },
      { id: "monitor_optimize", name: "Monitor and optimize an analytics solution", min: 0.30, max: 0.35 },
    ],
    // Formats this exam is known to use; anything else the site returns is
    // reported so a human can look, rather than being trusted as-is.
    formats: ["mcq", "multi", "dropdown", "image"],
    minQuestionsToAccept: 5,
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function detectCert() {
    if (INJECTED_CERT && !INJECTED_CERT.includes("{")) return INJECTED_CERT;
    if (window.CERT_CODE) return window.CERT_CODE;
    const text = `${location.href} ${document.title} ${document.body?.innerText?.slice(0, 4000) || ""}`;
    const m = text.match(/\b([A-Z]{2,4}-\d{3})\b/);
    if (m) return m[1];
    const p = window.prompt("Exam code? (e.g. DP-600, PL-300, AZ-104)");
    return (p || "").trim().toUpperCase();
  }

  const certificacion = detectCert();
  if (!certificacion) {
    console.error("No exam code. Set window.CERT_CODE = 'DP-600' and run again.");
    return;
  }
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
  async function preprocesarCaptcha(blob, umbral) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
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
        canvas.toBlob(resolve, "image/png");
      };
      img.src = URL.createObjectURL(blob);
    });
  }

  async function resolverCaptcha(pagina) {
    for (let intento = 1; intento <= MAX_ATTEMPTS_PER_PAGE; intento++) {
      const imgBlob = await (await fetch(`/scode2.php?h=30&t=${Date.now()}`)).blob();
      let codigo = "";
      for (const umbral of [130, 110, 145, 95, 160]) {
        previewEl.textContent = `Pág ${pagina}/${totalPaginas} · captcha umbral ${umbral} · intento ${intento}`;
        const limpia = await preprocesarCaptcha(imgBlob, umbral);
        const { data } = await Tesseract.recognize(limpia, "eng", {
          tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
        });
        codigo = data.text.trim().replace(/\s/g, "").toUpperCase();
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

      const response = await fetch(urlBase, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Requested-With": "XMLHttpRequest" },
        body: body.toString(),
      });
      const htmlData = await response.text();
      if (htmlData.includes("login_or_signup") && !htmlData.includes("data-md5")) {
        return { html: null, reason: "login_required" };
      }
      const result = procesarHTML(htmlData);
      if (result.anadidas > 0) {
        const token = result.doc.querySelector('input[name="csrftoken"]')?.value;
        if (token) csrftoken = token;
        return { html: htmlData, added: result.anadidas };
      }
      await sleep(600);
    }
    return { html: null, reason: "captcha_failed" };
  }

  // ── run ───────────────────────────────────────────────────────────────────
  let fallos = 0;
  let stopReason = null;

  const first = procesarHTML(document.documentElement.outerHTML);
  pagesProcessed = 1;
  console.log(`Página 1: ${first.anadidas} preguntas`);

  for (let pagina = 2; pagina <= totalPaginas; pagina++) {
    setStatus(`⏳ Página <b>${pagina}/${totalPaginas}</b><br><small>Acumuladas: ${preguntasJSON.length}</small>`);
    const r = await resolverCaptcha(pagina);
    if (r.reason === "login_required") {
      stopReason = "login_required";
      setStatus(`❌ Inicia sesión en Freecram (cuenta gratis) y vuelve a ejecutar.`);
      break;
    }
    if (r.html) {
      pagesProcessed++;
      fallos = 0;
      console.log(`Página ${pagina}: +${r.added} (total ${preguntasJSON.length})`);
    } else {
      fallos++;
      if (fallos >= MAX_PAGE_FAILURES) {
        stopReason = "page_failed";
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

  // ── census: what did the site actually give us? ───────────────────────────
  const census = preguntasJSON.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    if (!q.answer || !q.answer.length) acc.withoutAnswer = (acc.withoutAnswer || 0) + 1;
    if (q.images && q.images.length) acc.withImages = (acc.withImages || 0) + 1;
    if (q.selects && q.selects.length) acc.withSelects = (acc.withSelects || 0) + 1;
    return acc;
  }, {});
  const warnings = [];
  if (!preguntasJSON.length) {
    warnings.push("No questions parsed. Likely causes: the page is not a question page (home/search/login), the exam is not listed on the site yet, or the free account cannot open it.");
  } else if (preguntasJSON.length < PROFILE.minQuestionsToAccept) {
    warnings.push(`Only ${preguntasJSON.length} question(s) parsed — below the ${PROFILE.minQuestionsToAccept} this pipeline expects before treating a bank as usable.`);
  }
  const unsupported = Object.keys(census).filter((t) => !["mcq", "multi", "dropdown", "image"].includes(t) && t !== "withoutAnswer" && t !== "withImages" && t !== "withSelects");
  if (unsupported.length) warnings.push(`Item types outside the known set: ${unsupported.join(", ")} — inspect before trusting them.`);
  if (census.withoutAnswer) warnings.push(`${census.withoutAnswer} item(s) have no parsed answer key; they will be study-only until verified.`);

  if (!preguntasJSON.length) {
    setStatus(`❌ 0 preguntas · ${certificacion}<br><small>${warnings[0]}</small>`);
    console.error(`[${certificacion}] 0 questions parsed.`, { totalSitio, totalPaginas, pagesProcessed, stopReason });
    console.error("Check that you are on a question page of the exam, not a listing/login page.");
    return; // do not produce an empty bank file
  }

  // ── download one file ─────────────────────────────────────────────────────
  const versiones = preguntasJSON.map((q) => q.examVersion).filter(Boolean);
  const payload = {
    schema: 1,
    cert: certificacion,
    examVersion: versiones[0] || null,
    sourceUrl: location.href,
    extractedAt: new Date().toISOString(),
    profile: PROFILE,
    census,
    warnings,
    pages: { total: totalSitio, target: totalPaginas, processed: pagesProcessed, complete: targetComplete, full, stopReason },
    questions: preguntasJSON,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${certificacionLimpia}_questions.json`;
  a.click();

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
