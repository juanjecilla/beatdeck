# beatdeck · Synthwave theme

A retro-futurist night drive. A violet sky that glows towards the horizon, a **neon grid floor in perspective**, **Orbitron** capitals with a pink glow and a cyan offset, **Exo 2** for sentences, neon-outlined panels, a pink-to-cyan neon line for rules and glowing emphasis. Two variants (`night`, and `day`: a pastel twin in pink and lavender with dark violet ink) and one tone (`magenta`, a hot-pink sky for an opener).

![Night variant: title, section on magenta, quote with a glowing mark, code, terminal, diagram, furniture on magenta, status](../../docs/media/themes/synthwave-night.png)
![Day variant](../../docs/media/themes/synthwave-day.png)

## When to use it

- Talks about the 80s, music, audio, creative coding, shaders, demoscene, generative art, or anything that wants a glow.
- Event keynotes and community talks where the first slide has to look like a poster.
- Decks of big words and numbers, with short sentences above the horizon.

**When not:** dense tables, long paragraphs, or small print: the floor grid sits behind the lower third of every slide. For a calm, serious talk use [`swiss`](../swiss/) or [`gazette`](../gazette/).

**Room:** both. `night` (the default) for dim and dark rooms and streams; `day` (key **T**) for bright rooms. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme synthwave`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource-variable/orbitron` and `@fontsource-variable/exo-2` are in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the violet sky.
export const TONES: Record<string, string> = { '02': 'magenta', '07': 'magenta' };
```

```tsx
<div className="t-eyebrow">Track 01</div>
<h1 className="t-statement" style={{ fontSize: 170, margin: 0 }}>Night drive</h1>
<p className="t-editorial" style={{ fontSize: 68 }}>Everything is <span className="mark">louder with a glow</span>.</p>
<div className="panel">…</div>     {/* a neon-outlined box */}
<div className="rule" />           {/* a pink-to-cyan neon line */}
```

## Variants and tones

| | Sky | Text | Accent |
|---|---|---|---|
| `night` (default) | `#120726` at the top to `#2a1050` at the horizon, floor `#0f0620` | `#fff4ff` | hot pink `#ff4fb0`; eyebrows and chips in cyan `#3df0f5` |
| `day` | `#f0dcff` to `#ffc2e8`, floor `#e9d0ff` | dark violet `#2a0f5a` | magenta `#a8004f`; cyan `#00606b` |

| Tone | Sky | Text | Accent | Use it for |
|---|---|---|---|---|
| `magenta` | `#5a0a4a` to `#b0126b`, floor `#4a0840` | `#fff4ff` | yellow `#ffe36b` | a section opener or a headline number; the same on both variants |

To rebrand, change `--accent`, `--cyan` and the sky colours in `synthwave.css` (and the `day` block), then `npm run theme:check -- synthwave`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **The sky is a gradient, so `--bg` is its lightest end (night) or its darkest end (day)**: the worst case behind text. `theme.json` also checks the text colours on `--sky-a` (the top) and `--floor`; a colour you add to the sky must be checked the same way.
- **The horizon sits at y = 756 px** (70 % of the stage), with a faint glow above it. Keep running text above that line or on a panel: a panel has its own opaque surface, plain text over the grid does not.
- **The floor grid is a pseudo-element, `.stage::before`**, at `z-index: -1` inside the stage's own stacking context, with a perspective transform and a fade towards the horizon. It is under every scene and never takes a click. A deck that paints its own `.stage` background replaces the sky but keeps the grid.
- **No gradient text.** Statements are solid ink with a glow and a hard cyan offset (`text-shadow`), so the contrast of a word is the contrast of its colour. Keep it that way if you restyle.
- **Orbitron is wide and heavy at 800**; a statement at 170 px holds about 12 characters on the 1720 px safe width. Numerals use it too and are tabular, so a column of numbers lines up.
- **The glow (`--glow`) and the haze are decoration**, and are faint on purpose: a glow strong enough to colour the background behind text would lower its contrast in a way the checker cannot see.
- **`.chip.on` is filled cyan** with the panel colour as its text. **A rule is a gradient line** (`.rule.accent` is plain pink).
- **Status colours** (`--ok`, `--warning`, `--fault`) are neon on `night`, dark on `day` and near-white on `magenta`; each set is checked on its ground. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): a long title needs two `t-statement` lines.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Orbitron (statements, numerals, labels) | [`@fontsource-variable/orbitron`](https://fontsource.org/fonts/orbitron) | SIL OFL 1.1 |
| Exo 2 (sentences) | [`@fontsource-variable/exo-2`](https://fontsource.org/fonts/exo-2) | SIL OFL 1.1 |
| JetBrains Mono (code, the chrome) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after 1980s retro-futurist posters; it copies no album, no film and no brand. The files in this folder follow the licence of the repository they are in.
