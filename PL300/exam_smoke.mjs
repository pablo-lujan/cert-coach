// Full PL-300 exam smoke against the real bank: begin a 50-question exam, walk
// every question answering correctly, and finish. Verifies the exam draws all
// sections and interactive types, grades 50/50, and never mutates progress.
import fs from "node:fs";
import path from "node:path";
import { StudyLoop } from "../web/server/loop.mjs";

const root = process.cwd();
const cert = "PL300";
const bank = JSON.parse(fs.readFileSync(path.join(root, "PL300", "bank.json"), "utf8").replace(/^\uFEFF/, ""));
const byId = new Map(bank.map((q) => [q.id, q]));
const progressBefore = fs.readFileSync(path.join(root, "PL300", "progress.json"), "utf8");

const loop = new StudyLoop({ root, cert, mode: "practice", answerTimeoutMs: 120_000, nextTimeoutMs: 120_000, teachGate: false });

const intro = await loop.examBegin();
console.log("intro:", intro.exam.size, "questions,", intro.exam.minutes, "min, pass", intro.exam.passing + "/" + intro.exam.scale);
console.log("sections: case", intro.exam.caseCount, "series", intro.exam.seriesCount, "standalone", intro.exam.standaloneCount);

let state = loop.examStart();
const types = {};
let answered = 0;
for (let i = 0; i < intro.exam.size; i++) {
  const q = byId.get(state.q.id);
  if (!q) throw new Error("missing question " + state.q.id);
  types[q.type] = (types[q.type] || 0) + 1;
  const selected = q.answer || [];
  if (i < intro.exam.size - 1) {
    state = loop.examNav({ index: i + 1, selected });
  } else {
    state = loop.examNav({ index: i, selected });
  }
  answered++;
}

const done = loop.examFinish();
console.log("answered:", answered, "| correct:", done.mock.correct, "/", done.mock.completed);
console.log("types drawn:", JSON.stringify(types));
console.log("pass:", done.mock.pass?.score, "of", done.mock.pass?.scale, "->", done.mock.pass?.passed ? "PASS" : "FAIL");

const progressAfter = fs.readFileSync(path.join(root, "PL300", "progress.json"), "utf8");
console.log("progress mutated:", progressBefore !== progressAfter);
loop.stop();

if (done.mock.correct !== done.mock.completed) { console.error("FAIL: not all correct"); process.exit(1); }
if (progressBefore !== progressAfter) { console.error("FAIL: progress mutated"); process.exit(1); }
if (!intro.exam.caseCount || !intro.exam.seriesCount) { console.error("FAIL: missing a section"); process.exit(1); }
console.log("PL-300 exam smoke OK");
