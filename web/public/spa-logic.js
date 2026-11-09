// Pure, DOM-free SPA helpers. Kept in a module so they are unit-testable in
// node (app.js itself touches `document` at load, so it cannot be imported).

/** Allow only http(s) URLs; anything else (javascript:, data:, relative) -> "". */
export function safeHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}

/** Remote exhibits go through the guarded proxy; local /assets/ pass through. */
export function imageSrc(im) {
  const src = String(im?.src || "");
  if (/^https?:\/\//i.test(src)) return "/api/asset?src=" + encodeURIComponent(src);
  if (src.startsWith("/assets/")) return src;
  return "";
}
