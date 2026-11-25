/**
 * Localhost auth: a generated bearer token + HttpOnly SameSite cookie.
 * No accounts, no sessions: one token per server process.
 */
import crypto from "node:crypto";

export const COOKIE = "cc_token";

export function newToken() {
  return crypto.randomBytes(24).toString("hex");
}

export function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (!k) continue;
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function sameToken(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  if (x.length !== y.length) return false;
  return crypto.timingSafeEqual(x, y);
}

export function requestToken(req) {
  const h = String(req.headers.authorization || "");
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  return parseCookies(req.headers.cookie)[COOKIE] || "";
}

export function isAuthorized(req, token) {
  if (!token) return true; // tests/embedded use; the CLI always passes a token
  return sameToken(requestToken(req), token);
}

export function setAuthCookie(res, token) {
  if (!token) return;
  const secure = "";
  res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/${secure}`);
}

/** Reject cross-site browser POSTs. Requests without Origin (CLI/tests) pass. */
export function originAllowed(req) {
  if (String(req.headers["sec-fetch-site"] || "").toLowerCase() === "cross-site") return false;
  const origin = req.headers.origin;
  if (!origin) return true; // CLI/tests send no Origin
  let u;
  try {
    u = new URL(origin);
  } catch {
    return false;
  }
  // http on the LAN; https behind the Cloudflare tunnel — TLS ends at the edge, but
  // the browser's Origin is the https host and cloudflared forwards the original Host,
  // so host equality still proves the request came from our own page. Foreign schemes are not ours.
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  if (u.hostname === "127.0.0.1" || u.hostname === "localhost" || u.hostname === "[::1]") return true;
  // Served over the LAN (--host 0.0.0.0): the page's own origin is the Host it
  // was requested from, so compare against that. A browser cannot forge Origin,
  // so this stays a real CSRF check rather than a loopback-only one.
  const host = String(req.headers.host || "");
  return Boolean(host) && u.host === host;
}
