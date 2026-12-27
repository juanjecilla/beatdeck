# beatdeck · Gazette theme

A newspaper front page. Newsprint, black ink, **Playfair Display** headlines, a text serif (Source Serif 4) for the sentences, **double rules**, square panels with a double rule on top, a **masthead rule** under the chrome, and one oxblood red. Emphasis is an italic with a rule under it, like a pull quote. Two variants (day on newsprint, and night: the late edition, with an amber accent) and one tone (`red`, a breaking-news banner).

![Day variant: title, section on red, quote with an italic mark, code, terminal, diagram, furniture on red, status](../../docs/media/themes/gazette-day.png)
![Night variant](../../docs/media/themes/gazette-night.png)

## When to use it

- Talks about media, publishing, journalism, history, law, politics, research, anything told as "the facts of the case".
- A serious, literate tone for a keynote or a retrospective: headlines carry the argument.
- Decks with quotes, dates, numbers and sources: the serif and the rules make them look cited.

**When not:** playful or product-demo talks, dense UI screenshots, very small type (high-contrast serifs thin out at small sizes on a weak projector: keep sentences at 56 px or more).

**Room:** both. `day` (the default) for bright rooms; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## Use it

New talk: `npm run init -- --theme gazette`. It wires the module into `deck/index.tsx`, adds the variant toggle and `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource-variable/playfair-display` and `@fontsource-variable/source-serif-4` are in beatdeck's `package.json`.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the newsprint.
export const TONES: Record<string, string> = { '02': 'red', '07': 'red' };
```

```tsx
<div className="t-eyebrow">Special report</div>
<h1 className="t-statement" style={{ fontSize: 170, margin: 0 }}>The long decade</h1>
<p className="t-editorial" style={{ fontSize: 76 }}>What the numbers hid, <span className="mark">and who read them</span>.</p>
<div className="panel"><div className="t-meta">Exhibit A</div>…</div>   {/* a column box with a double rule on top */}
<div className="rule" />   {/* a double rule: thick over thin */}
```

## Variants and tones

| | Ground | Ink | Accent |
|---|---|---|---|
| `day` (default) | newsprint `#efe9dc`, panels `#f8f4ea` | `#16130f` | oxblood `#8c1c13` |
| `night` | `#14120f`, panels `#1e1b16` | `#f0e9d8` | amber `#e5b95c` |

| Tone | Ground | Ink | Accent | Use it for |
|---|---|---|---|---|
| `red` | `#8c1c13`, panels `#6e150e` | cream `#fff5e6` | pale gold `#ffe3a3` | a section opener, breaking news, the one sentence of the talk |

To rebrand, change `--accent` (and the `red` tone's ground) in `gazette.css`, then `npm run theme:check -- gazette`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas

- **The masthead rule is the stage's background** (`.stage`: a 3 px line over a 1 px line at y = 80 px, 60 px in from each side). It sits between the chrome and the 100 px safe margin, so content never touches it. A deck that paints its own `.stage` background replaces it.
- **`--font-sans` is a serif here.** The token keeps its name across themes; the sentences and labels are Source Serif 4, the headlines Playfair Display (`--font-display`), and only code and the chrome are mono.
- **The numeral is set in lining figures** (`font-variant-numeric: lining-nums`), so `02` is as tall as a capital and not an old-style figure.
- **Emphasis is italic plus a rule, in the accent colour.** There is no highlighter; on the `red` tone the accent is pale gold, so it reads there too.
- **Double rules are borders**: `.rule` is a 4 px line over a 1 px line (8 px in total); `.panel` has a 6 px `double` top border. Both follow the ink, so they invert in `night` and on `red`.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. On `red` they are near-white tints (mint, cream, white): say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Playfair at 800 is wide: a long headline needs two `t-statement` lines.
- **The code frame keeps its 1 px border** (`CodeBlock` sizes its text for it); the second, outer line is drawn in `box-shadow`.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Playfair Display (headlines, numerals, quotes) | [`@fontsource-variable/playfair-display`](https://fontsource.org/fonts/playfair-display) | SIL OFL 1.1 |
| Source Serif 4 (sentences, labels) | [`@fontsource-variable/source-serif-4`](https://fontsource.org/fonts/source-serif-4) | SIL OFL 1.1 |
| JetBrains Mono (code, the chrome) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after a newspaper front page; it copies no talk and no masthead. The files in this folder follow the licence of the repository they are in.
