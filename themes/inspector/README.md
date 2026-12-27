# beatdeck · Inspector theme

The panes of a browser inspector, on stage. A cool grey-blue ground with a **dot grid**, big rounded panels with a 2 px outline and a soft shadow, pill chips, mono labels and **one blue**. Emphasis is a **selection box**, like the highlight an inspector draws round an element. Two variants (day, night) and one tone (blue, the whole stage in the accent for a section opener). It needs no font package.

![Day variant: title, section on blue, quote with a selection box, code, terminal, diagram, furniture on blue, status](../../docs/media/themes/inspector-day.png)
![Night variant](../../docs/media/themes/inspector-night.png)

## When to use it

- Talks about debugging, testing, accessibility, tooling, UI and product demos: anything that is about *looking inside* something.
- Decks with many panels, states and diagrams: the cards, chips and the selection box are made for pointing at parts.
- A neutral, modern look with a Material-like blue, for a talk that has no brand of its own.

**When not:** stories told in sentences (use editorial), warm or playful talks, brands that own a palette (change the blue, see below).

**Room:** both. `day` (the default) for bright rooms and projectors; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme inspector`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). Inter and JetBrains Mono are already in beatdeck: nothing to install.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'blue', '07': 'blue' };
```

```tsx
<h1 className="t-statement" style={{ fontSize: 170, margin: 0 }}>Inspect it</h1>
<p className="t-editorial" style={{ fontSize: 84 }}>Look at the <span className="mark">accessibility tree</span>, not the pixels.</p>
<div className="panel"><div className="t-meta">Role</div><div className="rule full" />…</div>   {/* a pane with a title line */}
<span className="chip on">selected</span>   <span className="chip">idle</span>
```

## Variants and tones

| | Ground | Ink | Accent |
|---|---|---|---|
| `day` (default) | cool grey `#eef1f6`, panels `#ffffff` | near-black `#181c27` | blue `#1a5fd6` |
| `night` | `#11141b`, panels `#1b1f2a` | `#e8ebf3` | light blue `#8ab4ff` |

| Tone | Ground | Ink | Use it for |
|---|---|---|---|
| `blue` | `#1a5fd6`, panels `#1148a8` | white | a section opener, the one sentence of the talk |

To rebrand, change the blue in four places in `inspector.css`: `--accent` and `--accent-strong` (day), `--accent` (night), the `blue` tone's `--bg`, and the matching `--sel` tints. Then `npm run theme:check -- inspector`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **The selection box is a tint plus a 2 px ring.** In day the tint is 8 %: at 12 % the accent text on it measured 4.30:1 and failed the check. The pair `accent` on `sel` is listed in `theme.json` so that a rebrand is checked. Keep it to a phrase: a long marked passage reads as a form field.
- **On the blue tone the accent is white**, the same as the ink. Emphasis there comes from `.mark`'s box, not from colour: do not tell two things apart by accent on blue.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On the blue tone only near-white reads, so the three differ by tint (mint, cream, white), not hue: say what a status means in words as well, never by its colour alone.
- **The dot grid is the stage's background** (`.stage`). A deck that paints its own `.stage` background replaces it. Dots sit under text that has no panel; they are faint on purpose.
- **A panel has no title strip.** Build one with `.t-meta` over a `.rule.full`, as above.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Break a long title into two `t-statement` lines yourself.
- **The code frame keeps a 1 px border** (`CodeBlock` sizes its text for it). It is dark in both variants on purpose.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Inter (everything but labels and code) | [`@fontsource-variable/inter`](https://fontsource.org/fonts/inter), already in beatdeck | SIL OFL 1.1 |
| JetBrains Mono (labels, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

Harvested from the accessibility-and-AI talk's `inspector.css` (its palette, dot grid, radii and shadow); the talk's phone frame and overlay classes are not part of the theme. The files in this folder follow the licence of the repository they are in.
