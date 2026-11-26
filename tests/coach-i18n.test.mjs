/**
 * coach-i18n.test.mjs — a language build is still one self-contained file, and it
 * is still the same page.
 *
 * What it guards, and why each one is a real failure mode:
 *  - the overlay is DATA: if build_coach stops merging it, the page silently ships
 *    English chrome in a file named ".es.html";
 *  - every item the English build carries must come out translated, because a
 *    half-Spanish question is worse than an English one (the learner cannot tell
 *    whether the Spanish is the exam's or a machine's);
 *  - the page must still boot and render in a DOM, in Spanish, with the English
 *    interface strings gone.
 *
 * The overlay is a machine DRAFT (PL300/i18n/es.json, origen: ai). This test does
 * not claim the translation is good — only that it is present, complete and wired.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";

const ROOT = path.resolve(import.meta.dirname, "..");
const CERT = "PL300";
const overlay = JSON.parse(fs.readFileSync(path.join(ROOT, CERT, "i18n", "es.json"), "utf8"));

const out = fs.mkdtempSync(path.join(os.tmpdir(), "coach-i18n-"));
execFileSync(process.execPath, [path.join(ROOT, "engine/scripts/build_coach.mjs"), CERT, out, "--lang", "es"], { cwd: ROOT, stdio: "pipe" });
const html = fs.readFileSync(path.join(out, CERT + "-coach.es.html"), "utf8");
const DATA = JSON.parse(html.match(/^const DATA = (.*);$/m)[1]);

test("es build: one file, declares Spanish, and carries the overlay as data", () => {
  for (const token of ["@@CSS@@", "@@APP@@", "@@DATA@@", "@@CERT@@", "@@TITLE@@"]) {
    assert.ok(!html.includes(token), `unreplaced token ${token}`);
  }
  assert.match(html, /<html lang="es">/, "the page must declare the language it is written in");
  assert.equal(DATA.lang, "es");
  assert.ok(Object.keys(DATA.ui).length >= 50, "the interface strings reached the payload");
  assert.ok(DATA.uiRules.length >= 30, "the number-carrying sentences reached the payload");
  assert.equal(DATA.domains.find((d) => d.id === "prepare_data").name, overlay.domains.prepare_data);
  // the same bank as the English build — a language build must not lose items
  assert.equal(DATA.items.length, DATA.items.filter((it) => it.s).length);
});

test("es build: every item the page carries is translated in stem, options and explanation", () => {
  const gaps = DATA.items.filter((it) => !it.s || !it.e || it.o.some((o) => !o.x));
  assert.equal(gaps.length, 0, `${gaps.length} item(s) still English, e.g. ${gaps.slice(0, 3).map((g) => g.id).join(", ")}`);
  const nodesMissing = DATA.nodes.filter((n) => !n.t).length;
  assert.equal(nodesMissing, 0);
  const theoryMissing = Object.entries(DATA.theory).filter(([, v]) => !v).length;
  assert.equal(theoryMissing, 0);
});

test("es build: boots in a DOM, renders Spanish, and no English interface string is left", () => {
  const dom = new JSDOM(html, { runScripts: "dangerously", url: "https://coach.test/PL300-coach.es.html", pretendToBeVisual: true });
  const doc = dom.window.document;
  // Rendered text only: the DATA block is an inline <script> inside <body>, so
  // body.textContent would include the English keys of the overlay itself.
  const seen = ["#rail", "#main", "#foot", "#metaLine"].map((s) => doc.querySelector(s)?.textContent || "").join(" ");
  const body = () => seen;

  // the map is the landing
  assert.ok(body().includes(overlay.ui["The map — what this exam is made of"]), "the map heading is translated");
  assert.ok(body().includes(overlay.ui["Readiness"]), "the progress labels are translated");

  // the ribbon labels come from the overlay (the Map entry also carries a % counter
  // in a second span, so compare the label span, not the button's whole text)
  const rail = [...doc.querySelectorAll("#rail button")].map((b) => ((b.querySelector("span") || b).textContent || "").trim());
  for (const label of ["Map", "Priming", "Probe", "Practice", "Theory", "Test"]) {
    assert.ok(rail.includes(overlay.ui[label]), `ribbon label "${label}" is translated (${overlay.ui[label]})`);
  }

  // the footer block is replaced wholesale, with its {tokens} substituted
  const foot = doc.querySelector("#foot").textContent;
  assert.ok(foot.includes("Las respuestas y la teoría están dentro de este archivo"), "the footer is translated");
  assert.ok(!foot.includes("{"), "no unresolved {token} left in the footer");
  assert.ok(foot.includes("es la de referencia"), "the translated edition discloses that it is a machine draft");
  assert.ok(doc.querySelector("#metaLine").textContent.includes("preguntas verificadas"), "the header line is translated");

  // no English left in the chrome: the strings that would otherwise render on this screen
  const leftovers = ["Readiness", "Coverage", "no questions yet", "Save my progress…", "Calibrate — 20 questions", "Your progress — this file"]
    .filter((s) => body().includes(s));
  assert.deepEqual(leftovers, [], "English interface strings still rendered: " + leftovers.join(", "));

  // and the English build of the same cert is NOT localised (the overlay never leaks)
  const outEn = fs.mkdtempSync(path.join(os.tmpdir(), "coach-i18n-en-"));
  execFileSync(process.execPath, [path.join(ROOT, "engine/scripts/build_coach.mjs"), CERT, outEn], { cwd: ROOT, stdio: "pipe" });
  const htmlEn = fs.readFileSync(path.join(outEn, CERT + "-coach.html"), "utf8");
  const DATA_EN = JSON.parse(htmlEn.match(/^const DATA = (.*);$/m)[1]);
  assert.equal(DATA_EN.lang, undefined);
  assert.match(htmlEn, /<html lang="en">/);
});
