# beatdeck · Ops theme

An **operations console**. A near-black ground with a faint grid; cards with a hairline border and a bright head line; chips with an **LED**; large numbers in tabular **Geist Mono**; a rule that is a short bright bar over a long hairline. It looks like the screen you watch during an incident.

![Title, section on an incident ground, quote, code, terminal, diagram, furniture on a recovery ground, status; night and day](../../docs/media/themes/ops-night.png)

## When to use it

- SRE, observability, platform, infrastructure, security, data and DevOps talks; incident reviews and post-mortems; CI/CD and release stories; anything with numbers, statuses and a timeline.
- Dashboards and diagrams shown full-screen: the grid and the hairlines are made for boxes and arrows.
- Both rooms: `night` is the dark console; `day` is a light one for a bright room.

**When not:** a talk that is about people or feelings rather than systems; long prose; a deck that wants warmth.

**Room:** both. Press <kbd>T</kbd> to switch; the choice is remembered per device (`beatdeck-variant`).

## Use it

New talk: `npm run init -- --theme ops`. It wires the module into `deck/index.tsx`, adds `deck/tones.ts`, mounts the `VariantToggle` and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` must be dependencies of the talk (`npm install @fontsource-variable/geist @fontsource-variable/geist-mono`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the variant's own ground.
export const TONES: Record<string, string> = { '02': 'incident', '07': 'recovery' };
```

```tsx
<div className="t-eyebrow">// Post-mortem</div>
<h1 className="t-statement" style={{ fontSize: 200, margin: 0 }}>What went wrong</h1>
<div className="t-numeral" style={{ fontSize: 220 }}>99.95%</div>   {/* tabular mono, in the accent */}
<div className="panel">…</div>                                      {/* hairline card, bright head line */}
<span className="chip on">healthy</span> <span className="chip">degraded</span>   {/* an LED, then the word */}
```

## Variants and tones

| Variant | Ground | Card | Ink | Accent |
|---|---|---|---|---|
| `night` (default) | near-black `#0b0f14` | `#121922` | `#e6edf5` | cyan `#4cc9f0` |
| `day` | light grey `#eef1f5` | white | `#0f1722` | blue `#0a6a9c` |

| Tone | Ground | Accent | Use it for |
|---|---|---|---|
| (none) | the variant's own | the variant's own | most scenes |
| `incident` | deep red `#3a0d12` | amber `#ffb347` | the moment it broke; a severity banner |
| `recovery` | deep green `#0a2a1c` | green `#5ef0a0` | the fix, the all-clear, the lessons |

Tones are dark in both variants (a tone is one scene's own ground).

To rebrand, change `--accent` (the head line, the LED, the numerals), `--bg`/`--surface` and the status trio. Then `npm run theme:check -- ops`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1.

## Gotchas

- **Status is the point, so check it on the ground it sits on.** `--ok`, `--warning` and `--fault` are re-picked for every ground and the check covers each pair. On the `incident` tone the fault colour is white (red on red cannot pass); say what a status means in words, never by colour alone.
- **The LED is decoration.** A `.chip` draws a round dot (`::before`) in `--ink-3`, or in the accent with a glow on `.chip.on`; it carries no meaning the label does not.
- **Numbers are mono and tabular** (`t-numeral`): columns of figures line up. Geist Mono digits are narrower than a display face; set them large.
- **The grid belongs to the stage** (`.stage`, two 1 px gradients on a 60 px pitch, 4.5 to 5 % opaque). A deck that paints its own `.stage` background replaces it. The lines are far fainter than `--surface`, so the check that covers text on the surface covers them too.
- **Labels are uppercase mono** (`t-meta`, `t-eyebrow`, chips): keep them to a few words.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): about 26 characters at 200 px.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Geist (statements, sentences) | [`@fontsource-variable/geist`](https://fontsource.org/fonts/geist) | SIL OFL 1.1 |
| Geist Mono (labels, numbers, code) | [`@fontsource-variable/geist-mono`](https://fontsource.org/fonts/geist-mono) | SIL OFL 1.1 |

A new look written for this collection, after monitoring consoles; it copies no talk and no product's interface. The files in this folder follow the licence of the repository they are in.
