# beatdeck · Terminal theme

A CRT monitor. A near-black screen, **phosphor** text, scanlines and the dark corners of a tube, **VT323** pixel capitals for statements and numerals, monospace for every sentence, chips in `[ brackets ]`, dashed rules and **inverse video** for emphasis. Two variants (green phosphor, and amber) and one tone (`paper`, a printout on off-white).

![Green variant: title, section on paper, quote with inverse video, code, terminal, diagram, furniture on paper, status](../../docs/media/themes/terminal-green.png)
![Amber variant](../../docs/media/themes/terminal-amber.png)

## When to use it

- Talks about the command line, infrastructure, security, retro computing, hacking history, anything with a shell in it.
- Demo-heavy decks: the `Terminal` and `CodeBlock` scenes are made of the same material as the slide around them.
- A talk that wants one joke it can keep straight: the whole deck is a terminal.

**When not:** talks for a general audience that should feel warm, long paragraphs (monospace at body size reads slowly: keep sentences short), and photos (scanlines and a vignette sit on the whole stage).

**Room:** dark. Both variants are for a dark room or a stream. `paper` is there for the one or two scenes that need a bright break (a section opener, a diagram); a deck that is bright from end to end should use [`swiss`](../swiss/) or [`gazette`](../gazette/).

## Use it

New talk: `npm run init -- --theme terminal`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font package `@fontsource/vt323` is in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed stays on the screen.
export const TONES: Record<string, string> = { '02': 'paper', '07': 'paper' };
```

```tsx
<div className="t-eyebrow">boot sequence</div>
<h1 className="t-statement" style={{ fontSize: 220, margin: 0 }}>Hello, world</h1>
<p className="t-editorial" style={{ fontSize: 64 }}>The shell is <span className="mark">still the fastest UI</span><span className="caret" /></p>
<span className="chip on">ready</span>      {/* renders as inverse video: [ ready ] */}
<div className="rule" />                   {/* a dashed line */}
```

## Variants and tones

| | Screen | Text | Highlight |
|---|---|---|---|
| `green` (default) | `#050805`, panels `#0b130c` | phosphor green `#33ff66` | inverse video, green |
| `amber` | `#0a0600`, panels `#150e03` | amber `#ffb000` | inverse video, amber |

| Tone | Ground | Ink | Use it for |
|---|---|---|---|
| `paper` | `#e8e5d6`, panels `#f6f3e6` | dark green (in `amber`: brown) | a bright break between dark scenes: a section opener, a diagram, a table |

To rebrand, change `--ink` and `--hl` in `terminal.css` (and the `amber` block), then `npm run theme:check -- terminal`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **Scanlines and the vignette are the stage's background** (`.stage`, two layered gradients), and the bloom round text is `text-shadow` / `box-shadow` in `--glow`. All three are decoration: they are off on `paper`, where `--glow` and `--vignette` are transparent.
- **`--font-sans` is monospace here.** The token keeps its name across themes; only the big capitals are VT323 (`--font-display`, one weight, 400). Never set `font-weight: 700` on VT323: the browser would fake it.
- **Chips draw their own brackets** (`::before` and `::after`), and `.chip.on` is inverse video. Do not type the brackets in the JSX.
- **`.mark` is inverse video**: it carries `--hl-ink` on `--hl`, so it stays readable whatever the variant. On a line that wraps, each line gets its own block.
- **The cursor is `<span className="caret" />`.** It blinks with CSS and stops in capture mode and with reduced motion, so a screenshot or `verify` never catches it half-drawn.
- **`.t-eyebrow` starts with `> `** (a `::before`), so the label reads like a prompt.
- **Status colours** (`--ok`, `--warning`, `--fault`) are bright on the screen and dark on `paper`; both sets are checked. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). VT323 is narrow, so a statement fits about 26 characters at 120 px.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| VT323 (statements, numerals) | [`@fontsource/vt323`](https://fontsource.org/fonts/vt323) | SIL OFL 1.1 |
| JetBrains Mono (everything else) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after the green and amber CRT monitors of the 1980s; it copies no talk and no product. The files in this folder follow the licence of the repository they are in.
