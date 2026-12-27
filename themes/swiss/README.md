# beatdeck · Swiss theme

The International Typographic Style. A white ground, **one red**, Inter at weight 800 with tight tracking, flush left on a strict grid, and hard horizontal **rules where another theme would draw a card**. Three tones (red, black, grey) change a scene's whole ground; two variants (day, night) change the base.

![Day variant: title, section on red, quote on black, code on grey, terminal, diagram, furniture on red, status](../../docs/media/themes/swiss-day.png)
![Night variant](../../docs/media/themes/swiss-night.png)

## When to use it

- Talks that argue: a claim per scene, numbers, a method. The type does the work and the page stays quiet.
- Technical and academic decks, product strategy, anything that wants to look *organised*.
- Code on a light grey block with a heavy outline; the red is only used for what matters (keywords, the accent, the section scene).

**When not:** playful or warm talks (it is austere on purpose), decks that lean on photographs or illustration (the style has no frames or textures to hold them), brands with their own palette (change `--accent` and the red tone, see below).

**Room:** both. `day` (the default) for bright rooms and projectors; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme swiss`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). Swiss needs no font package of its own (Inter and JetBrains Mono come with beatdeck).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'red', '04': 'black', '09': 'grey' };
```

Scenes use the theme's type roles and furniture, nothing special:

```tsx
<Reveal on={here} x={150} y={300}><h1 className="t-statement" style={{ fontSize: 200, margin: 0 }}>One claim</h1></Reveal>
<Reveal on={here} x={168} y={560}><div className="rule" /></Reveal>                       {/* the 14 px bar; .rule.thin is 4 px */}
<Reveal on={here} x={150} y={620}><div className="panel"><div className="t-meta">Cost</div>…</div></Reveal>
<span className="mark">emphasis</span>   <span className="chip on">tag</span>
```

## Variants and tones

| | Ground | Ink | Accent |
|---|---|---|---|
| `day` (default) | white `#ffffff` | near-black | red `#d6001c` |
| `night` | black `#0a0a0a` | white | red `#ff3b4f` |

| Tone | Ground | Ink | Accent | Use it for |
|---|---|---|---|---|
| `red` | `#d6001c` | white | white | a section opener, the one sentence of the talk |
| `black` | `#111111` (night: `#000000`) | white | `#ff3b4f` | a number, a dramatic beat |
| `grey` | `#e6e6e2` (night: `#1e1e1e`) | near-black | `#c40019` | code, backup slides, the appendix |

To rebrand, change the red in four places in `swiss.css`: `--accent` and `--accent-strong` (day), `--accent` (night) and the `red` tone's `--bg`, then `npm run theme:check -- swiss`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA). White on a red lighter than about `#d6001c` fails.

## Gotchas

- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Inter 800 is wide: a 200 px statement fits about 12 characters in 1620 px. Break a long title into two `t-statement` lines yourself.
- **On the red tone the accent is white**, the same as the ink. Emphasis there comes from `.mark`'s underline, not from colour: do not tell two things apart by accent on red.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On the black tone they are the night set (light on dark). On the red tone only near-white reads (4.5:1), so the three differ by tint (mint, cream, white), not hue: say what a status means in words as well, never by its colour alone.
- **A panel has no ground.** It is a 14 px rule over its content, so it cannot hold a screenshot's edge. Give a screenshot its own outline: `border: 3px solid var(--ink)`.
- **The code frame keeps a 1 px border** (`CodeBlock` sizes its text for it). The heavy outline is a `box-shadow` spread; do the same if you restyle it.
- **Inter is not Helvetica.** It has the proportions the style is known for, and a free licence. If a brand mandates Helvetica Neue, that is a licence of its own: replace `--font-sans`, and the weights in `theme.json` `fonts`.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Inter (everything but code) | [`@fontsource-variable/inter`](https://fontsource.org/fonts/inter), already in beatdeck | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

The files in this folder follow the licence of the repository they are in.
