# beatdeck · Dossier theme

A typed case file. Cream paper with three **punched holes** down the left edge, typewriter black ink (**Courier Prime** for the text, **Special Elite** for the big words), a boxed form panel with a hard paper shadow, rows of typed dots for rules, and a red **rubber stamp** for emphasis. Two variants (`paper`, and `night`: the same file under a desk lamp, cream ink on a dark desk) and one tone (`manila`, a folder-coloured page for a divider).

![Paper variant: title, section on manila, quote with a stamp, code, terminal, diagram, furniture on manila, status](../../docs/media/themes/dossier-paper.png)
![Night variant](../../docs/media/themes/dossier-night.png)

## When to use it

- Talks that investigate: post-mortems, incident reviews, security stories, history, debugging "case files", anything with evidence, exhibits and a verdict.
- Decks built from short typed sentences: the typewriter slows the reader down on purpose.
- A section structure that works like a folder: `manila` pages are the dividers.

**When not:** dense technical slides (monospace text is wide: about 45 characters fit on a 64 px line), image-heavy decks, and talks that should feel modern or clean.

**Room:** both. `paper` (the default) for bright rooms; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme dossier`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource/courier-prime` and `@fontsource/special-elite` are in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed stays on cream paper.
export const TONES: Record<string, string> = { '02': 'manila', '07': 'manila' };
```

```tsx
<div className="t-eyebrow">Case file 0412</div>
<h1 className="t-statement" style={{ fontSize: 170, margin: 0 }}>The outage</h1>
<p className="t-editorial" style={{ fontSize: 64 }}>The cause was <span className="mark">not the deploy</span>.</p>
<div className="panel">…</div>     {/* a boxed form with a paper shadow */}
<div className="rule" />           {/* typed dots */}
```

## Variants and tones

| | Paper | Ink | Stamp |
|---|---|---|---|
| `paper` (default) | cream `#eadfc4`, forms `#f7f1e1` | typewriter black `#1b1a17` | red `#b3261e` |
| `night` | dark desk `#1b1914`, forms `#26231c` | cream `#efe6cf` | salmon `#ff7a66` |

| Tone | Page | Ink | Stamp | Use it for |
|---|---|---|---|---|
| `manila` | folder colour `#dcc283`, forms `#ecdba8` | black | dark red `#8e1a10` | a section divider; on `night` it is the one lit page |

To rebrand, change `--accent` and `--bg` in `dossier.css` (and the `night` block), then `npm run theme:check -- dossier`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **The punched holes are the stage's own paint** (`.stage`: three radial gradients at x = 54 px, in `--desk` and `--hole`). They sit outside the 100 px safe margin. A deck that paints its own `.stage` background replaces them.
- **`.mark` is a rubber stamp, and an inline-block**: a red box, upper case, rotated 2°. It never wraps, so keep it to a short phrase that fits the rest of its line; a long one jumps to its own line (as in the preview) or overflows.
- **`--font-sans` is a typewriter here.** The token keeps its name across themes; sentences and labels are Courier Prime, the big words Special Elite (`--font-display`, one weight, 400: do not bold it), and only code and the chrome use the engine's mono.
- **Special Elite is rough on purpose**: its edges are worn. It needs size to read (set statements at 100 px or more) and is only used for statements and numerals, never for sentences.
- **The code frame is a carbon-black block** in both variants; on `paper` it is a dark block on a light page.
- **Status colours** (`--ok`, `--warning`, `--fault`) are dark on paper and manila, light on `night`; each set is checked on its ground. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): a long title needs two `t-statement` lines.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Courier Prime (sentences, labels) | [`@fontsource/courier-prime`](https://fontsource.org/fonts/courier-prime) | SIL OFL 1.1 |
| Special Elite (statements, numerals) | [`@fontsource/special-elite`](https://fontsource.org/fonts/special-elite) | **Apache-2.0** (the one non-OFL font in the collection; it allows redistribution with its notice, which the package carries) |
| JetBrains Mono (code, the chrome) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after typed case files; it copies no document, no agency and no logo. The files in this folder follow the licence of the repository they are in.
