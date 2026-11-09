# Cert Coach — Visual Design and CSS Plan

Status: design plan only. No CSS rewrite applied yet.

## Direction: “Quiet Focus”

A calm study cockpit, not a dashboard toy.

- Dark, low-noise canvas.
- One strong blue action accent.
- Semantic colors only where they mean something: success, error, teach/warning.
- Large question type, generous answer cards, clear active states.
- A right-hand teaching rail that feels like a conversation, not a form.
- Path and Dashboard are detailed but visually quiet; hierarchy comes from spacing and type, not borders everywhere.

The current UI is functional but has accumulated appends, duplicated media blocks, inconsistent uppercase labels, and weak hierarchy between question, chat, and status. This plan consolidates those.

---

## 1. Visual principles

1. **One focus at a time.** The question or feedback is the hero. Navigation and rail are secondary.
2. **Calm surfaces.** Use three surface elevations, not many gradients.
3. **State through color + label + icon**, never color alone.
4. **Generous rhythm.** Consistent 4/8/12/16/24/32 spacing.
5. **Fewer borders, better spacing.** Remove boxes where spacing can separate.
6. **Quiet motion.** 150–220 ms; respect `prefers-reduced-motion`.
7. **Readable first.** Body text at 15–16 px, question at 24–30 px, line height 1.5–1.65.
8. **No external assets.** System fonts, local Mermaid vendor, CSS/SVG only.

---

## 2. Wireframe

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ◈ Cert Coach        DP600 ▾     PROBE     62%     ● live            │
│  Fabric Analytics Engineer                                           │
│                                                                      │
│  Study   Path   Dashboard   Theory   Logs                            │
├───────────────────────────────────────────────┬──────────────────────┤
│  QUESTION 07 / 20                    12:45   │  Teaching chat       │
│  prepare_data · direct_lake                  │  ready               │
│                                               │  ┌────────────────┐  │
│  Which statement describes Direct Lake?      │  │ assistant ...  │  │
│                                               │  └────────────────┘  │
│  ┌─────────────────────────────────────────┐  │  ┌────────────────┐  │
│  │ A   Copies Delta files on a schedule    │  │  │ user ...       │  │
│  ├─────────────────────────────────────────┤  │  └────────────────┘  │
│  │ B   Loads column segments at query time │  │                      │
│  ├─────────────────────────────────────────┤  │  [tool card]         │
│  │ C   Translates DAX to SQL               │  │                      │
│  └─────────────────────────────────────────┘  │  ┌────────────────┐  │
│                                               │  │ Ask...         │  │
│  Confidence   [1 guess] [2 unsure] [3 sure]  │  └────────────────┘  │
│  [ Submit answer ]                            │                      │
│                                               │  Coach log           │
│                                               │  newest first        │
└───────────────────────────────────────────────┴──────────────────────┘
```

Path view:

```text
Probe  →  Plan  →  Progress
0/20       current     target 85% / 80%

Target meters
Readiness 62%   Coverage 48%

Domain: Prepare data (45–50%)
  Skills...
  Node table: status · seen/total · accuracy · box
```

---

## 3. Design tokens

```css
:root {
  /* canvas */
  --bg: #080d17;
  --bg-glow: #10214a;
  --surface-1: #0f1728;
  --surface-2: #141f34;
  --surface-3: #1a2945;

  /* lines */
  --border: #25324e;
  --border-strong: #3a4f78;

  /* text */
  --text: #eef3ff;
  --text-2: #aab7d1;
  --text-3: #72819d;

  /* intent */
  --accent: #6ea8fe;
  --accent-2: #4f7cff;
  --accent-soft: rgba(110,168,254,.13);
  --success: #4ade80;
  --danger: #fb7185;
  --warning: #fbbf24;
  --teach: #fbbf24;
  --info: #67e8f9;

  /* shape */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 18px;
  --radius-pill: 999px;

  /* spacing */
  --s-1: 4px;
  --s-2: 8px;
  --s-3: 12px;
  --s-4: 16px;
  --s-5: 24px;
  --s-6: 32px;
  --s-7: 48px;

  /* type */
  --font-sans: "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  --text-xs: .75rem;
  --text-sm: .875rem;
  --text-md: 1rem;
  --text-lg: 1.125rem;
  --text-xl: clamp(1.35rem, 2.2vw, 2rem);

  /* elevation */
  --shadow-card: 0 18px 50px rgba(0,0,0,.28);
  --shadow-pop: 0 12px 30px rgba(0,0,0,.35);

  --max-width: 1280px;
}
```

No purple gradient soup. Blue is for action and selection; green/red/amber carry meaning.

---

## 4. Typography

- `body`: 15px/1.6, `--text`.
- `.brand`: 18–20px, 700, tight tracking.
- `.stem`: `clamp(1.4rem, 2.4vw, 2rem)`, 700, line-height 1.25, max 68ch.
- Section headings: 16–20px, 700; do not uppercase everything.
- Eyebrows/labels: 11px, 650, uppercase, tracking `.08em`, `--text-3`.
- Meta: 12–13px, `--text-2`, tabular numbers for timers/percentages.
- Chat: 14px/1.55; assistant messages max 92%; code/mono 12px.
- Buttons: 14px, 650.

Use uppercase only for small labels (`PHASE`, `CONFIDENCE`, `COACH LOG`), not for headings or answer text.

---

## 5. Layout

### App shell

- `.app`: `max-width: var(--max-width)`, centered, padding `clamp(12px, 3vw, 28px)`.
- `.topbar`: 64–72px, flex; brand left, controls right.
- `.nav`: underline tabs, not pills. Active tab gets a 2px accent underline and white text.
- `.layout`: `grid-template-columns: minmax(0, 1fr) 360px`, gap `24px`.
- `.rail`: sticky; `display:grid; grid-template-rows:minmax(320px,1fr) auto; gap:16px; max-height:calc(100vh - 48px)`.
- Breakpoints:
  - `1100px`: rail 330px.
  - `900px`: one column; rail after main; no sticky.
  - `640px`: compact padding; nav horizontally scrollable; option padding reduced.

### Card hierarchy

- `.card`: `--surface-1`, border `--border`, radius 18, shadow.
- `question-card`: slightly stronger border and `--surface-2`.
- `feedback-card`: left accent bar 3px green/red.
- `teach-card`: warm amber left bar; not full yellow background.
- `path-view`, `dashboard-view`: quieter, larger whitespace.

---

## 6. Components

### Topbar

- Brand mark: 28px rounded square with “CC” or a CSS chevron; no image asset.
- Cert select: compact, borderless-ish, hover border.
- Status cluster:
  - phase pill (Probe / Plan / Ready / Mock / Teach)
  - readiness as percentage
  - connection dot with label on hover; no giant badge.
- On small screens: brand row and controls row wrap.

### Navigation

- Flat tabs with bottom border indicator.
- Active: text + 2px accent line.
- Hover: text brightens; no pill jumping.

### Question card

- Header: `QUESTION 07 / 20` eyebrow left; timer right.
- Stem: 24–30px, max 65ch, 700.
- Exhibit: framed image with 10px radius, caption; hover shows zoom affordance.
- Progress strip under header for mock/probe: thin 4px bar.
- Options:
  - Full-width card, 52px min height.
  - Left key badge 28px; text.
  - Hover: border brightens, background `--surface-3`.
  - Selected: 1px accent border, soft accent fill, key becomes accent.
  - Focus-visible: 2px ring.
  - Correct/incorrect after feedback only; never before.
- Confidence: segmented control, 40px height; active segment accent-soft.
- Footer: primary submit; hint text.

### Feedback

- Left 3px semantic bar.
- Verdict uppercase 12px with check/cross icon (CSS or text).
- Answer line 18–20px.
- Explanation body 15px; source link small.
- Next primary at footer.

### Teach

- Amber `TEACH` label.
- Title, summary, pre-wrap section.
- CTA "Drill this node".

### Chat rail

- Header: "Teaching chat" and status dot/text.
- Log: flex column; assistant bubbles on `--surface-2`, user accent-soft right-aligned.
- Tool card: smaller, muted border, mono body, collapsed height.
- Streaming: subtle blinking caret; no layout shift.
- Composer: sticky bottom; textarea 2 rows; send/stop.
- Max height: 56vh; on mobile 50vh.
- Empty state one sentence.

### Coach log

- Newest first under the title.
- Each row: tiny timestamp, line; no card boxes.
- Max height; scroll position top.
- Event colors: asked (neutral), graded correct (green), miss (red), teach (amber), probe/mock (blue).
- Do not auto-scroll to bottom; new rows sit at top.

### Path

- Route timeline: three horizontal steps with connector.
  - Done: green check.
  - Current: accent border + soft fill.
  - Todo: muted.
- Phase callout: `PROBE` / `PLAN` / `READY`, why, next action, criteria.
- Target meters: readiness/coverage side by side with 85/80 markers.
- Domain section:
  - header with weight, seen/total, accuracy, coverage.
  - skills in a compact bullet list.
  - node table; status tag (unseen/gap/review/mastered/no_bank_items).
  - mobile: cards instead of table.

### Dashboard

- 6 stat tiles, 3 columns desktop, 2 tablet, 1 mobile.
- Domain bars with labels.
- Weak domains callout.
- No node table here; Path owns detail.

### Theory

- Sidebar list with active node; content 65ch; Markdown styles.
- Mermaid block full width, centered, no raw code border when rendered.

### Logs

- Mono pre, 12px, max height, line numbers optional.

### Mock

- Controls as compact selects in idle card.
- Summary: large score, requested/completed, correct, time, per-question rows.
- Timeout state amber, not red.

---

## 7. CSS architecture

Keep one stylesheet for now, but rewrite it into sections. Split only if it exceeds ~900 lines.

```css
/* 01 tokens */
/* 02 reset + base */
/* 03 layout shell */
/* 04 typography */
/* 05 buttons + chips */
/* 06 study card */
/* 07 feedback + teach */
/* 08 chat */
/* 09 coach log */
/* 10 path */
/* 11 dashboard */
/* 12 theory + logs */
/* 13 mock */
/* 14 utilities */
/* 15 responsive */
/* 16 reduced motion / print */
```

Rules:

- No new `!important`.
- No styling by `#id`; use classes.
- State classes: `is-active`, `is-selected`, `is-correct`, `is-wrong`, `is-busy`, `is-hidden`.
- Keep `[hidden]` behavior.
- CSS custom properties for all color/spacing/radius.
- Use `.button` base + `.button--primary`, `.button--ghost`, `.button--danger`.
- Use `.pill`, `.status-tag`, `.eyebrow`, `.meter`.
- Progress values via `style="--value:62%"` and `width: var(--value)`.
- Add `:focus-visible` globally.
- `@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation-duration:.01ms !important; transition-duration:.01ms !important; } }`
- Use `clamp()` for page padding and stem size.
- Use `font-variant-numeric: tabular-nums` for timer/percentages.

Current CSS issues to remove during rewrite:

- duplicated `@media` blocks
- appended component sections with conflicting `.rail`, `.status-panel`
- sticky `.status-panel` inside sticky `.rail`
- global `h2 { text-transform: uppercase }` making chat headings shout
- inconsistent `.card` and `.chat-panel` surfaces
- missing button hover/focus variants
- mobile Path table only hides one column
- inline width style for meters (keep, but via custom property)

---

## 8. Accessibility

- Contrast: text ≥ 4.5:1, large text ≥ 3:1.
- Focus-visible ring on every interactive element.
- Option buttons: `aria-pressed`; selected state not color-only.
- Feedback: `role=status` or `aria-live=polite`; don't interrupt.
- Chat: `aria-live=polite`; streaming handled carefully.
- Coach log newest-first; timestamp readable.
- Touch targets ≥ 44px.
- Reduced motion.
- Keyboard: A–H/1–8, Enter, Esc, Tab order; chat Enter/Shift+Enter.
- No horizontal scroll at 320px.
- Tables become stacked cards below 700px.

---

## 9. Motion

- Card entrance: 180ms fade + 4px translate.
- Option select: 120ms border/background.
- Chat delta: caret blink 1s.
- Mermaid: fade in after SVG render.
- No bounce, no large parallax.
- Respect reduced motion.

---

## 10. Implementation phases

### Phase A — Foundation
- Tokens, reset, body, app shell, topbar, nav, buttons, chips.
- Visual QA at 1280/900/640.

### Phase B — Study
- Question card, metadata, timer, progress strip.
- Options, confidence, submit.
- Feedback and teach cards.
- Empty/loading states.

### Phase C — Rail
- Chat panel, message bubbles, tool cards, composer.
- Coach log newest-first with event colors.
- Sticky behavior and mobile order.

### Phase D — Path / Dashboard
- Route timeline, phase callout, target meters.
- Domain cards, skills, node table/cards.
- Dashboard stat tiles and bars.

### Phase E — Theory / Logs / Mock
- Theory sidebar/content/Markdown/Mermaid.
- Logs.
- Mock controls and summary.

### Phase F — Polish
- Responsive pass.
- Focus/aria pass.
- Reduced motion.
- Playwright screenshot check at desktop/mobile.

---

## 11. Visual QA checklist

- Question is the dominant element.
- Only one primary button visible in the study card.
- Selected option is obvious without relying on color alone.
- Feedback verdict is readable in 1 second.
- Coach log newest line is directly under the title.
- Chat feels like a conversation; tool cards do not dominate.
- Path shows the next action and exact target.
- Dashboard is aggregate; Path is detail.
- No horizontal scroll at 320px.
- Mermaid never shows a giant raw code block after load.
- Initial page load does not fetch the 5.3 MB Mermaid vendor.

---

## Recommendation

Implement **Phase A + B first** and review screenshots before touching Path/Dashboard. The current functionality is stable; the visual rewrite should be incremental, not a big-bang replacement.
