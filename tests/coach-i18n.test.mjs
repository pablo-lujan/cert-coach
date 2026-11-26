/**
 * coach-i18n.test.mjs — a language build is still one self-contained file, and it
 * is still the same page.
 *
 * It runs for EVERY workspace that carries an overlay (`<CERT>/i18n/<lang>.json`),
 * so giving a new cert a language is picked up here without editing this file.
 * The repeatable procedure is docs/I18N.md.
 *
 * What it guards, and why each one is a real failure mode:
 *  - the overlay is DATA: if build_coach stops merging it, the page silently ships
 *    English chrome in a file named ".es.html";
 *  - every item the English build carries must come out translated, because a
 *    half-Spanish question is worse than an English one — the learner cannot tell
 *    whether the Spanish is the exam's or a machine's;
 *  - the page must still boot in a DOM, in that language, with the ribbon and the
 *    landing translated and the "machine draft" disclosure in its own footer.
 *
 * The overlay is a DRAFT (origen: ai). This test does not claim the translation is
 * good — only that it is present, complete and wired.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";

const ROOT = path.resolve(import.meta.dirname, "..");
const LANGS = ["es"];
/** The client's own English literals — the overlay is keyed by them. */
const RIBBON = ["Map", "Priming", "Probe", "Practice", "Theory", "Test"];
const MAP_HEADING = "The map — what this exam is made of";

const targets = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^[A-Z0-9_]+$/.test(d.name))
  .map((d) => d.name)
  .flatMap((cert) => LANGS.filter((lang) => fs.existsSync(path.join(ROOT, cert, "i18n", `${lang}.json`))).map((lang) => ({ cert, lang })));

assert.ok(targets.length > 0, "no workspace carries an overlay — did <CERT>/i18n/<lang>.json get deleted?");

function build(cert, lang) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), `coach-i18n-${cert}-`));
  const args = [path.join(ROOT, "engine/scripts/build_coach.mjs"), cert, out];
  if (lang) args.push("--lang", lang);
  execFileSync(process.execPath, args, { cwd: ROOT, stdio: "pipe" });
  return fs.readFileSync(path.join(out, `${cert}-coach${lang ? "." + lang : ""}.html`), "utf8");
}

for (const { cert, lang } of targets) {
  const overlay = JSON.parse(fs.readFileSync(path.join(ROOT, cert, "i18n", `${lang}.json`), "utf8"));
  const html = build(cert, lang);
  const DATA = JSON.parse(html.match(/^const DATA = (.*);$/m)[1]);
  const tr = overlay.ui || {};

  test(`${cert}/${lang}: one file, declares the language, and carries the overlay as data`, () => {
    for (const token of ["@@CSS@@", "@@APP@@", "@@DATA@@", "@@CERT@@", "@@TITLE@@"]) {
      assert.ok(!html.includes(token), `unreplaced token ${token}`);
    }
    assert.match(html, new RegExp(`<html lang="${lang}">`), "the page must declare the language it is written in");
    assert.equal(DATA.lang, lang);
    assert.ok(Object.keys(DATA.ui).length >= 50, "the interface strings reached the payload");
    assert.ok(DATA.uiRules.length >= 30, "the number-carrying sentences reached the payload");
    assert.ok(DATA.html.foot, "the footer block reached the payload");
    assert.ok(!/\{[a-z]+\}/.test(DATA.html.foot), "no unresolved {token} left in the footer");
    assert.ok(DATA.html.foot.includes(String(overlay.html.note).slice(0, 20)), "the translated edition discloses that it is a machine draft");
    assert.equal(DATA.domains.filter((d) => !d.name).length, 0);
  });

  test(`${cert}/${lang}: the same bank as the English build, every item translated`, () => {
    const en = JSON.parse(build(cert, null).match(/^const DATA = (.*);$/m)[1]);
    assert.equal(DATA.items.length, en.items.length, "a language build must not lose items");
    const gaps = DATA.items.filter((it) => !it.s || !it.e || it.o.some((o) => !o.x));
    assert.equal(gaps.length, 0, `${gaps.length} item(s) still English, e.g. ${gaps.slice(0, 3).map((g) => g.id).join(", ")}`);
    assert.equal(DATA.nodes.filter((n) => !n.t).length, 0, "a concept title is untranslated");
    assert.equal(Object.entries(DATA.theory).filter(([, v]) => !v).length, 0, "a theory section is untranslated");
    assert.ok(DATA.prime && Object.keys(DATA.prime.intros).length > 0, "the priming intros are missing");
  });

  test(`${cert}/${lang}: boots in a DOM, renders the language, and the English build is untouched`, () => {
    const dom = new JSDOM(html, { runScripts: "dangerously", url: `https://coach.test/${cert}-coach.${lang}.html`, pretendToBeVisual: true });
    const doc = dom.window.document;
    // Rendered text only: the DATA block is an inline <script> inside <body>, so
    // body.textContent would include the English keys of the overlay itself.
    const rendered = ["#rail", "#main", "#foot", "#metaLine"].map((s) => doc.querySelector(s)?.textContent || "").join(" ");

    assert.ok(rendered.includes(tr[MAP_HEADING]), "the landing heading is translated");
    // the ribbon label span (the Map entry also carries a % counter in a second span)
    const rail = [...doc.querySelectorAll("#rail button")].map((b) => ((b.querySelector("span") || b).textContent || "").trim());
    for (const label of RIBBON) {
      assert.ok(rail.includes(tr[label]), `ribbon label "${label}" is translated (${tr[label]})`);
    }
    assert.ok(rendered.includes(String(overlay.html.note).slice(0, 20)), "the machine-draft disclosure is rendered");

    const en = JSON.parse(build(cert, null).match(/^const DATA = (.*);$/m)[1]);
    assert.equal(en.lang, undefined, "the English build must not be localised");
  });
}
