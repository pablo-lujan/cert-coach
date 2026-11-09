/**
 * Resolve a usable pi CLI JavaScript entry point.
 *
 * `--pi` accepts:
 *   - a path to dist/bundle/cli.js
 *   - a path to a pi launcher (`pi`, `pi.cmd`, `pi.sh`)
 *   - the command name `pi` (resolved via PATH)
 *   - a package/dependency install (resolved from the package root)
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

function findCommand(name) {
  const which = process.platform === "win32" ? "where" : "which";
  try {
    const r = spawnSync(which, [name], { encoding: "utf8", windowsHide: true });
    if (r.status !== 0) return "";
    return String(r.stdout || "").split(/\r?\n/).map((x) => x.trim()).find(Boolean) || "";
  } catch {
    return "";
  }
}

function cliFromLauncher(file) {
  if (!file || !fs.existsSync(file)) return "";
  if (/\.(mjs|cjs|js)$/i.test(file)) return path.resolve(file);
  try {
    const dir = path.dirname(file);
    const text = fs.readFileSync(file, "utf8");
    const match = text.match(/[^\r\n"']*cli\.js/i);
    if (match) {
      const raw = match[0]
        .replace(/%dp0%/gi, dir)
        .replace(/\$basedir/gi, dir)
        .replace(/^[^A-Za-z/._$-]*/, "")
        .trim();
      if (raw && fs.existsSync(raw)) return path.resolve(raw);
    }
    const rel = path.join("node_modules", "@earendil-works", "pi-coding-agent", "dist", "bundle", "cli.js");
    for (const base of [dir, path.join(dir, "..")]) {
      const p = path.join(base, rel);
      if (fs.existsSync(p)) return path.resolve(p);
    }
  } catch {
    /* fall through */
  }
  return "";
}

function resolveName(name) {
  const found = findCommand(name);
  if (found) {
    const fromLauncher = cliFromLauncher(found);
    if (fromLauncher) return fromLauncher;
  }
  return "";
}

function packageCandidates() {
  const out = [];
  try {
    const req = createRequire(import.meta.url);
    const main = req.resolve("@earendil-works/pi-coding-agent");
    out.push(path.join(path.dirname(main), "bundle", "cli.js"));
  } catch {
    /* exports may be import-only */
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const pkgRoot = path.resolve(here, "../..");
  const rel = path.join("@earendil-works", "pi-coding-agent", "dist", "bundle", "cli.js");
  out.push(
    path.join(pkgRoot, "node_modules", rel),
    path.join(pkgRoot, "..", rel),
    path.join(process.cwd(), "node_modules", rel)
  );
  return out;
}

export function resolvePiCli(explicit) {
  const candidates = [];
  if (explicit && explicit !== true) {
    const s = String(explicit);
    if (fs.existsSync(s)) {
      const fromLauncher = cliFromLauncher(s);
      if (fromLauncher) return fromLauncher;
    } else {
      const byName = resolveName(s);
      if (byName) return byName;
    }
    candidates.push(s);
  }
  if (process.env.PI_BIN) {
    const s = process.env.PI_BIN;
    if (fs.existsSync(s)) {
      const fromLauncher = cliFromLauncher(s);
      if (fromLauncher) return fromLauncher;
    } else {
      const byName = resolveName(s);
      if (byName) return byName;
    }
    candidates.push(s);
  }
  // Auto-discover a PATH-installed `pi` command before falling back to packages.
  const byPath = resolveName("pi");
  if (byPath) return byPath;
  candidates.push(...packageCandidates());
  for (const c of candidates) {
    try {
      if (c && fs.existsSync(c) && /\.(mjs|cjs|js)$/i.test(c)) return path.resolve(c);
    } catch {
      /* next */
    }
  }
  return "";
}

/**
 * Resolve pi, installing the bundled dependency on first use when it is missing
 * (e.g. a source checkout without `npm install`, or a stripped copy). Runs the
 * same npm install the package would run. Sync, so it is safe at server startup.
 */
export function ensurePiCli(explicit) {
  const found = resolvePiCli(explicit);
  if (found) return { cliPath: found, installed: false, installError: null };

  const here = path.dirname(fileURLToPath(import.meta.url)); // web/server/
  const pkgRoot = path.resolve(here, "../..");
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  let installError = null;
  try {
    const r = spawnSync(npm, ["install", "@earendil-works/pi-coding-agent", "--no-audit", "--no-fund"], {
      cwd: pkgRoot,
      encoding: "utf8",
      timeout: 180_000,
      shell: process.platform === "win32",
      windowsHide: true,
    });
    if (r.status !== 0) {
      installError = `npm install failed (exit ${r.status}): ${(r.stderr || r.stdout || "").slice(-400).trim()}`;
    }
  } catch (e) {
    installError = `npm install failed: ${e?.message || e}`;
  }

  const after = resolvePiCli(explicit);
  if (after) return { cliPath: after, installed: true, installError: null };
  return { cliPath: "", installed: false, installError };
}
