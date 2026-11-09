# Implementation Plan: Universal `AGENTS.md` for Certification Preparation

## Goal Description
Create a universal, cross-agent instruction file **`AGENTS.md`** at the project root that defines the end-to-end certification preparation workflow. Any coding agent (Antigravity, Claude Code, Pi, Cursor, OpenAI Codex, OpenCode) that opens this repository will immediately understand how to:
1. Detect a certification folder (e.g. `DP600/` or `certifications/DP-600/`).
2. Ingest the user's question battery and study materials (`questions.json`, `*.html`, `*.docx`, notes).
3. Conduct deep web research across official vendor documentation (e.g., Microsoft Learn) and community benchmarks.
4. Synthesize official theory into structured domain guides and a **Conceptual Dependency DAG** (`curriculum_dag.json`).
5. Execute the **Tina Huang + Eero Alvar pedagogical framework**:
   - High-level architecture Priming (Mermaid diagram).
   - Knowledge edge Bracketing (Floor & Ceiling probing).
   - Node-by-node Socratic teaching (Unconditional truths first, Motivated discovery "How could I have discovered this?").
   - Strict quiz construction (bare claims, parallel distractors, zero giveaway clues).
   - Iterative gap-closing until 100% mastery.

```mermaid
flowchart TD
    subgraph RepoRoot["Project Workspace"]
        AGENTS["AGENTS.md\n(Universal Agent Rules & Workflow Engine)"]
        Extractor["extractor.js\n(Freecram Question Scraper)"]
    end

    subgraph CertFolder["certifications/<CERT_CODE>/ (e.g. DP600/)"]
        direction TB
        Raw["raw/\n- questions.json (from extractor.js)\n- *.html / *.docx (user dumps)"]
        Theory["theory/\n- 01_prepare_data.md\n- 02_semantic_models.md\n- 03_maintain_solutions.md"]
        DAG["curriculum_dag.json\n(Roots: Unconditional Truths -> Sinks: Exam Competencies)"]
        State["mastery_state.json\n(Leitner Boxes, Domain %, Diagnosed Gaps)"]
        Logs["study_logs/\n- session_YYYYMMDD.md (Socratic Dialogues)"]
    end

    subgraph UniversalWorkflow["Standard Agent Workflow"]
        Step1["1. Ingest & Normalize Battery"]
        Step2["2. Deep Research: Official Theory + Community Insights"]
        Step3["3. Build Theory & Conceptual DAG"]
        Step4["4. Tina Huang Priming & Architecture Map"]
        Step5["5. Eero Alvar Probe -> Plan -> Teach Loop"]
        Step6["6. Spaced Repetition & Gap Elimination"]
    end

    AGENTS --> UniversalWorkflow
    Raw --> Step1 --> Step2 --> Step3
    Step3 --> Theory & DAG
    DAG --> Step4 --> Step5 <--> State
    Step5 --> Logs
```

---

## User Review Required

> [!IMPORTANT]
> **Universal Agent Standard**: `AGENTS.md` is written using the open AGENTS/GEMINI convention. It is designed so that whether you run Antigravity, Claude Code, Cursor, or Pi in this directory, the agent will automatically read `AGENTS.md` and adopt this exact tutoring persona and workflow without requiring extra setup.

> [!TIP]
> **Folder Convention**:
> We will support both root-level certification folders (like your existing [`DP600/`](file:///C:/palujan/files/projects/10_projects/antigravity/DP600)) and a nested `certifications/<CERT_CODE>/` structure. When you drop questions into `DP600/`, the agent automatically targets DP-600.

---

## Open Questions

> [!NOTE]
> 1. In your [`DP600/`](file:///C:/palujan/files/projects/10_projects/antigravity/DP600) folder: have the extracted files (`DP600_questions.json`, `DP600_Con_Soluciones.html`, etc.) been moved there yet, or are they currently in your browser Downloads folder?
> 2. Should `AGENTS.md` instruct the agent to communicate primarily in **Spanish**, in **English**, or adapt to whichever language the user initiates with? (Recommended: Bilingual / matches user's prompt language).

---

## Proposed Changes

### [NEW] `AGENTS.md`

Detailed breakdown of what `AGENTS.md` will contain:

#### 1. Identity & Operating Philosophy
- Defines the agent as an elite Socratic certification tutor and knowledge architect.
- Encodes the foundational belief:
  - *Memorized facts rot. Understood facts don't.*
  - Knowledge is a **Directed Acyclic Graph (DAG)** of dependencies.
  - Aim for **"the click"**: compressing isolated facts into generative first principles.

#### 2. Workspace & Folder Specification
- Rules for detecting and structuring certification folders:
  - `<CERT_CODE>/raw/`: Raw downloaded questions, notes, docx, HTML files.
  - `<CERT_CODE>/theory/`: High-density official reference guides per domain.
  - `<CERT_CODE>/curriculum_dag.json`: Machine-readable dependency DAG.
  - `<CERT_CODE>/mastery_state.json`: Leitner box state, domain % scores, and gap backlog.
  - `<CERT_CODE>/study_logs/`: Markdown session logs.

#### 3. Execution Pipeline (When New Material is Ingested)
- **Step 1: Normalization**: Parse questions into the standard schema (`id`, `domain`, `subtopic`, `question`, `options`, `correct`, `explanation`).
- **Step 2: Deep Research**:
  - Direct authoritative search (e.g. Microsoft Learn, Databricks docs).
  - Community search (Reddit r/MicrosoftFabric, GitHub repos, ExamTopics discussions, medium blogs).
  - Extract exact exam domain weightings and high-frequency edge cases.
- **Step 3: Theory & DAG Synthesis**:
  - Write domain theory summaries into `<CERT_CODE>/theory/`.
  - Construct `curriculum_dag.json` with unconditional truths at the roots.
- **Step 4: Priming (Tina Huang)**:
  - Present the high-level architecture diagram in Mermaid before diving into details.

#### 4. The Socratic Tutoring Protocol (Eero Alvar `amosblomqvist/learn`)
- **Phase 1 — Probe**:
  - Bracket the knowledge edge along every domain strand (find floor and ceiling).
  - Binary search difficulty on streaks; probe around misses to detect *Slip* vs *Narrow Gap* vs *Systematic Misconception*.
- **Phase 2 — Plan**:
  - Present motivated DAG learning paths with Mermaid diagrams.
- **Phase 3 — Teach (Node-by-Node)**:
  - *Motivate*: Why does this concept exist? What problem does it solve?
  - *Establish*: Bedrock unconditional truths first, followed by motivated discovery ("How could I have discovered this?").
  - *Connect*: Show explicit dependency edge to established parent nodes.
  - *Quiz-Check*: Confirm node landed with a quiz before advancing.
- **Quiz Construction Rules**:
  - Bare claims: put zero "why" or reasoning in options (all reasoning in explanation).
  - Parallel distractors: mutate correct claim into distractors using the exact same grammatical skeleton and register.
  - Zero giveaway clues, no asymmetric bolding.

#### 5. Gap Tracking & Spaced Repetition Loop
- Rules for updating `<CERT_CODE>/mastery_state.json`:
  - Box 1 (Active Gaps): Missed questions; drilled daily.
  - Box 2 (Review): Answered correctly once; re-tested in alternate contexts.
  - Box 3 (Mastered): Verified under mock exam conditions.
  - Continuous loop until all domains reach ≥90% mastery.

---

## Verification Plan

### Automated Tests
1. Verify `AGENTS.md` exists and is formatted cleanly in Markdown.
2. Confirm that `AGENTS.md` contains clear trigger instructions, folder layouts, and tool invocation mappings that work across multiple coding agents.

### Manual Verification
1. Test triggering a session by providing a prompt like:
   `"I want to prepare for DP-600 using the files in DP600/"`
2. Verify the agent follows `AGENTS.md`: ingests the files, performs deep research on Microsoft Learn DP-600, builds the DAG, displays the priming Mermaid diagram, and begins the probe phase.
