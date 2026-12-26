# beatdeck · Western theme

A wanted poster. **Sand paper, dark brown ink, burnt ochre**, **Rye** (a Tuscan slab) for titles and numerals, Inter for everything you have to read. Squared corners, a double rule, a double frame round the stage, a dark leather code frame. One look and one tone: `night`, an inverted ground for an intertitle, like a film title card.

![Western: title, an intertitle on night, quote, code, terminal, diagram, furniture on night, status](../../docs/media/themes/western.png)

## When to use it

- Talks with a story and a sense of humour: a showdown (before / after, old way / new way), a retrospective, a "good, bad and ugly" of anything. The intertitle tone gives each chapter its own title card.
- Streams and recordings: the body is Inter at weight 600 and 700 so it survives video compression; only titles are ornate.
- Short decks. The style is loud, and a long deck in it tires the eye.

**When not:** data-heavy or serious decks, dark rooms (the sand ground glares; see the tone below), anything that must look neutral.

**Room:** bright. For a dark room, give every scene the `night` tone (below).

## Use it

New talk: `npm run init -- --theme western`. It wires the module into `deck/index.tsx`, adds `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). Install the font with `npm install @fontsource/rye`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the sand ground.
export const TONES: Record<string, string> = { '02': 'night', '06': 'night', '11': 'night' };
```

```tsx
<h1 className="t-statement" style={{ fontSize: 190, margin: 0 }}>The Showdown</h1>
<div className="t-eyebrow">Chapter two</div>
<p className="t-editorial" style={{ fontSize: 84 }}>One of them has <span className="mark">tests</span>.</p>
<div className="rule" />                      {/* the double rule */}
<div className="panel"><div className="t-meta">Reward</div>…</div>
```

## The look, in tokens

| | Ground | Ink | Accent |
|---|---|---|---|
| base | sand `#e8d3a9`, cards `#f4e6c6` | dark brown `#2b1d14` | burnt sienna `#8a3b0c` |
| `night` tone | dark leather `#1e130c`, cards `#2c1c11` | sand `#f1e2bd` | amber `#e0a45a` |

`--ochre` (`#b5651d`, `#c98a3d` on night) is for decoration only: the rules, the frame, the thin line inside a panel. Never set text in it. To rebrand, change `--accent` and `--accent-strong` (and `--ochre`), then `npm run theme:check -- western`: it cascades the tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **Rye has one weight.** Never set `font-weight: 700` on a Rye element: the browser fakes a bold. `.t-statement` and `.t-numeral` are Rye; `.t-editorial`, `.t-meta` and `.t-eyebrow` are Inter.
- **Rye is wide.** A 200 px statement fits about 12 characters in 1620 px, and statements never wrap (`white-space: nowrap`, as in every beatdeck theme). Break a long title into two lines yourself.
- **Rye covers Latin-1** (ñ, á, ¿, ¡ …). Greek, Cyrillic and Central European text need `@fontsource/rye/latin-ext-400.css` in `western.css` (and still no Greek or Cyrillic: Rye has none).
- **The frame is decoration on `.stage`** (inset shadows, so it paints under the content). A scene that fills the stage with its own background or a full-bleed picture covers it.
- **There is no night variant.** The sand ground is the look; the `night` tone is a per-scene intertitle and inverts the chrome (title, ticks) with it. For a dark room, list every scene in `TONES`.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on both grounds: dark set on sand, light set on night. Say what a status means in words as well, never by its colour alone.
- **The code frame is dark leather on the sand ground, on purpose.** It keeps a 1 px border (`CodeBlock` sizes its text for it) plus a 1 px ring, so it reads as the 2 px of a panel.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Rye (titles, numerals) | [`@fontsource/rye`](https://fontsource.org/fonts/rye) | SIL OFL 1.1 |
| Inter (everything you read) | [`@fontsource-variable/inter`](https://fontsource.org/fonts/inter), already in beatdeck | SIL OFL 1.1 |
| JetBrains Mono (chrome, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

Harvested from the Adaptive Layouts talk's `western.css` (sand, ochre, the double rule, the inverted intertitle); the talk's own intertitle names are not part of the theme. The files in this folder follow the licence of the repository they are in.
