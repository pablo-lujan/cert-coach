import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const OPTIONS = [
  { value: "A", text: "Option A" },
  { value: "B", text: "Option B" },
  { value: "C", text: "Option C" },
];

/**
 * Small deterministic workspace for Phase 1 loop/HTTP tests.
 * Six verified gradeable questions across two nodes; q1 has local exhibits.
 */
export function makeWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-loop-"));
  const dir = path.join(root, "DP600");
  fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(
    path.join(dir, "cert_meta.json"),
    JSON.stringify({
      schema: 2,
      code: "DP-600",
      folder: "DP600",
      title: "DP-600 Test",
      study_guide_url: "https://learn.microsoft.com/example",
      verified_at: new Date().toISOString().slice(0, 10),
      exam: { minutes: 100, passing_score: 700, score_scale: 1000 },
      domains: [
        { id: "d1", name: "Domain 1", weight_min: 0.5, weight_max: 0.5, skills: ["Skill one"], source: "https://learn.microsoft.com/example" },
        { id: "d2", name: "Domain 2", weight_min: 0.5, weight_max: 0.5, skills: ["Skill two"], source: "https://learn.microsoft.com/example" },
      ],
    })
  );
  fs.writeFileSync(
    path.join(dir, "dag.json"),
    JSON.stringify({
      nodes: [
        { id: "n1", title: "Node 1", domain: "d1", anchor: "n1", summary: "Node 1 summary", doc_url: "https://learn.microsoft.com/n1", type: "unconditional_truth", deps: [] },
        { id: "n2", title: "Node 2", domain: "d2", anchor: "n2", summary: "Node 2 summary", doc_url: "https://learn.microsoft.com/n2", type: "derived_concept", deps: ["n1"] },
      ],
    })
  );
  fs.writeFileSync(
    path.join(dir, "theory.md"),
    ["# Theory", "", "### n1", "Node 1 body.", "", "### n2", "Node 2 body.", ""].join("\n")
  );

  const bank = [
    makeQ("q1", "d1", "n1", "A", "Question 1: choose the correct option for the smoke test."),
    makeQ("q2", "d1", "n1", "B", "Question 2: choose the correct option for the smoke test."),
    makeQ("q3", "d1", "n1", "C", "Question 3: choose the correct option for the smoke test."),
    makeQ("q4", "d2", "n2", "A", "Question 4: choose the correct option for the smoke test."),
    makeQ("q5", "d2", "n2", "B", "Question 5: choose the correct option for the smoke test."),
    makeQ("q6", "d2", "n2", "C", "Question 6: choose the correct option for the smoke test."),
  ];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  fs.writeFileSync(
    path.join(dir, "progress.json"),
    JSON.stringify({ schema: 1, cert: "DP-600", items: {}, sessions: [], readiness: null })
  );

  const assets = path.join(dir, "vision_assets", "q1");
  fs.mkdirSync(assets, { recursive: true });
  fs.writeFileSync(path.join(assets, "01.png"), "png-bytes");
  fs.writeFileSync(path.join(assets, "sheet.jpg"), "jpg-bytes");

  return { root, dir, bank };
}

function makeQ(id, domain, node, answer, stem) {
  return {
    id,
    domain,
    node,
    gradeable: true,
    type: "mcq",
    stem,
    options: OPTIONS,
    answer: [answer],
    explanation: `Because ${answer}.`,
    verification: { status: "confirmed", source_url: "https://learn.microsoft.com/example" },
  };
}

export function stateDir(root) {
  return path.join(root, ".cert-coach", "state");
}

// ── UI-audit fixtures ─────────────────────────────────────────────────────────
// Both workspaces are tiny and deterministic: they exist so the Playwright specs
// can exercise every question type and every exam section without depending on
// a real question bank (banks are never shipped in the npm package).

function writeBase(dir, { title, exam, nodes, theory }) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "cert_meta.json"),
    JSON.stringify({
      schema: 2,
      code: "DP-600",
      folder: "DP600",
      title,
      verified_at: "2026-01-01",
      exam,
      domains: [{ id: "d1", name: "Domain 1", weight_min: 1, weight_max: 1, skills: [], source: "https://learn.microsoft.com/example" }],
    })
  );
  fs.writeFileSync(path.join(dir, "dag.json"), JSON.stringify({ nodes }));
  fs.writeFileSync(path.join(dir, "theory.md"), theory);
  fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify({ schema: 1, cert: "DP-600", items: {}, sessions: [], readiness: null }));
}

function node(id) {
  return { id, title: id, domain: "d1", anchor: id, summary: `${id} summary`, doc_url: "https://learn.microsoft.com/example", type: "unconditional_truth", deps: [] };
}

function item(id, nodeId, type, extra) {
  return {
    id,
    domain: "d1",
    node: nodeId,
    gradeable: true,
    type,
    explanation: "Because the docs say so.",
    verification: { status: "confirmed", source_url: "https://learn.microsoft.com/example" },
    ...extra,
  };
}

const YES_NO = [
  { value: "A", text: "Yes" },
  { value: "B", text: "No" },
];

/**
 * One gradeable item per question type, each on its own node, so a Playwright
 * spec can seed practice onto the exact type it wants to exercise.
 */
export function makeTypesWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-types-"));
  const dir = path.join(root, "DP600");
  const ids = ["n_mcq", "n_multi", "n_dropdown", "n_build", "n_drag", "n_hot", "n_active"];
  writeBase(dir, {
    title: "Types Test",
    exam: { minutes: 10, passing_score: 700, score_scale: 1000, sim_size: 7 },
    nodes: ids.map(node),
    theory: ["# Theory", ...ids.flatMap((i) => [`### ${i}`, `${i} body.`, ""])].join("\n"),
  });

  // Each region is a <g data-area> wrapping its own label, so clicking the label
  // also hits the region (a sibling label would swallow the click).
  const svgHot = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><g data-area="r1"><rect x="0" y="0" width="90" height="90" fill="#eee" stroke="#999"/><text x="20" y="50">Publish</text></g><g data-area="r2"><rect x="110" y="0" width="90" height="90" fill="#eee" stroke="#999"/><text x="130" y="50">Save</text></g></svg>`;
  const svgActive = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 100"><g data-action="c1" data-label="File menu"><rect x="0" y="0" width="80" height="40" fill="#eee" stroke="#999"/><text x="10" y="25">File</text></g><g data-action="c2" data-label="Publish"><rect x="120" y="0" width="90" height="40" fill="#eee" stroke="#999"/><text x="130" y="25">Publish</text></g></svg>`;

  const bank = [
    item("t_mcq", "n_mcq", "mcq", { stem: "Which option is correct?", options: YES_NO, answer: ["A"] }),
    item("t_multi", "n_multi", "multi", { stem: "Select every correct option.", options: YES_NO, answer: ["A", "B"], multi: true }),
    item("t_dropdown", "n_dropdown", "dropdown", {
      stem: "The report is [1], and the model is [2].",
      options: null,
      blanks: [
        { options: [{ value: "Auto Date/Time", text: "Auto Date/Time" }, { value: "A manual hierarchy", text: "A manual hierarchy" }] },
        { options: [{ value: "The relationship", text: "The relationship" }, { value: "The measures", text: "The measures" }] },
      ],
      answer: ["Auto Date/Time", "The relationship"],
    }),
    item("t_build", "n_build", "build-list", {
      stem: "Put the steps in order.",
      options: [{ value: "A", text: "First step" }, { value: "B", text: "Second step" }, { value: "C", text: "Third step" }],
      answer: ["A", "B", "C"],
    }),
    item("t_drag", "n_drag", "drag-drop", {
      stem: "Match each item to a target.",
      options: [{ value: "A", text: "Import" }, { value: "B", text: "DirectQuery" }],
      targets: [{ value: "t1", text: "Cached" }, { value: "t2", text: "Live" }],
      answer: ["t1", "t2"],
    }),
    item("t_hot", "n_hot", "hot-area", { stem: "Click the control that publishes the report.", svg: svgHot, areas: ["r1", "r2"], answer: ["r1"] }),
    item("t_active", "n_active", "active-screen", { stem: "Click the controls in the order you would use them.", svg: svgActive, actions: ["c1", "c2"], answer: ["c1", "c2"] }),
  ];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  return { root, bank };
}

/**
 * Exam-shaped workspace: two case-study questions (one scenario), two
 * problem-solution series questions, and two standalone questions — the same
 * shape the real exam uses, so section ordering and locking can be asserted.
 */
export function makeExamWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cert-examui-"));
  const dir = path.join(root, "DP600");
  writeBase(dir, {
    title: "Exam UI Test",
    exam: { minutes: 10, passing_score: 700, score_scale: 1000, sim_size: 6 },
    nodes: [node("n1")],
    theory: "# Theory\n### n1\nbody\n",
  });
  const scenario = "Case Study 1 - Contoso, Ltd.\nOverview\nContoso makes widgets.\nExisting Environment\nData lives in Azure SQL.";
  const seriesPreamble = "Note: This question is part of a series of questions that present the same scenario. After you answer a question in this section, you will NOT be able to return to it.";
  const bank = [
    item("e_c1", "n1", "mcq", { stem: `${scenario}\nYou need to configure the connection. What should you use?`, options: YES_NO, answer: ["A"] }),
    item("e_c2", "n1", "mcq", { stem: `${scenario}\nYou need to choose a storage mode. Which should you use?`, options: YES_NO, answer: ["B"] }),
    item("e_s1", "n1", "mcq", { stem: `${seriesPreamble} Problem one?`, options: YES_NO, answer: ["A"] }),
    item("e_s2", "n1", "mcq", { stem: `${seriesPreamble} Problem two?`, options: YES_NO, answer: ["A"] }),
    item("e_p1", "n1", "mcq", { stem: "Plain question one?", options: YES_NO, answer: ["A"] }),
    item("e_p2", "n1", "mcq", { stem: "Plain question two?", options: YES_NO, answer: ["B"] }),
  ];
  fs.writeFileSync(path.join(dir, "bank.json"), JSON.stringify(bank));
  return { root, bank };
}
