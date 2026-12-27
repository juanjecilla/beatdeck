# beatdeck · Aurora theme

**Frosted glass** floating over soft **aurora glows** in teal, violet and blue. Panels are translucent with a blur behind them and a thin bright edge; the rule is a small gradient bar; the type is Outfit, geometric and friendly. **Text is never a gradient**: it is a flat colour on the ground, so every pair is checkable.

![Title, section, quote, code, terminal, diagram, furniture on a teal ground, status; night and day](../../docs/media/themes/aurora-night.png)

## When to use it

- Product and design talks, launch-style keynotes, AI and "future of" talks, anything that wants to feel calm, modern and a little luminous.
- Short statements and a few big numbers per scene; the glows reward empty space.
- Both rooms: `night` (the default) is a deep indigo; `day` is the same lights, pastel, on a pale ground.

**When not:** dense tables and long reference text (glass panels over glows lower the margin for error), a projector that washes out dark colours (use `day`), a brand with a strict flat colour system.

**Room:** both. Press <kbd>T</kbd> to switch; the choice is remembered per device (`beatdeck-variant`).

## Use it

New talk: `npm run init -- --theme aurora`. It wires the module into `deck/index.tsx`, adds `deck/tones.ts`, mounts the `VariantToggle` and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font package `@fontsource-variable/outfit` must be a dependency of the talk (`npm install @fontsource-variable/outfit`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the variant's own ground.
export const TONES: Record<string, string> = { '02': 'violet', '07': 'teal' };
```

```tsx
<div className="t-eyebrow">Launch</div>
<h1 className="t-statement" style={{ fontSize: 230, margin: 0 }}>Calm technology</h1>
<p className="t-editorial" style={{ fontSize: 78 }}>Software that <span className="mark">stays out of the way</span>.</p>
<div className="panel">…</div>   {/* frosted glass: blur, a bright edge, a soft shadow */}
<span className="chip on">New</span>
```

## Variants and tones

| Variant | Ground | Glass | Ink | Accent | Lights |
|---|---|---|---|---|---|
| `night` (default) | indigo `#0a0e1f` | white 7 % | `#f1f4ff` | mint `#7ee8d6` | teal, violet and blue, dark and soft |
| `day` | pale `#f2f5ff` | white 62 % | `#141a33` | deep teal `#005a4f` | the same three, pastel |

| Tone | Ground | Accent | Use it for |
|---|---|---|---|
| (none) | the variant's own | the variant's own | most scenes |
| `violet` | deep violet `#1b1048`, stronger lights | lilac `#d2c3ff` | a section opener, one big number |
| `teal` | deep teal `#04282d` | mint `#8ff0de` | a calm beat: a quote, a definition |

Tones are dark in both variants (a tone is a scene's own ground, so it does not follow the variant), and the status colours are re-picked on every ground.

To rebrand, change `--accent`, `--violet` (the second end of the rule) and the three `--peak-*` colours; the glows follow them. Then `npm run theme:check -- aurora`: it checks ink, ink-3 and the accent against **each glow's brightest point** (`--peak-teal`, `--peak-violet`, `--peak-blue`) as well as the ground, so text that lands on a glow still passes.

## Gotchas

- **The glows are the stage's background** (`.stage`, three radial gradients). A deck that paints its own `.stage` background replaces them. Keep them behind text: the static check reads the brightest point of each glow, so a glow that is stronger than its `--peak-*` token is invisible to it.
- **Glass needs something to blur.** `.panel` uses `backdrop-filter`; over a flat ground it looks like a faint tint. That is correct; the glow gives it life.
- **`backdrop-filter` and print/PDF.** Browsers print it inconsistently; the exported PDF flattens glass to its tint. Check the PDF of a deck you will hand out.
- **A translucent surface is read as it sits on the ground.** `--surface` is rgba; `theme:check` composites it on `--bg` (and the peaks cover the glow case). Do not stack glass on glass with text between: the check cannot see it.
- **No gradient text, on purpose.** A gradient clip makes the contrast depend on where the letters land, which no static check can promise, and it breaks in high-contrast mode. The rule bar and the halo are decoration; the words are flat.
- **The halo** (`text-shadow` on statements and numerals) is decoration only: it is off on `day`.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): about 26 characters at 230 px.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. Say what a status means in words too, never by colour alone.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Outfit (everything but code) | [`@fontsource-variable/outfit`](https://fontsource.org/fonts/outfit) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection; it copies no talk. The files in this folder follow the licence of the repository they are in.
