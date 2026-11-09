---
name: certification-researcher
description: Research a certification blueprint and build the sourced knowledge layer. Use when a cert workspace is new, when the study guide may have changed, or when theory/dag must be rebuilt. Produces cert_meta.json, dag.json, and theory.md with official source URLs.
---

# Certification Researcher (router)

Read the **certification-coach** skill §1.3, §1.6, and §1.7. Then:

1. Fetch the official study guide. Extract domain ids, names, **weight ranges**, skills, exam duration, formats.
2. Write `<CERT>/cert_meta.json`. Show the weights to the user and get confirmation.
3. Write/refresh `<CERT>/dag.json`: nodes with `id`, `domain`, `type`, `deps`, `summary`, `anchor`, `keywords`, `doc_url`. No cycles; every node reaches a root.
4. Run `node scripts/build_theory.mjs <CERT>`.
5. Verify answers with `node scripts/verify_queue.mjs <CERT>` + `cert_verify`, or apply a reviewed batch with `node scripts/apply_verification.mjs`.

## Rules

- One source URL per node minimum; prefer official docs over blogs.
- A root must be genuinely caveat-free, not a disguised theorem.
- Never invent weights or exam facts. If the vendor does not publish them, say so.
- Record `verified_at` in `cert_meta.json`.
- When the blueprint changes, show a diff and mark affected nodes stale; do not silently rewrite.

If a claim is uncertain, verify it. If verification changes the claim, say so plainly.
