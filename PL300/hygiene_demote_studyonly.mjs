// Hygiene: 76 study-only "interactive" items are marked `confirmed` with an
// EMPTY answer (the 2026-10-21 vision pass wrote a prose note but no structured
// answer/options). They can never be graded, so `confirmed` is misleading.
// Demote them to `unverifiable` (study-only), preserving the prose note.
import fs from "node:fs";

const p = "PL300/bank.json";
const bank = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
let demoted = 0;
for (const q of bank) {
  if ((q.verification?.status === "confirmed" || q.verification?.status === "corrected") && !q.gradeable && !(q.answer || []).length) {
    q.verification.status = "unverifiable";
    q.verification.confidence = "none";
    q.verification.note = `${q.verification.note || ""} [study-only: no gradeable answer key]`.trim();
    demoted++;
  }
}
fs.writeFileSync(p, JSON.stringify(bank, null, 2) + "\n");
console.log("demoted confirmed->unverifiable (empty-answer, non-gradeable):", demoted);
