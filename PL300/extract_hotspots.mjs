// Extract the keyed hotspot ("hot") items from the simulator HTML into a
// reviewable JSON, so they can be turned into doc-verified dropdown items.
// A "hot" item is usable only when its answer key is present in `orig`/`mine`
// as "Box N: VALUE" / "Recuadro N: VALUE" prose. This script only EXTRACTS and
// reports; it never writes to the bank.
import fs from "node:fs";

const htmlPath = "PL300/raw/PL-300_Simulador_con_imagenes.html";
const text = fs.readFileSync(htmlPath, "utf8");
const re = /<script[^>]*>([\s\S]*?)<\/script>/gi;
let m;
let data = null;
while ((m = re.exec(text))) {
  const body = m[1].trim();
  if (!body.startsWith("{") || !body.includes('"bank"')) continue;
  try { const p = JSON.parse(body); if (Array.isArray(p.bank)) { data = p; break; } } catch {}
}
if (!data) { console.error("no bank found"); process.exit(1); }

const strip = (s) => String(s || "")
  .replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=\s]+/g, "[IMG]")
  .replace(/<br\s*\/?>/gi, "\n")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<")
  .replace(/&gt;/gi, ">")
  .replace(/[ \t]+/g, " ")
  .replace(/\s*\n\s*/g, "\n")
  .trim();

const keyRe = /(Box|Recuadro)\s*(\d+)\s*:\s*([^-\n<]+)/gi;

const hot = data.bank.filter((x) => (x.kind || x.type) === "hot");
const out = [];
let keyed = 0;
for (const q of hot) {
  const qtxt = strip(q.q || "");
  const keySrc = strip(q.orig || "") + "\n" + strip(q.mine || "");
  const matches = [...keySrc.matchAll(keyRe)];
  if (!matches.length) continue;
  keyed++;
  const boxes = matches.map((mm) => ({ box: Number(mm[2]), value: mm[3].trim() }));
  const imgCount = (q.q || "").match(/data:image\//g)?.length || 0;
  const isDragDrop = /drag drop/i.test(qtxt);
  const isCase = /caso pr|case study/i.test(qtxt);
  out.push({
    sim_id: q.id,
    lang: q.lang || "?",
    domain: q.domain || null,
    kind: isCase ? "case" : isDragDrop ? "drag-drop" : "hotspot",
    img_count: imgCount,
    question: qtxt,
    key: keySrc.replace(/\[IMG\]/g, "").trim(),
    boxes,
  });
}
fs.writeFileSync("PL300/hotspot_extract.json", JSON.stringify(out, null, 2) + "\n");
console.log(`hot items: ${hot.length} · keyed: ${keyed}`);
const en = out.filter((o) => o.lang === "en").length;
const es = out.filter((o) => o.lang === "es").length;
console.log(`english keyed: ${en} · spanish keyed: ${es}`);
const kind = {};
for (const o of out) kind[o.kind] = (kind[o.kind] || 0) + 1;
console.log("kinds:", kind);
console.log("wrote PL300/hotspot_extract.json");
