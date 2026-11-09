/**
 * Markdown + Mermaid rendering.
 *
 * Mermaid is a ~1 MB vendor bundle, so it is injected on first use rather than
 * shipped in the page. Failures degrade to plain text: the code block stays
 * readable, it just does not become a diagram.
 */
import { markdownFragment } from "./spa-render.js";

let mermaidSeq = 0;
let mermaidLoading = null;

export function ensureMermaid() {
  if (window.mermaid) return Promise.resolve(window.mermaid);
  if (!mermaidLoading) {
    mermaidLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/mermaid.min.js";
      script.async = true;
      script.onload = () => {
        if (!window.mermaid) return reject(new Error("Mermaid failed to initialize"));
        window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "dark" });
        resolve(window.mermaid);
      };
      script.onerror = () => reject(new Error("Mermaid failed to load"));
      document.head.append(script);
    });
  }
  return mermaidLoading;
}

export async function renderMermaidInto(container) {
  if (!container || !container.querySelector("pre.diagram")) return;
  try { await ensureMermaid(); } catch { return; }
  for (const pre of container.querySelectorAll("pre.diagram")) {
    if (pre.dataset.rendered === "1") continue;
    const code = pre.textContent || "";
    if (!code.trim()) continue;
    try {
      const { svg } = await window.mermaid.render("mmd" + (++mermaidSeq), code);
      pre.innerHTML = svg;
      pre.dataset.rendered = "1";
      pre.classList.add("rendered");
    } catch {
      pre.classList.add("mermaid-error");
    }
  }
}

/** Render markdown into a node, then upgrade any mermaid blocks. */
export function renderMarkdownInto(node, text) {
  node.replaceChildren(markdownFragment(document, text));
  void renderMermaidInto(node);
}
