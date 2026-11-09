/**
 * web.lock — one live quiz surface per workspace.
 *
 * The web server holds this for its lifetime. The TUI's cert_ask checks it so
 * two surfaces cannot grade against the same progress.json concurrently.
 */
import fs from "node:fs";
import path from "node:path";
import { CoreError } from "../../engine/core/cert-core.mjs";
import { ensureStateDir, lockPath } from "./page-state.mjs";

export function pidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (e) {
    return e?.code === "EPERM";
  }
}

export function readLock(root) {
  try {
    const body = JSON.parse(fs.readFileSync(lockPath(root), "utf8"));
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

export function liveLock(root) {
  const lock = readLock(root);
  if (!lock) return null;
  return pidAlive(lock.pid) ? lock : null;
}

/**
 * Acquire the surface lock. Returns { path, lock, release }.
 * Stale locks (dead pid or malformed file) are removed.
 */
export function acquireLock(root, { cert, runId, pid = process.pid, host = "127.0.0.1" }) {
  ensureStateDir(root);
  const p = lockPath(root);
  const body = {
    pid,
    runId,
    cert,
    host,
    startedAt: new Date().toISOString(),
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(p, "wx");
      try {
        fs.writeFileSync(fd, JSON.stringify(body, null, 2) + "\n", "utf8");
      } finally {
        fs.closeSync(fd);
      }
      return {
        path: p,
        lock: body,
        release() {
          const current = readLock(root);
          if (!current) return;
          if (current.runId !== runId && current.pid !== pid) return;
          try {
            fs.rmSync(p, { force: true });
          } catch {
            /* best effort */
          }
        },
      };
    } catch (e) {
      if (e?.code !== "EEXIST") throw e;
      const current = readLock(root);
      if (current && pidAlive(current.pid)) {
        throw new CoreError("LOCKED", `The web console is already running (pid ${current.pid}). Close it first.`);
      }
      // Stale or malformed: remove and retry once.
      try {
        fs.rmSync(p, { force: true });
      } catch {
        /* retry will surface the real error */
      }
    }
  }
  throw new CoreError("LOCKED", `Could not acquire ${path.relative(root, p)}.`);
}
