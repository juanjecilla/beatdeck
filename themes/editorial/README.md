# beatdeck · Editorial theme

A long-read magazine. A near-black ground, warm off-white ink, **one coral accent**. Headlines are Space Grotesk with **the one word that matters in Fraunces italic light**; quotes and numerals are Fraunces light; labels are mono capitals. Two variants (night, paper) and one tone (coral, a full-coral ground for a section opener).

![Night variant: title, section on coral, quote, code, terminal, diagram, furniture on coral, status](../../docs/media/themes/editorial-night.png)
![Paper variant](../../docs/media/themes/editorial-paper.png)

## When to use it

- Talks that tell a story or make an argument in sentences: culture, design, accessibility, writing, product thinking, a keynote.
- One idea per scene, a quote, a number set in a big serif. The italic word is the voice of the deck.
- Code on a warm dark frame, in both variants.

**When not:** dense tables and dashboards (the type is made for few words), playful or retro talks, brands that already own a palette (change `--accent`, see below).

**Room:** both. `night` (the default, the look as designed) for dark rooms and streams; `paper` (key **T**) for bright rooms and projectors. The kit remembers the choice per browser.

## Use it

New talk: `npm run init -- --theme editorial`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). Install the fonts with `npm install @fontsource-variable/space-grotesk @fontsource-variable/fraunces`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the base ground.
export const TONES: Record<string, string> = { '02': 'coral', '05': 'coral' };
```

```tsx
<h1 className="t-statement" style={{ fontSize: 168, margin: 0 }}>Accessible by <em>default</em></h1>
<p className="t-editorial" style={{ fontSize: 88 }}>A theme is not a <span className="mark">colour swap</span>.</p>
<div className="t-eyebrow">// 02 · the argument</div>
<div className="glyph" style={{ fontSize: 1400 }}>“</div>      {/* optional: a giant faded glyph behind a cover (inside <StagePicture>) */}
```

## Variants and tones

| | Ground | Ink | Accent |
|---|---|---|---|
| `night` (default) | `#0a0a0a` | warm off-white `#f5f1e8` | coral `#ff6d52` |
| `paper` | warm paper `#f5f1e8` | near-black `#14110d` | deep coral `#b5301a` |

| Tone | Ground | Ink | Use it for |
|---|---|---|---|
| `coral` | `#ff6d52` | near-black | a section opener, the one sentence of the talk |

To rebrand, change `--accent` and `--accent-strong` in the plain `:root` (night) and in `paper`, and the `coral` tone's `--bg`; then `npm run theme:check -- editorial`. It cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **Fraunces draws the digit `1` like a lowercase `l`.** "a11y" reads "ally". Set such words in the sans: `<span style={{ fontFamily: 'var(--font-sans)' }}>a11y</span>`.
- **One italic word per headline.** `em` inside `.t-statement` or `.t-editorial` is the device; a second one dilutes it.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Break a long title into two `t-statement` lines yourself.
- **On the coral tone the accent is near-black**, the same as the ink. Emphasis there comes from the italic, not from colour.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On coral only near-black reads, so the three are three dark tints: say what a status means in words as well, never by its colour alone.
- **The glyph is decoration.** Render it inside `<StagePicture>` (hidden from assistive technology) and keep it behind the content.
- **The code frame keeps a 1 px border** (`CodeBlock` sizes its text for it). The frame is dark in both variants on purpose.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Space Grotesk (headlines, body) | [`@fontsource-variable/space-grotesk`](https://fontsource.org/fonts/space-grotesk) | SIL OFL 1.1 |
| Fraunces (the italic word, quotes, numerals) | [`@fontsource-variable/fraunces`](https://fontsource.org/fonts/fraunces) | SIL OFL 1.1 |
| JetBrains Mono (labels, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

Harvested from the Slidev accessibility talk's `style.css`, which loaded the same three families from a CDN; here they are local. The files in this folder follow the licence of the repository they are in.
