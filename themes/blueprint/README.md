# beatdeck · Blueprint theme

An engineering drawing. A cyanotype-blue sheet with a **drafting grid** (24 px, with a heavier line every 120 px) and a **sheet border**, white linework, **IBM Plex Sans** in condensed capitals for statements, **IBM Plex Mono** for annotations, square panels with a dashed construction line round them, **dimension lines** (a line with an arrowhead at each end) for rules, and one yellow for what matters. Two variants (the blueprint, and the whiteprint: blue ink on white paper with red-line corrections) and one tone (`navy`, a deeper sheet).

![Blue variant: title, section on navy, quote with a callout mark, code, terminal, diagram, furniture on navy, status](../../docs/media/themes/blueprint-blue.png)
![White variant](../../docs/media/themes/blueprint-white.png)

## When to use it

- Talks about architecture, systems, hardware, infrastructure, standards, specifications, anything that is *designed* before it is built.
- Decks with diagrams: the grid and the dimension lines make boxes and arrows feel like part of a drawing, not clip art.
- Technical talks that want to look precise without a dark terminal: the `white` variant prints well and works in a bright room.

**When not:** emotional or story-led talks, photo-heavy decks (the grid and the border sit under every picture), or a talk that already has a strong brand colour (the blue is the identity here).

**Room:** both. `blue` (the default) is for dim and dark rooms and streams; `white` (key **T**) for bright rooms and for slides that will be printed. The kit remembers the choice per browser and starts in `blue` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme blueprint`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource-variable/ibm-plex-sans` and `@fontsource/ibm-plex-mono` are in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the blue sheet.
export const TONES: Record<string, string> = { '02': 'navy', '07': 'navy' };
```

```tsx
<div className="t-eyebrow">Sheet 04 · Data flow</div>
<h1 className="t-statement" style={{ fontSize: 190, margin: 0 }}>Ingest layer</h1>
<p className="t-editorial" style={{ fontSize: 64 }}>Every request passes <span className="mark">one choke point</span>.</p>
<div className="panel">…</div>     {/* a box with a dashed construction line round it */}
<div className="rule" />           {/* a dimension line: |<—>| */}
```

## Variants and tones

| | Sheet | Linework | Accent |
|---|---|---|---|
| `blue` (default) | `#0f4c81`, panels `#0a3a69` | white `#ffffff` | yellow `#ffe27a` |
| `white` | `#f3f7fb`, panels `#ffffff` | blue `#0b3a6b` | red `#c0271c` |

| Tone | Sheet | Linework | Accent | Use it for |
|---|---|---|---|---|
| `navy` | `#06203d`, panels `#0a2d54` | `#eaf4ff` | yellow | a section opener or a key diagram; on `white` it is the one dark sheet in a bright deck |

To rebrand, change `--bg` and `--accent` in `blueprint.css` (and the `white` block), then `npm run theme:check -- blueprint`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **The grid and the sheet border are the stage's own paint** (`.stage`: four gradients and a negative-offset `outline`, 24 px in). The border sits outside the 100 px safe margin, so content never touches it. A deck that paints its own `.stage` background replaces the grid.
- **Statements are condensed capitals** (`font-stretch: 75%` on the variable Plex Sans, which has a width axis). The package is imported from `…/ibm-plex-sans/wdth.css`; the default import has no width axis and would draw normal-width letters.
- **A rule is a dimension line, not a bar.** It is a border plus two arrowheads (`::before`, `::after`), and it follows `currentColor`, so `.rule.accent` colours the arrows too. A rule narrower than about 60 px is all arrowhead.
- **`.mark` is a callout, not a highlighter**: accent colour and a dashed underline. It wraps over several lines without breaking.
- **The dashed construction line round a panel or a code frame is `outline`**, 8 px out, so it takes no layout space; keep 12 px between two panels or the lines touch.
- **`.chip.on` is inverted** (ink on the sheet colour), so it flips with the variant.
- **Status colours** (`--ok`, `--warning`, `--fault`) are pale on blue and navy, dark on white; each set is checked on its ground. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): a long title needs two `t-statement` lines.
- **The code frame is dark blue in both variants**; on `white` it is a dark block on a light sheet.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| IBM Plex Sans (variable: weight and width) | [`@fontsource-variable/ibm-plex-sans`](https://fontsource.org/fonts/ibm-plex-sans) | SIL OFL 1.1 |
| IBM Plex Mono | [`@fontsource/ibm-plex-mono`](https://fontsource.org/fonts/ibm-plex-mono) | SIL OFL 1.1 |

A new look written for this collection, after drawings on blue paper; it copies no talk and no product. The files in this folder follow the licence of the repository they are in.
