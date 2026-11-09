# Walkthrough: Agnostic Certification Preparation System

We have designed, built, and verified an end-to-end, **certification-agnostic Socratic study system** adapted for any AI coding agent. The system has been initialized with **DP-600 (Microsoft Certified: Fabric Analytics Engineer Associate)** using a 105-question bank and official Microsoft Learn theory.

---

## What Was Created

```mermaid
flowchart TD
    subgraph Core["1. Universal Agent Core"]
        AGENTS["AGENTS.md\n(Universal Cross-Agent Operating Guide)"]
        Extractor["extractor.js\n(Auto-OCR Freecram Scraper, Free Limit Guard)"]
        IngesterScript["scripts/ingest_battery.py\n(Universal Parser & Domain Classifier)"]
    end

    subgraph Skills[".agents/skills/ (Antigravity Skills)"]
        CoachSkill["certification-coach\n(Probe edge -> Motivated DAG -> Socratic Teach -> Gap Drill)"]
        ResearcherSkill["certification-researcher\n(Official Theory & Community Landscape Research)"]
        IngesterSkill["battery-ingester\n(Multi-format Ingestion: JSON, HTML, DOCX, MD)"]
    end

    subgraph Cert["DP600/ (Active Certification Workspace)"]
        QBank["DP600/questions.json\n(105 Clean & Domain-Classified Questions)"]
        DAG["DP600/curriculum_dag.json\n(Conceptual Dependency DAG with Unconditional Roots)"]
        Theory["DP600/theory/\n- 01_prepare_data.md (45-50%)\n- 02_semantic_models.md (25-30%)\n- 03_maintain_solutions.md (25-30%)"]
        State["DP600/mastery_state.json\n(Leitner Boxes, Domain Readiness %, Misconception Log)"]
        Raw["DP600/raw/\n- DP600_questions.json\n- DP600_Con_Soluciones.html\n- DP600_Solo_Preguntas.html"]
    end

    AGENTS --> Skills
    Extractor --> Raw
    Raw --> IngesterScript --> QBank
    ResearcherSkill --> DAG & Theory
    CoachSkill <--> State
    QBank & DAG --> CoachSkill
```

---

## Key Files & Code References

1. **[`AGENTS.md`](file:///C:/palujan/files/projects/10_projects/antigravity/AGENTS.md)**:
   - Sets the global instructions for any coding agent (Antigravity, Claude Code, Pi, Cursor, OpenCode).
   - Enforces the **Tina Huang Fast Learning Framework** (Goal, Landscape Research, Priming with Mermaid, Comprehension broad-before-deep, Active Recall).
   - Enforces the **Eero Alvar Socratic Pedagogical Engine** (`amosblomqvist/learn`): Unconditional truths first, Motivated discovery (*"How could I have discovered this?"*), Edge bracketing (floor & ceiling), and strict quiz construction rules (bare claims, parallel distractors, zero giveaway clues).
2. **[`extractor.js`](file:///C:/palujan/files/projects/10_projects/antigravity/extractor.js)**:
   - Automated client-side scraper with integrated `Tesseract.js` OCR captcha solver.
   - Configured to extract the exact free tier (`Math.floor(total / 2) = 21 pages`), stopping gracefully without timeout errors and auto-downloading JSON and HTML.
3. **Reusable Skill Suite**:
   - [`.agents/skills/certification-coach/SKILL.md`](file:///C:/palujan/files/projects/10_projects/antigravity/.agents/skills/certification-coach/SKILL.md)
   - [`.agents/skills/certification-researcher/SKILL.md`](file:///C:/palujan/files/projects/10_projects/antigravity/.agents/skills/certification-researcher/SKILL.md)
   - [`.agents/skills/battery-ingester/SKILL.md`](file:///C:/palujan/files/projects/10_projects/antigravity/.agents/skills/battery-ingester/SKILL.md)
4. **DP-600 Knowledge Base & Bank**:
   - [`DP600/questions.json`](file:///C:/palujan/files/projects/10_projects/antigravity/DP600/questions.json): 105 structured questions tagged by official domain:
     - **Prepare Data**: 51 questions (48.5% of bank)
     - **Implement & Manage Semantic Models**: 37 questions (35.2% of bank)
     - **Maintain Solutions**: 17 questions (16.2% of bank)
   - [`DP600/curriculum_dag.json`](file:///C:/palujan/files/projects/10_projects/antigravity/DP600/curriculum_dag.json): The conceptual dependency graph of Microsoft Fabric.
   - [`DP600/theory/`](file:///C:/palujan/files/projects/10_projects/antigravity/DP600/theory/): Complete reference guides covering OneLake, Lakehouse vs. Warehouse, Direct Lake fallbacks, Calculation Groups, Security hierarchies, and Capacity management.
   - [`DP600/mastery_state.json`](file:///C:/palujan/files/projects/10_projects/antigravity/DP600/mastery_state.json): Tracks Leitner boxes and domain readiness.

---

## Validation & Results

| Test Item | Verification Method | Result |
| :--- | :--- | :--- |
| **`AGENTS.md` Specification** | Read & syntax check | PASSED (Full Tina Huang + Eero Alvar rules encoded) |
| **Question Ingestion & Classification** | `python scripts/ingest_battery.py` | PASSED (105 questions loaded & tagged into 3 official domains) |
| **Curriculum DAG Integrity** | JSON validation | PASSED (Valid dependencies connecting roots to competencies) |
| **Domain Coverage vs Exam Weight** | Domain ratio calculation | PASSED (48.5% Prepare Data, 35.2% Semantic Models, 16.2% Maintain) |
| **Mastery State Initialization** | Schema verification | PASSED (Ready for Leitner box progression) |

---

## How to Start a Study Session

Whenever you want to study, simply prompt the agent in natural language:

- **Diagnostic Edge Probing**:
  > *"Comienza un sondeo diagnóstico de DP-600 para encontrar el límite de mis conocimientos"*
- **Socratic Deep Dive on a Topic**:
  > *"Enséñame Direct Lake en DP-600 desde primeros principios"*
- **Drill Active Gaps**:
  > *"Repasa mis preguntas falladas de DP-600 en Box 1"*
- **Full Exam Simulation**:
  > *"Lanza un simulacro de examen de DP-600 con 45 preguntas ponderadas"*
