# beatdeck · Brutalist theme

Raw and loud. A flat off-white ground, pure black ink, **4 px black outlines**, **hard offset shadows with no blur**, Anton in capitals for statements and one yellow fill for emphasis. Nothing is rounded and nothing is soft. Two variants (day, and night: the same look inverted, with white outlines and yellow shadows) and one tone (`yellow`, the whole stage in the fill colour).

![Day variant: title, section on yellow, quote with a block highlight, code, terminal, diagram, furniture on yellow, status](../../docs/media/themes/brutalist-day.png)
![Night variant](../../docs/media/themes/brutalist-night.png)

## When to use it

- Talks with an opinion: a rant, a manifesto, "stop doing X", a call to arms. Short capital statements land hard.
- Design, web and indie-dev audiences who like raw, honest layouts; a talk about simplicity, anti-polish or craft.
- Rooms with a big screen and a lot of distance: the weights and the black outlines survive a bad projector.

**When not:** long sentences (Anton in capitals is for five words, not fifteen), calm or corporate talks, anything that needs to feel gentle.

**Room:** both. `day` (the default) for bright rooms; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme brutalist`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The two font packages (`@fontsource/anton`, `@fontsource-variable/archivo`) are in beatdeck's `package.json`; `init` keeps them for this theme and removes the other themes' fonts.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'yellow', '07': 'yellow' };
```

```tsx
<div className="t-eyebrow">Manifesto</div>
<h1 className="t-statement" style={{ fontSize: 220, margin: 0 }}>Ship it ugly</h1>
<p className="t-editorial" style={{ fontSize: 78 }}>Polish is a <span className="mark">tax on the brave</span>.</p>
<div className="panel"><div className="t-meta">Rule 1</div>…</div>   {/* an outlined card with a hard shadow */}
```

## Variants and tones

| | Ground | Ink and outlines | Accent | Shadow |
|---|---|---|---|---|
| `day` (default) | off-white `#ecebe6`, panels white | black | red `#c81e00` | black |
| `night` | `#0b0b0b`, panels `#181818` | white | yellow `#ffe500` | yellow |

| Tone | Ground | Ink | Use it for |
|---|---|---|---|
| `yellow` | `#ffe500`, panels white | black; the highlighter turns black with yellow ink | a section opener, the one sentence of the talk |

To rebrand, change `--hl` (the yellow fill) and `--accent` (the red) in `brutalist.css`, then `npm run theme:check -- brutalist`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **Anton has one weight (400) and is a display face.** It is set in capitals with no wrap; a long title needs two `t-statement` lines. Its glyphs are tall: a very large numeral can come within the safe margin of the top edge, which `npm run verify` reports, so `.t-numeral` has a line height of 1 here.
- **Red is the text accent, yellow is a fill.** Yellow text on the off-white ground is 1.2:1 and fails; `.mark`, `.chip.on` and `.rule.accent` use the fill (`--hl`) with black ink (`--hl-ink`). On the `yellow` tone the accent is black and the fill turns black with yellow ink.
- **The hard shadow is `--shade`, not the ink.** In `night` it is yellow; a deck that adds its own card should use `box-shadow: var(--shadow)` and `border: var(--border) solid var(--frame)` to match (`.panel` already does).
- **The code frame keeps its 1 px border** (`CodeBlock` sizes its text for it); the heavy outline and the shadow are drawn in `box-shadow`.
- **The eyebrow is a tag** (a block of ink with the ground's colour on it), so it is `inline-block` here and does not stretch.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground; on the `yellow` tone they are near-black tints, so say what a status means in words as well, never by colour alone.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Anton (statements, numerals) | [`@fontsource/anton`](https://fontsource.org/fonts/anton) | SIL OFL 1.1 |
| Archivo (sentences) | [`@fontsource-variable/archivo`](https://fontsource.org/fonts/archivo) | SIL OFL 1.1 |
| JetBrains Mono (labels, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection (neo-brutalist web design); it copies no talk. The files in this folder follow the licence of the repository they are in.
