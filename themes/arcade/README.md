# beatdeck · Arcade theme

An arcade screen. A deep indigo field inside a **double pixel frame**, neon pink, cyan and yellow, **Press Start 2P** for the big words, **Pixelify Sans** for sentences and numerals, RPG-style dialog panels with the corner pixels cut away, a **segmented bar** for rules and a hard shadow behind words. Two variants (`cabinet`: neon on indigo, and `handheld`: a four-shade green LCD) and one tone (`flash`, an inverted screen: yellow on the cabinet, a dark LCD on the handheld).

![Cabinet variant: title, section on a yellow flash, quote with a score mark, code, terminal, diagram, furniture on flash, status](../../docs/media/themes/arcade-cabinet.png)
![Handheld variant](../../docs/media/themes/arcade-handheld.png)

## When to use it

- Talks about games, game engines, retro computing, game jams, gamification, performance "scores", or any talk that wants to be fun and a little loud.
- Community meetups and lightning talks: short words, big type, lots of colour.
- Level-based structure: a section opener is a "stage clear" on the `flash` tone.

**When not:** formal or dense talks, long paragraphs (the pixel fonts are slow to read in bulk: keep sentences to one or two lines), and anything with many words per slide.

**Room:** both. `cabinet` (the default) for dim and dark rooms and streams; `handheld` (key **T**) for bright rooms. The kit remembers the choice per browser and starts in `cabinet` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme arcade`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource/press-start-2p` and `@fontsource-variable/pixelify-sans` are in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the screen.
export const TONES: Record<string, string> = { '02': 'flash', '07': 'flash' };
```

```tsx
<div className="t-eyebrow">Player one</div>
<h1 className="t-statement" style={{ fontSize: 110, margin: 0 }}>Game over?</h1>
<p className="t-editorial" style={{ fontSize: 68 }}>Every bug is <span className="mark">a boss fight</span>.</p>
<div className="panel">…</div>      {/* a dialog box: thick line, notched corners */}
<div className="rule" />            {/* a segmented bar */}
```

## Variants and tones

| | Screen | Text | Accent |
|---|---|---|---|
| `cabinet` (default) | indigo `#0b0b2a`, panels `#15153f` | white | yellow `#ffe600`; shadows pink, frame cyan and pink |
| `handheld` | LCD green `#9bbc0f`, panels `#a9c61f` | darkest green `#0f380f` | the same dark green; shadows `#306230` |

| Tone | Screen | Text | Use it for |
|---|---|---|---|
| `flash` | cabinet: yellow `#ffe600`; handheld: dark LCD `#0f380f` | cabinet: indigo; handheld: light green | a "stage clear" section opener, one big number, a punchline |

To rebrand, change `--accent`, `--shade` and the two frame colours in `arcade.css` (and the `handheld` block), then `npm run theme:check -- arcade`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **Press Start 2P is 1 em wide for every letter.** A statement at 110 px holds about 15 characters on the 1720 px safe width; set statements at roughly half the size you use in another theme, and never set `font-weight: 700` on it (one weight only; the browser would fake it). Numerals use Pixelify Sans instead, so `456` set for another theme still fits a card.
- **The screen frame and the pixel grid are the stage's own paint** (`.stage`: a radial-gradient dot grid and three inset `box-shadow` lines, 20 px in total). It sits outside the 100 px safe margin. A deck that paints its own `.stage` background replaces the grid.
- **A panel is clipped**: its four corner pixels are cut with `clip-path`, so anything that spills out of a panel (a shadow, an outline, an overflowing word) is cut too. Keep text inside.
- **`handheld` has four greens, so the code frame does not**: it is a dark green block with a normal syntax palette, or the 17 token kinds would collapse into one colour. This is the one place the LCD look gives way to legibility.
- **Chips are 18 px Press Start 2P** (the stage minimum), so they are wide: keep chip labels to one or two words.
- **`.mark` is a score, not a highlighter**: the accent colour with a hard shadow. On `handheld` it is the darkest green, so it matches the text colour and stands out only by its shadow; use it for a phrase, not a word.
- **Status colours** (`--ok`, `--warning`, `--fault`) are neon on `cabinet`, dark shades on `handheld`; each set is checked on its ground. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): a long title needs two `t-statement` lines.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Press Start 2P (statements, labels, chips) | [`@fontsource/press-start-2p`](https://fontsource.org/fonts/press-start-2p) | SIL OFL 1.1 |
| Pixelify Sans (sentences, numerals) | [`@fontsource-variable/pixelify-sans`](https://fontsource.org/fonts/pixelify-sans) | SIL OFL 1.1 |
| JetBrains Mono (code, the chrome) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after arcade screens and four-shade handheld displays; it copies no game, no character and no product. The files in this folder follow the licence of the repository they are in.
