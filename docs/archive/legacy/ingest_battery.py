import os
import re
import json
import argparse

# ──────────────────────────────────────────────────────────────────────────────
# Per-certification domain keyword registry
# Add a new entry here when adding a new certification.
# ──────────────────────────────────────────────────────────────────────────────
CERT_DOMAINS = {
    "DP600": {
        "prepare_data": [
            "lakehouse", "warehouse", "shortcut", "delta", "spark", "pipeline",
            "dataflow", "t-sql", "parquet", "ingest", "v-order", "vacuum",
            "optimize", "pyspark", "copy activity", "notebook", "medallion",
            "bronze", "silver", "gold"
        ],
        "semantic_models": [
            "semantic model", "direct lake", "directquery", "import mode", "dax",
            "measure", "calculation group", "star schema", "relationship",
            "cardinality", "vertipaq", "power bi", "visual", "report",
            "dimension", "fact", "time intelligence"
        ],
        "maintain_solutions": [
            "workspace", "role", "admin", "contributor", "viewer", "rls", "cls",
            "ols", "security", "git", "deployment pipeline", "devops", "capacity",
            "cu", "throttling", "smoothing", "sensitivity", "purview", "monitoring"
        ]
    },
    "PL300": {
        "prepare_data": [
            "power query", "m language", "m code", "transform", "clean", "merge",
            "append", "data source", "import", "connector", "refresh", "get data",
            "query editor", "applied steps", "query folding", "gateway",
            "incremental refresh", "parameters", "data type", "replace values",
            "unpivot", "pivot", "split column"
        ],
        "model_data": [
            "dax", "measure", "calculated column", "relationship", "cardinality",
            "star schema", "role-playing", "time intelligence", "aggregation",
            "many-to-many", "bidirectional", "inactive relationship", "userelationship",
            "calculate", "filter context", "row context", "all(", "related(",
            "dateadd", "totalytd", "summarize", "rankx", "storage mode",
            "composite model", "dimension", "fact table", "surrogate key"
        ],
        "visualize_analyze": [
            "visual", "report", "dashboard", "slicer", "filter", "drill",
            "bookmark", "tooltip", "decomposition tree", "key influencers",
            "q&a", "paginated", "cross-filter", "row-level security", "rls",
            "publish", "app", "tile", "pin", "subscription", "export",
            "mobile layout", "accessibility", "theme", "conditional formatting",
            "smart narrative", "anomaly detection", "forecasting", "performance analyzer"
        ]
    }
}


def get_domain_keywords(cert_code: str) -> dict:
    """Return the domain keyword map for the given cert, falling back to DP600."""
    return CERT_DOMAINS.get(cert_code.upper(), CERT_DOMAINS["DP600"])


def classify_question(q: dict, domain_keywords: dict) -> str:
    """Classify a question into its most likely exam domain via keyword scoring."""
    full_text = (q.get("question", "") + " " + q.get("explanation", "")).lower()
    best_domain = list(domain_keywords.keys())[0]
    max_score = 0
    for dom, kws in domain_keywords.items():
        score = sum(1 for kw in kws if kw in full_text)
        if score > max_score:
            max_score = score
            best_domain = dom
    return best_domain


def parse_freecram_html(html_path: str, domain_keywords: dict) -> list:
    """Parse a Freecram *_Con_Soluciones.html file into normalized question dicts."""
    with open(html_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()

    sections = re.findall(
        r'<section[^>]*class="[^"]*toggle[^"]*"[^>]*>([\s\S]*?)</section>', content
    )
    questions = []

    for i, sec in enumerate(sections):
        # Question text
        q_match = re.search(r'<div class="qa-question">([\s\S]*?)</div>', sec)
        q_text = ""
        if q_match:
            q_text = re.sub(r"<[^>]+>", " ", q_match.group(1)).strip()
            q_text = re.sub(r"\s+", " ", q_text)

        # Answer options
        opts = []
        opt_matches = re.findall(r"<label[^>]*>([\s\S]*?)</label>", sec)
        for opt in opt_matches:
            val_m = re.search(r'value="([^"]+)"', opt)
            val = val_m.group(1) if val_m else ""
            clean_opt = re.sub(r"<[^>]+>", " ", opt).strip()
            clean_opt = re.sub(r"\s+", " ", clean_opt)
            if clean_opt.lower().startswith("question "):
                continue
            if val or clean_opt:
                opts.append({"value": val, "text": clean_opt})

        # Correct answer(s)
        cor_match = re.search(r'<span class="correct-answer">([\s\S]*?)</span>', sec)
        correct_letters = []
        if cor_match:
            raw_c = re.sub(r"<[^>]+>", "", cor_match.group(1)).strip()
            correct_letters = [c for c in raw_c if c in "ABCDEFGH"]

        # Explanation
        exp_match = re.search(r'<div class="qa-answerexp"[^>]*>([\s\S]*?)</div>', sec)
        exp_text = ""
        if exp_match:
            exp_text = re.sub(r"<[^>]+>", " ", exp_match.group(1)).strip()
            exp_text = re.sub(r"\s+", " ", exp_text)

        # Fallback answer detection
        if not correct_letters:
            ans_m = re.search(r"Correct Answer:\s*([A-H,\s]+)", sec, re.IGNORECASE)
            if ans_m:
                correct_letters = [c for c in ans_m.group(1) if c in "ABCDEFGH"]

        item = {
            "id": i + 1,
            "question": q_text,
            "options": opts,
            "correct": correct_letters,
            "explanation": exp_text,
        }
        item["domain"] = classify_question(item, domain_keywords)
        questions.append(item)

    return questions


def update_mastery_state(questions: list, mastery_path: str) -> None:
    """Update domain question counts in mastery_state.json."""
    if not os.path.exists(mastery_path):
        print(f"  ⚠️  mastery_state.json not found at {mastery_path}, skipping update.")
        return
    with open(mastery_path, "r", encoding="utf-8") as f:
        state = json.load(f)

    for dom in state.get("domains", {}):
        dom_qs = [q for q in questions if q.get("domain") == dom]
        state["domains"][dom]["total_questions"] = len(dom_qs)

    with open(mastery_path, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
    print(f"  [+] Updated {mastery_path} with domain question counts.")


def main():
    parser = argparse.ArgumentParser(
        description="Universal certification question battery ingester."
    )
    parser.add_argument(
        "--cert",
        default="DP600",
        help="Certification folder code (e.g. DP600, PL300). Default: DP600",
    )
    args = parser.parse_args()
    cert = args.cert.upper()

    # Resolve paths from cert code
    html_file    = os.path.join(cert, "raw", f"{cert}_Con_Soluciones.html")
    json_dump    = os.path.join(cert, "raw", f"{cert}_questions.json")
    out_path     = os.path.join(cert, "questions.json")
    mastery_path = os.path.join(cert, "mastery_state.json")

    domain_keywords = get_domain_keywords(cert)
    print(f"\n[*] Ingesting battery for: {cert}")
    print(f"    Domains: {list(domain_keywords.keys())}")

    qs = []

    if os.path.exists(json_dump):
        with open(json_dump, "r", encoding="utf-8") as f:
            qs = json.load(f)
        for q in qs:
            if not q.get("domain"):
                q["domain"] = classify_question(q, domain_keywords)
        print(f"  [+] Loaded {len(qs)} questions from {json_dump}")
    elif os.path.exists(html_file):
        qs = parse_freecram_html(html_file, domain_keywords)
        print(f"  [+] Parsed {len(qs)} questions from {html_file}")
    else:
        print(f"  [!] No source file found for {cert}.")
        print(f"       Looked for:\n    - {json_dump}\n    - {html_file}")
        return

    if qs:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(qs, f, indent=2, ensure_ascii=False)
        print(f"  [+] Saved {len(qs)} questions to {out_path}")

        # Domain breakdown summary
        domain_counts = {}
        for q in qs:
            d = q.get("domain", "unknown")
            domain_counts[d] = domain_counts.get(d, 0) + 1
        print("  [*] Domain breakdown:")
        for d, count in sorted(domain_counts.items()):
            print(f"       {d}: {count}")

        update_mastery_state(qs, mastery_path)
    else:
        print("  [!] No questions parsed. Check source files.")


if __name__ == "__main__":
    main()
