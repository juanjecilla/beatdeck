# beatdeck · Poster theme

A series of posters. Every scene owns a full-bleed colour (a **tone**), type is a high-contrast serif (Fraunces), code, terminal output and screenshots live on cream **sheets** with a hard shadow, and a giant outlined number sits behind the content.

![Day variant, the gallery deck: title, section on violet, quote on sun, code and terminal on sheets, diagram, furniture on coral, status](../../docs/media/themes/poster-day.png)
![Night variant, the gallery deck](../../docs/media/themes/poster-night.png)

The sheets above are the gallery deck every theme is shot with. The poster's own demo deck ([`examples/poster/`](../../examples/poster/)) has a screenshot on a sheet too: [day](../../docs/media/themes/poster-demo-day.png), [night](../../docs/media/themes/poster-demo-night.png).

## When to use it

- A talk told as a story: big sentences, one idea per scene, a colour that changes with the mood.
- Decks where code and screenshots are supporting evidence, not the whole content: they sit on sheets, readable on any colour.

When **not**: decks that are mostly dense code or diagrams (the sheets are small and nine colours compete with the content), or brands with a fixed palette (change the tones, see below).

**Room:** both. `day` (the default) for bright rooms and projectors; `night` (key **T**) for dark rooms and streams. The kit remembers the choice per browser and starts in `night` when the system prefers a dark colour scheme.

## What is in this folder

| File | What |
|---|---|
| `poster.css` | tokens, tones, the night variant, type roles, sheets, numeral |
| `theme.json` | name, fonts, variants, the font packages `init` keeps, and what the checker must also test |
| `index.ts` | the module a deck imports: the CSS in order, plus `fonts`, `variants`, `darkVariant` |
| `components.tsx` | `Sheet`, `Mono`, `Shot`, `BigTitle`, `Stamp`, `Say`, `Numeral` (and `ToneTheme`, re-exported from the kit) |

Shared with every theme, in [`../kit/`](../kit/): the furniture classes (`.panel .chip .rule .mark`), the code frame, `VariantToggle` (key T), `ToneTheme`, `StagePicture`, `LiveRegion` and `SrNav`. A full six-scene demo deck is [`examples/poster/`](../../examples/poster/) (`npm run dev -- --mode poster`, `npm run build -- --mode poster`).

## Use it

A new talk: `npm run init -- --theme poster` does all of this and keeps no other theme's fonts. A talk made from beatdeck already has `themes/kit/` and `themes/poster/` (an older one: copy both folders, then `npm install @fontsource-variable/fraunces`; see [themes/README.md](../README.md#use-a-theme)). In `deck/index.tsx`, import `beatdeck` first so the engine's CSS loads before the theme's:

```tsx
import { defineDeck } from 'beatdeck';
import { darkVariant, fonts, variants } from '../themes/poster';
import { LiveRegion, SrNav, StagePicture, ToneTheme, VariantToggle } from '../themes/kit';
import { Numeral } from '../themes/poster/components';
import { TONES } from './tones';

function Stage() {
  return (
    <>
      <VariantToggle variant={variants.look} dark={darkVariant} />
      <ToneTheme tones={TONES} />
      <LiveRegion summaries={SR} />
      <SrNav />
      <StagePicture>
        <Numeral hideOn={[0]} />     {/* scene indexes without a numeral */}
        <Open />  <Section /> …
      </StagePicture>
    </>
  );
}

export default defineDeck({ id: 'my-talk', title: '…', lang: 'en', scenes: SCENES, Stage, fonts, variants });
```

`deck/tones.ts` maps scene ids to tones:

```ts
export const TONES: Record<string, string> = { '01': 'paper', '02': 'violet', '03': 'sun', '04': 'night' };
```

Scenes then use the components and the theme's type roles:

```tsx
<BigTitle on={here} title="Section" line="One line under it." />
<Say on={here} text="One sentence carries the beat." />
<Mono on={here} x={150} y={420} size={32} lines={['$ npm test', 'ok']} />   {/* a Terminal on a sheet */}
<Shot on={here} src={img} alt="What the picture shows" x={150} y={300} h={620} />   {/* alt is required */}
<Stamp on={here} text="a stamped label" />
```

A `CodeBlock` needs nothing special: the theme gives it the cream sheet's frame, hard shadow and a light code palette.

## Tones

| Tone | Background | Ink | Accent | Mood |
|---|---|---|---|---|
| `paper` (default) | `#f4ecd8` | near-black | rust `#b02a08` | the calm frame of the talk |
| `night` | `#0c0c0e` | cream | amber | the dramatic beat |
| `sun` | `#ffd23f` | near-black | dark rust | statistics, claims |
| `amber` | `#ffb703` | near-black | violet | warmth |
| `coral` | `#ef5b3c` | near-black | near-black | alarm, urgency |
| `stone` | `#d9d4c7` | near-black | rust | backup, appendix |
| `violet` | `#5b2bd1` | white | yellow | sections |
| `teal` | `#095d51` | white | yellow | sections |
| `blue` | `#1d4ed8` | white | yellow | sections |

Add or change a tone in `poster.css`:

```css
:root[data-tone='mint'] { --bg: #0b6b4a; --ink: #ffffff; --ink-2: rgba(255,255,255,.88); --ink-3: rgba(255,255,255,.8); --hair: rgba(255,255,255,.3); --hair-strong: rgba(255,255,255,.5); --accent: #ffd23f; }
:root[data-variant='night'][data-tone='mint'] { --accent: #7be0b1; }
```

Light-ink tones must restate the ink tokens; dark-ink tones only need `--bg` and `--accent`. If it is a tone the gallery should show, add it to `"tones"` in `theme.json` (scene id → tone). **Then run `npm run theme:check -- poster`**: it cascades the rules the way the browser does, for both variants and every tone, and fails on any text pair under 4.5:1 (WCAG AA).

## Gotchas (each one cost time once)

- **Fraunces draws the digit `1` like a lowercase `l`.** "a11y" reads "ally", "2001" reads "200l". Set such words in the sans: `<span className="sans-word">a11y</span>`.
- **Tracking.** Fraunces at display size wants `letter-spacing` around −0.02em; tighter and words run together (the theme sets −0.018em plus a little word-spacing).
- **Sheets restyle their children.** `.sheet` (and `.panel`) redefine `--ink`, `--accent` and `--bg` so a `Terminal` inside reads the sheet's colours, not the tone's. Do not put tone-coloured text on a sheet.
- **Status colours on a sheet are not the tone's.** Night's `--ok`, `--warning` and `--fault` are bright and unreadable on cream (about 1.6:1), so `.sheet` and `.panel` re-scope them to `--sheet-ok`, `--sheet-warning` and `--sheet-fault` (dark green, brown, red). Because a sheet changes the ground, `theme.json` sets `contrast.surface` to `false` and lists the sheet's pairs, status colours included; the checker refuses a theme that does that and forgets them.
- **The code frame keeps a 1 px border.** `CodeBlock` sizes its text assuming it. The theme draws the heavier stroke as a `box-shadow` spread instead; do the same if you restyle it.
- **Status colours on a tone.** `--ok`, `--warning` and `--fault` are text on the tone's ground, so each tone restates them (dark ones on light grounds, light ones on dark grounds) and `npm run theme:check -- poster` checks all of them in every tone. Coral is so strong that only near-black passes there: put status on a sheet (`.sheet` and `.panel` use their own `--sheet-*` colours), or keep it off coral scenes.
- **The numeral is decoration.** Render it inside `<StagePicture>` (hidden from assistive technology) and hide it on scenes where it collides with content (`hideOn`).
- **A mid-transition tone.** The stage background transitions in 400 ms (beatdeck's own `.stage` rule); screenshots taken mid-fade look washed out. `npm run shot` and `verify` wait for it.
- **`export` warns about `data-tone`.** The export pins the declared variant (`data-variant`) and warns that `<html data-tone>` is not one. It is expected: the tone is set by the scene, so a pinned export still shows every tone.

## Accessibility

The theme itself: AA contrast for every text token in every tone and both variants, `prefers-reduced-motion` honoured by the engine, no information carried by colour alone.

The kit (`../kit/`) exists because of how beatdeck renders: **every scene layer stays mounted and the inactive ones are hidden with `opacity`, which hides nothing from assistive technology.** A screen reader on the raw deck reads every scene at once and nothing can be focused, so a keyboard- or switch-only visitor cannot advance. The kit gives it one live announcement per beat (`LiveRegion`, with text you write per beat in `sr.ts`), real Previous/Next buttons (`SrNav`; Space on a focused button presses that button and does not advance the stage) and hides the pictures (`StagePicture`).

What it does **not** give you: a tested experience with a real screen reader (VoiceOver, NVDA). Try one before you claim your deck is accessible.

## Fonts and licences

Checked 2026-12-26. Every font is a local npm package bundled at build time, so the deck stays offline.

| Font | Package | Licence |
|---|---|---|
| Fraunces (display) | [`@fontsource-variable/fraunces`](https://fontsource.org/fonts/fraunces) | SIL OFL 1.1 |
| Inter (sans), JetBrains Mono (mono) | already in beatdeck | SIL OFL 1.1 |

The files in this folder follow the licence of the repository they are in.
