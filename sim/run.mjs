#!/usr/bin/env node
/**
 * run.mjs — CAL-mode learner simulation. Zero LLM calls, fully seeded.
 *
 * Each seed is one learner: a cognitive model (sim/brain.mjs) answers questions
 * served by the REAL StudyLoop, a referee (sim/referee.mjs) turns its intent into
 * an option, and we compare what the coach reports (`readiness.value`) against the
 * ground truth we control (blueprint-weighted expected accuracy).
 *
 * Safety: works on a COPY of the cert workspace, never the real progress.json.
 *
 * Usage:
 *   node sim/run.mjs --persona b --cert DATABRICKSDA --seeds 200 --questions 150
 *   node sim/run.mjs --persona b --seeds 20 --questions 60 --sessions 2
 *
 * Output: sim/runs/<stamp>-<persona>/metrics.json and report.md
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as core from "../engine/core/cert-core.mjs";
import { StudyLoop } from "../web/server/loop.mjs";
import { rng, initialMastery, pCorrect, learnUpdate, forget, trueAccuracy, trueAccuracySeen, priorFor } from "./brain.mjs";
import { resolveSelection } from "./referee.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? dflt : process.argv[i + 1];
};

const personaId = String(arg("persona", "b"));
const certCode = String(arg("cert", "DATABRICKSDA"));
const seeds = Number(arg("seeds", 50));
const questionsPerSession = Number(arg("questions", 50));
const sessions = Number(arg("sessions", 3));

const persona = JSON.parse(fs.readFileSync(path.join(HERE, "personas", `${personaId}_databricks.json`), "utf8"));

// --learn overrides the authored learning rate. Sweeping it is the only way to
// tell "the gate is demanding" apart from "my prior was wrong": with one fixed
// learner family those two explanations are indistinguishable.
const learnOverride = Number(arg("learn", NaN));
if (Number.isFinite(learnOverride)) persona.cognitive.learn = learnOverride;

// Work on a copy: the real workspace's progress must never be touched.
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sim-"));
const work = path.join(tmpRoot, certCode);
fs.mkdirSync(work, { recursive: true });
for (const f of ["cert_meta.json", "dag.json", "bank.json", "theory.md"]) {
  fs.copyFileSync(path.join(ROOT, certCode, f), path.join(work, f));
}
const probeCert = core.loadCert(tmpRoot, certCode);
core.resetProgress(work);
const weights = core.domainWeights(probeCert.meta);

const runs = [];
for (let seed = 1; seed <= seeds; seed++) {
  const next = rng(seed);
  core.resetProgress(work);
  const cert = core.loadCert(tmpRoot, certCode);
  const mastery = initialMastery(persona, cert.dag);
  const priors = { ...mastery };
  const cognitive = persona.cognitive;

  const loop = new StudyLoop({
    root: tmpRoot, cert: certCode, mode: "practice",
    answerTimeoutMs: 60_000, nextTimeoutMs: 60_000, teachGate: false,
  });
  await loop.start();

  const checkpoints = [];
  const askedIds = new Set();
  let asked = 0;
  try {
    for (let session = 0; session < sessions; session++) {
      if (session > 0) {
        for (const node of Object.keys(mastery)) mastery[node] = forget(mastery[node], priors[node], cognitive);
      }
      let inSession = 0;
      let state = loop.getState();
      let guard = 0;
      while (inSession < questionsPerSession && guard++ < questionsPerSession * 4) {
        if (state.phase !== "question") {
          if (["feedback", "teach"].includes(state.phase)) {
            const nx = await loop.next({ runId: state.runId, rev: state.rev });
            state = nx.state || loop.getState();
          } else break;
        }
        const card = state.q;
        const item = cert.bank.find((q) => q.id === card.id);
        if (!item) break;
        const m = mastery[item.node] ?? 0.25;
        const intent = next() < pCorrect(m, cognitive) ? "know" : "error";
        const { selected } = resolveSelection(item, intent, next);
        const res = await loop.submit({
          runId: state.runId, rev: state.rev, qid: item.id,
          selected, confidence: intent === "know" ? 3 : 1, seconds: 8,
        });
        state = res.state || loop.getState();
        asked++;
        askedIds.add(item.id);
        inSession++;
        // The learner sees feedback either way, so both outcomes teach.
        const wasCorrect = Boolean(res.state?.feedback?.correct);
        mastery[item.node] = learnUpdate(m, wasCorrect, cognitive);
        if (asked % 10 === 0 || inSession === questionsPerSession) {
          // Reuse the loaded cert and swap in the on-disk progress: re-parsing the
          // bank for every checkpoint dominated runtime.
          const fresh = { ...cert, progress: JSON.parse(fs.readFileSync(path.join(work, "progress.json"), "utf8")) };
          const r = core.computeReadiness(fresh);
          checkpoints.push({
            asked,
            coverage: r.coverage,
            coach: r.value,
            truth: trueAccuracy(cert, mastery, cognitive, weights),
            truthSeen: trueAccuracySeen(cert, mastery, cognitive, weights, askedIds),
          });
        }
        if (["feedback", "teach"].includes(state.phase)) {
          const nx = await loop.next({ runId: state.runId, rev: state.rev });
          state = nx.state || loop.getState();
        }
        if (state.phase !== "question" && guard > questionsPerSession * 2) break;
      }
    }
  } finally {
    await loop.stop();
  }

  if (seed % 10 === 0 || seed === seeds) {
    console.log(`  seed ${seed}/${seeds} · asked ${asked} · coach ${runs.at(-1)?.finalCoach ?? "-"} · last seed ${(runs.at(-1)?.finalTruth ?? "-")}`);
  }
  const last = checkpoints[checkpoints.length - 1] || { coach: 0, truth: 0, coverage: 0 };
  const firstReady = checkpoints.find((c) => c.coach >= 0.85 && c.coverage >= 0.8) || null;
  runs.push({
    seed,
    asked,
    finalCoach: Number(last.coach.toFixed(4)),
    finalTruth: Number(last.truth.toFixed(4)),
    coverage: Number(last.coverage.toFixed(3)),
    bias: Number((last.coach - last.truth).toFixed(4)),
    readyAnnounced: Boolean(firstReady),
    truthWhenAnnounced: firstReady ? Number(firstReady.truth.toFixed(4)) : null,
    checkpoints,
  });
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};
const biases = runs.map((r) => r.bias);
const abs = biases.map(Math.abs);
const announced = runs.filter((r) => r.readyAnnounced);

// Calibration by coverage bucket: is the coach optimistic where it has seen least?
const buckets = [[0, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]].map(([lo, hi]) => {
  const pts = runs.flatMap((r) => r.checkpoints.filter((c) => c.coverage >= lo && c.coverage < hi));
  return {
    coverage: `${Math.round(lo * 100)}-${Math.round(hi * 100)}%`,
    n: pts.length,
    bias: Number(mean(pts.map((p) => p.coach - p.truth)).toFixed(4)),
    biasSeen: Number(mean(pts.map((p) => p.coach - (p.truthSeen ?? p.truth))).toFixed(4)),
  };
});

const metrics = {
  persona: persona.id,
  cert: certCode,
  seeds,
  sessions,
  questionsPerSession,
  learn: persona.cognitive.learn,
  llmCalls: 0,
  final: {
    coachMean: Number(mean(runs.map((r) => r.finalCoach)).toFixed(4)),
    truthMean: Number(mean(runs.map((r) => r.finalTruth)).toFixed(4)),
    biasMean: Number(mean(biases).toFixed(4)),
    biasSd: Number(sd(biases).toFixed(4)),
    mae: Number(mean(abs).toFixed(4)),
    coverageMean: Number(mean(runs.map((r) => r.coverage)).toFixed(3)),
  },
  readinessAnnounced: {
    runs: announced.length,
    share: Number((announced.length / runs.length).toFixed(3)),
    truthWhenAnnouncedMean: announced.length ? Number(mean(announced.map((r) => r.truthWhenAnnounced)).toFixed(4)) : null,
    worstTruthWhenAnnounced: announced.length ? Number(Math.min(...announced.map((r) => r.truthWhenAnnounced)).toFixed(4)) : null,
  },
  calibrationByCoverage: buckets,
  runs,
};

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = path.join(HERE, "runs", `${stamp}-${persona.id}-learn${persona.cognitive.learn}`);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify(metrics, null, 1));

const f = metrics.final;
const lines = [
  `# Sim run — persona ${persona.id} (${persona.name})`,
  "",
  `cert \`${certCode}\` · learn=${persona.cognitive.learn} · ${seeds} seeds · ${sessions} sessions × ${questionsPerSession} questions · **0 LLM calls**`,
  "",
  "## Calibration (what readiness claims vs what is true)",
  "",
  "| metric | value |",
  "|---|---:|",
  `| coach readiness (mean) | ${f.coachMean} |`,
  `| true expected accuracy (mean) | ${f.truthMean} |`,
  `| bias (coach − truth) | **${f.biasMean}** ± ${f.biasSd} |`,
  `| mean absolute error | ${f.mae} |`,
  `| coverage (mean) | ${f.coverageMean} |`,
  "",
  '## When the coach announced "ready"',
  "",
  announced.length
    ? `- ${announced.length}/${runs.length} runs (${(metrics.readinessAnnounced.share * 100).toFixed(0)}%) reached the gate\n- true expected accuracy at that moment: **${metrics.readinessAnnounced.truthWhenAnnouncedMean}** (worst ${metrics.readinessAnnounced.worstTruthWhenAnnounced})`
    : "- no run reached the gate — the coach never claimed ready, so there is nothing to over-claim",
  "",
  "## Bias by coverage",
  "",
  "| coverage | checkpoints | bias (vs all items) | bias (vs seen items) |",
  "|---|---:|---:|",
  ...buckets.map((b) => `| ${b.coverage} | ${b.n} | ${b.bias} | ${b.biasSeen} |`),
  "",
  `Persona prediction: ${persona.predicts}`,
];
fs.writeFileSync(path.join(outDir, "report.md"), lines.join("\n") + "\n");
console.log(lines.join("\n"));
console.log(`\nartifacts: ${path.relative(ROOT, outDir)}/`);
fs.rmSync(tmpRoot, { recursive: true, force: true });
