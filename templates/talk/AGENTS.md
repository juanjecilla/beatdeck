# Agent guide

This is a talk built with [beatdeck](https://github.com/juanjecilla/beatdeck): a fixed 1920×1080 React stage
where one click is one beat. To build or edit the talk, follow `skills/building-a-beatdeck/SKILL.md` (source →
content audit → beat map → scenes → verification); to hand it out as PDF or images, follow
`skills/exporting-a-beatdeck/SKILL.md`. This file is the short version.

## Layout

| Path | What | Edit? |
| --- | --- | --- |
| `deck/` | **the talk**: `deck.config.ts`, `scenes.ts` (beat map), `index.tsx` (layers), `scenes/`, optional `timeline.ts` | yes |
| `reference/` | the source material (script, slides, images) — read-only once collected | add only |
| `docs/` | `CONTENT-AUDIT.md` (source → beats), `RUNBOOK.md` (the day of the talk) | yes |
| `themes/` | `neutral.css` (default), `light.css`, `kit/` (shared by every theme), and one folder per theme (`themes/README.md`). To brand, copy `neutral.css` to a new file and import that; check a theme with `npm run theme:check -- <name>` | copy |
| `src/beatdeck/` | the engine — replaced by `npm run upgrade` | no |
| `skills/building-a-beatdeck/`, `skills/exporting-a-beatdeck/` | the skills and their references — replaced by `npm run upgrade` | no |
| `scripts/` | `verify`, `shot`, `export`, `upgrade`, `check-offline`, `theme-check` — replaced by `npm run upgrade` | no |

Decks import everything from `'beatdeck'`.

## Commands

```bash
npm run dev            # http://127.0.0.1:5173/#1.1
npm run shot -- 3 4.2  # quick frames of some beats while designing → artifacts/shot/ (+ contact.png)
npm run build          # typecheck + bundle + offline check → dist/
npm run verify         # every beat forwards/back/from URL, compared, audited → artifacts/verify/contact.png
npm run present        # production build, opened locally (works offline)
npm run export         # the built talk as PDF + PNGs, one page per beat → artifacts/export/ (--handout, --notes, --variant=all)
npm run upgrade        # newer beatdeck engine; never touches deck/ (then npm install && npm run verify)
```

With a written source, check exact text too: `npm run verify -- --source=reference/<script>.md`.
Warnings (small text, text near an edge) don't fail unless you pass `--strict`.
Several languages (`locales` in `deck/deck.config.ts`, a table per locale in `deck/i18n/`): `build` makes `dist/<locale>/`,
`verify` checks each one (`--source=reference/script.{locale}.md`), `shot -- 3 --locale=es`. See `skills/building-a-beatdeck/references/authoring.md` → "Several languages".

## Rules

1. `{ scene, beat }` is the whole state. One click = one beat. Every beat renders from `#s.b` alone.
2. Motion that runs by itself only inside beats marked `auto`: self-contained in a component, or driven by
   `initialLive` + `timeline` in `deck/timeline.ts` when other layers depend on it (see the skill).
3. Fixed 1920×1080 stage. Absolute positions. Nothing responsive inside the stage.
4. Offline: no CDN, remote fonts, APIs or analytics. The build fails otherwise.
5. Content fidelity: never invent quotes, numbers, logos or URLs. Unknowns are explicit `TODO`s.
6. Don't call it done before `npm run build` and `npm run verify` pass and you've looked at the contact sheet.
