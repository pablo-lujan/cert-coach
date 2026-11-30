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

test("markdownFragment renders a pipe table as a real table", () => {
  const md = "| Tool | Shows | Use it for |\n|---|---|---|\n| Column quality | % valid | Finding nulls |\n| Column profile | histogram | Column shape |";
  const div = render(md);
  const table = div.querySelector("table.md-table");
  assert.ok(table, "a table.md-table is produced");
  // separator row is dropped, not rendered as data
  assert.equal(table.querySelectorAll("thead tr").length, 1);
  assert.equal(table.querySelectorAll("thead th").length, 3);
  assert.equal(table.querySelector("thead th").textContent, "Tool");
  assert.equal(table.querySelectorAll("tbody tr").length, 2);
  assert.equal(table.querySelectorAll("tbody td").length, 6);
  assert.equal(table.querySelectorAll("tbody tr:nth-child(2) td").length, 3);
  // the pipes do not leak into the text
  assert.ok(!div.textContent.includes("|"));
});

test("markdownFragment stops a table at the first non-pipe line", () => {
  const div = render("| A | B |\n|---|---|\n| 1 | 2 |\n\nafter the table");
  assert.equal(div.querySelectorAll("tbody tr").length, 1);
  assert.ok(div.querySelector("p").textContent.includes("after the table"));
});
