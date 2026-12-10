/**
 * door.test.mjs — what certs.pablolujan.com serves.
 *
 * The owner's decision (2026-11-26): the page is the default and the console is one
 * click away ("the page is the default and you can download with progress or upload
 * progress to console"). So `/` is the downloads page, `/console` is the work surface,
 * and progress crosses between them as a file. Confirmed again 2026-12-02: he studies in
 * the CONSOLE and hands the standalone to internal users — both live, both linked.
 *
 * These are the failure modes worth a test: the download route escaping dist/, the
 * import clobbering a longer record, and the page advertising a build that is not
 * there.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

const TOKEN = "test-token-0123456789";

async function setup() {
  const { root, bank } = makeWorkspace();
  // One build on disk, so the page has something real to list (and one to refuse).
  fs.mkdirSync(path.join(root, "dist"), { recursive: true });
  fs.writeFileSync(path.join(root, "dist", "DP600-coach.html"), "<!doctype html><title>standalone</title>", "utf8");
  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  await loop.start();
  const api = createStudyServer({ root, loop, token: TOKEN });
  const addr = await api.listen(0);
  const base = addr.url.replace(/\/$/, "");
  const res = await fetch(base + "/?token=" + encodeURIComponent(TOKEN));
  const cookie = (res.headers.get("set-cookie") || "").split(";")[0];
  return { root, bank, api, base, cookie, first: await res.text() };
}

test("door: `/` is the downloads page, gated by the same token as the console", async () => {
  const { api, base, cookie, first } = await setup();
  try {
    const noToken = await fetch(base + "/");
    assert.equal(noToken.status, 401, "the page is behind the door token");

    assert.match(first, /cert-coach — downloads/);
    assert.match(first, /\/download\/DP600-coach\.html/, "it links the build that exists");
    assert.match(first, /href="\/console"/, "and the console — the study surface, kept per owner 2026-12-02");
    assert.ok(!first.includes("@@"), "no template token left in the page");

    // The page's own script must be a file, not inline: the CSP is script-src 'self',
    // so an inline block is silently blocked and the progress buttons do nothing.
    const inline = [...first.matchAll(/<script\b([^>]*)>/gi)].filter((m) => !/\bsrc=/.test(m[1]));
    assert.equal(inline.length, 0, "no inline <script> on the downloads page");
    assert.match(first, /<script src="\/downloads\.js"/, "the page loads its script as a file");
    assert.match(first, /data-download="[^"]+-console-progress\.json"/, "the export filename rides on the button");

    const dljs = await fetch(base + "/downloads.js", { headers: { cookie } });
    assert.equal(dljs.status, 200, "/downloads.js is served");
    assert.match(dljs.headers.get("content-type") || "", /javascript/);

    const console_ = await fetch(base + "/console", { headers: { cookie } });
    assert.equal(console_.status, 200);
    assert.match(await console_.text(), /Cert Coach/, "/console is still the console SPA");
  } finally {
    await api.close();
  }
});

test("door: a build downloads, and the route cannot leave dist/", async () => {
  const { api, base, cookie } = await setup();
  try {
    const ok = await fetch(base + "/download/DP600-coach.html", { headers: { cookie } });
    assert.equal(ok.status, 200);
    // A download, not a preview: the browser must save it, not render it in place.
    assert.match(ok.headers.get("content-disposition") || "", /attachment; filename="DP600-coach\.html"/);
    assert.match(await ok.text(), /standalone/);

    for (const bad of ["/download/nope.html", "/download/..%2f..%2fAGENTS.md", "/download/a..b.html"]) {
      const res = await fetch(base + bad, { headers: { cookie } });
      assert.ok(res.status === 404, `${bad} must not be served (got ${res.status})`);
    }
  } finally {
    await api.close();
  }
});

test("door: progress exports and imports, and an import never shortens a record", async () => {
  const { root, api, base, cookie, bank } = await setup();
  try {
    const exp = await fetch(base + "/api/progress/export", { headers: { cookie } });
    assert.equal(exp.status, 200);
    assert.match(exp.headers.get("content-disposition") || "", /attachment; filename="DP600-console-progress\.json"/);
    const exported = await exp.json();
    assert.equal(typeof exported.items, "object");

    const known = bank[0].id;
    // The console already has 5 attempts on this item; the upload claims 2 — it must lose.
    const progressPath = path.join(root, "DP600", "progress.json");
    const disk = JSON.parse(fs.readFileSync(progressPath, "utf8"));
    disk.items[known] = Object.assign({}, disk.items[known], { attempts: 5, box: 2, correct: 5 });
    fs.writeFileSync(progressPath, JSON.stringify(disk, null, 2));

    const upload = {
      schema: 2,
      cert: "DP-600",
      items: {
        [known]: { box: 1, attempts: 2, correct: 1, wrong: 1, due: null, seen: Date.now() },
        q_not_in_this_bank: { box: 3, attempts: 9, correct: 9, wrong: 0 },
      },
    };
    const imp = await fetch(base + "/api/progress/import", {
      method: "POST",
      headers: { cookie, "content-type": "application/json", origin: base },
      body: JSON.stringify(upload),
    });
    assert.equal(imp.status, 200);
    const out = await imp.json();
    assert.equal(out.ok, true);
    assert.equal(out.merged, 0, "a record with fewer attempts must not overwrite a longer one");
    assert.equal(out.kept, 1, "an item from another workspace is counted, not merged");

    // Now a longer record: it wins, and the file on disk changes.
    const upload2 = { items: { [known]: { box: 3, attempts: 9, correct: 9, wrong: 0, due: null, seen: Date.now() } } };
    const imp2 = await fetch(base + "/api/progress/import", {
      method: "POST",
      headers: { cookie, "content-type": "application/json", origin: base },
      body: JSON.stringify(upload2),
    });
    assert.equal((await imp2.json()).merged, 1);
    const after = JSON.parse(fs.readFileSync(progressPath, "utf8"));
    assert.equal(after.items[known].attempts, 9);
    assert.ok(after.updated_at, "the ledger records when it was touched");

    // A body that is not a progress file is refused, not half-written.
    const bad = await fetch(base + "/api/progress/import", {
      method: "POST",
      headers: { cookie, "content-type": "application/json", origin: base },
      body: JSON.stringify({ hello: "world" }),
    });
    assert.equal(bad.status, 400);
  } finally {
    await api.close();
  }
});
