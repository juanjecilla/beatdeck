# beatdeck · House theme

A developer-docs page, on stage. A faint technical grid, soft 14 px cards, mono labels and **one signal green** that is used as a fill: a highlighter for the word that matters, the active chip, the blinking caret. Space Grotesk headlines. Two variants (day, night) and one tone (green, the whole stage in the signal colour for a section opener).

![Day variant: title, section on green, quote with a highlighter, code, terminal, diagram, furniture on green, status](../../docs/media/themes/house-day.png)
![Night variant](../../docs/media/themes/house-night.png)

## When to use it

- Talks about tools, APIs, open source, developer experience, infrastructure: anything that should feel like good documentation.
- Live-coding and workshop decks. The code frame is dark in both variants and the terminal is a first-class scene.
- A talk that has no brand of its own and wants to look current, calm and technical.

**When not:** stories told in sentences (use editorial), anything warm, playful or print-like, brands that own a palette (change the green, see below).

**Room:** both. `day` (the default) for bright rooms and projectors; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme house`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). Install the font with `npm install @fontsource-variable/space-grotesk`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'green', '06': 'green' };
```

```tsx
<h1 className="t-statement" style={{ fontSize: 170, margin: 0 }}>Ship the docs<span className="caret cursor" /></h1>
<p className="t-editorial" style={{ fontSize: 84 }}>A theme is not a <span className="mark">colour swap</span>.</p>
<div className="panel"><div className="t-meta">Cost</div>…</div>            {/* a soft card */}
<span className="chip on">v0.9</span>   <div className="rule accent" />
```

## Variants and tones

| | Ground | Ink | Text accent | Fill (`--hl`) |
|---|---|---|---|---|
| `day` (default) | `#f6f6f4`, cards `#ffffff` | near-black `#15171c` | deep green `#007a3b` | signal green `#00c971` |
| `night` | `#0a0c0f`, cards `#13161c` | `#e9ecf1` | signal green `#00c971` | signal green `#00c971` |

| Tone | Ground | Ink | Use it for |
|---|---|---|---|
| `green` | signal green `#00c971`, cards mint `#e3fbee` | near-black `#04140c` | a section opener, the one sentence of the talk |

To rebrand, change the green in five places in `house.css`: `--accent` and `--accent-strong` (day, a shade dark enough for text), `--hl` (the fill, both variants), `--accent` (night) and the `green` tone's `--bg`; also `--ok` (the brand green in both variants), `--code-kw`, `--code-tag` and `--op-accent`. Then `npm run theme:check -- house`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA). Keep `--hl-ink` dark: it is the ink on every fill.

## Gotchas

- **Two greens, two jobs.** `--accent` is for text and strokes: on a light ground the signal green is only 2.2:1, so day uses a deep green there. `--hl` is for fills that carry `--hl-ink`. `.mark`, `.chip.on`, `.rule.accent` and `.caret` already use it; never set text in `--hl` on a light ground.
- **On the green tone the highlighter is inverse video** (near-black fill, green ink), and the accent is near-black, the same as the ink. Emphasis there comes from `.mark`, not from colour.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. `--ok` is the brand green in both variants, so green means both "ok" and "the accent": say what a status means in words as well, never by its colour alone. On the green tone only near-black reads, so the three are dark tints.
- **The grid is the stage's background** (`.stage`), fading out towards the bottom as on the site. A deck that paints its own `.stage` background replaces it.
- **The glow** (a green halo, as in the site's dark terminal mode) is only on in `night`, on `.chip.on` and `.caret`.
- **The caret blinks** with the engine's `.cursor` class, and stays still in the engine's `.capture` mode (stage.css).
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Break a long title into two `t-statement` lines yourself.
- **The code frame keeps a 1 px border** (`CodeBlock` sizes its text for it). It is dark in both variants on purpose.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Space Grotesk (headlines, body) | [`@fontsource-variable/space-grotesk`](https://fontsource.org/fonts/space-grotesk) | SIL OFL 1.1 |
| JetBrains Mono (labels, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

Harvested from the landing site's `index.html` (its tokens, 14 px cards, grid, caret and glow). The files in this folder follow the licence of the repository they are in.
