/**
 * probe-summary.test.mjs — the probe summary shows the receipt, not the essay.
 *
 * What went wrong in the shipped page: after a probe run, every miss printed the
 * item's full explanation again — text the learner had already read on the card the
 * moment they answered it. The summary is where they read *what they missed*, so it
 * now carries the stem, their answer, the key, and a collapsed "See why".
 *
 * This drives the real built page in a DOM: probe → start → answer one wrong →
 * finish, then asserts the summary's shape.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";

const ROOT = path.resolve(import.meta.dirname, "..");
const CERT = "AWSCORE";

const out = fs.mkdtempSync(path.join(os.tmpdir(), "probe-summary-"));
execFileSync(process.execPath, [path.join(ROOT, "engine/scripts/build_coach.mjs"), CERT, out], { cwd: ROOT, stdio: "pipe" });
const html = fs.readFileSync(path.join(out, CERT + "-coach.html"), "utf8");

const click = (win, node) => node.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
const buttonByText = (doc, label) => [...doc.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === label);

test("probe summary: a miss shows a collapsed 'See why', not the explanation again", () => {
  const dom = new JSDOM(html, { runScripts: "dangerously", url: `https://coach.test/${CERT}-coach.html`, pretendToBeVisual: true });
  const win = dom.window;
  const doc = win.document;
  const DATA = JSON.parse(html.match(/^const DATA = (.*);$/m)[1]);
  const byId = new Map(DATA.items.map((q) => [q.id, q]));
  win.confirm = () => true;   // jsdom does not implement confirm; the flow gates on it

  click(win, buttonByText(doc, "Probe"));
  click(win, buttonByText(doc, "Start the probe"));
  const cards = [...doc.querySelectorAll("#main .qcard")];
  assert.ok(cards.length > 1, "the probe sheet renders every question at once");

  // Answer the first card wrong on purpose: pick a wrong option of that card's item.
  const first = cards[0];
  const item = DATA.items.find((q) => first.textContent.includes(String(q.s).slice(0, 40)));
  assert.ok(item, "the first card belongs to a known item");
  const wrong = item.o.map((o) => o.v).find((v) => !item.a.includes(v));
  const opt = [...first.querySelectorAll("button.opt")].find((b) => b.dataset.value === wrong);
  click(win, opt);
  assert.ok(first.querySelector("p.verdict"), "answering reveals the verdict on the card");

  click(win, buttonByText(doc, "Finish & calibrate"));

  const main = doc.querySelector("#main");
  const details = [...main.querySelectorAll("details.why")];
  assert.equal(details.length, 1, "one collapsed 'See why' per miss");
  assert.equal(details[0].querySelector("summary").textContent.trim(), "See why");
  assert.equal(details[0].open, false, "the why starts collapsed — the receipt is what the summary is for");
  assert.ok((details[0].querySelector(".expl")?.textContent || "").includes(item.e.slice(0, 30)), "the collapsed block carries that item's own explanation");

  // The lesson the card already showed must not be printed a second time outside the toggle.
  const receipts = [...main.querySelectorAll("p.verdict")].map((p) => p.textContent).join("\n");
  assert.ok(receipts.includes("Correct: "), "the summary states the key for each miss");
  assert.ok(!receipts.includes(item.e.slice(0, 30)), "the explanation is not repeated in the receipt");
});
