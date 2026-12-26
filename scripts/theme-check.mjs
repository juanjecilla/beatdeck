#!/usr/bin/env node
// Checks a theme of the collection (themes/<name>/): the contract it must meet, then WCAG 2.x contrast over every look
// the deck can show.
//
//   npm run theme:check -- poster          one theme
//   npm run theme:check -- all             every themes/*/theme.json
//   node scripts/theme-check.mjs themes/poster/poster.css      a bare CSS file (contrast only, variants read from the CSS)
//     --themes-dir <dir>   where the themes are (default: themes)
//     --json               machine-readable result
//
// Exits 1 on any failure. Warnings never fail.
//
// Contract (what a theme must define, see themes/README.md):
//   · theme.json: name (= folder), title, summary, packages, fonts, variants, room
//   · <name>.css declares, in plain `:root`, the base tokens and all 17 --code-* tokens, and the five type roles
//   · index.ts imports neutral.css → kit/kit.css → ./<name>.css, and exports fonts and variants
//   · every non-default variant value has a [data-variant='…'] rule; a theme with `tones` has [data-tone='…'] rules
//   · README.md; links in it carry "checked YYYY-MM-DD"
// Contrast: it cascades neutral.css → kit.css → <name>.css the way the browser would for
// <html data-variant="…" data-tone="…"> (rule specificity first, then source order), for every variant value × every tone
// (+ none), and requires 4.5:1 for:
//   · ink, ink-2, ink-3, accent on bg, and on surface (`contrast.surface: false` opts out: a theme whose panels re-scope the tokens)
//   · every --code-* on --code-bg
//   · ok, warning, fault on bg and surface, in the default tone
//   · --op-accent on the operator UI (#161616), white on --op-accent-strong
//   · `contrast.pairs` of theme.json: extra [foreground, background] token pairs (a token name or a #hex)
// `contrast.decorative` lists tokens that are never text (they are reported, not failed).
// Colours must be hex or rgb()/rgba() (or var(--other)): a token the checker cannot read is an error.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIN_RATIO = 4.5;
export const BASE_TOKENS = ['bg', 'surface', 'ink', 'ink-2', 'ink-3', 'hair', 'hair-strong', 'accent', 'accent-strong', 'ok', 'warning', 'fault', 'font-sans', 'font-mono'];
export const CODE_TOKENS = ['code-bg', 'code-plain', 'code-kw', 'code-str', 'code-num', 'code-com', 'code-doc', 'code-dtag', 'code-ann', 'code-fn', 'code-type', 'code-prop', 'code-tag', 'code-attr', 'code-flag', 'code-var', 'code-err'];
export const ROLES = ['t-statement', 't-editorial', 't-numeral', 't-meta', 't-eyebrow'];
export const ROOMS = ['bright', 'dark', 'both'];
const OP_GROUND = '#161616'; // the lightest ground of the operator UI (overview, presenter): styles/operator.css

// ── css → token blocks ─────────────────────────────────────────────────────────────────────────────────────────────
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/g, '');

/** The plain `:root[...]` rules of a stylesheet: { conds: { 'data-x': 'y' }, decls: { token: value }, order }. */
export function rootBlocks(css, fileOrder = 0) {
  const blocks = [];
  let n = 0;
  for (const m of strip(css).matchAll(/([^{}@]+?)\s*{([^{}]*)}/g)) {
    const decls = Object.fromEntries([...m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);?/g)].map((d) => [d[1], d[2].trim()]));
    for (const sel of m[1].split(',').map((x) => x.trim())) {
      if (!/^:root(\[[^\]]+\])*$/.test(sel)) continue;
      const conds = Object.fromEntries([...sel.matchAll(/\[(data-[\w-]+)=['"]([^'"]+)['"]\]/g)].map((a) => [a[1], a[2]]));
      blocks.push({ conds, decls, order: fileOrder * 1e6 + n++ });
    }
  }
  return blocks;
}

/** The tokens the browser would compute on <html> carrying `attrs`: specificity first, then source order. */
export function cascade(blocks, attrs) {
  const applies = blocks.filter((b) => Object.entries(b.conds).every(([k, v]) => attrs[k] === v));
  applies.sort((a, b) => Object.keys(a.conds).length - Object.keys(b.conds).length || a.order - b.order);
  const t = {};
  for (const b of applies) Object.assign(t, b.decls);
  return t;
}

// ── colour maths ───────────────────────────────────────────────────────────────────────────────────────────────────
const num = (s) => Number(s.trim().replace('%', ''));
/** #rgb / #rrggbb / #rrggbbaa / rgb() / rgba() → { r, g, b, a }, or null. */
export function parseColor(v) {
  v = v.trim();
  let m = v.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = v.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const [r, g, b, a = 1] = m[1].split(/[,\s/]+/).filter(Boolean).map(num);
    if ([r, g, b, a].some(Number.isNaN)) return null;
    return { r, g, b, a };
  }
  return null;
}
const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
const lum = ({ r, g, b }) => [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
/** WCAG contrast ratio of two opaque colours. */
export function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

/** Resolves var(--x) / var(--x, fallback) inside a value against the computed tokens. */
function resolveVars(value, tokens, depth = 0) {
  if (depth > 8) return value;
  return value.replace(/var\(\s*--([\w-]+)\s*(?:,\s*([^)]*))?\)/g, (_, name, fb) => {
    const v = tokens[name] ?? fb;
    return v === undefined ? 'var(--' + name + ')' : resolveVars(v, tokens, depth + 1);
  });
}

// ── the audit ──────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Contrast of one theme. `blocks` = rootBlocks of neutral, kit and the theme, in cascade order. `manifest` = theme.json
 * (or { variants: … } for a bare CSS file). Returns { checked, failures, notes, looks }.
 */
export function contrastAudit(blocks, manifest) {
  const variants = Object.values(manifest.variants ?? {});
  const tones = [null, ...new Set(blocks.map((b) => b.conds['data-tone']).filter(Boolean))];
  const looks = variants.reduce((acc, v) => acc.flatMap((c) => v.values.map((val) => ({ ...c, [v.attr]: val }))), [{}]);
  const decorative = new Set(manifest.contrast?.decorative ?? []);
  const failures = [];
  const notes = [];
  let checked = 0;
  for (const look of looks) for (const tone of tones) {
    const attrs = tone ? { ...look, 'data-tone': tone } : look;
    const where = [...Object.values(look), tone ?? 'default'].join(' / ');
    const t = {};
    const tokens = cascade(blocks, attrs);
    for (const k of Object.keys(tokens)) t[k] = resolveVars(tokens[k], tokens);
    const color = (name) => {
      const raw = name.startsWith('#') ? name : t[name];
      const c = raw === undefined ? null : parseColor(raw);
      return { raw, c };
    };
    const pair = (fg, bgk, min = MIN_RATIO) => {
      if (decorative.has(fg)) { notes.push(`${fg} is decorative (not checked)`); return; }
      const f = color(fg), b = color(bgk);
      if (!f.c || !b.c) { failures.push(`${where}: cannot read ${!f.c ? fg : bgk} = "${(!f.c ? f.raw : b.raw) ?? 'undefined'}" (use hex or rgb()/rgba())`); return; }
      checked++;
      const r = ratio(over(f.c, b.c), b.c);
      if (r < min) failures.push(`${where}: ${fg} on ${bgk}  ${r.toFixed(2)}  (${f.raw} on ${b.raw})`);
    };
    const inks = ['ink', 'ink-2', 'ink-3', 'accent'];
    for (const fg of inks) pair(fg, 'bg');
    if (manifest.contrast?.surface !== false) for (const fg of inks) pair(fg, 'surface');
    for (const k of CODE_TOKENS.filter((x) => x !== 'code-bg')) pair(k, 'code-bg');
    if (!tone) for (const fg of ['ok', 'warning', 'fault']) { pair(fg, 'bg'); if (manifest.contrast?.surface !== false) pair(fg, 'surface'); }
    pair('op-accent', OP_GROUND);
    pair('#ffffff', 'op-accent-strong');
    for (const [fg, bgk] of manifest.contrast?.pairs ?? []) pair(fg, bgk);
  }
  return { checked, failures: [...new Set(failures)], notes: [...new Set(notes)], looks: looks.length, tones: tones.length };
}

// ── the contract ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Static rules for themes/<name>/. Returns { errors, warnings }. */
export function contractLint({ dir, name, manifest, css, indexTs, readme, repoDeps, previews }) {
  const errors = [];
  const warnings = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  need(manifest.name === name, `theme.json: "name" must be "${name}" (the folder), got "${manifest.name}"`);
  for (const k of ['title', 'summary']) need(typeof manifest[k] === 'string' && manifest[k].trim(), `theme.json: "${k}" is required (a string)`);
  need(Array.isArray(manifest.packages), 'theme.json: "packages" must be a list of npm font packages (can be empty)');
  need(Array.isArray(manifest.fonts) && manifest.fonts.length > 0 && manifest.fonts.every((f) => typeof f === 'string'), 'theme.json: "fonts" must be a non-empty list of document.fonts.load specs');
  need(manifest.variants && typeof manifest.variants === 'object' && !Array.isArray(manifest.variants), 'theme.json: "variants" must be an object (can be empty)');
  need(ROOMS.includes(manifest.room), `theme.json: "room" must be one of ${ROOMS.join(', ')}`);
  for (const [vn, v] of Object.entries(manifest.variants ?? {})) {
    need(v && typeof v.attr === 'string' && Array.isArray(v.values) && v.values.length >= 2 && v.values.includes(v.default), `theme.json: variant "${vn}" needs attr, values (≥ 2) and a default that is one of them`);
    if (v?.attr && v.attr !== 'data-variant') warnings.push(`variant "${vn}" uses ${v.attr}: the collection's convention is data-variant`);
  }
  if (manifest.darkVariant) need(Object.values(manifest.variants ?? {}).some((v) => v.values.includes(manifest.darkVariant)), `theme.json: darkVariant "${manifest.darkVariant}" is not a value of any variant`);

  const blocks = rootBlocks(css);
  const base = new Set(blocks.filter((b) => !Object.keys(b.conds).length).flatMap((b) => Object.keys(b.decls)));
  for (const k of [...BASE_TOKENS, ...CODE_TOKENS]) need(base.has(k), `${name}.css: --${k} is not declared in a plain :root rule (a theme sets every base and code token itself)`);
  for (const r of ROLES) need(new RegExp(`\\.${r}\\b`).test(strip(css)), `${name}.css: the type role .${r} is not defined`);

  for (const v of Object.values(manifest.variants ?? {})) for (const val of v.values) {
    if (val === v.default) continue;
    need(blocks.some((b) => b.conds[v.attr] === val), `${name}.css: no :root[${v.attr}='${val}'] rule: the variant "${val}" changes nothing`);
  }
  if (manifest.tones) need(blocks.some((b) => b.conds['data-tone']), `${name}.css: theme.json says "tones": true but no :root[data-tone='…'] rule exists`);

  need(/import\s+['"]\.\.\/neutral\.css['"]/.test(indexTs) && /import\s+['"]\.\.\/kit\/kit\.css['"]/.test(indexTs) && indexTs.indexOf('neutral.css') < indexTs.indexOf('kit.css') && indexTs.indexOf('kit.css') < indexTs.indexOf(`./${name}.css`),
    `index.ts: must import ../neutral.css, then ../kit/kit.css, then ./${name}.css, in that order`);
  need(/export\s+const\s+fonts\b/.test(indexTs) && /export\s+const\s+variants\b/.test(indexTs), 'index.ts: must export `fonts` and `variants`');

  need(readme != null, 'README.md is missing');
  if (readme && /https?:\/\//.test(readme)) need(/checked\s+20\d\d-\d\d-\d\d/.test(readme), 'README.md has links but no "checked YYYY-MM-DD"');
  if (repoDeps) for (const p of manifest.packages ?? []) need(p in repoDeps, `package.json: "${p}" (a font of this theme) is not a dependency`);
  if (previews === false) warnings.push('no preview in docs/media/themes/ (npm run gallery -- ' + name + ' makes it)');
  return { errors, warnings };
}

// ── cli ────────────────────────────────────────────────────────────────────────────────────────────────────────────
function checkTheme(name, themesDir, repo) {
  const dir = join(themesDir, name);
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : null);
  const out = { name, errors: [], warnings: [], notes: [], checked: 0, looks: 0, tones: 0 };
  const manifestRaw = read('theme.json');
  if (manifestRaw == null) { out.errors.push(`themes/${name}/theme.json is missing`); return out; }
  let manifest;
  try { manifest = JSON.parse(manifestRaw); } catch (e) { out.errors.push(`theme.json is not valid JSON: ${e.message}`); return out; }
  const css = read(`${name}.css`);
  if (css == null) { out.errors.push(`themes/${name}/${name}.css is missing`); return out; }
  const deps = repo ? JSON.parse(readFileSync('package.json', 'utf8')).dependencies : null;
  const previews = repo ? existsSync('docs/media/themes') && readdirSync('docs/media/themes').some((f) => f.startsWith(`${name}.`) || f.startsWith(`${name}-`)) : undefined;
  const lint = contractLint({ dir, name, manifest, css, indexTs: read('index.ts') ?? '', readme: read('README.md'), repoDeps: deps, previews });
  out.errors.push(...lint.errors);
  out.warnings.push(...lint.warnings);
  const blocks = [
    ...rootBlocks(readFileSync(join(themesDir, 'neutral.css'), 'utf8'), 0),
    ...(existsSync(join(themesDir, 'kit/kit.css')) ? rootBlocks(readFileSync(join(themesDir, 'kit/kit.css'), 'utf8'), 1) : []),
    ...rootBlocks(css, 2),
  ];
  const a = contrastAudit(blocks, manifest);
  out.errors.push(...a.failures.map((f) => `contrast ${f}`));
  Object.assign(out, { notes: a.notes, checked: a.checked, looks: a.looks, tones: a.tones });
  return out;
}

function checkCssFile(file, themesDir) {
  const css = readFileSync(file, 'utf8');
  const attrs = new Map();
  for (const b of rootBlocks(css)) for (const [k, v] of Object.entries(b.conds)) if (k !== 'data-tone') attrs.set(k, [...(attrs.get(k) ?? []), v]);
  const variants = Object.fromEntries([...attrs].map(([attr, vals]) => [attr, { attr, values: ['(none)', ...new Set(vals)], default: '(none)' }]));
  const blocks = [
    ...rootBlocks(readFileSync(join(themesDir, 'neutral.css'), 'utf8'), 0),
    ...(existsSync(join(themesDir, 'kit/kit.css')) ? rootBlocks(readFileSync(join(themesDir, 'kit/kit.css'), 'utf8'), 1) : []),
    ...rootBlocks(css, 2),
  ];
  const a = contrastAudit(blocks, { variants });
  return { name: basename(file), errors: a.failures.map((f) => `contrast ${f}`), warnings: [], notes: a.notes, checked: a.checked, looks: a.looks, tones: a.tones };
}

function main(argv) {
  const flag = (k) => { const i = argv.indexOf(`--${k}`); return i < 0 ? undefined : argv[i + 1]; };
  const themesDir = resolve(flag('themes-dir') ?? 'themes');
  const json = argv.includes('--json');
  const target = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--themes-dir');
  if (!target) { console.error('usage: theme-check <name|all|file.css> [--themes-dir dir] [--json]'); return 2; }
  const repo = existsSync('.claude-plugin'); // the beatdeck repo itself: init removes it from talks, where fonts are pruned and previews gone
  let results;
  if (target.endsWith('.css')) results = [checkCssFile(resolve(target), themesDir)];
  else {
    const names = target === 'all'
      ? readdirSync(themesDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(themesDir, d.name, 'theme.json'))).map((d) => d.name)
      : [target];
    if (!names.length) { console.error(`theme-check: no theme with a theme.json in ${themesDir}`); return 2; }
    results = names.map((n) => checkTheme(n, themesDir, repo));
  }
  if (json) { console.log(JSON.stringify(results, null, 2)); return results.some((r) => r.errors.length) ? 1 : 0; }
  let bad = 0;
  for (const r of results) {
    const ok = !r.errors.length;
    if (!ok) bad++;
    console.log(`${ok ? '✓' : '✕'} ${r.name}${r.checked ? ` · ${r.checked} pairs ≥ ${MIN_RATIO}:1 · ${r.looks} look(s) × ${r.tones} tone(s)` : ''}`);
    for (const e of r.errors) console.log(`    ✕ ${e}`);
    for (const w of r.warnings) console.log(`    ! ${w}`);
    for (const n of r.notes) console.log(`    · ${n}`);
  }
  if (results.length > 1) console.log(`\n${results.length - bad} of ${results.length} themes pass`);
  return bad ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) process.exit(main(process.argv.slice(2)));
