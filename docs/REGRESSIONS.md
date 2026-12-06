# Solved errors and the tests that keep them solved

Every bug fixed in beatdeck gets a row here and a test that fails without the fix. Run them with `npm test`
(pure functions, no browser) and `npm run test:browser` (headless Chromium: dev server, hand-made stages).
**Status** is `test` (automated), `static guard` (reads the source of a fix that cannot run here), `verify` (caught by `npm run verify` on the demo, no isolated test) or `TODO`
(solved, not yet guarded: say so rather than pretend).

| # | Version | Symptom | Cause → fix | Status |
| --- | --- | --- | --- | --- |
| R1 | 0.3.0 | `µ` and `ß` rendered as other letters in uppercase headings | CSS `text-transform: uppercase` → `.keep-case`; `verify` fails on it | verify |
| R2 | 0.4.0 | `upgrade` marked a talk's own edits as pristine | manifest hashed the talk's file → it records beatdeck's hash (`pristine`) | test `tests/unit/upgrade.test.mjs` |
| R3 | 0.5.0 | `init`/`upgrade` crashed on Windows paths with non-ASCII characters (Node 24) | `fs.cpSync` → manual copy | static guard `tests/unit/guards.test.mjs` (no `cpSync` in `scripts/`); not run on Windows |
| R4 | 0.5.0 | Quotes from the source failed the exact-text check over Markdown markers and line breaks | compare `data-exact` as prose, Terminal lines verbatim → `proseOf`, `missingFromSource` | test `tests/unit/source-text.test.mjs` |
| R5 | 0.5.1 | `upgrade` refused talks copied before `init` existed (they still had `.claude-plugin/`) | refuse only the package named `beatdeck` | test `tests/unit/upgrade.test.mjs` |
| R6 | 0.6.0 | `upgrade` left the old default `build` script in place, or overwrote an edited one | `PREVIOUS_SCRIPTS`: replace only the known old default | test `tests/unit/upgrade.test.mjs` |
| R7 | 0.6.1 | text covered by a card, image or painted shape went unnoticed; empty layers, `<svg>`/`<canvas>` boxes and `data-audit="off"` must not warn | covered-text audit with exemptions | test `tests/browser/audit.test.mjs` |
| R8 | 0.6.1 | text too close to the stage edge; overlapping text | safe-margin audit, overlap errors | test `tests/browser/audit.test.mjs` |
| R9 | 0.7.0 | pdf.js drew CSS `box-shadow` as dark halos, so light-theme pages looked broken and fell back to raster | export checks pages with PDFium, ADR 0002 | test `tests/browser/export.test.mjs` (fixture beat 1.2) |
| R10 | 0.7.0 | ambient (infinite) animation made the export capture an arbitrary moment | `settle()` ignores infinite animations; two shots 400 ms apart compared (kernel-panic 4.4) | test `tests/browser/export.test.mjs` (fixture beat 1.3) |
| R11 | 0.7.0 | `--diff` threshold: ordinary pages differ from the print by ≤ 0.55 %, `backdrop-filter`/`mix-blend-mode` by 5–7 % | single threshold of 1.5 % | test `tests/browser/export.test.mjs` (fixture beat 1.4) |
| R12 | 0.7.1 | presenter window crashed on the dev server: `BroadcastChannel: Channel is closed` | channel opened once in `useMemo`, closed by the first StrictMode effect cleanup → opened inside the effect | test `tests/browser/presenter.test.mjs` |
| R13 | 0.7.1 | `npm run upgrade` printed nothing and did nothing when the project path was a symlink | entrypoint check compared `argv[1]` with the resolved module URL → compare real paths | test `tests/unit/upgrade.test.mjs`, `tests/unit/entrypoint.test.mjs` |
| R14 | 0.6.1 | a release tag without a GitHub Release could never be completed on rerun | `release.yml` checked the tag only → tag and Release checked apart; empty changelog section refused | test `tests/unit/changelog-section.test.mjs` (notes); the guards in `tests/unit/guards.test.mjs` pin tag-only-from-main and notes-before-tag; the workflow itself ran for v0.6.1 and v0.7.0 |
| R15 | 0.6.1 | `upstream-sync` merged the wrong commit (a later `git fetch` overwrote `FETCH_HEAD`) and could force-push over reviewers' commits | upstream SHA saved right after the fetch; no force-push while a sync PR is open | static guard `tests/unit/guards.test.mjs`; the workflow itself runs only on its schedule |
| R16 | 0.6.1 | `upgrade` default tag could select a release whose own `upgrade.mjs` pointed at another repo | `latestTag` + the 0.6.1 release carrying the new script | test `tests/unit/upgrade.test.mjs` (`latestTag`) |
| R17 | 0.7.0 | one page that failed to capture crashed the export report (`undefined.toFixed`): no `report.json`, remaining variants not run | failed-capture result had no `printDiff` → `printDiff: null`, report treats `== null` | test `tests/unit/export-report.test.mjs` (`failedPage`, `reportPage`) |
| R18 | 0.7.1 | a new talk inherited `release.yml`, `upstream-sync.yml`, `tests/` and the repo's `test` scripts | `init` removes them; `upgrade` never adds `test*` scripts | CI `scaffold` job asserts it |
| R19 | 0.7.0 | `upgrade` overwrote or removed an engine file it had no recorded hash for (a dir added by a newer beatdeck) without a backup | no hash counted as unedited → counts as edited | test `tests/unit/upgrade.test.mjs` |
| R20 | 0.8.0 | `CodeBlock` `fit` counted a tab as one column, so a tab-indented block ran past the stage edge | `columns()` counts to the next 4-column stop, like `tab-size: 4`; `fitSize` (in `codefit.ts`) is tested against the tab-expanded line | test `tests/unit/syntax.test.mjs` |
| R21 | 0.8.0 | XML highlighter: a `"` inside a single-quoted attribute value started a string that coloured the following lines | quote state tracks which quote opened the value, and only counts inside a tag (`don't` in text is text) | test `tests/unit/syntax.test.mjs` |
| R22 | 0.8.0 | terminal highlighter kept colouring output as an error after a new `$ ` command | a `$ ` line resets the error state | test `tests/unit/syntax.test.mjs` |
| R23 | 0.8.0 | a dimmed `CodeBlock` line left its keywords and strings bright | `.bd-code .bd-term-line.dim [class^="tk-"]` | test `tests/browser/codeblock.test.mjs` |
| R24 | 0.8.0 | a long mark label in a `CodeBlock` ran past the `fit` bound (labels hang off the line and were not counted) | `fitSize` shrinks until the furthest label (enabled or not) is inside the bound; its width model is checked against the browser | tests `tests/unit/syntax.test.mjs`, `tests/browser/codeblock.test.mjs` |
| R25 | 0.8.0 | a long `file` title widened a `fit` `CodeBlock` past the bound | `maxWidth = right − x` and an ellipsis on `.bd-code-file` | test `tests/browser/codeblock.test.mjs` |
| R26 | 0.8.1 | the frame audit skipped every code frame while a cut was active, including one in the Overlay | only frames before the cut in the DOM are skipped; text hidden by the cut is not "over" a frame | test `tests/browser/audit.test.mjs` |
| R27 | 0.8.1 | an empty chrome layer covering the stage made every code frame fail with "reaches the deck chrome" | chrome must paint or hold its own text; plain wrappers and empty layers are not chrome | test `tests/browser/audit.test.mjs` |
| R28 | 0.8.1 | the frame audit ignored the text of other code frames, so two overlapping frames went unreported | only the frame's own text is excluded | test `tests/browser/audit.test.mjs` |
| R29 | 0.8.1 | border-only chrome, and painted chrome that has children, were not seen by the frame audit | `bordered()` and painted parents count; a rect covering half the stage is a backdrop | test `tests/browser/audit.test.mjs` |
| R30 | 0.8.1 | chrome hidden by an active cut was still treated as an obstacle for frames | chrome before the cut in the DOM is skipped, like frames | test `tests/browser/audit.test.mjs` |
| R31 | 0.8.1 | a 1px chrome rule (or thinner) was dropped by the size filter, so a frame crossing it was not reported | the filter keeps any nonzero extent | test `tests/browser/audit.test.mjs` |
| R32 | 0.8.1 | a frame inside a border-only chrome outline was reported as touching it (the whole box counted, not its painted edges) | border-only chrome is split into its edge strips after the area filter | test `tests/browser/audit.test.mjs` |
| R33 | 0.8.1 | a border-only chrome element under a `transform` (on it or an ancestor) had its border strips measured unscaled, so a frame crossing the rendered border could pass | strip width × rendered scale (rendered stage width / `offsetWidth`) | test `tests/browser/audit.test.mjs` |
| R34 | 0.8.1 | a large border-only outline (up to stage-sized) was dropped by the backdrop area filter, so a frame crossing its edge passed | the filter applies to painted / text elements only; outlines are always split into edge strips | test `tests/browser/audit.test.mjs` |
| R35 | 0.8.1 | the frame audit reported text hidden BEHIND an opaque code frame as an overlap error (it is the covered-text warning's job); only text drawn over a frame is an error | paint order at the centre of the overlap (`elementsFromPoint`, same stacking test as covered text); the temporary style is removed in a `finally` | test `tests/browser/audit.test.mjs` |
| R36 | 0.8.1 | a painted or bordered `[data-bd-chrome]` root (a footer bar) was not an obstacle: only its descendants were checked | the selector includes the marked root; the same paint, backdrop and border-strip rules apply | test `tests/browser/audit.test.mjs` |
| R37 | 0.8.1 | a large chrome element with both a painted fill and a visible border was dropped as a backdrop, border included, so a frame crossing the border passed | the fill stays excluded as a backdrop; its border strips still go through `edgeRects` | test `tests/browser/audit.test.mjs` |
| R38 | 0.8.1 | a `CodeBlock` rendered inside `[data-bd-chrome]` was reported as reaching the deck chrome (its own elements were in the obstacle list) | each obstacle keeps its source element; a frame skips only the obstacles it contains, other frames still count | test `tests/browser/audit.test.mjs` |
| R39 | 0.9.0 | keep-awake: a stage restarted (hot reload) while fullscreen held no lock until the next fullscreen or visibility event | the new instance only registered listeners → it also tries to acquire on start | test `tests/browser/keep-awake.test.mjs` |
| R40 | 0.9.0 | keep-awake: a lock granted after the stage stopped stayed held, even after leaving fullscreen | the late answer was kept → a `disposed` flag releases it | test `tests/browser/keep-awake.test.mjs` |
| R41 | 0.9.0 | keep-awake: a tab shown again while a request was pending stayed unlocked if that request was refused | the skipped event was dropped → it is remembered and retried when the request settles | test `tests/browser/keep-awake.test.mjs` |
| R42 | 0.9.1 | the build failed on `http://schemas.android.com/apk/…` shown in an Android code snippet; a talk patched its own engine file to get past it | the offline check allowed only w3.org namespaces → `schemas.android.com/apk/` is allowed too (any other path still fails) | test `tests/unit/check-offline.test.mjs` |

## Adding a row
1. Write the test first and watch it fail for the reason in **Symptom**.
2. Fix; the test passes.
3. Add the row (next `R<n>`), with the version it ships in.
