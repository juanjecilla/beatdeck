# beatdeck · Starfield theme

A space-black stage with a sparse **starfield**, off-white type, **one yellow used as a highlighter**, and a cold blue for the line that opens a scene. Panels are data pads (a hairline card with a yellow bar on its left edge). One look, and one tone: `paper`, a light stage for the beats that need a white ground (logos, screenshots, a wall of frameworks). It needs no font package.

![Starfield: title, section on paper, quote with a highlighter, code, terminal, diagram, furniture on paper, status](../../docs/media/themes/starfield.png)

## When to use it

- Talks with a story and a stance: a debate, a manifesto, a launch, "the state of X". Big off-white statements on black, one yellow phrase per slide.
- Keynote-style rooms: dark, projected, with a big screen and a big audience.
- Decks that mix dark beats with a few beats that must be white (logos and screenshots look wrong on black): that is what the `paper` tone is for.

**When not:** dense reference material or documents read on paper (use editorial `paper` or swiss), bright rooms with a weak projector (black on a washed-out screen loses its stars and its contrast), brands that own a palette.

**Room:** dark. There is no day variant on purpose: for a bright room use the `paper` tone on every scene, or pick another theme.

## Use it

New talk: `npm run init -- --theme starfield`. It wires the module into `deck/index.tsx`, writes `deck/tones.ts` and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). Inter and JetBrains Mono are already in beatdeck: nothing to install.

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the black stage.
export const TONES: Record<string, string> = { '07': 'paper', '08': 'paper' };
```

```tsx
<div className="t-eyebrow">A long time ago</div>
<h1 className="t-statement" style={{ fontSize: 190, margin: 0 }}>Frameworks <span className="mark">fight</span></h1>
<p className="t-editorial" style={{ fontSize: 80 }}>One yellow phrase per slide, <span className="mark">never two</span>.</p>
<div className="panel"><div className="t-meta">Round 1</div>…</div>
```

## Tones

| Tone | Ground | Ink | Use it for |
|---|---|---|---|
| (none) | space black `#050507`, panels `#0f1015` | off-white `#f4f2ea` | everything |
| `paper` | warm paper `#f2efe6`, panels white | near-black `#0b0b0c` | logos, screenshots, a wall of frameworks, a quote to read in daylight |

On `paper` the accent is the ink itself: yellow on a white ground is 1.2:1 and cannot be text. Emphasis there is still the yellow highlighter (`.mark`), which carries near-black ink on a yellow fill and reads on both grounds.

## Gotchas

- **Yellow is a highlighter, not a text colour on paper.** `--accent` is yellow on the black stage and near-black on `paper`; the fill `--hl` (always yellow) and its ink `--hl-ink` are what `.mark`, `.chip.on` and `.rule.accent` use. Keep new emphasis on those, or the paper tone loses it.
- **The stars are the stage's background** (`.stage`): six faint dots with unrelated tile sizes. They are decoration, so they are not checked, and the `paper` tone switches them off. A deck that paints its own `.stage` background replaces them.
- **The opening line is blue** (`.t-eyebrow`, `--blue`). On `paper` it darkens to `#0a6a80`; both are checked on the ground and on the panels.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on both grounds. Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Break a long title into two `t-statement` lines yourself.
- **What the talk had and this theme leaves out:** the perspective crawl, the loading bar and the full-bleed photo layers. They are slide-specific motion and media, not art direction, and they stay in the talk.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Inter (everything but labels and code) | [`@fontsource-variable/inter`](https://fontsource.org/fonts/inter), already in beatdeck | SIL OFL 1.1 |
| JetBrains Mono (labels, code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

Harvested from a talk's `devwars.css` (its colours, type weights and highlighter). The theme is named by its look and uses no film names, logos or marks. The files in this folder follow the licence of the repository they are in.
