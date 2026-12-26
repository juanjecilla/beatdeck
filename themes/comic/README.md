# beatdeck · Comic theme

A comic-book page. **Cream paper** with a Ben-Day halftone in the bottom-right corner, **thick black outlines** on every panel with a hard offset shadow behind it, **Bangers** capitals for headlines, labels and numerals, **Comic Neue** for the words. The headline is red with a black copy behind it. A **noir** variant turns the page black, the ink white and the red deep.

![Colour variant: title, section on yellow, quote with a marker highlight, code, terminal, diagram, furniture on blue, status](../../docs/media/themes/comic-colour.png)
![Noir variant](../../docs/media/themes/comic-noir.png)

## When to use it

- Community talks, workshops, kids and beginners, games, humour, "how it works" explainers, anything that should feel fun and a bit loud.
- Talks about storytelling, UX writing, creative coding, open source culture.
- Big, short statements and big numerals: the hard shadow is made for large type.

**When not:** long paragraphs, dense data, a serious incident review or a legal or financial audience. The look says "play".

**Room:** both. `colour` (the default) for bright rooms; `noir` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `noir` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme comic`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource/bangers` and `@fontsource/comic-neue` must be dependencies of the talk (`npm install @fontsource/bangers @fontsource/comic-neue`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the cream paper.
export const TONES: Record<string, string> = { '02': 'pow', '07': 'sky' };
```

```tsx
<div className="t-eyebrow">Issue #7</div>
<h1 className="t-statement" style={{ fontSize: 220, margin: 0 }}>Kapow! It ships</h1>
<p className="t-editorial" style={{ fontSize: 70 }}>Every panel is <span className="mark">one idea</span>.</p>
<div className="panel"><div className="t-meta">Panel 1</div>…</div>   {/* an inked card with a hard shadow */}
<span className="chip on">Boom</span> <span className="chip">Zap</span>
```

## Variants and tones

| | Page | Panels | Ink | Headline | Hard shadow |
|---|---|---|---|---|---|
| `colour` (default) | cream `#fff7dc` | white | near-black `#141414` | red `#c8101a` | black |
| `noir` | `#0e0e0e` | `#1b1b1b` | white `#f6f6f6` | coral `#ff5a5a` | deep red `#7d0c15` |

| Tone | Ground | Panels | Ink | Headline | Use it for |
|---|---|---|---|---|---|
| `pow` | yellow `#ffd400`, red halftone | pale yellow `#fff3a6` | near-black | dark red `#9b0a12` | a section opener, the one loud panel of the talk |
| `sky` | blue `#1450b4`, white halftone | `#0f3f8f` | white | yellow `#ffd400` | a contrasting beat: a diagram, a definition, a quote |

To rebrand, change the two inks: `--accent` (headline), `--hl` (the marker) and `--shade` (the hard shadow), plus the two tone grounds. Then `npm run theme:check -- comic`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1.

## Gotchas

- **Red on yellow is 3.9:1**, so the `pow` tone uses a darker red for text (`#9b0a12`). Do not reuse the `colour` red there.
- **The hard shadow is only on `t-statement` and `t-numeral`**, and as the panel's shadow. It is a `text-shadow` or a `box-shadow`, so it is decoration and not checked; do not copy it to small type, where it reads as a blur.
- **Bangers has one weight (400) and no real lowercase**: its letters are capitals at two sizes. Do not ask for bold, and write headlines in whatever case you like: they come out as capitals.
- **The halftone is the stage's background** (`.stage`): a layer of dots with a ground-coloured gradient over most of it. A deck that paints its own `.stage` background replaces it. Each tone has its own dot colour.
- **`.mark` is a filled marker, not a colour change**: the text inside is the marker's own ink, so it reads on the fill in every variant and tone.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On `pow` they are near-black tints and on `sky` near-white ones: say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Bangers is condensed: about 26 characters at 220 px fit on the stage.
- **The code frame keeps its 1 px border** (`CodeBlock` sizes the frame for it); the ring and the hard shadow are drawn in `box-shadow`.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Bangers (headlines, labels, numerals) | [`@fontsource/bangers`](https://fontsource.org/fonts/bangers) | SIL OFL 1.1 |
| Comic Neue (the words; 400 and 700) | [`@fontsource/comic-neue`](https://fontsource.org/fonts/comic-neue) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after the printed comic page; it copies no title, character or publisher's mark. The files in this folder follow the licence of the repository they are in.
