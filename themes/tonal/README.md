# beatdeck · Tonal theme

Soft **tonal surfaces** and **big rounded containers**. Depth comes from tone, not from outlines or shadows: a panel is a slightly deeper tint of the ground, a chip is a pill, the rule is a rounded bar, emphasis is a tonal highlight. One teal seed, Roboto Flex at weights 400 to 800, and a deep teal-slate frame for code with lavender keywords. It is the look of a modern product UI, so it feels at home on a talk about apps, design systems or developer tools.

![Day variant: title, section on mint, quote with a tonal highlight, code, terminal, diagram, furniture on slate, status](../../docs/media/themes/tonal-day.png)
![Night variant](../../docs/media/themes/tonal-night.png)

## When to use it

- Product and app talks, design-system and UI engineering talks, mobile (Android and Compose), developer-experience and tooling talks.
- Decks with many small pieces of information: chips, cards and states read well as rounded, tinted containers.
- A calm default for an audience you do not know: nothing shouts, everything is legible.

**When not:** a talk that wants an opinion in its look (print, retro, brutal): this one is deliberately neutral. Very dense tables, where the tinted panels give less separation than a rule would.

**Room:** both. `day` (the default) for bright rooms; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme tonal`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font package `@fontsource-variable/roboto-flex` must be a dependency of the talk (`npm install @fontsource-variable/roboto-flex`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'container', '07': 'inverse' };
```

```tsx
<div className="t-eyebrow">Release 4.2</div>
<h1 className="t-statement" style={{ fontSize: 190, margin: 0 }}>Small, calm, tonal</h1>
<p className="t-editorial" style={{ fontSize: 76 }}>Depth from <span className="mark">tone, not outlines</span>.</p>
<div className="panel"><div className="t-meta">Step 1</div>…</div>   {/* a rounded, tinted container */}
<span className="chip on">Selected</span> <span className="chip">Outlined</span>
```

## Variants and tones

| | Ground | Panels | Ink | Accent | Highlight (`.mark`, `.chip.on`) |
|---|---|---|---|---|---|
| `day` (default) | `#f4faf7` | `#e1eee9` | `#161d1b` | teal `#00655a` | `#c5e8df` with `#05201b` |
| `night` | `#0d1412` | `#1a2522` | `#dde6e2` | mint `#7fd8c8` | `#2b4a43` with `#d3f3eb` |

| Tone | Ground | Panels | Ink | Use it for |
|---|---|---|---|---|
| `container` | mint `#b7e6db` | `#d5f1e9` | near-black teal | a section opener, the one sentence of the talk |
| `inverse` | slate `#29322f` | `#36413d` | pale mint-white | a contrasting beat: a diagram, a quote, a definition |

To rebrand, change the seed: `--accent`, `--accent-strong`, `--sel`, `--sel-ink`, the surface tints (`--bg`, `--surface`) and the two tone grounds. Then `npm run theme:check -- tonal`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1.

## Gotchas

- **A panel has no outline.** It is told apart from the ground by tone only (`--border: 0px`, `--frame: transparent`), so on a projector with poor contrast a panel on a pale ground can almost vanish. If your room is bright and the beamer is dim, put the content in the ground and use panels sparingly, or use `night`.
- **The chip keeps a 1 px outline** (`--hair-strong`); the selected chip (`.chip.on`) swaps it for the tonal fill. The state is carried by the fill and by the label, so say what is selected in words too.
- **The soft circle in the bottom-right corner** is the stage's background (`.stage`), a decoration. A deck that paints its own `.stage` background replaces it; the `container` tone switches it off.
- **`.mark` is a filled highlight, not a colour change**: the text inside is the highlight's own ink, so it reads on the fill in every variant and tone.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On `container` they are near-black tints. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Roboto Flex at 700 is regular width: about 24 characters at 190 px fit on the stage.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Roboto Flex (everything but code) | [`@fontsource-variable/roboto-flex`](https://fontsource.org/fonts/roboto-flex) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after the idea of tonal surfaces in contemporary product design; it copies no talk and no design system's assets. The files in this folder follow the licence of the repository they are in.
