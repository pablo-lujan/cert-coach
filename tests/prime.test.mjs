/**
 * The priming screen is compiled, not authored per view: buildPrime turns the bank's own
 * "The tell:" / "Rule to remember:" / "Why the others are wrong:" lines into per-node
 * discriminator BLOCKS — each block is one discriminator (its rule, else its tell) followed
 * by the confusors that belong to it. This file tests the compiler and the endpoint the
 * console reads (/api/prime).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildPrime } from "../engine/scripts/build_prime.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { createStudyServer } from "../web/server/http.mjs";
import { makeWorkspace } from "./fixtures.mjs";

const NOTES =
  "Rule to remember: a read replica serves reads; the standby is failover.\n\nThe tell: option B describes a write to a read-only endpoint.\n\nWhy the others are wrong: B is read-only.";

test("priming: a discriminator block is compiled from the bank's own explanation", () => {
  const items = [
    { node: "n1", explanation: NOTES },
    { node: "n1", explanation: NOTES }, // same discriminator twice -> one block
    { node: "n2", explanation: "Rule to remember: keep the semantic model thin." },
    { node: "n9", explanation: "Rule to remember: a rule for an unknown node is dropped." },
  ];
  const nodes = [{ id: "n1" }, { id: "n2" }];
  const prime = buildPrime({ items, nodes, primingMd: "## d1\n\nWhat this area is for.\n\n## d2\n\nSecond area.\n" });
  assert.equal(prime.nodes.n1.groups.length, 1, "the same discriminator is not repeated");
  assert.match(prime.nodes.n1.groups[0].d, /read replica serves reads/);
  assert.equal(prime.nodes.n2.groups.length, 1);
  assert.equal(prime.nodes.n9, undefined, "a rule for a node the DAG does not have is dropped");
  assert.deepEqual(prime.intros, { d1: "What this area is for.", d2: "Second area." });
});

test("priming: the compiler keeps every distinct block — the screen caps display, not the compiler", () => {
  const items = Array.from({ length: 14 }, (_, i) => ({ node: "n1", explanation: `Rule to remember: rule ${i}.` }));
  const prime = buildPrime({ items, nodes: [{ id: "n1" }] });
  assert.equal(prime.nodes.n1.groups.length, 14, "all 14 distinct blocks survive; the renderer decides how many to show");
});

test("priming: dedup ignores case and punctuation", () => {
  const prime = buildPrime({
    items: [
      { node: "n1", explanation: "Rule to remember: keep the semantic model thin." },
      { node: "n1", explanation: "Rule to remember: Keep the semantic model THIN" },
    ],
    nodes: [{ id: "n1" }],
  });
  assert.equal(prime.nodes.n1.groups.length, 1, "the same discriminator re-punctuated is one block");
});

test("priming: a paraphrase of the same discriminator collapses to one block", () => {
  const prime = buildPrime({
    items: [
      { node: "n1", explanation: "Rule to remember: use DESCRIBE HISTORY to see whether OPTIMIZE and VACUUM maintenance ran on the Delta table." },
      { node: "n1", explanation: "Rule to remember: use DESCRIBE HISTORY to see whether the OPTIMIZE and VACUUM maintenance ran on that Delta table." },
    ],
    nodes: [{ id: "n1" }],
  });
  assert.equal(prime.nodes.n1.groups.length, 1, "near-duplicate discriminators collapse");
});

test("priming: an item without the house-style lines contributes nothing", () => {
  const prime = buildPrime({ items: [{ node: "n1", explanation: "Because A." }], nodes: [{ id: "n1" }] });
  assert.equal(prime.nodes.n1, undefined);
});

test("priming: each confusor belongs to its own discriminator, not to one flat list", () => {
  const expl = (rule, bait) => `Answer: (B) x.\nThe tell: t.\nWhy the others are wrong:\n  (A) ${bait} — wrong.\nRule to remember: ${rule}`;
  const prime = buildPrime({
    items: [
      { node: "n1", explanation: expl("rule one applies here.", "ORDER BY ProductID") },
      { node: "n1", explanation: expl("a different lesson entirely stands here.", "COUNT(*)") },
    ],
    nodes: [{ id: "n1" }],
  });
  const g = prime.nodes.n1.groups;
  assert.equal(g.length, 2, "two different discriminators are two blocks");
  assert.match(g[0].d, /rule one/);
  assert.equal(g[0].c.length, 1);
  assert.match(g[0].c[0], /^ORDER BY ProductID/);
  assert.match(g[1].d, /different lesson/);
  assert.match(g[1].c[0], /^COUNT/);
});

test("priming: confusors are compiled from the wrong-option lines, never the key", () => {
  const expl =
    "Answer: (B) one.\n" +
    "The tell: the group key decides the denominator.\n" +
    "Why the others are wrong:\n" +
    "  (A) ORDER BY ProductID — only orders rows, no per-order grouping.\n" +
    "  (B) SUM(...) OVER (PARTITION BY SalesOrderID) — CORRECT\n" +
    "  (C) COUNT(*) — counts rows, it is not a share.\n" +
    "Rule to remember: a share partitions by the group key.";
  const prime = buildPrime({ items: [{ node: "n1", explanation: expl }], nodes: [{ id: "n1" }] });
  const g = prime.nodes.n1.groups[0];
  assert.match(g.d, /a share partitions by the group key/);
  assert.equal(g.c.length, 2, "two wrong options, the key excluded");
  assert.match(g.c[0], /^ORDER BY ProductID/);
  assert.ok(!g.c.some((b) => /CORRECT/.test(b)), "a correct option is never a confusor");
});

test("priming: the same bait label from two questions is one confusor in the block", () => {
  const expl = (reason) => `Answer: (B) x.\nThe tell: t.\nWhy the others are wrong:\n  (A) ORDER BY ProductID — ${reason}\nRule to remember: r.`;
  const prime = buildPrime({
    items: [
      { node: "n1", explanation: expl("only orders rows.") },
      { node: "n1", explanation: expl("a running total ordered by product, not a per-order total; no grouping.") },
    ],
    nodes: [{ id: "n1" }],
  });
  const g = prime.nodes.n1.groups[0];
  assert.equal(g.c.length, 1, "one bait label collapses to one line");
  assert.match(g.c[0], /no grouping/, "the fuller reason is kept");
});

test("priming: interactive items (value-labelled options) contribute confusors too", () => {
  const expl =
    'Answer: Blank 1 = "left outer join"\n' +
    "The tell: keep every customer.\n" +
    "Why the others are wrong:\n" +
    "full outer join — includes rows with no match.\n" +
    "inner join — drops unmatched customers.\n" +
    "Rule to remember: denormalise with a left outer join.";
  const prime = buildPrime({ items: [{ node: "n1", explanation: expl }], nodes: [{ id: "n1" }] });
  assert.equal(prime.nodes.n1.groups[0].c.length, 2, "value-labelled wrong options are confusors");
});

test("priming: /api/prime serves the compiled screen — no model, no network", async () => {
  const { root } = makeWorkspace();
  const bankPath = path.join(root, "DP600", "bank.json");
  const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  bank[0].explanation = NOTES;
  fs.writeFileSync(bankPath, JSON.stringify(bank));
  fs.writeFileSync(path.join(root, "DP600", "priming.md"), "## d1\n\nDomain one is the foundation.\n");

  const loop = new StudyLoop({ root, cert: "DP600", mode: "practice", answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false });
  const api = createStudyServer({ root, loop, token: "prime-token" });
  const addr = await api.listen(0);
  try {
    const login = await fetch(addr.url + "?token=prime-token");
    const cookie = (login.headers.get("set-cookie") || "").split(";")[0];
    assert.ok(cookie.startsWith("cc_token="), "expected the auth cookie");

    const res = await fetch(addr.url + "api/prime", { headers: { cookie } });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.ok(body.cert, "the response names the workspace");
    assert.equal(body.intros.d1, "Domain one is the foundation.");
    assert.equal(body.nodes.n1.groups.length, 1);
    assert.match(body.nodes.n1.groups[0].d, /read replica serves reads/);
  } finally {
    await api.close();
  }
});
