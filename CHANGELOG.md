# Changelog

Talk projects update with `npm run upgrade` (see README → Updating a talk).

## Unreleased
- **Themes** (`themes/`): a theme is a deck's art direction: one CSS file, its fonts and a `theme.json`, imported as a module
  (`import { fonts, variants } from '../themes/poster'`). The first one is **poster**: a full-bleed colour per scene (a *tone*),
  Fraunces serif, cream sheets with a hard shadow for code, terminal and screenshots, a giant outlined scene number, and a night
  *variant* (key T). Demo deck: `examples/poster/` (`npm run dev -- --mode poster`).
- **Theme kit** (`themes/kit/`), shared by every theme: the furniture classes `.panel .chip .rule .mark`, a code frame that
  re-scopes the tokens so `CodeBlock` reads on a light or a dark theme, and the accessibility parts `VariantToggle` (key T,
  remembered per browser), `ToneTheme`, `StagePicture`, `LiveRegion` and `SrNav` (Space on a focused Previous/Next now presses
  that button instead of advancing the stage; test: `tests/browser/sr-nav.test.mjs`).
- **`npm run theme:check -- <name|all>`** (`scripts/theme-check.mjs`, replaced by `npm run upgrade`): lints a theme's contract
  (every base and `--code-*` token, the five type roles, the variants it declares, `index.ts`, README) and checks WCAG AA contrast
  (4.5:1) of every text token (ink, accent, and the status colours ok/warning/fault) for every variant × tone, `CodeBlock`
  colours on `--code-bg` and the operator-UI accent. It reads the CSS of the theme, and of the `neutral.css` and `kit/kit.css` it
  imports, the way a browser's tokenizer does (strings, `url()`, comments, brackets and line breaks included) and reports what a
  browser would recover from by dropping or cutting something (a string, comment, `url(` or bracket that never closes, a rule inside
  a rule, a stray `;` or `}`, a `!` in a token that is not `!important`) instead of guessing: a stylesheet with such a problem is not
  audited. It reads hex and `rgb()` colours as a browser does (the comma syntax or the space syntax, never a mix; channels round to
  whole numbers), `var()` fallbacks and `:root[data-x=y]` conditions (attribute and `:root` names ignore case, in theme.json's `attr` as in the CSS, as in a browser; values do not; whitespace is space, tab, line feed, carriage return and form feed only, so a no-break space or any other space CSS does not know is an error outside a string or comment, never read as a space), and reports what it cannot place (`:root.dark`, `:is(:root)` and other selectors that merely contain `:root`, a repeated attribute, a `:root` rule inside `@media`, a colour a browser rejects) instead of guessing. A `:root` rule is read only from a list of plain `:root` rules, because a browser drops a whole rule when one selector of its list is invalid (`:root[data-variant=night], 1q`): a list that mixes `:root` with anything else, and an attribute name or unquoted value that is not an identifier (`[data-variant=02]`: quote it), are reported, not read. A token declared `!important` is read as the browser reads it: it beats every normal declaration of that token. `--code-bg` must be opaque (a `CodeBlock` can sit on the stage, a panel or a sheet); a translucent `--surface` is read as it sits on `bg`. Tests:
  `tests/unit/theme-check.test.mjs`. From 0.9.x run `npm run upgrade` twice to get the script: the first run still executes the
  old `upgrade.mjs`, which does not know `scripts/theme-check.mjs`; the second copies it.
- Vocabulary: **Theme** (art direction), **Variant** (a look switched live inside a theme: day/night) and **Tone** (the ground
  colour of one scene). The poster's old "edition" (`data-theme='dark'`, key `beatdeck-edition`) is now `data-variant='night'`
  and `beatdeck:data-variant`.
- **A collection of themes** (`themes/README.md`): the index with a preview of each, how to use one, the contract and how to make one.
  Added: **swiss** (the International Typographic Style: white, one red, Inter 800, hard rules instead of cards; day and night
  variants, red/black/grey tones; no font package). The android green and the a11y per-person colours are documented there as
  palette presets, not themes. Decision: `docs/adr/0003-themes-are-modules-chosen-at-build-time.md`.
- **Five themes harvested from the talks** (each with its own README, preview and `theme:check` at 0 failures): **editorial** (a
  long-read magazine: Space Grotesk and Fraunces, night and paper variants, a coral tone), **house** (the developer-docs look of
  the landing site: day and night, a signal-green highlighter, a green tone with inverse video), **western** (a wanted poster on
  sand paper, Rye titles, a double frame, a dark intertitle tone; no variants), **inspector** (a browser inspector's panes: dot grid,
  rounded panels, a selection box for emphasis; day and night, a blue tone; no font package) and **starfield** (a space-black stage
  with sparse stars, a yellow highlighter and a paper tone for logos; no font package). New font packages:
  `@fontsource-variable/space-grotesk`, `@fontsource-variable/fraunces` and `@fontsource/rye` (all SIL OFL 1.1); they are removed
  from a talk by `init --theme` unless it uses their theme.
- **Four print themes**, new looks written for the collection (each with its own README, preview and `theme:check` at 0 failures):
  **brutalist** (Anton capitals, 4px black outlines, hard offset shadows, one yellow fill; day and night, a yellow tone),
  **bauhaus** (Jost, cream, the three primaries, a coloured top bar on panels, circle chips, a three-colour strip; day and night,
  red and blue tones), **riso** (a risograph print: pink and blue spot inks, a headline printed out of register, a halftone edge;
  day and night, pink and blue tones) and **gazette** (a newspaper front page: Playfair Display and Source Serif, double rules, a
  masthead rule; day and night, a red banner tone). New font packages, all SIL OFL 1.1: `@fontsource/anton`,
  `@fontsource-variable/archivo`, `@fontsource-variable/jost`, `@fontsource-variable/bricolage-grotesque`,
  `@fontsource-variable/playfair-display` and `@fontsource-variable/source-serif-4`.
- **Five tech and retro themes**, new looks written for the collection (each with its own README, preview and `theme:check` at 0 failures):
  **terminal** (a CRT: phosphor text with a glow, scanlines, `[ chips ]`, inverse-video emphasis; green and amber variants, a paper
  tone), **blueprint** (an engineering drawing: a drafting grid, dimension-line rules, IBM Plex; a blue sheet and a white one, a navy
  tone), **arcade** (neon pixels on a cabinet or a four-shade handheld LCD: Press Start 2P for statements and labels, Pixelify Sans
  for numerals; a flash tone), **dossier** (a typed case file: Special Elite, punched holes, a rubber-stamp emphasis; paper and
  night variants, a manila tone) and **synthwave** (a retro-futurist night drive: a sky that glows to the horizon, a neon grid floor,
  Orbitron; night and day variants, a magenta tone). New font packages, all SIL OFL 1.1 except Special Elite (Apache-2.0, noted in
  the README): `@fontsource/vt323`, `@fontsource-variable/ibm-plex-sans`, `@fontsource/ibm-plex-mono`, `@fontsource/press-start-2p`,
  `@fontsource-variable/pixelify-sans`, `@fontsource/special-elite`, `@fontsource/courier-prime`, `@fontsource-variable/orbitron`
  and `@fontsource-variable/exo-2`.
- **Four product and playful themes**, new looks written for the collection (each with its own README, preview and `theme:check` at 0 failures):
  **tonal** (Material 3 style tonal surfaces: rounded containers with no outline, a mint container tone and a slate inverse one;
  Roboto Flex; day and night variants), **comic** (a comic-book page: cream paper with a halftone, thick black outlines, hard offset
  shadows, Bangers capitals and a red-and-black headline; colour and noir variants, yellow and blue tones), **notebook** (handwritten
  notes on graph paper: Caveat, a red pen, a yellow highlighter, sticky notes for panels; one look for bright rooms, with a yellow
  note tone and a blue cover tone) and **aurora** (frosted glass over soft teal, violet and blue glows, Outfit, flat text, never
  gradient text; night and day variants, violet and teal tones; its `theme.json` checks the text tokens on each glow's brightest
  point). New font packages, all SIL OFL 1.1: `@fontsource-variable/roboto-flex`, `@fontsource/bangers`, `@fontsource/comic-neue`,
  `@fontsource-variable/caveat`, `@fontsource/patrick-hand` and `@fontsource-variable/outfit`.
- **Four more themes (extras)**, new looks written for the collection (each with its own README, preview and `theme:check` at 0 failures):
  **chalkboard** (a classroom board: chalk lettering on green slate with dust smudges and a wooden frame, hand-ruled boxes; `chalk`
  and `marker` (a whiteboard) variants, black and blue tones), **deco** (Art Deco: black lacquer and gold leaf, a sunburst fan, a
  matted double frame, double rules, Limelight lettering; `noir` and `ivory` variants, emerald and ruby tones), **gothic** (an
  illuminated manuscript: parchment with aged edges, UnifrakturCook blackletter, EB Garamond, rubric red, gold leaf; `parchment`
  and `vigil` variants, rubric and lapis tones; the aged edge is checked as an opaque `--burnt` colour) and **ops** (an operations
  console: a faint grid, hairline cards, LED chips, tabular Geist Mono numerals; `night` and `day` variants, incident and
  recovery tones). New font packages, all SIL OFL 1.1: `@fontsource/caveat-brush`, `@fontsource/kalam`, `@fontsource/limelight`,
  `@fontsource-variable/josefin-sans`, `@fontsource/unifrakturcook`, `@fontsource-variable/eb-garamond`, `@fontsource-variable/geist`
  and `@fontsource-variable/geist-mono`.
- **`npm run init -- --theme <name>`** takes any theme of the collection (`neutral` and `light` work as before; an unknown name
  stops before anything is deleted and lists the valid ones). It wires the theme module into `deck/index.tsx` (the imports,
  `fonts`, `variants`, `VariantToggle`, `ToneTheme` and a `deck/tones.ts`), sets the page's colour scheme from the theme's room and
  removes the font packages of the other themes from `package.json` and `package-lock.json`. `npm run upgrade` refreshes
  `themes/kit/` (it is engine), never touches `themes/<name>/` and never adds a font package for a theme the talk does not use.
- **`npm run gallery -- <name|all>`** (beatdeck repository only, `init` removes it): builds `examples/gallery/`, one deck of eight
  scenes (title, section, quote, code with every token kind, terminal, diagram, furniture, status), with one theme
  (`BEATDECK_THEME`), checks the build offline, audits every beat in every variant (overflow, covered text, console errors, fonts
  that did not load, any request to another origin) and shoots a contact sheet per variant and a thumbnail into
  `docs/media/themes/`, but only when the whole run passed: a failed run leaves the committed previews alone and keeps its
  contact sheets and beat frames in `artifacts/gallery-<name>/` (so `--out` must not be that directory or hold it; with `all`,
  each theme is a run of its own, so the themes that passed before a failure have already published theirs). `--verify` also
  walks every beat. The gallery asks a theme module for `fonts` and
  `variants` only, as the contract says; its manifest and `darkVariant` come from `theme.json`.
- `theme:check` also fails a theme whose variant axis is not named `look`, whose `tones` do not match its CSS, that sets a text
  colour outside `:root` that is not a `var()` (a hex, a named colour, `rgb()`, `color-mix()`: it would escape the contrast
  check; `inherit`, `currentColor` and `unset` pass, as does `/* decorative */`; comments are read first) or a literal value
  for a colour token the audit reads (`--ink`, `--bg`, `--code-*`…) under any selector but `:root` (`html[data-variant='night']`,
  `.stage`: the cascade would never see it; a `var()` passes), whose `theme.json`
  names a `darkVariant` that `index.ts` does not export, whose font specs are not `[italic] <weight> <size>px <family>`, or that
  opts out of the surface check (`"contrast": { "surface": false }`) without listing its panel's status colours. The old
  `"tones": true` is accepted with a warning.
- Fix: `init --theme constructor` (or `__proto__`) is an unknown theme and stops before anything is deleted; `startServer`
  refuses a port that already answers instead of serving another run's build. Regression R45.
- Fix: `export` and `verify` check the preview port before they delete their previous output (a busy port used to cost the
  previous run's evidence); the gallery builds when the checkout's path has an apostrophe in it; `gallery --out` cannot be the
  directory where a failed run keeps its frames (it deleted the previous previews and then reported the output as unchanged), and a
  failed run keeps its beat frames as well as its contact sheets; `npm run upgrade` removes the repo-only `gallery` script that an
  older upgrader added to a talk without the file it runs. Regression R46.
- Fix: `npm run typecheck` compiles the theme modules (`tsconfig.json` includes `themes/`), and `theme:check` fails an `index.ts` that
  reads a key its `theme.json` does not declare. Before, only poster's module was ever type-checked here, so `init --theme <name>`
  could write a talk whose `npm run build` stopped on TS2339. Regression R47.
- Fix (poster): the night variant's `--ok`, `--warning` and `--fault` were about 1.6:1 on a cream sheet. Sheets now use their own
  status colours.
- The skill asks the agent, when the speaker gave no brand and named no theme, to offer 2–3 themes from the collection with their
  previews instead of defaulting silently to `neutral`. The exporting skill's variant example uses the collection's convention
  (`look`, `data-variant`, `--variant=look=night`).

## 0.9.1
- Fix: the offline check no longer fails a build whose code snippets show an Android XML namespace
  (`http://schemas.android.com/apk/…`, as in a manifest or an `xmlns:app` attribute). It is text on a slide, never fetched.
  It passes only as an `xmlns` attribute value: the same URL in a `fetch` or an `href`, any other `schemas.android.com`
  path and every other remote URL still fail.
  A talk that had added this line to its own `scripts/check-offline.mjs` gets the new file from `npm run upgrade`.
- Test: `tests/unit/check-offline.test.mjs`.

## 0.9.0
- **Keep-awake.** The stage holds a Screen Wake Lock while fullscreen (`src/beatdeck/wakeLock.ts`): released on F, Esc or any
  other way out, taken again when a hidden tab becomes visible. Not in the presenter window or `?capture=1`. A refusal is one
  `console.warn`, never a failure.
- **`npm run present` is now `scripts/present.mjs`**: builds, serves on `127.0.0.1:4173` and wraps the server in the OS
  inhibitor (macOS `caffeinate -di -w`, Linux `systemd-inhibit`), which also covers a live demo in another app. Prints one
  status line; without an inhibitor it warns and goes on. `upgrade` moves the stock `present` script to it; a customised one
  is kept, with a notice. From 0.8.1 run `npm run upgrade` twice: the first run still executes the old `upgrade.mjs`, which
  does not copy `present.mjs` or `doctor.mjs`; the second installs them and moves `present`.
  On Linux the inhibitor stops suspend only; dimming and the screen lock are the desktop's own timers.
- **`npm run doctor`** (`scripts/doctor.mjs`): Node, a browser for `verify`, the keep-awake tool, a `present` script serving
  beyond loopback. Offers `npx playwright-core install chromium` when no Chrome or Edge is found; never installs anything else.
- `verify` warns (not fails) when a `present` script serves beyond loopback.
- Tests: `tests/unit/keep-awake.test.mjs`, `tests/browser/keep-awake.test.mjs`.

## 0.8.1
- Audit: `.bd-code` frames (`CodeBlock`) are checked as objects. Errors: text drawn over a frame (the frame's own text
  excluded), a frame outside the stage or reaching the deck chrome (footer ticks, title). Frames closer than
  `safeMargin` to an edge show up with the safe-area warnings.
- Tests: the frame audit is covered by `tests/browser/audit.test.mjs` (text over a frame, outside the stage, reaching the
  chrome, near an edge).

## 0.8.0
- **`CodeBlock`**: syntax-highlighted code or terminal output inside a window frame (title bar, file name), so it reads
  as its own object on the slide. Languages: `kotlin`, `xml`, `json`, `term` (shell commands + output), `plain`. Same
  line model as `Terminal` (marks, labels, hidden lines keep their height); text stays character-exact, so
  `verify --source` still compares it verbatim. `fit={{ x, y }}` shrinks the font so the frame stays above the footer
  chrome and inside the side margin. Colours are `--code-*` variables in `themes/neutral.css` and `light.css`.
  `Terminal`'s mark parsing is now the shared `markRanges`.

## 0.7.2
- Export tests: `examples/export-fixture/` (four beats: plain, large `box-shadow`, infinite animation, `backdrop-filter`)
  is built and exported by `npm run test:browser`; it pins vector pages, the ambient-motion warning and the image
  fallback threshold. Static guards for the release and upstream-sync workflows and for `cpSync`.
- `scripts/lib.mjs`: `failedPage` and `reportPage` (the export report row, tested).

## 0.7.1
- Fix: the presenter window crashed on the dev server (`BroadcastChannel: Channel is closed`): the channel is opened
  inside the effect, so StrictMode's second mount gets a fresh one.
- Fix: `npm run upgrade` did nothing when the project was reached through a symlink (entrypoint check compared
  unresolved and resolved paths).
- Fix: `init` no longer leaves the release and upstream-sync workflows, `tests/` or the repo's `test` scripts in a talk.
- Regression suite: `npm test` (pure functions) and `npm run test:browser` (presenter, frame audit), a CI job, and
  `docs/REGRESSIONS.md` listing every solved error with the test that guards it (or `TODO` when not yet guarded).

## 0.7.0
- **`npm run export`**: the talk as a PDF (vector, selectable text) and a folder of PNGs, one page per beat; `--handout`
  one page per scene (its last beat), `--notes` adds the beat notes under each page, `--format=pdf,png`. Each page is
  checked against the screen with PDFium; one that the print gets wrong becomes an image with an invisible text layer.
  It reports what a still page cannot keep, per page: `auto` beats, frames that never settle, ambient motion, covered
  text, and state the deck changes outside the beat. Text overlap fails; the rest are warnings (`--strict`).
- **Variants**: `variants: { theme: { attr: 'data-theme', values: ['dark', 'light'], default: 'dark' } }` in
  `defineDeck` declares a look the speaker switches live. The export pins the default (`--variant=theme=light`, or
  `--variant=all` for every combination, each in its own folder) and warns about `<html>` attributes the deck sets
  that are not declared.
- New dev dependencies: `pdf-lib`, `@hyzyla/pdfium`.

## 0.6.1
- **Releases.** A version bump merged to `main` is a release: the `release` workflow tags `vX.Y.Z` and publishes a
  GitHub Release with that version's section of this file (`scripts/changelog-section.mjs`).
- `npm run upgrade` now pulls from `juanjecilla/beatdeck` and defaults to the **newest `vX.Y.Z` tag** (`main` when
  there is none or offline); `--ref main` still gives the newest code. Talks on 0.6.0 or older still run the old
  `upgrade.mjs`, which fetches from `borjaperfra/beatdeck`: bootstrap once with the `npx degit
  juanjecilla/beatdeck/scripts …` command from the README, or `npm run upgrade -- --from <copy>`.
- `upstream-sync` workflow (weekly): watches `borjaperfra/beatdeck`; new commits become a `sync/upstream` PR, or an
  `upstream-conflict` issue when they do not merge cleanly. Nothing merges by itself; merge those PRs with a merge
  commit, not a squash.
- Audit: `verify` and `shot` warn about **covered text** — a background, image, video or painted SVG shape on top of
  visible text (3 of 5 sample points along a line). Empty layers, `<svg>`/`<canvas>` boxes, chrome and
  `data-audit="off"` are exempt; `--strict` makes it fail.
- `npm run dev` shows an audit badge (bottom-left) with the findings for the beat on screen. It is not bundled in a
  build, and absent with `?capture=1` and in the presenter window.
- The frame audit moved to `src/beatdeck/audit.js` (shared by the scripts and the badge).

## 0.6.0
- **Several languages from one deck.** `locales: ['en', 'es']` in `deck.config.ts`, a typed string table per locale in
  `deck/i18n/` (`index.ts` re-exports the first), one shared beat map. `npm run build` (now `scripts/build.mjs`)
  builds `dist/<locale>/` plus a root page linking them; `--locale es` builds one. `verify` walks every locale
  (`--source=…{locale}…`), `shot --locale=es`. Each build sets `<html lang>` and suffixes the deck id. Example:
  `examples/i18n/`. `upgrade` adds `scripts/build.mjs` and replaces the old default `build` script (an edited one is
  left alone). From 0.5.x run `npm run upgrade` twice: the first run still executes the old `upgrade.mjs`. (#1)
- Audit: `verify` and `shot` warn when visible text sits closer than the deck's `safeMargin` (default 120 px left/right,
  100 px top/bottom) to a stage edge, with beat, text and distance. Set `safeMargin` in `deck.config.ts` (`false` = off), opt out per
  element with `data-audit="off"`; chrome is excluded. `--strict` turns all warnings into failures. (#2)

## 0.5.1
- Fix: `upgrade` refused talks copied before `init` existed (they still had `.claude-plugin/`); it now refuses
  only the beatdeck repo itself (package named `beatdeck`), or pass `--force`.
- `upgrade` reports beatdeck-repo leftovers in old talks (showcase, plugin files, old CI, changelog) and removes
  them with `--clean`.

## 0.5.0
- `init` starts from a **blank two-scene deck** (`--demo` keeps the demo), creates `reference/`,
  `docs/CONTENT-AUDIT.md`, `docs/RUNBOOK.md`, the talk's own `AGENTS.md` and a verify workflow, and no longer
  leaves beatdeck's changelog, CI or templates behind. `upgrade` manages the talk workflow, not `AGENTS.md`.
- Charts: `Plot`, `Zone`, `Series`, `Marker`, `PlotLabel`, `usePlot`, `scaleLinear`. The demo charts real timings.
- Exact text: `data-exact` compared as prose (Markdown markers and line breaks ignored), Terminal lines verbatim;
  `shot --source`.
- `shot` writes a contact sheet; `usePos().dir`; `useReached(scene, beat, until)`; `Reveal axis="x"`.
- Fix: copies no longer use `fs.cpSync` (fails on Windows paths with non-ASCII characters in Node 24).

## 0.4.0
- `npm run upgrade`: update a talk's engine without touching `deck/`; `.beatdeck.json` manifest written by `init`.
- `verify` / `shot` find a browser: `$BEATDECK_BROWSER`, Chrome, Edge, or Playwright's Chromium.
- CI on Linux (demo, showcase, scaffold → init → build → upgrade) and the demo published to GitHub Pages.

## 0.3.0
- `init` resets the demo's QR target to `TODO`.
- `verify` fails on text outside the stage, overlapping text and uppercase-broken `µ`/`ß`; `--source` checks
  Terminal lines and `data-exact` text verbatim; warns on text under 18 px.
- `npm run shot` for a few beats from the dev server; `verify` loads beats in parallel.
- `CountUp` `decimals` + `locale`; `useScene().dir` / `useArrival()`; `.keep-case`; per-beat `tolerance`.
- Skill: how to read a written script, entry-animation patterns, complete API reference.

## 0.2.0
- `npm run init`, `Terminal`, `NodeBox`, `Arrow`, `npm run verify` (replaces `screenshots`), light theme fixes.

## 0.1.0
- Engine extracted from the Kernel Panic #01 talk, neutral demo deck, showcase, `building-a-beatdeck` skill.
