# beatdeck · Chalkboard theme

A **classroom board**. White chalk on green slate, a few dust smudges, a wooden frame, panels ruled by hand with one uneven corner, a broken chalk line for a rule. Its bright twin is a **whiteboard**: dark marker, an aluminium rim.

![Title, section on a black board, quote with a chalk highlight, code, terminal, diagram, furniture on a blue slate, status; chalk and marker](../../docs/media/themes/chalkboard-chalk.png)

## When to use it

- Teaching: workshops, lessons, bootcamps, "let me explain it on the board" talks, onboarding sessions, anything with a worked example.
- Talks for or about kids, school, learning, maths and science.
- Warm, informal rooms where a slide that looks like it was written on the spot is a feature.

**When not:** a formal or corporate audience, dense reference tables, a brand with its own strict identity.

**Room:** both. `chalk` (the default) is a dark room theme; `marker` is for bright rooms. Press <kbd>T</kbd> to switch; the choice is remembered per device (`beatdeck-variant`).

## Use it

New talk: `npm run init -- --theme chalkboard`. It wires the module into `deck/index.tsx`, adds `deck/tones.ts`, mounts the `VariantToggle` and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource/caveat-brush` and `@fontsource/kalam` must be dependencies of the talk (`npm install @fontsource/caveat-brush @fontsource/kalam`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the variant's own board.
export const TONES: Record<string, string> = { '02': 'black', '07': 'blue' };
```

```tsx
<div className="t-eyebrow">Lesson 3</div>
<h1 className="t-statement" style={{ fontSize: 220, margin: 0 }}>Let's work it out</h1>
<p className="t-editorial" style={{ fontSize: 80 }}>First, <span className="mark">draw the problem</span>.</p>
<div className="panel">…</div>   {/* a box ruled by hand */}
<span className="chip on">Done</span> <span className="chip">To do</span>
```

## Variants and tones

| Variant | Board | Ink | Accent | Frame |
|---|---|---|---|---|
| `chalk` (default) | green slate `#1f3b33` | chalk white `#f5f2e6` | yellow `#ffd966` | wood `#7a5430` |
| `marker` | whiteboard `#f6f7f4` | marker black `#141b2d` | blue `#0a55c8` | aluminium `#aeb5c1` |

| Tone | Board | Accent | Use it for |
|---|---|---|---|
| (none) | the variant's own | the variant's own | most scenes |
| `black` | black `#141414`, a grey frame | orange chalk `#ff9f5a` | a section opener, one number |
| `blue` | blue slate `#19324f`, wood frame | pale yellow `#ffe28a` | a diagram, a definition |

Tones are dark in both variants (a tone is one scene's own board).

To rebrand, change `--accent` (the chalk), `--hl` (the highlight), `--bg`/`--surface` (the board) and `--rim` (the frame). Then `npm run theme:check -- chalkboard`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1.

## Gotchas

- **Chalk is thin.** Caveat Brush is a brush hand with a low x-height; set sentences larger than you would in a sans (the deck's inline sizes win; the theme cannot enlarge them). Use `t-editorial` (Kalam) for sentences, `t-statement` for a few words.
- **Handwriting is for statements, not for code or labels.** Labels (`t-meta`, chips) use Kalam, code is JetBrains Mono.
- **The smudges and the frame belong to the stage** (`.stage`: three radial gradients and an inset `box-shadow`). A deck that paints its own `.stage` background or shadow replaces them. The smudges are fainter than `--surface`, so the check that covers text on the surface covers them too.
- **The glow around the lettering** (`text-shadow` with `--dust`) is decoration and is off in `marker`. It does not change the contrast the check reads.
- **A panel's corners are uneven on purpose** (`border-radius` with different values). It reads as ruled by hand; set `--radius` and override `.panel` if you want squares.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): about 28 characters at 220 px.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every board. Say what a status means in words too, never by colour alone.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Caveat Brush (lettering, numerals, eyebrows) | [`@fontsource/caveat-brush`](https://fontsource.org/fonts/caveat-brush) | SIL OFL 1.1 |
| Kalam (words, labels, chips) | [`@fontsource/kalam`](https://fontsource.org/fonts/kalam) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after a classroom board; it copies no talk. The files in this folder follow the licence of the repository they are in.
