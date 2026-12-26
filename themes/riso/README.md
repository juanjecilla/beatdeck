# beatdeck · Riso theme

A risograph print. Warm paper, two spot inks (a **fluorescent pink** and a **deep blue** on a blue-black), a headline **printed slightly out of register** (a pink copy 5 px behind the blue), panels with a pink block behind them, and a **halftone** of dots along the right edge. Two variants (day on paper, and night on dark card stock with bright inks) and two tones (`pink` and `blue`: the whole stage in a spot ink).

![Day variant: title, section on pink, quote with a pink highlight, code, terminal, diagram, furniture on blue, status](../../docs/media/themes/riso-day.png)
![Night variant](../../docs/media/themes/riso-night.png)

## When to use it

- Zines, community talks, design and illustration audiences, meetups, workshops: anything handmade, warm and a little imperfect.
- Talks about print, publishing, open source culture, creative coding or the web as a craft.
- Short statements and big numerals: the out-of-register shadow is made for large type.

**When not:** dense data, long paragraphs (the offset shadow on small text blurs it, so it is only on `t-statement` and `t-numeral`), corporate or serious-incident talks.

**Room:** both. `day` (the default) for bright rooms; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme riso`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font package `@fontsource-variable/bricolage-grotesque` is in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the paper.
export const TONES: Record<string, string> = { '02': 'pink', '07': 'blue' };
```

```tsx
<div className="t-eyebrow">Issue no. 7</div>
<h1 className="t-statement" style={{ fontSize: 200, margin: 0 }}>Print it small</h1>
<p className="t-editorial" style={{ fontSize: 80 }}>Two inks, <span className="mark">one honest page</span>.</p>
<div className="panel"><div className="t-meta">Step 1</div>…</div>   {/* an outlined card with a pink block behind it */}
```

## Variants and tones

| | Ground | Ink | Headline | Second ink (shadows, halftone) |
|---|---|---|---|---|
| `day` (default) | paper `#f3efe6`, panels `#fbf9f3` | blue-black `#1b1a2e` | blue `#0064a6` | pink `#ff48b0` |
| `night` | `#15142a`, panels `#1f1e3a` | cream `#f4efe4` | pink `#ff7bc6` | blue `#2d7fe0` |

| Tone | Ground | Ink | Headline | Use it for |
|---|---|---|---|---|
| `pink` | `#ff48b0`, panels `#ffd6ec` | blue-black | blue-black, with a blue copy | a section opener, the one sentence of the talk |
| `blue` | `#0064a6`, panels `#00507f` | cream | pale pink `#ffe0f0`, with a pink copy | a contrasting beat: a diagram, a definition |

To rebrand, change the two inks: `--pink`, `--hl`, `--shade` (second ink), `--accent` (headline, text), and the two tone grounds. Then `npm run theme:check -- riso`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **Pink is never text on the day paper** (2.7:1). It is a fill (`.mark`, `.chip.on`, `.rule.accent`) with blue-black ink on it, and the offset shadow. In `night` the accent itself is pink.
- **The out-of-register shadow is only on `t-statement` and `t-numeral`.** It is a `text-shadow`, so it is not text and not checked; do not copy it to small type, where it reads as a blur. A status numeral (`456`, `3`, `0`) carries it too, which suits the look.
- **The halftone is the stage's background** (`.stage`): a layer of dots with a paper-coloured gradient over its left half. A deck that paints its own `.stage` background replaces it. The tones switch the dots off.
- **On the `pink` tone the headline is blue-black**, the same as the ink; the second ink is blue. Emphasis there comes from `.mark` (a blue-black block with pink ink), not from colour.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On `pink` they are near-black tints and on `blue` near-white ones: say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Bricolage Grotesque at 800 is wide: a long title needs two `t-statement` lines.
- **The code frame keeps its 1 px border** (`CodeBlock` sizes its text for it); the ring and the offset ink are drawn in `box-shadow`.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Bricolage Grotesque (everything but code and labels) | [`@fontsource-variable/bricolage-grotesque`](https://fontsource.org/fonts/bricolage-grotesque) | SIL OFL 1.1 |
| JetBrains Mono (labels, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after the two-colour risograph print; it copies no talk. The files in this folder follow the licence of the repository they are in.
