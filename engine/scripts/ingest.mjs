#!/usr/bin/env node
/**
 * ingest.mjs — deterministic salvage + normalization for an existing cert folder.
 *
 * Input:  <CERT>/cert_meta.json, <CERT>/dag.json, <CERT>/raw/*.{json,html}
 * Output: <CERT>/bank.json, <CERT>/progress.json (seeded, never reset)
 *
 * Design rule: the LLM does semantic work; this script owns invariants only.
 * It never invents an answer. Items it cannot grade are quarantined, not dropped.
 *
 * Usage: node scripts/ingest.mjs DP600 [--force]
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { makeRepairer } from "../core/text-repair.mjs";

const root = process.cwd();
const cert = (process.argv[2] || "").toUpperCase();
const force = process.argv.includes("--force");
if (!cert) {
  console.error("usage: node scripts/ingest.mjs <CERT> [--force]");
  process.exit(2);
}
const dir = path.join(root, cert);
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const readJson = (p) => JSON.parse(read(p));
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n", "utf8");

const meta = readJson(path.join(dir, "cert_meta.json"));
const dag = readJson(path.join(dir, "dag.json"));
const domainIds = new Set(meta.domains.map((d) => d.id));
const nodeById = new Map(dag.nodes.map((n) => [n.id, n]));

// ── discovery ────────────────────────────────────────────────────────────────
const rawDir = path.join(dir, "raw");
const files = fs.readdirSync(rawDir).filter((f) => /\.(json|html?)$/i.test(f));
const jsonFiles = files.filter((f) => /\.json$/i.test(f));
const htmlFiles = files.filter((f) => /\.html?$/i.test(f));

function loadJsonQuestions() {
  // Merge every JSON source (raw dumps + the previously normalized root file).
  // The raw extractor output has no `domain`; the root file has it. Prefer the
  // most informative field per md5 instead of picking one file wholesale.
  const candidates = [];
  const rootQs = path.join(dir, "questions.json");
  const sources = [];
  if (fs.existsSync(rootQs)) sources.push({ file: "questions.json", path: rootQs });
  for (const f of jsonFiles) sources.push({ file: f, path: path.join(rawDir, f) });

  let payloadMeta = null;
  for (const src of sources) {
    try {
      const raw = readJson(src.path);
      const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : null;
      if (arr && arr.length) {
        candidates.push({ file: src.file, arr });
        if (!payloadMeta && !Array.isArray(raw) && raw?.pages) payloadMeta = { ...raw, questions: undefined };
      }
    } catch (e) {
      console.warn(`  [warn] ${src.file}: ${e.message}`);
    }
  }
  if (!candidates.length) return null;

  const keyOf = (q) => q.md5 || normStem(q.question);
  const merged = new Map();
  for (const { file, arr } of candidates) {
    for (const q of arr) {
      const key = keyOf(q);
      if (!key) continue;
      const prev = merged.get(key);
      if (!prev) {
        merged.set(key, { ...q, _files: [file] });
        continue;
      }
      const prevText = (prev.options || []).filter((o) => (o.text || "").trim()).length;
      const nextText = (q.options || []).filter((o) => (o.text || "").trim()).length;
      const q2 = { ...prev };
      q2._files = [...new Set([...(prev._files || []), file])];
      if (nextText > prevText || (nextText === prevText && (q.options || []).length > (prev.options || []).length)) {
        q2.options = q.options;
      }
      if (!q2.domain && q.domain) q2.domain = q.domain;
      if (!String(q2.correct || "").trim() && String(q.correct || "").trim()) q2.correct = q.correct;
      if (String(q.explanation || "").length > String(q2.explanation || "").length) q2.explanation = q.explanation;
      if (String(q.question || "").length > String(q2.question || "").length) q2.question = q.question;
      merged.set(key, q2);
    }
  }
  return { file: candidates.map((c) => c.file).join(", "), arr: [...merged.values()], payloadMeta };
}

// Map md5 -> { images: [], examVersion, correctText, explanationText }
function parseHtmlAssets() {
  const map = new Map();
  let examVersion = null;
  for (const f of htmlFiles) {
    const html = read(path.join(rawDir, f));
    const sections = html.split(/<section\b/i).slice(1);
    for (const sec of sections) {
      const md5 = (sec.match(/data-md5="([a-f0-9]{16,})"/i) || [])[1];
      if (!md5) continue;
      const images = [...sec.matchAll(/<img[^>]+src="([^"]+)"/gi)].map((m) => m[1]);
      const correct = stripTags((sec.match(/class="correct-answer"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || "");
      const expl = stripTags((sec.match(/class="qa-answerexp"[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || "");
      const prev = map.get(md5) || { images: [], correct: "", explanation: "" };
      map.set(md5, {
        images: [...new Set([...prev.images, ...images])],
        correct: prev.correct || correct,
        explanation: prev.explanation.length > expl.length ? prev.explanation : expl,
      });
      const v = images.map((u) => u.match(/\/([A-Z]{2,4}-?\d{3})\s+V([\d.]+)\//i)).find(Boolean);
      if (v && !examVersion) examVersion = `${v[1]} V${v[2]}`;
    }
  }
  return { map, examVersion };
}

function stripTags(s) {
  return decodeEntities(String(s).replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "));
}
function decodeEntities(s) {
  const named = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => named[n.toLowerCase()] ?? m);
}
const squash = (s) => String(s || "").replace(/\r/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").replace(/\n /g, "\n").trim();

function cleanExplanation(raw) {
  let s = squash(raw);
  // A community dump's "explanation" is the top comment verbatim, and on
  // examprepper that comment opens with the commenter's own vote
  // ("Selected Answer: C Option C is the best choice…"). That marker is
  // metadata, not reasoning, and 85 of DP-700's 127 harvested items carried it
  // — the first thing the learner read. Strip the leading marker (plus the
  // stray ✅/· the site renders after it) so the text starts at the argument.
  // Runs before the global "Correct Answer:" strip below, which would otherwise
  // leave a dangling "." where the marker's letter was.
  // "Selected Answer: BCF - …" and "Selected Answer: C Option C is …" are the two
  // shapes: multi-select runs are written with no separator, single answers with
  // one. Match a run of A–H first so "B Best…" is read as the letter B followed
  // by the word "Best", not as the set "BB".
  s = s.replace(/^(?:Selected|Correct)\s+Answers?\s*:\s*(?:[A-H]{2,}|[A-H](?:\s*[,/]\s*[A-H])*)\b[\s,✅✓·.:;\-–—]*/i, "");
  s = s.replace(/Correct Answers?:\s*[A-H,;\s]*/gi, "");
  s = s.replace(/Vote an answer/gi, "");
  s = s.replace(/^\s*[e]?xplanation\s*:\s*/i, "");
  return s.replace(/\s{2,}/g, " ").trim();
}

function cleanOption(value, text) {
  let t = squash(text);
  const m = t.match(/^([A-H])\s*[.)\]:-]\s*/);
  let prefixStripped = false;
  let mismatchedPrefix = false;
  if (m) {
    if (m[1].toUpperCase() === String(value).toUpperCase()) prefixStripped = true;
    else mismatchedPrefix = true;
    t = t.slice(m[0].length).trim();
  }
  return { text: t, prefixStripped, mismatchedPrefix };
}

const OCR_SUSPECT = /Power B1|CustomerlD|DiMCount|DiMCountnes|SalesRegionlD|ProductlD|OrderlD|AccountlD|customerlD|\bB1\b/;

const STOP = new Set([
  "table","tables","data","report","reports","query","queries","item","items","user","users",
  "tenant","workspace","solution","value","values","column","columns","row","rows","file","files",
  "new","named","contains","following","which","what","should","need","using","microsoft","fabric",
  "power","bi","sql","all","any","can","will","must","the","and","for","with","from","that","this",
  "your","you","are","is","be","by","on","in","to","of","a","an","or","not","no","yes","time",
]);

const overridesPath = path.join(dir, "overrides.json");
const overrides = fs.existsSync(overridesPath) ? readJson(overridesPath) : {};

function classify(text, legacyDomain, md5) {
  const hay = " " + text.toLowerCase().replace(/[^a-z0-9+ ]+/g, " ").replace(/\s+/g, " ") + " ";
  const scored = dag.nodes.map((node) => {
    let score = 0;
    for (const kw of node.keywords || []) {
      const k = String(kw).toLowerCase();
      if (!k) continue;
      if (k.includes(" ")) {
        if (hay.includes(k)) score += 3;
      } else if (!STOP.has(k) && new RegExp(`(^| )${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(hay)) {
        score += 1;
      }
    }
    return { node, score };
  }).sort((a, b) => b.score - a.score);

  const domainScore = {};
  for (const { node, score } of scored) {
    domainScore[node.domain] = Math.max(domainScore[node.domain] || 0, score);
  }
  if (legacyDomain && domainScore[legacyDomain] != null) domainScore[legacyDomain] += 1.5;

  const ranked = Object.entries(domainScore).sort((a, b) => b[1] - a[1]);
  const [bestDomain, bestDomainScore] = ranked[0] || [null, 0];

  // A manual override wins over everything. Use it when the heuristic is wrong.
  const ov = md5 ? overrides[md5] : null;
  if (ov) {
    const ovNode = typeof ov === "string" ? ov : ov.node;
    const ovDomain = typeof ov === "object" ? ov.domain : null;
    const node = ovNode ? nodeById.get(ovNode) : null;
    if (node) return { node, domain: node.domain, score: 99, overridden: true };
    if (ovDomain && domainIds.has(ovDomain)) return { node: null, domain: ovDomain, score: 99, overridden: true };
  }

  if (!bestDomain || bestDomainScore < 2) {
    // Keyword matching needs the dump's own vocabulary. A dump from another source
    // (a simulator, a translated site) words the same objective differently and then
    // scores zero everywhere, so fall back to shared content words with the node
    // titles. It is weaker than a keyword hit, hence the higher threshold.
    const tokens = new Set(hay.split(" ").filter((t) => t.length >= 4 && !STOP.has(t)));
    let fallback = null;
    for (const node of dag.nodes) {
      const words = `${node.title || ""} ${(node.keywords || []).join(" ")}`
        .toLowerCase()
        .replace(/[^a-z0-9+ ]+/g, " ")
        .split(" ")
        .filter((t) => t.length >= 4 && !STOP.has(t));
      let score = 0;
      for (const w of new Set(words)) if (tokens.has(w)) score++;
      if (!fallback || score > fallback.score) fallback = { node, score };
    }
    if (fallback && fallback.score >= 3) {
      return { node: fallback.node, domain: fallback.node.domain, score: fallback.score, fallback: true };
    }
    const domain = legacyDomain && domainIds.has(legacyDomain) ? legacyDomain : "unclassified";
    return { node: null, domain, score: bestDomainScore, lowConfidence: true };
  }

  const bestInDomain = scored.find((x) => x.node.domain === bestDomain);
  const node = bestInDomain && bestInDomain.score >= 2.5 ? bestInDomain.node : null;
  return { node, domain: bestDomain, score: bestInDomain ? bestInDomain.score : bestDomainScore };
}

const normStem = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// ── build ────────────────────────────────────────────────────────────────────
const source = loadJsonQuestions();
if (!source) {
  console.error(`No question JSON found in ${rawDir}.`);
  process.exit(1);
}
const { map: htmlAssets, examVersion: htmlVersion } = parseHtmlAssets();
const examVersion = htmlVersion || source.payloadMeta?.examVersion || null;

const progressPath = path.join(dir, "progress.json");
const oldProgress = fs.existsSync(progressPath) ? readJson(progressPath) : null;

// Re-ingesting must not destroy the verification ledger. Carry it over by md5.
const bankPath = path.join(dir, "bank.json");
const priorByMd5 = fs.existsSync(bankPath)
  ? new Map(readJson(bankPath).filter((q) => q.md5).map((q) => [q.md5, q]))
  : new Map();

const seenMd5 = new Map();
const seenStem = new Map();
const excludedMd5s = new Set();
const bank = [];
const protectedAnswers = [];
const protectedExplanations = [];
const stats = { total: 0, gradeable: 0, mcq: 0, multi: 0, interactive: 0, broken: 0, unmapped: 0, duplicates: 0, ocr: 0, prefixed: 0, emptyOptionText: 0, needsVision: 0, verified: 0 };

// Repair structural damage from the extraction (fused SQL, OCR glyph swaps)
// before anything is normalized. The repairer takes its vocabulary from this
// very dump, so a substitution only happens when the corpus already spells the
// corrected word elsewhere.
const repairer = makeRepairer(source.arr.flatMap((q) => [q.question, q.explanation, ...(q.options || []).map((o) => o.text)]));
const textRepairs = [];

for (const q of source.arr) {
  stats.total++;
  const md5 = String(q.md5 || "").trim();
  const ovEntry = md5 ? overrides[md5] : null;
  if (ovEntry && typeof ovEntry === "object" && ovEntry.exclude) {
    if (md5) excludedMd5s.add(md5);
    continue;
  }
  if (md5 && seenMd5.has(md5)) { stats.duplicates++; continue; }
  const htmlAsset = (md5 && htmlAssets.get(md5)) || { images: [], correct: "", explanation: "" };
  const assets = {
    images: [...new Set([...(q.images || []), ...(htmlAsset.images || []), ...((q.options || []).flatMap((o) => o.images || []))])],
    correct: htmlAsset.correct,
    explanation: htmlAsset.explanation,
  };

  let stem = squash(repairer.one(q.question, { tableToo: true }));
  const options = [];
  for (const o of q.options || []) {
    if (!o || (!o.text && !o.value)) continue;
    const c = cleanOption(o.value, o.text || "");
    if (!c.text && !o.value) continue;
    if (c.prefixStripped) stats.prefixed++;
    if (!c.text) stats.emptyOptionText++;
    options.push({
      value: String(o.value || "").toUpperCase(),
      text: c.text,
      ...(c.text ? {} : { placeholder: true }),
      ...(c.mismatchedPrefix ? { flag: "prefix_mismatch" } : {}),
    });
  }
  if (options.length) {
    const vals = options.map((o) => o.value).filter(Boolean);
    const unique = [...new Set(vals)];
    if (unique.length === options.length) options.forEach((o, i) => (o.value = unique[i]));
  }

  const rawCorrect = String(
    q.correct ?? (Array.isArray(q.answer) ? q.answer.join(",") : q.answer) ?? q.correctRaw ?? assets.correct ?? ""
  ).toUpperCase();
  const answer = [...new Set((rawCorrect.match(/[A-H]/g) || []))].sort();
  const optionValues = new Set(options.map((o) => o.value));
  const answerInOptions = answer.length > 0 && answer.every((a) => optionValues.has(a));

  const textOptions = options.length >= 2 && options.every((o) => o.text.length > 0);
  let type = "broken";
  if (textOptions && answerInOptions) type = answer.length > 1 ? "multi" : "mcq";
  else if (options.length >= 2 || assets.images.length || /drop|drag|select|hotspot|answer area|code block/i.test(stem)) type = "interactive";
  const imageItem = assets.images.length > 0 || options.some((o) => o.placeholder);

  // An interactive item (hotspot / drag-drop / build-list) has no A–D answer.
  // Dumps still ship a stray letter for them — DP700 had 27 items whose "answer"
  // pointed at option "E" while the item had no options at all. An answer that
  // cannot be selected is not information; drop it rather than let it look real.
  const finalAnswer = type === "interactive" ? [] : answer;
  const finalOptions = type === "interactive" ? options.filter((o) => (o.text || "").trim()) : options;

  // Two options with identical text make a question unanswerable: SAP-C03's
  // cross-account S3 item lists the same "set the bucket policy to the following:"
  // for B and C because the policy body was lost. Never grade that.
  const normalised = finalOptions.map((o) => (o.text || "").trim().toLowerCase()).filter(Boolean);
  const ambiguous = new Set(normalised).size < normalised.length;

  // An option ending in ":" promised content that is not there.
  const truncated = finalOptions.some((o) => /(:|following:)\s*$/i.test((o.text || "").trim()));

  const gradeable = (type === "mcq" || type === "multi") && !ambiguous && !truncated;
  const explanation = ovEntry && typeof ovEntry === "object" && ovEntry.explanation != null
    ? String(ovEntry.explanation)
    : cleanExplanation(q.explanation || assets.explanation || "");
  const flags = [];
  if (assets.images.length) flags.push("has_images");
  if (imageItem) flags.push("needs_vision");
  if (options.some((o) => o.placeholder)) flags.push("image_options");
  if (type === "interactive") flags.push("interactive_item");
  if (answer.length && type === "interactive") flags.push("answer_dropped_interactive");
  if (ambiguous) flags.push("ambiguous_options");
  if (truncated) flags.push("truncated_option");
  if (type === "broken") flags.push("no_key");
  if (answer.length > 1) flags.push("multi_select");
  if (OCR_SUSPECT.test(stem)) flags.push("ocr_suspect");
  if (options.some((o) => o.flag === "prefix_mismatch")) flags.push("prefix_mismatch");
  if (/Correct Answer:|Vote an answer/i.test(q.explanation || "")) flags.push("explanation_noise");

  const legacyDomain = String(q.domain || "");
  const cls = classify(`${stem} ${explanation} ${options.map((o) => o.text).join(" ")}`, legacyDomain, md5);
  const nodeId = cls?.node?.id || null;
  const domain = cls?.domain || (domainIds.has(legacyDomain) ? legacyDomain : "unclassified");
  if (!nodeId) stats.unmapped++;

  const stemKey = normStem(stem);
  let duplicateOf = null;
  const distinct = ovEntry && typeof ovEntry === "object" && ovEntry.distinct === true;
  if (stemKey && seenStem.has(stemKey) && !distinct) { duplicateOf = seenStem.get(stemKey); flags.push("duplicate_stem"); }
  else if (stemKey) seenStem.set(stemKey, md5 || `idx_${bank.length}`);

  const item = {
    id: md5 ? `q_${md5}` : `q_idx_${bank.length + 1}`,
    md5: md5 || null,
    cert: meta.code,
    exam_version: examVersion || null,
    domain,
    node: nodeId,
    classification_score: cls ? Number(cls.score.toFixed(2)) : 0,
    classification_overridden: Boolean(cls?.overridden),
    type,
    gradeable,
    stem,
    options: finalOptions,
    answer: finalAnswer,
    explanation,
    assets: assets.images || [],
    flags,
    duplicate_of: duplicateOf,
    legacy: { id: q.id ?? null, domain: legacyDomain || null, correct_raw: rawCorrect || null },
    // Provenance must be true. The bank used to record EVERY item as "freecram",
    // which is how 235 community-voted PL-300 items looked like a keyed source.
    // An item can live in several dumps, so record every one it was seen in and
    // pick the most authoritative kind for `kind`:
    //   freecram (a published site key) > generated (we authored it, doc-checked)
    //   > examprepper (community votes) > other
    source: (() => {
      const files = Array.isArray(q._files) && q._files.length ? q._files : [source.file];
      const catOf = (f) => {
        if (/examprepper/i.test(f)) return "examprepper";
        if (/(^|[\\/])(generated_|authored_)/i.test(f)) return "generated";
        if (/\.html?$/i.test(f) || /questions\.json$/i.test(f) || /simulador/i.test(f)) return "freecram";
        return "other";
      };
      const as = String(q.answerSource || "");
      const kinds = new Set(files.map(catOf));
      if (/community-vote|interactive|none \(interactive\)/i.test(as)) kinds.add("examprepper");
      if (/authored/i.test(as)) kinds.add("generated");
      const order = ["freecram", "generated", "examprepper", "other"];
      const list = order.filter((k) => kinds.has(k));
      return {
        kind: list[0] || "other",
        kinds: list,
        answerSource: q.answerSource || null,
        ref: md5 || null,
        files,
        file: source.file,
      };
    })(),
    verification: { status: "pending", source_url: null, note: null, checked_at: null },
  };
  const prior = md5 ? priorByMd5.get(md5) : null;
  if (prior) {
    if (prior.verification) item.verification = prior.verification;
    if (prior.vision) item.vision = prior.vision;
    // An explanation the pipeline authored must survive a rebuild, exactly like an answer.
    // The old rule kept the prior explanation only when the incoming item had none, so a dump that
    // carried its own prose silently replaced the curated text: merging the SAP-C02 dump overwrote
    // **455** of SAP-C03's 563 restyled explanations with raw freecram prose ("Correct Answer: B …
    // Vote an answer …"), reported only as a count (2026-11-19).
    //
    // The rule is stricter than the answer guard on purpose: a dump's prose is reproducible from
    // raw/, while authored text exists only in bank.json, so losing it is unrecoverable. The prior
    // explanation therefore always wins when it exists, and a difference is reported — never silent.
    const priorExplanation = prior.explanation ? cleanExplanation(prior.explanation) : null;
    if (priorExplanation) {
      if (item.explanation && priorExplanation !== item.explanation) {
        protectedExplanations.push({ id: item.id, status: prior.verification?.status ?? null });
        item.flags = [...new Set([...(item.flags || []), "explanation_protected"])];
      }
      item.explanation = priorExplanation;
    }
    if (prior.classification_overridden) {
      item.node = prior.node;
      item.domain = prior.domain;
      item.classification_overridden = true;
      item.classification_score = 99;
    }
    const reconstructed = prior.flags?.includes("reconstructed_from_vision") || prior.vision?.reconstructed_options;
    if (reconstructed && Array.isArray(prior.options) && prior.options.length && Array.isArray(prior.answer) && prior.answer.length) {
      item.options = prior.options;
      item.answer = prior.answer;
      item.type = prior.type;
      item.gradeable = prior.gradeable;
      item.flags = [...new Set([...(item.flags || []), "reconstructed_from_vision"])];
    }
    // A dump must never overwrite an answer that official documentation settled.
    // `corrected` always won; `confirmed` must win for exactly the same reason —
    // a community vote cannot silently replace what a doc said. Without this guard,
    // merging the PL-300 dump rewrote 48 confirmed answers while their status stayed
    // "confirmed", i.e. the bank claimed doc-backed truth for a community vote.
    const vstatus = prior.verification?.status;
    const hasPriorAnswer = Array.isArray(prior.answer) && prior.answer.length > 0;
    if ((vstatus === "corrected" || vstatus === "confirmed") && hasPriorAnswer) {
      const same = [...prior.answer].sort().join(",") === [...item.answer].sort().join(",");
      if (!same) {
        protectedAnswers.push({ id: item.id, status: vstatus, kept: prior.answer, dropped: item.answer });
        item.answer = prior.answer;
        item.flags = [...new Set([...(item.flags || []), "answer_protected"])];
      }
      item.type = prior.type;
      item.gradeable = prior.gradeable;
      if (vstatus === "corrected") {
        item.legacy = prior.legacy || item.legacy;
        item.flags = [...new Set([...(item.flags || []), "answer_corrected"])];
      }
    }
    if (prior.verification?.status === "unverifiable") item.gradeable = false;
  }
  // ── quality gate: an item nobody could answer correctly must not be graded ──
  // validate's invariant is "gradeable type ⇒ gradeable OR unverifiable", so the
  // honest way to retire a broken question is to mark it unverifiable and say why
  // — not to leave it gradable with a broken option list.
  if (ambiguous || truncated) {
    item.verification = {
      ...(item.verification || {}),
      status: "unverifiable",
      reason: ambiguous ? "two options share the same text" : "an option ends in ':' — its content was lost",
      previous_status: item.verification?.status ?? null,
      checked_at: new Date().toISOString().slice(0, 10),
    };
    item.gradeable = false;
    item.flags = [...new Set([...(item.flags || []), "retired_broken_item"])];
  }
  if (md5) seenMd5.set(md5, item.id);
  bank.push(item);
  if (gradeable) stats.gradeable++;
  if (type === "mcq") stats.mcq++;
  if (type === "multi") stats.multi++;
  if (type === "interactive") stats.interactive++;
  if (type === "broken") stats.broken++;
  if (flags.includes("ocr_suspect")) stats.ocr++;
  if (flags.includes("needs_vision")) stats.needsVision++;
}

const diff = { added: 0, removed: 0, answer_changed: [], explanation_changed: [], verification_status_changed: [], verification_preserved: 0 };
const oldByKey = new Map([...priorByMd5.entries()]);
const newByKey = new Map(bank.filter((q) => q.md5).map((q) => [q.md5, q]));
// ── GUARD: never silently delete verified work ───────────────────────────────
// A workspace whose bank holds items with no source in raw/ (authored and
// verified through other channels) loses them on any rebuild. That happened for
// real: re-ingesting SAP-C03 removed 103 authored items, 102 of them confirmed.
// Deleting documented truth is never the right default, so refuse unless --force.
const removedVerified = [];
for (const [key, oldQ] of oldByKey) {
  if (newByKey.has(key)) continue;
  diff.removed++;
  if (["confirmed", "corrected"].includes(oldQ.verification?.status)) removedVerified.push(oldQ.id);
}
if (removedVerified.length && !force) {
  console.error(`\nREFUSING TO WRITE: ${removedVerified.length} verified item(s) would be removed because their source is no longer in raw/.`);
  console.error(`  first: ${removedVerified.slice(0, 5).join(", ")}`);
  console.error(`  Nothing was written. Either restore the source file into <CERT>/raw/, or re-run with --force if the removal is intended.`);
  process.exit(1);
}
for (const [key, newQ] of newByKey) {
  const oldQ = oldByKey.get(key);
  if (!oldQ) { diff.added++; continue; }
  if (JSON.stringify(oldQ.answer || []) !== JSON.stringify(newQ.answer || [])) {
    diff.answer_changed.push({ id: newQ.id, from: oldQ.answer, to: newQ.answer });
  }
  if ((oldQ.explanation || "") !== (newQ.explanation || "")) diff.explanation_changed.push(newQ.id);
  if (oldQ.verification?.status && oldQ.verification.status !== newQ.verification?.status) {
    diff.verification_status_changed.push({ id: newQ.id, from: oldQ.verification.status, to: newQ.verification?.status });
  }
  if (oldQ.verification?.status && ["confirmed", "corrected", "unverifiable"].includes(oldQ.verification.status)) diff.verification_preserved++;
}
// Recompute the final counts from the post-prior-preservation bank so the
// report cannot disagree with bank.json.
stats.total = bank.length;
stats.gradeable = bank.filter((q) => q.gradeable).length;
stats.mcq = bank.filter((q) => q.type === "mcq").length;
stats.multi = bank.filter((q) => q.type === "multi").length;
stats.interactive = bank.filter((q) => q.type === "interactive").length;
stats.broken = bank.filter((q) => q.type === "broken").length;
stats.needsVision = bank.filter((q) => (q.flags || []).includes("needs_vision")).length;
stats.ocr = bank.filter((q) => (q.flags || []).includes("ocr_suspect")).length;
stats.verified = bank.filter((q) => ["confirmed", "corrected"].includes(q.verification?.status)).length;
stats.pending = bank.filter((q) => q.verification?.status === "pending").length;
// Recompute this too: the in-loop counter increments before overrides are applied,
// so it reported 12 unmapped while the finished bank had none.
stats.unmapped = bank.filter((q) => !q.node).length;
stats.unverifiable = bank.filter((q) => q.verification?.status === "unverifiable").length;

const byDomain = {};
for (const d of meta.domains) byDomain[d.id] = { total: 0, gradeable: 0, weight: d.weight_min };
for (const q of bank) {
  byDomain[q.domain] ??= { total: 0, gradeable: 0, weight: null };
  byDomain[q.domain].total++;
  if (q.gradeable) byDomain[q.domain].gradeable++;
}

// preserve progress; seed only new items
const now = new Date().toISOString();
const progress = oldProgress || {
  schema: 2,
  cert: meta.code,
  created_at: now,
  updated_at: now,
  items: {},
  sessions: [],
  readiness: { method: "blueprint_weighted_unseen_accuracy", value: null, label: "not_started", by_domain: {} },
};
progress.cert = meta.code;
progress.items ??= {};
for (const q of bank) {
  progress.items[q.id] ??= { box: 0, attempts: 0, correct: 0, wrong: 0, streak: 0, due: null, last_seen: null, confidence: null, node: q.node, domain: q.domain };
  // keep mappings current, preserve history
  progress.items[q.id].node = q.node;
  progress.items[q.id].domain = q.domain;
}
for (const md5 of excludedMd5s) delete progress.items[`q_${md5}`];
// An id that is no longer in the bank can never be graded again, so keeping it only
// makes the state inconsistent (validate reports it as stale). Earlier ingests left
// 293 such entries behind when a source was re-keyed.
const bankIds = new Set(bank.map((q) => q.id));
const stale = Object.keys(progress.items).filter((id) => !bankIds.has(id));
for (const id of stale) delete progress.items[id];
if (stale.length) console.log(`  [prune] removed ${stale.length} stale progress item(s) not in the bank`);
progress.updated_at = now;

console.log(
  `  [diff] +${diff.added} new · -${diff.removed} removed · ${diff.answer_changed.length} answer changed · ${diff.explanation_changed.length} explanation changed · ${diff.verification_preserved} verification preserved`
);
if (excludedMd5s.size) console.log(`  [exclude] dropped ${excludedMd5s.size} overridden duplicate(s)`);

writeJson(path.join(dir, "bank.json"), bank);
writeJson(path.join(dir, "progress.json"), progress);

const report = {
  cert: meta.code,
  source_file: source.file,
  exam_version: examVersion,
  extractor_pages: source.payloadMeta?.pages || null,
  ...stats,
  excluded: excludedMd5s.size,
  sentence_boundaries_fixed: repairer.sentenceFixes ? repairer.sentenceFixes() : 0,
  text_repairs: (() => { const c = {}; for (const f of repairer.fixes) c[`${f.from} → ${f.to}`] = (c[`${f.from} → ${f.to}`] || 0) + 1; return c; })(),
  answer_protected: protectedAnswers,
  explanation_protected: protectedExplanations,
  removed_verified: removedVerified,
  diff,
  domain_breakdown: byDomain,
  node_coverage: {
    nodes_total: dag.nodes.length,
    nodes_with_questions: new Set(bank.filter((q) => q.node).map((q) => q.node)).size,
    unmapped_questions: bank.filter((q) => !q.node).map((q) => q.id).slice(0, 20),
  },
};
writeJson(path.join(dir, "ingest_report.json"), report);
console.log(JSON.stringify(report, null, 2));
