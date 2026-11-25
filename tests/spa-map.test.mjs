/**
 * The Map's pure rules: dependency ordering ("foundations first"), the node
 * badges, and the learner's own last-seen line. No DOM here on purpose — these
 * are the parts of the Map that must not be got wrong, so they are unit-tested.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { depLayers, orderNodesByDeps, nodeBadges, lastSeenLine } from "../web/public/spa-map.js";

test("map: a node sorts after everything it depends on", () => {
  const nodes = [
    { id: "c", deps: ["b"] },
    { id: "a", deps: [] },
    { id: "b", deps: ["a"] },
  ];
  assert.deepEqual(orderNodesByDeps(nodes, nodes).map((n) => n.id), ["a", "b", "c"]);
});

test("map: a cycle in the DAG does not hang the ordering", () => {
  const nodes = [
    { id: "x", deps: ["y"] },
    { id: "y", deps: ["x"] },
  ];
  const ordered = orderNodesByDeps(nodes, nodes);
  assert.equal(ordered.length, 2);
});

test("map: within one layer the DAG's own order is kept", () => {
  const nodes = [
    { id: "root", deps: [] },
    { id: "second", deps: ["root"] },
    { id: "sibling", deps: ["root"] },
    { id: "third", deps: ["second", "sibling"] },
  ];
  assert.deepEqual(orderNodesByDeps(nodes, nodes).map((n) => n.id), ["root", "second", "sibling", "third"]);
});

test("map: ordering also works when the domain's list is a subset", () => {
  const all = [
    { id: "a", deps: [] },
    { id: "b", deps: ["a"] },
    { id: "c", deps: ["b"] },
  ];
  const part = [{ id: "c", deps: ["b"] }, { id: "b", deps: ["a"] }];
  assert.deepEqual(orderNodesByDeps(part, all).map((n) => n.id), ["b", "c"]);
});

test("map: layers are the dependency distance from a root", () => {
  const nodes = [
    { id: "a", deps: [] },
    { id: "b", deps: ["a"] },
    { id: "c", deps: ["b"] },
  ];
  const layers = depLayers(nodes);
  assert.equal(layers.get("a"), 0);
  assert.equal(layers.get("b"), 1);
  assert.equal(layers.get("c"), 2);
});

test("map: a node the bank cannot drill says so in words, never '0%'", () => {
  assert.deepEqual(nodeBadges({ id: "n", total: 0, seen: 0, status: "no_bank_items" }), [
    { text: "no questions yet", kind: "warn" },
  ]);
});

test("map: badges carry seen/total, accuracy and the due count", () => {
  const b = nodeBadges({ id: "n", total: 5, seen: 3, accuracy: 0.4, dueCount: 2, status: "gap" });
  assert.deepEqual(b.map((x) => x.text), ["3/5 seen", "40% right", "2 due"]);
  assert.equal(b[1].kind, "bad");
  const good = nodeBadges({ id: "n", total: 4, seen: 4, accuracy: 1, dueCount: 0, status: "mastered" });
  assert.equal(good[1].kind, "ok");
});

test("map: the echo is the learner's own history, not a claim about the node", () => {
  const now = Date.parse("2026-11-25T12:00:00Z");
  assert.equal(lastSeenLine({ lastSeen: now - 9 * 86400000, lastOk: false }, now), "last seen 9 days ago — missed it");
  assert.equal(lastSeenLine({ lastSeen: now - 86400000, lastOk: true }, now), "last seen yesterday — got it right");
  assert.equal(lastSeenLine({ lastSeen: now, lastOk: true }, now), "last seen earlier today — got it right");
  assert.equal(lastSeenLine({ lastSeen: 0 }, now), "");
});
