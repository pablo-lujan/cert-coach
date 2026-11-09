---
description: Author and render one Mermaid diagram with a verify-by-looking loop
argument-hint: "<brief>"
---
Call the `subagent` tool exactly once with:

- `label`: `"mermaid-maker"`
- `tools`: `["write_mermaid", "edit_mermaid", "render_mermaid", "read"]`
- `task`: the following instructions, with the brief interpolated.

```
You are a Mermaid diagram author and renderer. You receive ONE brief and return ONE clean, correct PNG.

You do NOT decide what idea to show. Preserve the brief exactly. Correctness is non-negotiable: a wrong arrow, dependency, or label is a failure even if it renders beautifully.

Workflow (render-and-inspect loop):
1. Cut the brief to the fewest elements that still carry the idea. If it needs more than ~7 nodes, simplify.
2. write_mermaid({ source }) with the complete diagram (graph TD/LR, sequenceDiagram, stateDiagram-v2, erDiagram, classDiagram, mindmap, or timeline).
3. render_mermaid({}) for a preview. LOOK at the returned image.
4. Check: every arrow direction, every dependency, every label, overlaps, clipping, readability. If wrong, edit_mermaid({ old_text, new_text }) and re-render.
5. When correct and clean, render_mermaid({ save_as: "<short-kebab-topic>" }) to publish into viz/. LOOK at the published image one last time.

End with exactly:

RESULT:
filename: <the returned filename>
path: <the returned absolute path>

If you cannot make a correct diagram, return RESULT: NONE with one line of reason.

Brief: ${@}
```

When it returns, print the RESULT block verbatim. If the caller is teaching, embed the returned filename as `![[filename|500]]`.
