# Cert Coach — Visual Directions and Layout Options

Goal: **more colorful, still professional**, with real layout choices rather than one fixed shell.

The current UI is a dark split-pane. These options keep the learning flow intact but change the visual language and information architecture.

---

# A. Visual themes

## A1. Aurora Professional — recommended

A deep, modern study workspace with controlled color.

- Base: deep indigo / blue-black
- Surfaces: blue-slate, not flat black
- Accents: cyan → blue → violet gradient for primary actions
- Semantic colors:
  - success: mint/lime
  - error: coral
  - teach: amber
  - probe/mock: cyan
- Gradient used only for:
  - brand mark
  - primary buttons
  - active progress bars
  - Path timeline
- Cards remain mostly neutral so color means something.

Palette:

```css
--bg: #070b16;
--surface-1: #0d1527;
--surface-2: #121e36;
--surface-3: #1a2b4a;
--border: #26385a;
--text: #f0f5ff;
--text-2: #aab9d6;
--cyan: #58d6e8;
--blue: #6f9dff;
--violet: #a78bfa;
--mint: #5ee6a8;
--coral: #ff7a90;
--amber: #ffc857;
--primary-gradient: linear-gradient(135deg, #58d6e8 0%, #6f9dff 52%, #a78bfa 100%);
```

Best for:
- long study sessions
- image-heavy questions
- chat + quiz side by side
- a “premium tool” feel

Risk:
- easy to overdo gradients; must keep surfaces quiet

---

## A2. Editorial Light — professional, friendly, less “gamer”

A warm paper-like canvas with saturated ink colors.

- Background: warm off-white / pale sand
- Cards: white
- Text: near-black ink
- Accents: cobalt, teal, coral, amber
- Headings: stronger serif or semibold system font
- Charts: colored bars on light tracks
- Chat: white assistant bubbles, pale blue user bubbles

Palette:

```css
--bg: #f6f3ed;
--surface: #ffffff;
--surface-2: #fbf8f2;
--border: #ded7ca;
--text: #1d2430;
--text-2: #687385;
--cobalt: #2457d6;
--teal: #0f9d8a;
--coral: #e85d75;
--amber: #d88a16;
--success: #168a5b;
```

Best for:
- daylight study
- a more “textbook / studio” identity
- users who find dark UIs fatiguing

Risk:
- needs excellent contrast and less glow effects
- image exhibits may need a darker frame

---

## A3. Spectrum Studio — bold, colorful, higher energy

A graphite canvas with electric accents.

- Base: charcoal
- Accents: cyan, lime, magenta, orange
- Selected options use a colored key tag
- Domain colors:
  - prepare_data: cyan
  - semantic_models: violet
  - maintain_solutions: lime
  - model_data: orange
- Path nodes use domain color chips.

Palette:

```css
--bg: #0b0d10;
--surface: #15191f;
--border: #2a3039;
--text: #f5f7fa;
--cyan: #35e6ff;
--lime: #b8f34a;
--magenta: #ff5ccf;
--orange: #ff9d4d;
```

Best for:
- a more energetic product
- dashboard-heavy use
- visual distinction between domains

Risk:
- easiest to make look less professional
- needs strict color discipline

---

# B. Layout options

## B1. Focus Split — current structure, refined

```text
┌────────────────────────────────────────────┬──────────────┐
│ Topbar: brand, cert, phase, readiness      │              │
├────────────────────────────────────────────┤  Teaching    │
│ Nav tabs                                   │  chat        │
│                                            │              │
│ Question / feedback / teach card           │              │
│                                            │  Coach log   │
└────────────────────────────────────────────┴──────────────┘
```

- Main content left; rail right.
- Chat always visible.
- Best for: uninterrupted question → chat → next.
- Mobile: rail stacks below.

Pros: familiar, simple, chat visible.  
Cons: limited horizontal room for Path/Dashboard; nav is top-only.

---

## B2. Studio Triptych — recommended desktop layout

```text
┌──────┬──────────────────────────────────────┬──────────────┐
│ Nav  │ Question / feedback / Path           │ Teaching     │
│ rail │                                      │ chat         │
│      │                                      │              │
│ Study│                                      │ Coach log    │
│ Path │                                      │              │
│ Dash │                                      │              │
│ ...  │                                      │              │
└──────┴──────────────────────────────────────┴──────────────┘
```

- 64–76px icon rail on the left (labels appear at wide widths).
- Center workspace.
- Right chat/coach rail.
- More “professional application” feel.
- Path and Dashboard get more width.
- Mobile: icon rail becomes bottom/top compact tabs; chat becomes drawer or lower panel.

Pros: best use of desktop, clear navigation, more room for data.  
Cons: more CSS/layout work; needs careful tablet breakpoints.

---

## B3. Immersive Focus

```text
┌────────────────────────────────────────────────────────────┐
│ Compact topbar                                             │
│                                                            │
│              ┌────────────────────────────┐                │
│              │ Question / feedback card    │                │
│              │                            │                │
│              └────────────────────────────┘                │
│                                                            │
│              [ Chat drawer / bubble ]                      │
└────────────────────────────────────────────────────────────┘
```

- Centered 760–860px study card.
- Chat collapsed into a floating drawer/bubble.
- Path/Dashboard open as full-width views.
- Best for: exam simulation, mobile, deep focus.
- Less good for: always-visible teaching chat.

Pros: distraction-free, strong typography.  
Cons: chat is less fluid; more navigation switching.

---

## B4. Command Center

```text
┌────────────────────────────────────────────────────────────┐
│ Topbar + nav                                               │
├────────────────────────────────────────────┬───────────────┤
│ Question / current task                    │ Chat          │
├────────────────────────────────────────────┴───────────────┤
│ Path summary · domain bars · due · weak nodes              │
└────────────────────────────────────────────────────────────┘
```

- Study on top; persistent analytics band below.
- Best for: seeing progress while studying.
- Risk: visual noise; Dashboard/Path duplicate below.

Pros: progress always visible.  
Cons: question loses vertical space; mobile becomes long.

---

# C. Recommended combinations

| Combination | Personality | Best for |
|---|---|---|
| **Aurora + Triptych** | Premium, colorful, calm | Default recommendation |
| **Editorial + Focus Split** | Warm, professional, readable | Daylight study, approachable |
| **Spectrum + Command Center** | Energetic, data-rich | Dashboard-heavy users |
| **Aurora + Immersive** | Distraction-free | Exam simulation / mobile |

My recommendation:

> **Aurora Professional + Studio Triptych** as the default, with **Immersive Focus** as a Settings option.

That gives a professional, colorful identity without turning the study card into a rainbow.

---

# D. CSS strategy to support options

Use two independent attributes:

```html
<html data-theme="aurora" data-layout="triptych">
```

### Theme tokens

```css
:root,
html[data-theme="aurora"] { ... }
html[data-theme="editorial"] { ... }
html[data-theme="spectrum"] { ... }
```

### Layout classes

```css
body[data-layout="split"] .app-grid { ... }
body[data-layout="triptych"] .app-grid { ... }
body[data-layout="immersive"] .app-grid { ... }
```

Do not fork the HTML for each layout. Use CSS Grid and reorder the same sections.

Suggested shell:

```html
<div class="app">
  <header class="topbar">...</header>
  <div class="app-grid">
    <nav class="side-nav">...</nav>
    <main class="workspace">...</main>
    <aside class="rail">...</aside>
  </div>
</div>
```

At narrow widths, `app-grid` becomes one column and `.side-nav` becomes a horizontal tab strip.

### Theme/layout switcher

Add a small **Appearance** panel in Settings:

- Theme: Aurora / Editorial / Spectrum
- Layout: Split / Triptych / Immersive
- Density: Comfortable / Compact
- Motion: Full / Reduced

Persist in `localStorage`; server does not care.

---

# E. Component treatment by theme

## Aurora

- Question card: `surface-2`, subtle top border glow.
- Primary button: cyan → blue → violet gradient.
- Selected option: cyan border + soft cyan fill.
- Path timeline: gradient connector.
- Domain tags: domain-specific hues.
- Chat assistant: `surface-2`; user: soft blue.
- Coach log events: colored dot + line.

## Editorial

- White cards on warm paper; 1px ink border.
- Primary button: cobalt solid.
- Selected option: cobalt outline + pale blue fill.
- Feedback: colored left rule.
- Less shadow, more type hierarchy.
- Chat assistant: white; user: pale blue.
- Mermaid: white background.

## Spectrum

- Dark graphite cards; colored tags.
- Primary button: cyan/blue.
- Selected option: colored key badge.
- Path node chips use domain colors.
- Chat tool cards: colored by tool.
- Higher contrast, more energetic.

---

# F. Layout implementation plan

1. Refactor shell to:
   - topbar
   - side-nav (desktop)
   - workspace
   - rail
2. Implement **Split** first; it is the current behavior.
3. Add **Triptych** CSS:
   - `grid-template-columns: 76px minmax(0,1fr) 360px`
   - rail labels optional at `<1200px`
4. Add **Immersive**:
   - single centered workspace
   - rail becomes drawer; chat toggle button
5. Add theme tokens and theme switcher.
6. Screenshot-test 1440, 1024, 768, 390.

---

# G. Recommendation for the next step

Build a **theme/layout preview** before choosing final CSS:

- One HTML shell with the four layout classes.
- Three theme token sets.
- A small Appearance panel.
- Screenshot the same study question in each combination.

That lets you judge color and layout with real content instead of choosing from a palette. Then keep one default and hide the switcher if desired.
