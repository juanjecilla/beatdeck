# beatdeck · Gothic theme

An **illuminated manuscript**. Parchment with aged edges and a double gold frame; **blackletter** lettering; EB Garamond text, in italic for sentences; **rubric red** for emphasis, as a scribe marked the opening of a chapter; numerals in red with a gold shadow, like an illuminated initial; a red rule over a gold one.

![Title, section on a red vellum ground, quote with gold leaf behind it, code, terminal, diagram, furniture on a lapis ground, status; parchment and vigil](../../docs/media/themes/gothic-parchment.png)

## When to use it

- History, literature, medieval and early-modern topics, philosophy, myth, fantasy and tabletop games, "ancient" metaphors for modern things (a spell-book of regular expressions, a grimoire of design patterns).
- A talk with a dry sense of humour that wants a very serious face.
- Both rooms: `parchment` is the manuscript; `vigil` is the same page by candlelight.

**When not:** dense tables, anything in capitals (blackletter capitals are close to unreadable), a deck that must read as plain and neutral.

**Room:** both. Press <kbd>T</kbd> to switch; the choice is remembered per device (`beatdeck-variant`).

## Use it

New talk: `npm run init -- --theme gothic`. It wires the module into `deck/index.tsx`, adds `deck/tones.ts`, mounts the `VariantToggle` and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource/unifrakturcook` and `@fontsource-variable/eb-garamond` must be dependencies of the talk (`npm install @fontsource/unifrakturcook @fontsource-variable/eb-garamond`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the variant's own ground.
export const TONES: Record<string, string> = { '02': 'rubric', '07': 'lapis' };
```

```tsx
<div className="t-eyebrow">Liber primus</div>
<h1 className="t-statement" style={{ fontSize: 200, margin: 0 }}>The Book of Patterns</h1>
<p className="t-editorial" style={{ fontSize: 76 }}>Herein are set down <span className="mark">twenty-three</span> ways to build a thing.</p>
<div className="panel">…</div>   {/* a gold border and an inner hairline */}
<hr className="rule" />          {/* rubric over gold */}
```

## Variants and tones

| Variant | Ground | Ink | Accent (rubric) | Gold |
|---|---|---|---|---|
| `parchment` (default) | vellum `#f1e5c4`, aged edges | iron-gall `#2a1b10` | madder red `#8c1c13` | `#b8892b` |
| `vigil` | brown `#1a120c`, a dark edge | warm cream `#f0e2c0` | pale madder `#e57a67` | `#d9b04a` |

| Tone | Ground | Accent | Use it for |
|---|---|---|---|
| (none) | the variant's own | the variant's own | most scenes |
| `rubric` | red vellum `#6b160f` | gold `#f0cd6a` | a chapter opening, one big number |
| `lapis` | blue vellum `#14306e` | gold `#f0cd6a` | a diagram, a quote |

Tones are dark in both variants (a tone is one scene's own ground).

To rebrand, change `--accent` (the rubric), `--gold`, `--hl` and the ground (`--bg`, `--surface`). If you change `--burn` (the aged edge), update `--burnt` (that colour blended over `--bg` at full strength): `npm run theme:check -- gothic` checks the ink and the accent against it.

## Gotchas

- **Never set blackletter in capitals.** Fraktur capitals are decoration, not letters. Statements are in sentence case; the eyebrow, which is uppercase, is Garamond.
- **Blackletter is wide and has one weight.** UnifrakturCook ships 700 only: no italic, no light. About 16 characters at 200 px, so keep statements to a few words. Never apply `font-style: italic` to it (the browser would slant it).
- **Garamond has a small x-height.** Set sentences larger than you would in a sans; the deck's inline sizes win and the theme cannot enlarge them.
- **The aged edge is a vignette on the stage** (`.stage`, a radial gradient over `--bg`). Text near a corner sits on it, so `theme.json` checks ink, ink-3 and the accent on `--burnt`, its strongest, opaque colour. A deck that paints its own `.stage` background replaces it.
- **The gold frame is the stage's `outline`** (7 px, `double`, 30 px in). It is outside the content area; the chrome sits inside it. Outlines paint above content: keep scene content out of the outer 100 px (the engine's safe margin already does).
- **Gold leaf on parchment is not a text colour** (about 2.7:1). On `parchment` the accent is madder red; `--gold` is only for frames, rules and a numeral's shadow.
- **A panel has a gold border and an inner hairline** (an inset shadow in `--surface` over one in `--hair-strong`): it needs `--surface` to be opaque.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme).
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. Say what a status means in words too, never by colour alone.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| UnifrakturCook (lettering, numerals) | [`@fontsource/unifrakturcook`](https://fontsource.org/fonts/unifrakturcook) | SIL OFL 1.1 |
| EB Garamond (text, labels, chips; regular and italic) | [`@fontsource-variable/eb-garamond`](https://fontsource.org/fonts/eb-garamond) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after medieval manuscripts; it copies no talk and uses no franchise name or mark. The files in this folder follow the licence of the repository they are in.
