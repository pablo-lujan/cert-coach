/**
 * Local exhibit files + a small remote image proxy.
 *
 * Local files come from <CERT>/vision_assets/<qid>/ and are served at
 * /assets/<cert>/<qid>/<file>. Remote URLs are only fetched by /api/asset; the
 * browser never hotlinks an arbitrary host.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import { CoreError } from "../../engine/core/cert-core.mjs";

const MAX_REMOTE = 8 * 1024 * 1024;
const CACHE_DIR = ".cert-coach/cache";

export function localAssetPath(root, cert, qid, rest) {
  if (!/^[A-Z0-9_]+$/i.test(cert) || !/^[A-Za-z0-9_]+$/.test(qid)) return null;
  if (!rest.length || rest.some((x) => x === ".." || x === "." || x.includes("/") || x.includes("\\"))) return null;
  const base = path.join(root, cert, "vision_assets", qid);
  const target = path.join(base, ...rest);
  const safe = path.resolve(target).startsWith(path.resolve(base) + path.sep);
  return safe ? target : null;
}

function privateIp(ip) {
  const kind = net.isIP(ip);
  if (kind === 4) {
    const p = ip.split(".").map(Number);
    return (
      p[0] === 0 ||
      p[0] === 10 ||
      p[0] === 127 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
    );
  }
  if (kind === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    if (v.startsWith("fe80") || v.startsWith("fc") || v.startsWith("fd")) return true;
    if (v.startsWith("::ffff:")) return privateIp(v.slice(7));
    return false;
  }
  return true;
}

async function validateRemote(url) {
  if (!["http:", "https:"].includes(url.protocol)) throw new CoreError("ASSET_URL", "Only http(s) image URLs are allowed.");
  if (url.username || url.password) throw new CoreError("ASSET_URL", "Credentialed image URLs are not allowed.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost")) throw new CoreError("ASSET_URL", "Local image hosts are not allowed.");
  let addrs;
  try {
    addrs = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new CoreError("ASSET_URL", "Could not resolve the image host.");
  }
  if (!addrs.length || addrs.some((a) => privateIp(a.address))) {
    throw new CoreError("ASSET_URL", "Private/loopback image hosts are not allowed.");
  }
}

async function fetchChecked(url, depth = 0) {
  if (depth > 2) throw new CoreError("ASSET_URL", "Too many image redirects.");
  await validateRemote(url);
  let res;
  try {
    res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
  } catch (e) {
    throw new CoreError("ASSET_FETCH", `Image fetch failed: ${e?.message || e}`);
  }
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (!loc) throw new CoreError("ASSET_FETCH", "Image redirect had no location.");
    return fetchChecked(new URL(loc, url), depth + 1);
  }
  if (!res.ok) throw new CoreError("ASSET_FETCH", `Image host returned HTTP ${res.status}.`);
  const type = String(res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!type.startsWith("image/")) throw new CoreError("ASSET_TYPE", "Remote URL is not an image.");
  const len = Number(res.headers.get("content-length") || 0);
  if (len > MAX_REMOTE) throw new CoreError("ASSET_SIZE", "Remote image is too large.");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_REMOTE) throw new CoreError("ASSET_SIZE", "Remote image is too large.");
  if (!buf.length) throw new CoreError("ASSET_EMPTY", "Remote image is empty.");
  return { buf, type };
}

/** Returns { buf, type, cached }. Blocks localhost/private targets and redirects. */
export async function proxyRemote(root, src) {
  let u;
  try {
    u = new URL(String(src));
  } catch {
    throw new CoreError("ASSET_URL", "Invalid image URL.");
  }
  const key = crypto.createHash("sha256").update(u.href).digest("hex");
  const dir = path.join(root, CACHE_DIR);
  const bodyPath = path.join(dir, key);
  const typePath = path.join(dir, key + ".type");
  try {
    const buf = fs.readFileSync(bodyPath);
    const type = fs.readFileSync(typePath, "utf8").trim();
    if (buf.length && type.startsWith("image/")) return { buf, type, cached: true };
  } catch {
    /* cache miss */
  }
  const got = await fetchChecked(u);
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(bodyPath, got.buf);
    fs.writeFileSync(typePath, got.type, "utf8");
  } catch {
    /* cache is best effort */
  }
  return { ...got, cached: false };
}
