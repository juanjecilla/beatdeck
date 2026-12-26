# beatdeck · Bauhaus theme

Geometric and primary. A warm cream ground, near-black ink, **Jost** (a geometric sans), the three primaries (red, yellow, blue), **square panels with a coloured top bar**, **circle-ended chips**, and a three-colour strip along the foot of the stage. Two variants (day, and night on an ink-black ground with a yellow accent) and two tones (`red` and `blue`: the whole stage in a primary).

![Day variant: title, section on red, quote with a yellow highlight, code, terminal, diagram, furniture on blue, status](../../docs/media/themes/bauhaus-day.png)
![Night variant](../../docs/media/themes/bauhaus-night.png)

## When to use it

- Talks about design, architecture, systems, structure: anything where "form follows function" is the point.
- A clear, optimistic look for teaching or a workshop: the bold sans and the primaries read well from the back.
- Decks with a lot of structure (diagrams, steps, panels): the coloured bars and the strip organise the page by themselves.

**When not:** moody, intimate or very long-text talks; brands that own a palette (change the three colours, see below).

**Room:** both. `day` (the default) for bright rooms; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme bauhaus`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font package `@fontsource-variable/jost` is in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'red', '07': 'blue' };
```

```tsx
<div className="t-eyebrow">Form follows function</div>
<h1 className="t-statement" style={{ fontSize: 190, margin: 0 }}>Less, but better</h1>
<p className="t-editorial" style={{ fontSize: 80 }}>Every element has <span className="mark">one job</span>.</p>
<div className="panel"><div className="t-meta">Principle 1</div>…</div>   {/* a square with a coloured top bar */}
<span className="chip on">now</span>   <span className="chip">later</span>
```

## Variants and tones

| | Ground | Ink | Accent |
|---|---|---|---|
| `day` (default) | cream `#efe8d8`, panels `#fbf7ec` | near-black `#141414` | red `#bf2519`; the eyebrow is blue `#1f4fa3` |
| `night` | ink-black `#101216`, panels `#1b1e25` | cream `#f2ecdd` | yellow `#f2b705`; the eyebrow is light blue `#7fa8ff` |

| Tone | Ground | Ink | Accent | Use it for |
|---|---|---|---|---|
| `red` | `#bf2519`, panels `#9b1c12` | cream | cream | a section opener, the one sentence of the talk |
| `blue` | `#1f4fa3`, panels `#173c7e` | cream | yellow `#ffd54a` | a contrasting beat: a diagram, a definition |

To rebrand, change the three primaries: `--c-red`, `--c-yellow`, `--c-blue` (the strip), `--accent` and `--blue` (text), and the two tone grounds. Then `npm run theme:check -- bauhaus`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **The strip is the stage's background** (`.stage`, 14 px along the bottom edge, in the fixed primaries). It is decoration, so it is not checked. A deck that paints its own `.stage` background replaces it, and the red third disappears on the `red` tone by design.
- **Yellow is a fill, not a text colour on cream.** Yellow on the cream ground is 1.7:1 and fails; `.mark` is a yellow block with near-black ink, which reads on every ground. In `night` and the `blue` tone the accent itself is yellow.
- **On the `red` tone the accent is cream**, the same as the ink, so a panel's top bar and a `.rule.accent` are cream there. Emphasis comes from `.mark`, not from colour.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On `red` and `blue` they are near-white tints (mint, cream, white): say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Jost at weight 800 is wide: a long title needs two `t-statement` lines.
- **The code frame keeps its 1 px border** (`CodeBlock` sizes its text for it); the heavier outline is drawn in `box-shadow`.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Jost (everything but code) | [`@fontsource-variable/jost`](https://fontsource.org/fonts/jost) | SIL OFL 1.1 |
| JetBrains Mono (code, the chrome) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after the school's posters and its primary-colour grammar; it copies no talk. The files in this folder follow the licence of the repository they are in.
