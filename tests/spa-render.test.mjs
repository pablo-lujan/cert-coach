import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { inlineNodes, markdownFragment } from "../web/public/spa-render.js";

const { document: doc } = new JSDOM("<!doctype html><html><body></body></html>").window;

function render(markdown) {
  const div = doc.createElement("div");
  div.append(markdownFragment(doc, markdown));
  return div;
}

test("inlineNodes renders bold, code, and http links", () => {
  const frag = inlineNodes(doc, "a **b** and `c` see [site](https://example.com/x)");
  const div = doc.createElement("div");
  div.append(frag);
  assert.equal(div.querySelector("strong").textContent, "b");
  assert.equal(div.querySelector("code").textContent, "c");
  const a = div.querySelector("a");
  assert.equal(a.getAttribute("href"), "https://example.com/x");
  assert.equal(a.getAttribute("target"), "_blank");
  assert.equal(a.getAttribute("rel"), "noreferrer");
});

test("markdownFragment renders headings, lists, quotes, paragraphs", () => {
  const div = render("# Title\n\n- one\n- two\n\n> quoted\n\nplain text");
  assert.equal(div.querySelector("h1").textContent, "Title");
  assert.equal(div.querySelectorAll("ul li").length, 2);
  assert.equal(div.querySelector("blockquote").textContent, "quoted");
  assert.ok(div.querySelector("p").textContent.includes("plain text"));
});

test("markdownFragment renders fenced code; mermaid fences get class 'diagram'", () => {
  const normal = render("```sql\nSELECT 1\n```");
  const pre = normal.querySelector("pre");
  assert.ok(pre);
  assert.equal(pre.className, "");
  assert.equal(pre.querySelector("code").textContent, "SELECT 1");

  const mermaid = render("```mermaid\ngraph TD\n  A-->B\n```");
  assert.equal(mermaid.querySelector("pre").className, "diagram");
  assert.equal(mermaid.querySelector("pre code").textContent, "graph TD\n  A-->B");
});

test("markdown linkifies http(s) only; javascript: stays text", () => {
  const div = render("[safe](https://example.com/a) [bad](javascript:alert(1))");
  const links = div.querySelectorAll("a");
  assert.equal(links.length, 1);
  assert.equal(links[0].getAttribute("href"), "https://example.com/a");
  // The javascript: pseudo-link is not turned into an anchor.
  assert.ok(div.textContent.includes("javascript:alert(1)"));
});

test("markdownFragment renders raw HTML as text (no script/img injection)", () => {
  const div = render("<script>window.pwned=1</script> <img src=x onerror=alert(1)>");
  assert.equal(div.querySelector("script"), null);
  assert.equal(div.querySelector("img"), null);
  assert.ok(div.textContent.includes("<script>"));
});
