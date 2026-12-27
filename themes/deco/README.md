# beatdeck · Deco theme

**Art Deco, 1925.** Black lacquer and gold leaf. A sunburst fan opens from the top centre and fades out; the stage is matted behind a double gold line; panels have a double gold border; the rule is a thick line over a thin one; every corner is square. Lettering is **Limelight**, labels are wide-set **Josefin Sans** capitals.

![Title, section on an emerald ground, quote with a gold highlight, code, terminal, diagram, furniture on a ruby ground, status; noir and ivory](../../docs/media/themes/deco-noir.png)

## When to use it

- Launches, galas, awards, finance and luxury, design and architecture talks, history of the 1920s and 30s, anything that wants to feel expensive and ceremonial.
- A few words per scene at a large size: the fan and the frame reward empty space.
- Both rooms: `noir` is the grand dark look; `ivory` is cream paper with black ink and bronze for the gold.

**When not:** dense tables or long sentences (Limelight is a display face), small text on the gold rays, a deck that must stay neutral.

**Room:** both. Press <kbd>T</kbd> to switch; the choice is remembered per device (`beatdeck-variant`).

## Use it

New talk: `npm run init -- --theme deco`. It wires the module into `deck/index.tsx`, adds `deck/tones.ts`, mounts the `VariantToggle` and keeps no other theme's fonts. An existing deck: [themes/README.md → Use a theme](../README.md#use-a-theme). The font packages `@fontsource/limelight` and `@fontsource-variable/josefin-sans` must be dependencies of the talk (`npm install @fontsource/limelight @fontsource-variable/josefin-sans`).

```ts
// deck/tones.ts: scene id → tone. A scene that is not listed keeps the variant's own ground.
export const TONES: Record<string, string> = { '02': 'emerald', '07': 'ruby' };
```

```tsx
<div className="t-eyebrow">The grand opening</div>
<h1 className="t-statement" style={{ fontSize: 200, margin: 0 }}>The Golden Age</h1>
<p className="t-editorial" style={{ fontSize: 72 }}>An evening of <span className="mark">design and ambition</span>.</p>
<div className="panel">…</div>   {/* a double gold border */}
<hr className="rule" />          {/* thick over thin */}
<span className="chip on">Tonight</span>
```

## Variants and tones

| Variant | Ground | Ink | Accent | Gold (frame, rules) |
|---|---|---|---|---|
| `noir` (default) | lacquer `#0e0d0b` | cream `#f6ecd2` | gold `#d9b44a` | `#d9b44a` |
| `ivory` | paper `#f5eedb` | black `#14110c` | bronze `#7a5a00` | `#b8902a` |

| Tone | Ground | Accent | Use it for |
|---|---|---|---|
| (none) | the variant's own | the variant's own | most scenes |
| `emerald` | deep green `#0a3328` | gold `#e3c15a` | a section opener, one big number |
| `ruby` | deep burgundy `#3d0b19` | gold `#f0cd6a` | a closing beat, a quote |

Tones are dark in both variants (a tone is one scene's own ground).

To rebrand, change `--accent` and `--gold` (the metal), `--bg`/`--surface` (the ground) and `--ray` (the fan). Then `npm run theme:check -- deco`: it cascades every variant × tone the way the browser does and fails on any text pair under 4.5:1.

## Gotchas

- **Limelight is a display face.** Use it at 60 px or more and for a few words (`t-statement`, `t-numeral`); sentences go in `t-editorial` (Josefin Sans). It is not for chips or labels.
- **Gold is only text where it passes.** On `noir` the gold accent is bright and passes comfortably; on `ivory` the accent is bronze (`#7a5a00`) because gold leaf on cream is under 3:1. `--gold` (the frame and the rules) is decoration and is never checked as text.
- **The fan and the frame belong to the stage** (`.stage`: a conic gradient, a fade and four inset shadows). A deck that paints its own `.stage` background or shadow replaces them. The rays are 7 to 14 % gold, fainter than `--surface`, so the check that covers text on the surface covers them too.
- **The frame takes 22 px at each edge** and the engine's safe margin is 100 px, so nothing of a scene's own content touches it; the chrome (the scene label, the beat dots) sits inside it.
- **A panel's double border needs 3 px or more** (`--border: 4px`, `border-style: double`); at 1 or 2 px it falls back to a single line. A chip keeps a 1 px single line.
- **Statements never wrap** (`white-space: nowrap`, as in every beatdeck theme): about 22 characters at 200 px, since Limelight is wide.
- **Status colours** (`--ok`, `--warning`, `--fault`) are checked on every ground. Say what a status means in words too, never by colour alone.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Limelight (lettering, numerals) | [`@fontsource/limelight`](https://fontsource.org/fonts/limelight) | SIL OFL 1.1 |
| Josefin Sans (text, labels, chips) | [`@fontsource-variable/josefin-sans`](https://fontsource.org/fonts/josefin-sans) | SIL OFL 1.1 |
| JetBrains Mono (code) | [`@fontsource-variable/jetbrains-mono`](https://fontsource.org/fonts/jetbrains-mono), already in beatdeck | SIL OFL 1.1 |

A new look written for this collection, after 1920s poster and cinema design; it copies no talk. The files in this folder follow the licence of the repository they are in.
