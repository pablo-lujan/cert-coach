#!/usr/bin/env node
/**
 * build_bundle.mjs — build the single-file distribution.
 *
 * One markdown file containing the protocol, the pi extension, the shared
 * dump extractors, and the scripts. The recipient drops it in a project and tells the
 * agent to unpack it. No folder tree to copy by hand.
 *
 * Usage: node engine/scripts/build_bundle.mjs [output]
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outPath = process.argv[2] || path.join(root, "cert-coach-bundle.md");

const files = [
  "AGENTS.md",
  "README.md",
  ".pi/skills/certification-coach/SKILL.md",
  "BROWSER_CERT_CREATION.md",
  "EERO_PORT.md",
  ".pi/extensions/cert-coach.ts",
  "engine/core/cert-core.mjs",
  "engine/core/cert-core.d.ts",
  "web/server/page-state.mjs",
  "web/server/loop.mjs",
  "web/server/lock.mjs",
  "web/server/auth.mjs",
  "web/server/assets.mjs",
  "web/server/pi.mjs",
  "web/server/rpc.mjs",
  "web/server/chat.mjs",
  "engine/run-script.mjs",
  "engine/run-script.d.ts",
  "web/server/http.mjs",
  "web/server/main.mjs",
  "web/public/index.html",
  "web/public/app.js",
  "web/public/styles.css",
  "web/public/preview.html",
  "web/public/preview.css",
  "web/public/preview.js",
  "web/public/vendor/mermaid.min.js",
  "web/public/vendor/MERMAID_LICENSE",
  "engine/freecram-extractor.js",
  "engine/scripts/ingest.mjs",
  "engine/scripts/validate.mjs",
  "engine/scripts/build_theory.mjs",
  "engine/scripts/verify_queue.mjs",
  "engine/scripts/build_gap_queue.mjs",
  "engine/scripts/export_private.ps1",
  "engine/scripts/apply_verification.mjs",
  ".pi/extensions/quiz.ts",
  ".pi/extensions/ask-user-question.ts",
  ".pi/extensions/md-log.ts",
  ".pi/extensions/visual-tools/package.json",
  ".pi/extensions/visual-tools/index.ts",
  ".pi/extensions/visual-tools/tools/_common.ts",
  ".pi/extensions/visual-tools/tools/mermaid_tools.ts",
  ".pi/extensions/visual-tools/tools/svg_tools.ts",
  ".pi/skills/teach/SKILL.md",
  ".pi/skills/visualize/SKILL.md",
  ".pi/prompts/researcher.md",
  ".pi/prompts/mermaid-maker.md",
  ".pi/prompts/svg-maker.md",
];

const missing = files.filter((f) => !fs.existsSync(path.join(root, f)));
if (missing.length) {
  console.error(`missing: ${missing.join(", ")}`);
  process.exit(1);
}

const out = [];
out.push("# Certification Coach — single-file bundle");
out.push("");
out.push(`Generated ${new Date().toISOString()} from the repo sources. Do not edit this bundle; edit the sources and rebuild.`);
out.push("");
out.push("## 0. Unpack (agent instructions)");
out.push("");
out.push("You are an agent receiving one file instead of a folder tree. Do this before anything else:");
out.push("");
out.push("1. Create each file in the `<<<CERT_COACH_FILE: ...>>>` section below, byte-for-byte, including its parent directory. The path is relative to the project root.");
out.push("2. Do not summarize, reformat, or \"improve\" the code while writing it.");
out.push("3. Run `node engine/scripts/validate.mjs <CERT>` if a workspace already exists. If not, read the certification-coach skill and execute §1 (Bootstrap).");
out.push("4. Load the extension with `pi --extension ./.pi/extensions/cert-coach.ts` (or ask the user to).");
out.push("5. There is no per-cert `extractor.js` any more — the shared `engine/freecram-extractor.js` and `engine/examprepper-extractor.js` are pasted into a browser DevTools console, not imported. `cert_setup` writes no copy.");
out.push("6. Install the Eero stack after unpacking:");
out.push("");
out.push("```bash");
out.push("# external packages");
out.push("pi install npm:pi-web-search-lite");
out.push("pi install npm:@eggmasonvalue/pi-subagent");
out.push("# local packages");
out.push("cd .pi/extensions/visual-tools && npm install --omit=dev && cd ../..");
out.push("pi install ./.pi/extensions/visual-tools");
out.push("```");
out.push("");
out.push("7. Configure a search key for `pi-web-search-lite` at `~/.pi/agent/pi-web-search-lite/config.json`. The `node_modules` tree for the visual tools is not in this bundle; the npm install step creates it.");
out.push("");
out.push("Extraction rule: content starts immediately after the `<<<CERT_COACH_FILE: path>>>` line and ends immediately before the matching `<<<CERT_COACH_END>>>` line. Preserve trailing newlines.");
out.push("");
out.push("## 1. Files");
out.push("");

for (const f of files) {
  const content = fs.readFileSync(path.join(root, f), "utf8");
  if (content.includes("<<<CERT_COACH_END>>>")) {
    console.error(`refusing to bundle ${f}: contains the end marker`);
    process.exit(1);
  }
  out.push(`### ${f}`);
  out.push("");
  out.push(`<<<CERT_COACH_FILE: ${f}>>>`);
  out.push(content.replace(/\n$/, ""));
  out.push("<<<CERT_COACH_END>>>");
  out.push("");
}

fs.writeFileSync(outPath, out.join("\n"), "utf8");
const bytes = fs.statSync(outPath).size;
console.log(`wrote ${path.relative(root, outPath)} (${(bytes / 1024).toFixed(1)} KiB, ${files.length} files)`);
