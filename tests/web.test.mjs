import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import * as core from "../engine/core/cert-core.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";
import { originAllowed } from "../web/server/auth.mjs";

const TOKEN = "test-token-0123456789";

async function setup() {
  const { root, bank } = makeWorkspace();
  const loop = new StudyLoop({
    root,
    cert: "DP600",
    mode: "practice",
    answerTimeoutMs: 60_000,
    nextTimeoutMs: 60_000,
    teachGate: false,
  });
  await loop.start();
  const api = createStudyServer({ root, loop, token: TOKEN });
  const addr = await api.listen(0);
  return { root, bank, loop, api, base: addr.url, port: addr.port };
}

async function login(base, path = "/console") {
  // The door at `/` is the downloads page now; the console SPA lives at /console.
  const res = await fetch(base.replace(/\/$/, "") + path + "?token=" + encodeURIComponent(TOKEN));
  assert.equal(res.status, 200);
  const cookie = (res.headers.get("set-cookie") || "").split(";")[0];
  assert.ok(cookie.startsWith("cc_token="), "expected auth cookie");
  return { cookie, html: await res.text() };
}

test("auth: query token sets cookie; missing/wrong token is rejected", async () => {
  const { api, base } = await setup();
  try {
    const noAuth = await fetch(base + "api/state");
    assert.equal(noAuth.status, 401);
    const wrong = await fetch(base + "?token=wrong");
    assert.equal(wrong.status, 401);

    const { cookie, html } = await login(base);
    assert.match(html, /Cert Coach/);
    assert.match(html, /\/app\.js/);
    const stateRes = await fetch(base + "api/state", { headers: { cookie } });
    assert.equal(stateRes.status, 200);
    assert.equal((await stateRes.json()).phase, "question");

    const bearer = await fetch(base + "api/state", { headers: { authorization: `Bearer ${TOKEN}` } });
    assert.equal(bearer.status, 200);
  } finally {
    await api.close();
  }
});

test("security headers and static assets are served", async () => {
  const { api, base } = await setup();
  try {
    const page = await fetch(base + "?token=" + encodeURIComponent(TOKEN));
    // The policy is deny-by-default: nothing loads or connects unless a directive says so.
    // It must not silently relax (e.g. gain 'unsafe-inline' for scripts) — that is the
    // failure mode worth a test, so assert the tight directives, not the whole string.
    const csp = page.headers.get("content-security-policy") || "";
    assert.match(csp, /default-src 'none'/);
    const scriptDir = (csp.match(/script-src[^;]*/) || [""])[0];
    assert.match(scriptDir, /script-src 'self'/, "scripts load from self");
    assert.ok(!scriptDir.includes("'unsafe-inline'"), "scripts must not allow inline");
    assert.match(csp, /connect-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.equal(page.headers.get("x-content-type-options"), "nosniff");
    assert.equal(page.headers.get("x-frame-options"), "DENY");
    assert.equal(page.headers.get("referrer-policy"), "no-referrer");
    assert.equal(page.headers.get("cross-origin-opener-policy"), "same-origin");

    const js = await fetch(base + "app.js");
    assert.equal(js.status, 200);
    assert.match(js.headers.get("content-type") || "", /javascript/);
    assert.match(await js.text(), /EventSource/);

    // The SPA is split into ES modules with no bundler, so every file it imports
    // must be reachable by URL. A missing route kills the console at load time
    // with no server-side error, which is exactly the bug this guards.
    const modules = [
      "app.js", "spa-logic.js", "spa-render.js", "spa-dom.js", "spa-store.js",
      "spa-ui.js", "spa-mermaid.js", "spa-api.js", "spa-question.js", "spa-chat.js", "spa-views.js",
      "spa-map.js",
    ];
    for (const name of modules) {
      const res = await fetch(base + name);
      assert.equal(res.status, 200, `${name} must be served`);
      assert.match(res.headers.get("content-type") || "", /javascript/);
    }
    for (const name of modules) {
      const src = await (await fetch(base + name)).text();
      for (const match of src.matchAll(/from\s+"\.\/([^"]+)"/g)) {
        const dep = await fetch(base + match[1]);
        assert.equal(dep.status, 200, `${name} imports ./${match[1]}, which must be served`);
      }
    }

    const css = await fetch(base + "styles.css");
    assert.equal(css.status, 200);
    assert.match(css.headers.get("content-type") || "", /text\/css/);
  } finally {
    await api.close();
  }
});

test("local assets require auth and path traversal is rejected", async () => {
  const { api, base } = await setup();
  try {
    const noAuth = await fetch(base + "assets/DP600/q1/01.png");
    assert.equal(noAuth.status, 401);
    const { cookie } = await login(base);
    const ok = await fetch(base + "assets/DP600/q1/01.png", { headers: { cookie } });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("content-type"), "image/png");

    const traversal = await fetch(base + "assets/DP600/q1/..%2f..%2fAGENTS.md", { headers: { cookie } });
    assert.equal(traversal.status, 404);
  } finally {
    await api.close();
  }
});

test("remote asset proxy blocks loopback/private targets", async () => {
  const local = http.createServer((_req, res) => {
    res.writeHead(200, { "content-type": "image/png" });
    res.end("not-an-image");
  });
  await new Promise((r) => local.listen(0, "127.0.0.1", r));
  const localPort = local.address().port;
  const { api, base } = await setup();
  try {
    const { cookie } = await login(base);
    for (const src of [
      `http://127.0.0.1:${localPort}/x.png`,
      "http://localhost:80/x.png",
      "http://10.0.0.1/x.png",
      "http://192.168.1.1/x.png",
      "file:///etc/passwd",
    ]) {
      const res = await fetch(base + "api/asset?src=" + encodeURIComponent(src), { headers: { cookie } });
      assert.equal(res.status, 400, `expected 400 for ${src}, got ${res.status}`);
    }
  } finally {
    await api.close();
    await new Promise((r) => local.close(r));
  }
});

test("cross-site POST is rejected before the loop mutates", async () => {
  const { root, api, base, loop } = await setup();
  try {
    const { cookie } = await login(base);
    const state = loop.getState();
    const before = JSON.stringify(core.loadCert(root, "DP600").progress);
    const res = await fetch(base + "api/answer", {
      method: "POST",
      headers: { cookie, origin: "https://evil.example", "content-type": "application/json" },
      body: JSON.stringify({ runId: state.runId, rev: state.rev, qid: state.q.id, selected: ["A"] }),
    });
    assert.equal(res.status, 403);
    assert.equal(JSON.stringify(core.loadCert(root, "DP600").progress), before);
  } finally {
    await api.close();
  }
});

test("SSE sends the initial sanitized state", async () => {
  const { api, base } = await setup();
  try {
    const { cookie } = await login(base);
    const text = await new Promise((resolve, reject) => {
      const req = http.get(base + "api/events", { headers: { cookie } }, (res) => {
        assert.equal(res.statusCode, 200);
        assert.match(res.headers["content-type"] || "", /text\/event-stream/);
        let buf = "";
        res.on("data", (chunk) => {
          buf += chunk.toString();
          if (buf.includes("data: ")) {
            req.destroy();
            resolve(buf);
          }
        });
      });
      req.on("error", (e) => {
        if (e.code !== "ECONNRESET") reject(e);
      });
      setTimeout(() => reject(new Error("SSE timeout")), 3000);
    });
    const line = text.split("\n").find((l) => l.startsWith("data: "));
    assert.ok(line, text.slice(0, 200));
    const event = JSON.parse(line.slice("data: ".length));
    assert.equal(event.type, "state");
    assert.equal(event.state.phase, "question");
    assert.equal("answer" in event.state.q, false);
  } finally {
    await api.close();
  }
});

test("dashboard, theory, DAG, and log endpoints are authenticated and answer-free", async () => {
  const { api, base } = await setup();
  try {
    const { cookie } = await login(base);
    const status = await fetch(base + "api/status", { headers: { cookie } });
    assert.equal(status.status, 200);
    const sd = await status.json();
    assert.ok(sd.dashboard.readiness);
    assert.equal(sd.dashboard.total, 6);
    assert.equal("bank" in sd.dashboard, false);
    assert.ok(sd.plan.criteria.includes("85%"));
    assert.equal(sd.plan.phase, "probe");
    assert.equal(sd.plan.domains.length, 2);
    assert.ok(sd.plan.domains[0].skills.length > 0);
    assert.ok(sd.plan.domains[0].nodes.length > 0);
    assert.ok(sd.plan.nodes.some((n) => n.id === "n1" && n.total > 0));

    const theory = await fetch(base + "api/theory", { headers: { cookie } });
    assert.equal(theory.status, 200);
    const td = await theory.json();
    assert.ok(Array.isArray(td.nodes));
    assert.ok(td.nodes.some((n) => n.id === "n1"));

    const node = await fetch(base + "api/theory?node=n1", { headers: { cookie } });
    assert.equal(node.status, 200);
    const nd = await node.json();
    assert.equal(nd.node, "n1");
    assert.match(nd.section, /Node 1 body/);
    assert.equal("answer" in nd, false);

    const dag = await fetch(base + "api/dag", { headers: { cookie } });
    assert.equal(dag.status, 200);
    assert.ok((await dag.json()).nodes.length >= 2);

    const log = await fetch(base + "api/log", { headers: { cookie } });
    assert.equal(log.status, 200);
    assert.equal(typeof (await log.json()).text, "string");
  } finally {
    await api.close();
  }
});

test("Path stops calling the probe incomplete after its configured size", async () => {
  const { root, bank, loop, api, base } = await setup();
  try {
    loop.probeSize = 2;
    const { cookie } = await login(base);
    let state = await (await fetch(base + "api/state", { headers: { cookie } })).json();
    for (let i = 0; i < 2; i++) {
      const q = bank.find((x) => x.id === state.q.id);
      const res = await fetch(base + "api/answer", {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ runId: state.runId, rev: state.rev, qid: state.q.id, selected: q.answer, confidence: 2, seconds: 1 }),
      });
      state = (await res.json()).state;
      if (i === 0) {
        const next = await fetch(base + "api/next", {
          method: "POST",
          headers: { cookie, "content-type": "application/json" },
          body: JSON.stringify({ runId: state.runId, rev: state.rev }),
        });
        state = (await next.json()).state;
      }
    }
    const status = await (await fetch(base + "api/status", { headers: { cookie } })).json();
    assert.equal(status.plan.probeSize, 2);
    assert.equal(status.plan.probeDone, true);
    assert.notEqual(status.plan.phase, "probe");
    assert.doesNotMatch(status.plan.next, /probe .*left/i);
  } finally {
    await api.close();
  }
});

test("ten authenticated HTTP questions complete with feedback and next", async () => {
  const { root, bank, api, base } = await setup();
  try {
    const { cookie } = await login(base);
    let state = await (await fetch(base + "api/state", { headers: { cookie } })).json();
    for (let i = 0; i < 10; i++) {
      assert.equal(state.phase, "question");
      const q = bank.find((x) => x.id === state.q.id);
      const answer = await fetch(base + "api/answer", {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ runId: state.runId, rev: state.rev, qid: state.q.id, selected: q.answer, confidence: 2, seconds: 1 }),
      });
      assert.equal(answer.status, 202);
      state = (await answer.json()).state;
      assert.equal(state.phase, "feedback");
      const next = await fetch(base + "api/next", {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ runId: state.runId, rev: state.rev }),
      });
      assert.equal(next.status, 202);
      state = (await next.json()).state;
    }
    const progress = core.loadCert(root, "DP600").progress;
    assert.equal(progress.sessions.length, 10);
    assert.equal(Object.values(progress.items).reduce((n, x) => n + x.attempts, 0), 10);
  } finally {
    await api.close();
  }
});

test("bootstrap exposes title/state but not the bank or key", async () => {
  const { api, base } = await setup();
  try {
    const { cookie } = await login(base);
    const res = await fetch(base + "api/bootstrap", { headers: { cookie } });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.cert, "DP600");
    assert.ok(body.title);
    assert.equal(body.state.phase, "question");
    assert.equal("answer" in body.state.q, false);
    assert.equal("bank" in body, false);
    assert.equal("bank" in body.state, false);
  } finally {
    await api.close();
  }
});

test("origin check allows a same-origin LAN page but rejects foreign origins", () => {
  const req = (origin, host, secFetchSite) => ({ headers: { origin, host, "sec-fetch-site": secFetchSite } });

  // Served with --host 0.0.0.0: the page's origin is the LAN host it was loaded from.
  assert.equal(originAllowed(req("http://192.168.114.57:5601", "192.168.114.57:5601", "same-origin")), true,
    "LAN same-origin POST must be allowed");
  assert.equal(originAllowed(req("http://192.168.114.57:5601", "192.168.114.57:5601", "same-site")), true);

  // Loopback keeps working.
  assert.equal(originAllowed(req("http://127.0.0.1:5601", "127.0.0.1:5601", "same-origin")), true);
  assert.equal(originAllowed(req("http://localhost:5601", "localhost:5601", "same-origin")), true);

  // The public door: TLS ends at Cloudflare, so the browser's Origin is https on the same
  // host. Same host means our own page; a foreign https host is still refused.
  assert.equal(originAllowed(req("https://certs.pablolujan.com", "certs.pablolujan.com", "same-origin")), true,
    "same-host https POST (behind the Cloudflare tunnel) must be allowed");
  assert.equal(originAllowed(req("https://evil.example", "certs.pablolujan.com", "same-origin")), false);

  // Real CSRF is still blocked: another host, a different port, a foreign scheme, cross-site.
  assert.equal(originAllowed(req("http://evil.example", "192.168.114.57:5601", "same-site")), false);
  assert.equal(originAllowed(req("http://192.168.114.57:9999", "192.168.114.57:5601", "same-origin")), false);
  assert.equal(originAllowed(req("ftp://192.168.114.57:5601", "192.168.114.57:5601", "same-origin")), false);
  assert.equal(originAllowed(req("http://127.0.0.1:5601", "127.0.0.1:5601", "cross-site")), false);

  // CLI and tests send no Origin at all.
  assert.equal(originAllowed({ headers: {} }), true);
});
