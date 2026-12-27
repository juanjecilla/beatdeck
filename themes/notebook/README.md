# beatdeck · Notebook theme

Handwritten notes on **graph paper**. A **blue pen** for the words (Caveat), a **red pen** for emphasis, a **yellow highlighter** with a hand-drawn edge, **sticky notes** for panels, dashed chips. It looks like someone sat down and worked the idea out in front of you.

![Title, section on a yellow note, quote with a highlighter stroke, code, terminal, diagram, furniture on a blue cover, status](../../docs/media/themes/notebook.png)

## When to use it

- Teaching, workshops, live-coding walk-throughs, retrospectives, "how I think about X" talks, anything personal and exploratory.
- Talks about learning, note-taking, design thinking, sketching, algorithms explained step by step.
- Short, human sentences at a large size: the pen font is made for them.

**When not:** dense reference material, long paragraphs of body text (a handwriting font tires the eye), a formal or corporate audience, a dark room.

**Room:** bright. The paper is light and there is no dark variant; in a dark room use the `cover` tone for the scenes that matter, or pick a theme with a night look. (A theme with no variants has no toggle: `init` wires none.)

## Use it

New talk: `npm run init -- --theme notebook`. It wires the module into `deck/index.tsx` and adds `deck/tones.ts`, and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource-variable/caveat` and `@fontsource/patrick-hand` must be dependencies of the talk (`npm install @fontsource-variable/caveat @fontsource/patrick-hand`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the graph paper.
export const TONES: Record<string, string> = { '02': 'sticky', '07': 'cover' };
```

```tsx
<div className="t-eyebrow">Notes, week 3</div>
<h1 className="t-statement" style={{ fontSize: 210, margin: 0 }}>Let's work it out</h1>
<p className="t-editorial" style={{ fontSize: 84 }}>First, <span className="mark">draw the problem</span>.</p>
<div className="panel"><div className="t-meta">Step 1</div>…</div>   {/* a sticky note with a flat shadow */}
<span className="chip on">Done</span> <span className="chip">To do</span>
```

## Tones

There is one look; the tones change the whole stage.

| Tone | Ground | Panels | Ink | Pen (accent) | Use it for |
|---|---|---|---|---|---|
| (none) | graph paper `#fbfaf2` | yellow sticky `#fff2a0` | blue pen `#1b2a6b` | red `#b3261e` | most scenes |
| `sticky` | yellow note `#ffee8a`, a faint grid | pale note `#fffbe3` | blue pen | dark red `#a8231b` | a section opener, the one idea of the talk |
| `cover` | deep blue `#1a2a6c`, a white grid | `#263987` | white pen `#fffaf0` | yellow `#ffe45c` | a contrasting beat: a diagram, a quote, a definition |

To rebrand, change the pen colours: `--ink` (the words), `--accent` (the red pen), `--hl` (the highlighter) and the paper (`--bg`, `--surface`, `--grid`). Then `npm run theme:check -- notebook`: it cascades every tone the way the browser does and fails on any text pair under 4.5:1.

## Gotchas

- **Caveat is small for its size.** Its x-height is low, so set body text a little larger than you would in a sans (the deck's inline sizes win; the theme cannot enlarge them). Use `t-editorial` for sentences and keep paragraphs short.
- **Handwriting is for statements, not for code or labels.** Labels (`t-meta`, `t-eyebrow`, chips) use Patrick Hand, a print-like hand that stays legible small; code is JetBrains Mono.
- **The graph paper is the stage's background** (`.stage`): two 2 px line layers on a 48 px grid. A deck that paints its own `.stage` background replaces it. The lines are faint on purpose; if you raise them, text on them loses contrast and the static check will not see it (it reads the ground colour only).
- **A sticky note is the panel's surface, not a colour change of the text**: the text on it is the same blue pen. The note has no outline, only a flat shadow.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground, including the yellow note (dark set) and the blue cover (near-white set). Say what a status means in words as well, never by colour alone.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme). Caveat is narrow: about 30 characters at 210 px fit on the stage.
- **The highlighter (`.mark`) is a filled stroke**, so it reads in every tone: on `sticky` it is a blue block with yellow ink.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Caveat (statements, sentences, numerals) | [`@fontsource-variable/caveat`](https://fontsource.org/fonts/caveat) | SIL OFL 1.1 |
| Patrick Hand (labels, chips, small text) | [`@fontsource/patrick-hand`](https://fontsource.org/fonts/patrick-hand) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after a school notebook; it copies no talk. The files in this folder follow the licence of the repository they are in.
