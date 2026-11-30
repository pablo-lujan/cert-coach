// DOM markdown renderer, extracted from app.js so it can be unit-tested in
// jsdom. `doc` is injected (rather than using the global) so the same code runs
// in the browser (documents) and in tests (jsdom window.document).
import { safeHttpUrl } from "./spa-logic.js";

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

/** Inline markdown (code, bold, http links) -> DocumentFragment. */
export function inlineNodes(doc, text) {
  const frag = doc.createDocumentFragment();
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) frag.append(doc.createTextNode(text.slice(last, m.index)));
    const tok = m[0];
    if (tok.startsWith("`")) {
      const code = doc.createElement("code");
      code.textContent = tok.slice(1, -1);
      frag.append(code);
    } else if (tok.startsWith("**")) {
      const b = doc.createElement("strong");
      b.textContent = tok.slice(2, -2);
      frag.append(b);
    } else {
      const mm = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      const a = doc.createElement("a");
      a.textContent = mm?.[1] || tok;
      a.href = safeHttpUrl(mm?.[2] || "");
      a.target = "_blank";
      a.rel = "noreferrer";
      frag.append(a);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) frag.append(doc.createTextNode(text.slice(last)));
  return frag;
}

/** Block markdown (fenced code, headings, lists, quotes, paragraphs) -> DocumentFragment. */
export function markdownFragment(doc, text) {
  const frag = doc.createDocumentFragment();
  const lines = String(text || "").split(/\r?\n/);
  let i = 0;
  let para = [];
  const flush = () => {
    if (!para.length) return;
    const p = doc.createElement("p");
    p.append(inlineNodes(doc, para.join(" ")));
    frag.append(p);
    para = [];
  };
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flush();
      const lang = line.slice(3).trim();
      i++;
      const code = [];
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      const pre = doc.createElement("pre");
      if (lang === "mermaid") pre.className = "diagram";
      const c = doc.createElement("code");
      c.textContent = code.join("\n");
      pre.append(c);
      frag.append(pre);
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flush();
      const elh = doc.createElement("h" + h[1].length);
      elh.append(inlineNodes(doc, h[2]));
      frag.append(elh);
      i++;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      flush();
      const ul = doc.createElement("ul");
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const li = doc.createElement("li");
        li.append(inlineNodes(doc, lines[i].replace(/^\s*[-*]\s+/, "")));
        ul.append(li);
        i++;
      }
      frag.append(ul);
      continue;
    }
    if (/^>\s?/.test(line)) {
      flush();
      const quote = doc.createElement("blockquote");
      quote.append(inlineNodes(doc, line.replace(/^>\s?/, "")));
      frag.append(quote);
      i++;
      continue;
    }
    // Table: a run of lines that each start with "|". The first row is the
    // header, a separator row (| --- |) is skipped, the rest are body rows.
    // Mirrors the standalone's renderer so both surfaces show the same table.
    if (/^\|/.test(line.trim())) {
      flush();
      const rowCells = (r) =>
        r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const table = doc.createElement("table");
      table.className = "md-table";
      const thead = doc.createElement("thead");
      const tbody = doc.createElement("tbody");
      let header = true;
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        const rt = lines[i].trim();
        i++;
        if (/^\|[\s:|-]+\|$/.test(rt)) continue; // separator row
        const tr = doc.createElement("tr");
        for (const c of rowCells(rt)) {
          const cell = doc.createElement(header ? "th" : "td");
          cell.append(inlineNodes(doc, c));
          tr.append(cell);
        }
        (header ? thead : tbody).append(tr);
        header = false;
      }
      table.append(thead, tbody);
      frag.append(table);
      continue;
    }
    if (!line.trim()) {
      flush();
      i++;
      continue;
    }
    para.push(line);
    i++;
  }
  flush();
  return frag;
}
