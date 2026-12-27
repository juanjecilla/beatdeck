# beatdeck themes

A **theme** is a deck's art direction: one CSS file, its fonts and a `theme.json`, imported as a module. Pick one when you start a talk; every theme styles the same parts, so a deck written for one reads in another.

```bash
npm run init -- --title "My talk" --author "Your Name" --lang en --theme swiss
```

`neutral` (the default) and `light` are the two plain looks: near-black or white, one accent, hairlines. Everything below is a whole direction on top of them.

> **Previews live in the beatdeck repository**, not in a talk: `init` removes `docs/media/`, so the images in these READMEs only show on GitHub: <https://github.com/juanjecilla/beatdeck/tree/main/themes> (checked 2026-12-26). Each theme has a contact sheet per variant in [`../docs/media/themes/`](../docs/media/themes/) and a thumbnail, shot from the same gallery deck.

## The collection

| | Theme | Look | Variants | Room | Fonts |
|---|---|---|---|---|---|
| ![poster](../docs/media/themes/poster-thumb.png) | [**poster**](poster/) | A series of posters: a full-bleed colour per scene, a high-contrast serif, cream sheets with a hard shadow, a giant outlined number. Best for a talk told as a story. | day · night | both | Fraunces, Inter |
| ![swiss](../docs/media/themes/swiss-thumb.png) | [**swiss**](swiss/) | International Typographic Style: white, one red, Inter 800, flush left, hard rules instead of cards. Best for a talk that argues. | day · night | both | Inter |
| ![editorial](../docs/media/themes/editorial-thumb.png) | [**editorial**](editorial/) | A long-read magazine: grotesque headline with one word in light italic serif, warm ink, one coral accent, a full-coral section opener. Best for a talk told in sentences. | night · paper | both | Space Grotesk, Fraunces |
| ![house](../docs/media/themes/house-thumb.png) | [**house**](house/) | A developer-docs page: faint grid, soft 14 px cards, mono labels, one signal green as a highlighter and a blinking caret. Best for talks about tools and code. | day · night | both | Space Grotesk |
| ![western](../docs/media/themes/western-thumb.png) | [**western**](western/) | A wanted poster: sand paper, dark brown ink, burnt ochre, Rye titles, a double frame; a dark intertitle tone. Best for a story with humour, on a stream. | none (night tone) | bright | Rye, Inter |
| ![inspector](../docs/media/themes/inspector-thumb.png) | [**inspector**](inspector/) | A browser inspector's panes: dot grid, big rounded panels, pill chips, one blue, a selection box for emphasis. Best for talks about tools, testing and accessibility. | day · night | both | Inter |
| ![starfield](../docs/media/themes/starfield-thumb.png) | [**starfield**](starfield/) | Space-black stage with sparse stars, off-white type, one yellow highlighter, a cold-blue opening line; a paper tone for logos. Best for keynote-style talks with a stance, in a dark room. | none (paper tone) | dark | Inter |
| ![brutalist](../docs/media/themes/brutalist-thumb.png) | [**brutalist**](brutalist/) | Raw and loud: Anton capitals, 4px black outlines, hard offset shadows, one yellow fill, one red. Best for opinionated talks with short statements. | day · night | both | Anton, Archivo |
| ![bauhaus](../docs/media/themes/bauhaus-thumb.png) | [**bauhaus**](bauhaus/) | Geometric and primary: Jost, cream ground, red, yellow and blue, square panels with a coloured bar, circle chips, a three-colour strip. Best for design, structure and teaching. | day · night | both | Jost |
| ![riso](../docs/media/themes/riso-thumb.png) | [**riso**](riso/) | A risograph print: paper, fluorescent pink and deep blue, a headline printed out of register, pink block shadows, a halftone edge. Best for zines, community and creative talks. | day · night | both | Bricolage Grotesque |
| ![gazette](../docs/media/themes/gazette-thumb.png) | [**gazette**](gazette/) | A newspaper front page: newsprint, Playfair Display headlines, a text serif, double rules, a masthead rule, one oxblood red; a breaking-news banner tone. Best for media, history and argument-led talks. | day · night | both | Playfair Display, Source Serif 4 |
| ![terminal](../docs/media/themes/terminal-thumb.png) | [**terminal**](terminal/) | A CRT: phosphor text on a near-black screen, scanlines, VT323 capitals, bracketed chips, inverse video; a paper tone for bright breaks. Best for shell, infrastructure, security and retro talks. | green · amber | dark | VT323, JetBrains Mono |
| ![blueprint](../docs/media/themes/blueprint-thumb.png) | [**blueprint**](blueprint/) | An engineering drawing: a blue sheet with a drafting grid and border, white linework, condensed Plex capitals, dimension-line rules; a whiteprint variant with red-line accents. Best for architecture, systems and specification talks. | blue · white | both | IBM Plex Sans, IBM Plex Mono |
| ![arcade](../docs/media/themes/arcade-thumb.png) | [**arcade**](arcade/) | An arcade screen: neon on indigo, a double pixel frame, Press Start 2P capitals, RPG dialog panels, a segmented-bar rule; or a four-shade green handheld LCD. Best for games, retro and community talks. | cabinet · handheld | both | Press Start 2P, Pixelify Sans |
| ![dossier](../docs/media/themes/dossier-thumb.png) | [**dossier**](dossier/) | A typed case file: cream paper with punched holes, typewriter type, boxed forms, typed-dot rules, a red rubber stamp. Best for post-mortems, investigations and history. | paper · night | both | Courier Prime, Special Elite |
| ![synthwave](../docs/media/themes/synthwave-thumb.png) | [**synthwave**](synthwave/) | A retro-futurist night drive: a violet sky glowing to the horizon, a neon grid floor in perspective, Orbitron capitals with a pink glow; a pastel day twin. Best for music, creative-coding and event-keynote talks. | night · day | both | Orbitron, Exo 2 |
| ![tonal](../docs/media/themes/tonal-thumb.png) | [**tonal**](tonal/) | Soft tonal surfaces and big rounded containers: no outlines, depth by tone, one teal seed, Roboto Flex; a dark slate twin. Best for product, app, design-system and tooling talks. | day · night | both | Roboto Flex |
| ![comic](../docs/media/themes/comic-thumb.png) | [**comic**](comic/) | A comic-book page: cream paper with a halftone, thick black outlines, hard offset shadows, Bangers capitals and a red-and-black headline; a noir issue twin. Best for community talks, workshops, games, explainers and anything that should feel fun. | colour · noir | both | Bangers, Comic Neue |
| ![notebook](../docs/media/themes/notebook-thumb.png) | [**notebook**](notebook/) | Handwritten notes on graph paper: blue pen, a red pen for emphasis, a yellow highlighter, sticky notes for panels. Best for teaching, workshops, live-coding walk-throughs and personal, exploratory talks. | none (tones: sticky, cover) | bright | Caveat, Patrick Hand |
| ![aurora](../docs/media/themes/aurora-thumb.png) | [**aurora**](aurora/) | Frosted glass panels floating over soft aurora glows in teal, violet and blue; Outfit, a gradient rule bar and flat, never gradient, text. A deep indigo night or a pale pastel day. Best for product and design talks, launches, AI and "future of" keynotes. | night · day | both | Outfit |
| ![chalkboard](../docs/media/themes/chalkboard-thumb.png) | [**chalkboard**](chalkboard/) | A classroom board: chalk lettering on green slate with dust smudges, a wooden frame and hand-ruled boxes; or dark marker on a whiteboard. Best for teaching, workshops, lessons and informal, worked-example talks. | chalk · marker | both | Caveat Brush, Kalam |
| ![deco](../docs/media/themes/deco-thumb.png) | [**deco**](deco/) | Art Deco: black lacquer and gold leaf, a sunburst fan, a matted double frame, double rules, square corners, Limelight lettering with wide-set Josefin Sans capitals; an ivory twin. Best for launches, galas, awards, finance, luxury, design and architecture talks. | noir · ivory | both | Limelight, Josefin Sans |
| ![gothic](../docs/media/themes/gothic-thumb.png) | [**gothic**](gothic/) | An illuminated manuscript: parchment with aged edges and a double gold frame, blackletter lettering, EB Garamond italics, rubric red, gold leaf; a candle-lit night twin. Best for history, literature, myth, fantasy and tabletop talks, or a dry joke told with a straight face. | parchment · vigil | both | UnifrakturCook, EB Garamond |
| ![ops](../docs/media/themes/ops-thumb.png) | [**ops**](ops/) | An operations console: a near-black ground with a faint grid, hairline cards with a bright head line, LED chips, large tabular numerals in Geist Mono, a short-bar-over-hairline rule; a light day console twin. Best for SRE, observability, platform, security and data talks, incident reviews and release stories. | night · day | both | Geist, Geist Mono |

**Room** is what the theme was checked for: `bright` (a lit room, a projector), `dark` (a dark room, a stream) or `both` (a variant for each, key **T**).

## Use a theme

**A new talk:** `npm run init -- --theme <name>`. It wires the module into `deck/index.tsx` (the imports, `fonts`, `variants`, the variant toggle, the tone map in `deck/tones.ts`), sets the page's colour scheme from the theme's room and removes the font packages of every theme you did not pick, from `package.json` and the lockfile. Every theme folder stays in the talk. An unknown name stops before anything is deleted and lists the valid ones.

**Switching later** (or an older talk): copy `themes/kit/` and `themes/<name>/` from beatdeck, install the packages listed in the theme's `theme.json` (`"packages"`, often none), and in `deck/index.tsx` import `beatdeck` first, so the engine's CSS loads before the theme's:

```tsx
import { defineDeck } from 'beatdeck';
import { darkVariant, fonts, variants } from '../themes/swiss';   // replaces import '../themes/neutral.css'
import { ToneTheme, VariantToggle } from '../themes/kit';
import { TONES } from './tones';

function Stage() {
  return (
    <>
      <VariantToggle variant={variants.look} dark={darkVariant} />
      <ToneTheme tones={TONES} />
      {/* layers … */}
    </>
  );
}

export default defineDeck({ id: 'my-talk', title: '…', lang: 'en', scenes: SCENES, Stage, fonts, variants });
```

`deck/tones.ts` maps scene ids to the theme's tones (`{ '02': 'red' }`); a scene that is not listed keeps the base ground. A theme without tones needs no `ToneTheme`. Its README lists its tones.

`npm run upgrade` refreshes `themes/kit/` (it is engine) and never touches `themes/<name>/`: after `init` the theme is the talk's own. It does not add a font package for a theme you do not use.

## Words

- **Theme**: the art direction of a deck (this folder).
- **Variant**: a look switched live inside a theme, such as `day` and `night` (key T). One axis, named `look`, set on `<html data-variant>`.
- **Tone**: the ground colour of one scene, set on `<html data-tone>` by the scene (`ToneTheme`). Not every theme has them.
- **Furniture**: `.panel .chip .rule .mark`, the four shapes every scene may use; each theme draws them its own way.

"Edition" is not a look: in the Charlas repository it means a copy of a talk made for one event. See `GLOSSARY.md`.

## What is in a theme

| File | What |
|---|---|
| `<name>.css` | tokens, variants, tones, the five type roles, furniture overrides |
| `theme.json` | name, title, summary, font packages and `document.fonts.load` specs, the variant axis, `darkVariant`, room, tones for the gallery, extra contrast pairs |
| `index.ts` | the module a deck imports: `neutral.css` → `kit/kit.css` → `<name>.css`, then `fonts`, `variants`, `darkVariant` |
| `README.md` | the look, when to use it and when not, the room, the wiring, gotchas, fonts and licences |
| `components.tsx` | optional: parts only this theme needs (poster has `Sheet`, `Numeral`, …) |

**The kit** (`themes/kit/`) is what every theme shares: `kit.css` (the shape tokens `--radius --radius-pill --border --rule-weight --shadow --frame`, the furniture classes, the `CodeBlock` frame that re-scopes the code tokens, `.sr-nav`) and `index.tsx` (`VariantToggle`, `ToneTheme`, `StagePicture`, `LiveRegion`, `SrNav`). The kit is replaced by `npm run upgrade` and the themes are not, so **a kit change must be additive**: new tokens get a default in `kit.css`, a class is never renamed or removed.

## The contract

`npm run theme:check -- <name|all>` lints it and fails with the exact line to fix:

- **Tokens.** Every base token (`--bg --surface --ink --ink-2 --ink-3 --hair --hair-strong --accent --accent-strong --ok --warning --fault --font-sans --font-mono`) and every code token (`--code-bg --code-plain` and `--code-kw str num com doc dtag ann fn type prop tag attr flag var err`) in a plain `:root` rule, so a theme never inherits a colour it did not choose. Colours are hex or `rgba()`, so the check is exact.
- **Type roles.** `.t-statement .t-editorial .t-numeral .t-meta .t-eyebrow`, defined.
- **Variants.** At most one axis, named `look`, on `data-variant`. Every non-default value has a `:root[data-variant='…']` rule that changes something.
- **Tones.** `"tones": false`, or a map of gallery scene ids to tones, each with a `:root[data-tone='…']` rule. (`"tones": true`, the shape before the gallery, is still accepted with a warning: the gallery then shows no tone.)
- **No literal text colours.** `color:` outside `:root` must be a `var()` (`inherit`, `currentColor` and `unset` add no colour of their own and pass), or carry `/* decorative */` right after it or before its `;`. A hex, a named colour, `rgb()` or `color-mix()` fails. This is what makes the contrast check complete.
- **No literal colour tokens outside `:root`.** The contrast check reads `:root` rules only, so `html[data-variant='night'] { --ink: #fff }` or `.stage { --bg: #000 }` would change a colour it never sees. Outside `:root`, a token the audit reads (`bg`, `surface`, `ink`, `ink-2`, `ink-3`, `accent`, `ok`, `warning`, `fault`, `op-accent`, `op-accent-strong`, `--code-*`, and any token your `contrast.pairs` names) may be set to a `var()` only, as the kit does for `.bd-code`, or carry `/* decorative */`. Declare the colour as its own token in `:root` and add its pair to `contrast.pairs` (poster's `--sheet-*` tokens are the example). Hairlines, `--accent-strong` and the font stacks are not read (unless a pair names them), so a panel may restate them.
- **Plain spaces only.** Outside a string or a comment, the only whitespace in theme CSS is space, tab, line feed, carriage return and form feed. A no-break space (U+00A0, the usual paste accident), a vertical tab or any other Unicode space is part of the name or value next to it in a browser: `--ink<U+00A0>: #fff` declares another property and `:root[<U+00A0>data-variant='night']` matches nothing, yet the checker's `\s` would read both as plain spaces. `theme:check` rejects one and names its line (a byte-order mark at the very start of the file is fine).
- **Read the way a browser reads.** `theme:check` tokenizes the CSS once, as a browser does (strings, `url()`, comments, brackets), for the theme and for the `neutral.css` and `kit/kit.css` it builds on, and names the file it complains about. Where a browser would quietly recover, the check reports an error and does not audit the sheet, because its numbers would be a guess: a stray `;` or `}` in front of a rule or a text such as `@"";` that a browser reads as a selector (either way it drops the next rule), a `!` in a custom property value that is not `!important` (the declaration is dropped), an unclosed string or comment, an `rgb()` or `rgba()` a browser rejects (the comma or the space syntax, never a mix; `none` is not read), and a rule that names `:root` but is not a plain `:root` or `:root[data-…='…']`, such as `:is(:root)`, `html:root`, `*:root` or `:not(.q):root`, whose tokens it cannot place. A browser also drops a rule whole when one selector of its comma list is invalid, and the check cannot judge a selector it does not know (`1q`, `:hovr`), so a `:root` rule shares its list with nothing: `:root, .x { … }` is an error, so give `:root` its own rule. An attribute name and an unquoted value in `:root[…]` must be identifiers, so `[data-variant=02]` is an error: quote it, `[data-variant='02']`.
- **Contrast, WCAG AA (4.5:1).** For every variant × every tone: `--ink --ink-2 --ink-3 --accent` on `--bg` and `--surface`; every code token on `--code-bg`; `--ok --warning --fault` on both grounds (a tone whose ground they do not read on restates them); `--op-accent` on the operator UI (`#161616`) and white on `--op-accent-strong`; plus the `contrast.pairs` the theme adds for its own parts. A theme whose panels re-scope the tokens sets `"contrast": { "surface": false }` and lists the panel's pairs, including its three status colours.
- **Module.** `index.ts` imports the three CSS files in that order and exports `fonts` and `variants`, and `darkVariant` when `theme.json` names one (`init` imports it into the deck). A theme without variants has no `darkVariant` to export: `index.ts` may read only the keys `theme.json` declares, or the talk that picks the theme stops at a TypeScript error (`theme:check` says which key; `npm run typecheck` compiles every theme module). The gallery reads the manifest and `darkVariant` from `theme.json` itself, so it asks nothing more of the module.
- **Fonts.** Each `fonts` entry is a `document.fonts.load` spec, `[italic] <weight> <size>px <family>`; the gallery fails when no loaded face of that weight and style backs it.
- **Docs.** A README, with a "checked YYYY-MM-DD" next to its links; in the repository, the font packages are dependencies.

The check cascades the CSS the way a browser does (`!important` first, then specificity, then source order), so it tests what a scene actually shows.

## Make a theme

1. Copy the smallest one: `themes/swiss/` (it needs no font package). Rename the folder, `<name>.css`, `"name"` in `theme.json` and the import in `index.ts`.
2. Change the tokens, then the type roles and the shape tokens. Add a night variant only if the look has a natural twin.
3. `npm run theme:check -- <name>` until it is clean.
4. **In the beatdeck repository:** `npm run gallery -- <name>` builds the shared gallery deck (title, section, quote, code with every token kind, terminal, diagram, furniture, status) with your theme, checks that nothing is fetched at runtime, and shoots a contact sheet per variant into `docs/media/themes/`. Open it and look: overflow, legibility, the code frame, the chrome. `--verify` also walks every beat. In a talk the gallery is not there (`init` removes it); look at your own deck with `npm run verify`.
5. Write the README (copy swiss's), add a row to the table above, and add the font packages to `package.json`.

Fonts must be local: `@fontsource*` packages (SIL OFL; Apache-2.0 is allowed and noted in the README) or `.woff2` files in the deck. A non-variable `@fontsource/<font>` import ships weight 400 only: import each weight you use (`@fontsource/<font>/700.css`) and list a spec for it in `fonts`.

## Palettes, not themes

Two looks from the talks are only a few tokens on top of `neutral`, so they are presets, not themes. Paste them after the theme's import in your own CSS. Measured 2026-12-26 with the checker's contrast function: every colour below is at least 8.9:1 on the dark grounds and 5.7:1 on the light ones.

```css
/* Android green with a blue "agent" colour, on neutral (app_functions) */
:root { --accent: #3ddc84; --accent-strong: #2fb86c; --agent: #8ab4ff; }

/* One colour per person, for a talk about accessibility (a11y_ai): dark ground … */
:root { --blind: #c8aeff; --lowvision: #ffd166; --cognitive: #5fd8c0; --motor: #ff9f80; }
/* … and light ground */
:root[data-variant='day'] { --blind: #5a32b4; --lowvision: #7a4f00; --cognitive: #0a6656; --motor: #ad3a12; }
```

A palette that is not a theme should not be written as one: if a talk needs its own type, shapes and furniture, make a theme.
