import { test } from "node:test";
import assert from "node:assert/strict";
import { safeHttpUrl, imageSrc } from "../web/public/spa-logic.js";

test("safeHttpUrl allows http(s) and rejects every other scheme/path", () => {
  assert.equal(safeHttpUrl("https://learn.microsoft.com/x"), "https://learn.microsoft.com/x");
  assert.equal(safeHttpUrl("http://a.b/c?d=1"), "http://a.b/c?d=1");
  // XSS / unwanted schemes and relative paths must collapse to "".
  assert.equal(safeHttpUrl("javascript:alert(1)"), "");
  assert.equal(safeHttpUrl("data:text/html,<script>"), "");
  assert.equal(safeHttpUrl("file:///etc/passwd"), "");
  assert.equal(safeHttpUrl("/relative/path"), "");
  assert.equal(safeHttpUrl(""), "");
  assert.equal(safeHttpUrl(null), "");
});

test("imageSrc proxies remote exhibits and passes local /assets through", () => {
  const remote = "https://example.com/a b.png";
  assert.equal(imageSrc({ src: remote }), "/api/asset?src=" + encodeURIComponent(remote));
  assert.equal(imageSrc({ src: "/assets/DP600/q1/01.png" }), "/assets/DP600/q1/01.png");
  // Not http(s), not a /assets/ path -> empty.
  assert.equal(imageSrc({ src: "ftp://x/y.png" }), "");
  assert.equal(imageSrc({ src: "relative.png" }), "");
  assert.equal(imageSrc({ src: "" }), "");
  assert.equal(imageSrc({}), "");
  assert.equal(imageSrc(null), "");
});
