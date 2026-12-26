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
//   · every --code-* on --code-bg, which must be opaque (a code block sits on the stage, a panel or a sheet: its backdrop is not known)
//   · ok, warning, fault on bg and surface, in every tone (a tone whose ground they do not read on restates them)
//   · --op-accent on the operator UI (#161616), white on --op-accent-strong
//   · `contrast.pairs` of theme.json: extra [foreground, background] token pairs (a token name or a #hex)
// `contrast.decorative` lists tokens that are never text (they are reported, not failed).
// Colours must be hex or rgb()/rgba() (or var(--other), fallbacks included): a token the checker cannot read is an error.
// `bg` must be opaque. A translucent --surface, or a background in `contrast.pairs`, is read as sitting on `bg` (panels do).
// Only top-level `:root` rules are read. `:root[data-x='y']` (quotes optional) is a condition; any other `:root` rule that sets
// custom properties (`:root.dark`, `:root[data-x]`, a repeated attribute, one inside @media) cannot be placed, so it is an error, never ignored.
// `!important` on a token is honoured the way the browser does: it beats every normal declaration of that token, whatever its
// specificity or place, and among important ones specificity and then source order decide.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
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

const BANG = /\s*!\s*important\s*$/i;
/** The custom properties one rule sets. Inside a rule an `!important` declaration survives a later normal one; at equal priority the later wins. */
function customProperties(body) {
  const decls = {};
  const important = new Set();
  for (const d of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);?/g)) {
    const flagged = BANG.test(d[2]);
    if (important.has(d[1]) && !flagged) continue;
    decls[d[1]] = d[2].replace(BANG, '').trim();
    if (flagged) important.add(d[1]);
  }
  return { decls, important };
}

/**
 * Every style rule of a stylesheet, one entry per selector of a comma list: { selector, decls: { token: value }, important, atRules }.
 * `important` is the set of tokens whose declaration in the rule is `!important` (their value in `decls` has the flag removed).
 * `atRules` are the at-rule preludes the rule sits inside (`@media …`). Rules of an at-rule itself (@font-face) are skipped.
 */
function styleRules(css) {
  const out = [];
  const open = []; // the blocks being read: { prelude, body }
  let buf = '';
  for (const ch of strip(css)) {
    if (ch === '{') {
      const cut = buf.lastIndexOf(';');
      if (open.length && cut >= 0) open[open.length - 1].body += buf.slice(0, cut + 1);
      open.push({ prelude: buf.slice(cut + 1).trim(), body: '' });
      buf = '';
    } else if (ch === '}') {
      const block = open.pop();
      if (block) block.body += buf;
      buf = '';
      if (!block || block.prelude.startsWith('@')) continue;
      const { decls, important } = customProperties(block.body);
      const atRules = open.map((b) => b.prelude).filter((p) => p.startsWith('@'));
      for (const selector of block.prelude.split(',').map((x) => x.trim())) out.push({ selector, decls, important, atRules });
    } else buf += ch;
  }
  return out;
}

const ROOT = /^:root(?![\w-])/i; // a pseudo-class name is case-insensitive: :ROOT is :root
/**
 * The attribute conditions of a `:root` selector: `:root[data-x='y']` → { 'data-x': 'y' } (quotes optional, several allowed).
 * Names are read the way a browser matches them in an HTML document: attribute names and `:root` ignore case, so
 * `:ROOT[DATA-X=y]` is `{ 'data-x': 'y' }`; the value keeps the case it was written in (data-* values are case-sensitive).
 * null when the selector starts with :root but is something the checker cannot evaluate (`:root.dark`, `:root[data-x]`,
 * `:root[data-x~=y]`, `:root:not(…)`, a repeated attribute); undefined when it is not about :root at all.
 * A repeated attribute (`[data-x=y][data-x=y]`) is not placed: the browser counts each one in the specificity, which this
 * map of attribute → value cannot keep, and `[data-x=y][data-x=z]` matches nothing.
 * The whitespace around the parts is CSS whitespace (space, tab, LF, CR, FF) and nothing else: a no-break space before the
 * name is part of the name (no element has that attribute), so the selector is not placed, and next to an unquoted value
 * it is part of the value.
 */
export function rootConds(selector) {
  if (!ROOT.test(selector)) return undefined;
  const rest = selector.slice(':root'.length);
  const attr = /\[[ \t\r\n\f]*([\w-]+)[ \t\r\n\f]*=[ \t\r\n\f]*(?:'([^']*)'|"([^"]*)"|([^ \t\r\n\f\]'"=]+))[ \t\r\n\f]*\]/y;
  const conds = {};
  while (attr.lastIndex < rest.length) {
    const m = attr.exec(rest);
    const name = m?.[1].toLowerCase();
    if (!m || Object.hasOwn(conds, name)) return null;
    conds[name] = m[2] ?? m[3] ?? m[4];
  }
  return conds;
}

/** The plain `:root[...]` rules of a stylesheet: { conds: { 'data-x': 'y' }, decls: { token: value }, important: Set of tokens, order }. */
export function rootBlocks(css, fileOrder = 0) {
  const blocks = [];
  let n = 0;
  for (const r of styleRules(css)) {
    const conds = rootConds(r.selector);
    if (!conds || r.atRules.length) continue; // not :root, a selector we cannot read (unsupportedRootRules), or inside an at-rule
    blocks.push({ conds, decls: r.decls, important: r.important, order: fileOrder * 1e6 + n++ });
  }
  return blocks;
}

/**
 * `:root` rules that set custom properties but that `rootBlocks` cannot place: reading them as "always" or "never" would make
 * the contrast check say something untrue, so they are errors. Returns the selectors, with their at-rule when there is one.
 */
export function unsupportedRootRules(css) {
  return styleRules(css)
    .filter((r) => ROOT.test(r.selector) && Object.keys(r.decls).length && (rootConds(r.selector) === null || r.atRules.length))
    .map((r) => (r.atRules.length ? `${r.atRules.join(' ')} { ${r.selector} }` : r.selector));
}

/** The tokens the browser would compute on <html> carrying `attrs`: `!important` first, then specificity, then source order. */
export function cascade(blocks, attrs) {
  const applies = blocks.filter((b) => Object.entries(b.conds).every(([k, v]) => attrs[k] === v));
  applies.sort((a, b) => Object.keys(a.conds).length - Object.keys(b.conds).length || a.order - b.order);
  const t = {};
  for (const b of applies) for (const [k, v] of Object.entries(b.decls)) if (!b.important?.has(k)) t[k] = v;
  for (const b of applies) for (const k of b.important ?? []) t[k] = b.decls[k]; // an important declaration beats every normal one
  return t;
}

// ── colour maths ───────────────────────────────────────────────────────────────────────────────────────────────────
/** One rgb() channel: a number, or a percentage of `scale` (255 for r g b, 1 for alpha), clamped like CSS does; NaN if it is neither. */
const channel = (s, scale) => {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)%?$/.test(s)) return NaN;
  const v = s.endsWith('%') ? (parseFloat(s) / 100) * scale : parseFloat(s);
  return Math.min(scale, Math.max(0, v));
};
/** #rgb / #rrggbb / #rrggbbaa / rgb() / rgba() (numbers or percentages, comma or space syntax) → { r, g, b, a }, or null. */
export function parseColor(v) {
  v = v.trim();
  let m = v.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = v.match(/^rgba?\(([^()]+)\)$/i);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length !== 3 && parts.length !== 4) return null;
    const [r, g, b] = parts.slice(0, 3).map((p) => channel(p, 255));
    const a = parts.length === 4 ? channel(parts[3], 1) : 1;
    return [r, g, b, a].every(Number.isFinite) ? { r, g, b, a } : null;
  }
  return null;
}
const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
const lum = ({ r, g, b }) => [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
/** WCAG contrast ratio of two opaque colours. */
export function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

/**
 * Resolves var(--x) / var(--x, fallback) inside a value against the computed tokens. The fallback may hold parentheses
 * (`var(--ink, rgb(0, 0, 0))`), so the closing one is found by counting. A var() it cannot resolve is left as it is.
 */
export function resolveVars(value, tokens, depth = 0) {
  if (depth > 8) return value;
  let out = '';
  let i = 0;
  for (;;) {
    const at = value.indexOf('var(', i);
    if (at < 0) return out + value.slice(i);
    out += value.slice(i, at);
    let level = 1;
    let end = at + 4;
    while (end < value.length && level > 0) { const c = value[end++]; if (c === '(') level++; else if (c === ')') level--; }
    if (level > 0) return out + value.slice(at); // unbalanced: not a colour, reported by the caller
    const inner = value.slice(at + 4, end - 1);
    let comma = -1;
    for (let k = 0, d = 0; k < inner.length && comma < 0; k++) { if (inner[k] === '(') d++; else if (inner[k] === ')') d--; else if (inner[k] === ',' && d === 0) comma = k; }
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim().match(/^--([\w-]+)$/)?.[1];
    const fallback = comma < 0 ? undefined : inner.slice(comma + 1).trim();
    const found = name === undefined ? undefined : tokens[name];
    const use = found ?? fallback;
    out += use === undefined ? value.slice(at, end) : resolveVars(use, tokens, depth + 1);
    i = end;
  }
}

// ── what JS calls a space and CSS does not ─────────────────────────────────────────────────────────────────────────
/**
 * Characters that JS reads as whitespace (`\s`, `trim()`) and CSS does not: U+000B, U+00A0, U+1680, U+2000–U+200A,
 * U+2028, U+2029, U+202F, U+205F, U+3000 and U+FEFF. CSS reads each as part of the name or value next to it, so every regex
 * here that uses `\s` would read such a stylesheet differently from a browser (Chromium, checked 2026-12-26: `:root[\u00A0data-x=y]`
 * matches nothing, `--x\u00A0: 1` declares another property, `!\u00A0important` is not important). Theme CSS needs none of
 * them outside a string or a comment, so one of them there is an error, whichever regex would have met it.
 */
const NON_CSS_SPACE = /[\u000B\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]/g;
const SPACE_NAMES = { '\u000B': 'vertical tab', '\u00A0': 'no-break space', '\u2028': 'line separator', '\u2029': 'paragraph separator', '\u202F': 'narrow no-break space', '\u3000': 'ideographic space', '\uFEFF': 'byte-order mark' };
const COMMENT_OR_STRING = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/g;

/** Those characters in `css`, outside strings and comments, one entry per character: { code: 'U+00A0', name, line (the first), count }. */
export function nonCssWhitespace(css) {
  const text = css.replace(COMMENT_OR_STRING, (m) => m.replace(/[^\n]/g, ' ')); // a string or comment keeps its lines and loses its characters
  const found = new Map();
  for (const m of text.matchAll(NON_CSS_SPACE)) {
    if (m.index === 0 && m[0] === '\uFEFF') continue; // a byte-order mark at the very start is dropped when a stylesheet is decoded (PostCSS does too)
    const code = `U+${m[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
    const seen = found.get(code);
    if (seen) seen.count++;
    else found.set(code, { code, name: SPACE_NAMES[m[0]] ?? 'space character', line: text.slice(0, m.index).split('\n').length, count: 1 });
  }
  return [...found.values()];
}
/** The error for one entry of nonCssWhitespace; `file` starts the message (demo.css). */
const spaceError = (file, x) => `${file}:${x.line}: ${x.code} (${x.name}) outside a string or comment${x.count > 1 ? `, ${x.count} times` : ''}: CSS does not read it as a space, so it joins the name or value next to it (usually a paste accident): use a normal space`;

// ── the audit ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** A variant entry as defineDeck takes it, with at least one value. A malformed one is contractLint's error, never an exception here. */
const isVariant = (v) => !!v && typeof v === 'object' && typeof v.attr === 'string' && Array.isArray(v.values) && v.values.length > 0 && v.values.every((x) => typeof x === 'string');
const isPair = (p) => Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === 'string');
/** A variant's attribute as a browser matches it: names ignore case in an HTML document (getAttribute, setAttribute and selectors agree), and rootConds lower-cases the CSS side. */
const attrKey = (v) => v.attr.toLowerCase();

/**
 * Contrast of one theme. `blocks` = rootBlocks of neutral, kit and the theme, in cascade order. `manifest` = theme.json
 * (or { variants: … } for a bare CSS file). Returns { checked, failures, notes, looks }.
 * A background with alpha is read as it sits on the theme's `bg` (the operator ground for --op-accent-strong); `bg` itself
 * must be opaque, since nothing is known to be behind it.
 */
export function contrastAudit(blocks, manifest) {
  const variants = Object.values(manifest.variants ?? {}).filter(isVariant);
  const tones = [null, ...new Set(blocks.map((b) => b.conds['data-tone']).filter(Boolean))];
  const looks = variants.reduce((acc, v) => acc.flatMap((c) => v.values.map((val) => ({ ...c, [attrKey(v)]: val }))), [{}]);
  const decorative = new Set(Array.isArray(manifest.contrast?.decorative) ? manifest.contrast.decorative : []);
  const extra = Array.isArray(manifest.contrast?.pairs) ? manifest.contrast.pairs.filter(isPair) : [];
  const opGround = parseColor(OP_GROUND);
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
    const ground = color('bg');
    if (!ground.c || ground.c.a < 1) { failures.push(`${where}: bg must be an opaque hex or rgb() colour, got "${ground.raw ?? 'undefined'}"`); continue; }
    const pair = (fg, bgk, under = ground.c) => {
      if (decorative.has(fg)) { notes.push(`${fg} is decorative (not checked)`); return; }
      const f = color(fg), b = color(bgk);
      if (!f.c || !b.c) { failures.push(`${where}: cannot read ${!f.c ? fg : bgk} = "${(!f.c ? f.raw : b.raw) ?? 'undefined'}" (use hex or rgb()/rgba())`); return; }
      checked++;
      const back = b.c.a < 1 ? over(b.c, under) : b.c;
      const r = ratio(over(f.c, back), back);
      if (!(r >= MIN_RATIO)) failures.push(`${where}: ${fg} on ${bgk}  ${Number.isFinite(r) ? r.toFixed(2) : 'NaN'}  (${f.raw} on ${b.raw})`);
    };
    const onSurface = manifest.contrast?.surface !== false;
    const inks = ['ink', 'ink-2', 'ink-3', 'accent'];
    for (const fg of inks) pair(fg, 'bg');
    if (onSurface) for (const fg of inks) pair(fg, 'surface');
    // a CodeBlock sits on the stage, a panel or a sheet, so a translucent --code-bg has no backdrop we can know: it must be opaque
    const codeBg = color('code-bg');
    if (codeBg.c && codeBg.c.a < 1) failures.push(`${where}: code-bg must be opaque (a code block can sit on the stage, a panel or a sheet, so its backdrop is not known), got "${codeBg.raw}"`);
    else for (const k of CODE_TOKENS.filter((x) => x !== 'code-bg')) pair(k, 'code-bg');
    // status colours are text on whatever ground the scene has: every tone either keeps ones that read there or restates them
    for (const fg of ['ok', 'warning', 'fault']) { pair(fg, 'bg'); if (onSurface) pair(fg, 'surface'); }
    pair('op-accent', OP_GROUND);
    pair('#ffffff', 'op-accent-strong', opGround);
    for (const [fg, bgk] of extra) pair(fg, bgk);
  }
  return { checked, failures: [...new Set(failures)], notes: [...new Set(notes)], looks: looks.length, tones: tones.length };
}

// ── the contract ───────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Static rules for themes/<name>/. Returns { errors, warnings, auditable }: `auditable` is false when theme.json is too
 * malformed (not an object, a variant without values, a bad `contrast`) for the contrast audit to say anything true.
 */
export function contractLint({ dir, name, manifest, css, indexTs, readme, repoDeps, previews }) {
  const errors = [];
  const warnings = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return { errors: ['theme.json must be a JSON object'], warnings, auditable: false };
  const variantsOk = !!manifest.variants && typeof manifest.variants === 'object' && !Array.isArray(manifest.variants);
  let auditable = variantsOk;
  need(manifest.name === name, `theme.json: "name" must be "${name}" (the folder), got "${manifest.name}"`);
  for (const k of ['title', 'summary']) need(typeof manifest[k] === 'string' && manifest[k].trim(), `theme.json: "${k}" is required (a string)`);
  need(Array.isArray(manifest.packages), 'theme.json: "packages" must be a list of npm font packages (can be empty)');
  need(Array.isArray(manifest.fonts) && manifest.fonts.length > 0 && manifest.fonts.every((f) => typeof f === 'string'), 'theme.json: "fonts" must be a non-empty list of document.fonts.load specs');
  need(variantsOk, 'theme.json: "variants" must be an object (can be empty)');
  need(ROOMS.includes(manifest.room), `theme.json: "room" must be one of ${ROOMS.join(', ')}`);
  for (const [vn, v] of Object.entries(variantsOk ? manifest.variants : {})) {
    const sound = isVariant(v) && v.values.length >= 2 && v.values.includes(v.default);
    need(sound, `theme.json: variant "${vn}" needs attr, values (≥ 2) and a default that is one of them`);
    if (!isVariant(v)) auditable = false;
    else if (v.attr !== 'data-variant') warnings.push(`variant "${vn}" uses ${v.attr}: the collection's convention is data-variant`);
  }
  if (manifest.darkVariant) need(Object.values(variantsOk ? manifest.variants : {}).some((v) => isVariant(v) && v.values.includes(manifest.darkVariant)), `theme.json: darkVariant "${manifest.darkVariant}" is not a value of any variant`);
  if (manifest.contrast !== undefined) {
    const c = manifest.contrast;
    const object = !!c && typeof c === 'object' && !Array.isArray(c);
    const pairsOk = object && (c.pairs === undefined || (Array.isArray(c.pairs) && c.pairs.every(isPair)));
    const decorativeOk = object && (c.decorative === undefined || (Array.isArray(c.decorative) && c.decorative.every((x) => typeof x === 'string')));
    need(object, 'theme.json: "contrast" must be an object');
    if (object) {
      need(pairsOk, 'theme.json: contrast.pairs must be a list of [foreground, background], each a token name or a #hex colour');
      need(decorativeOk, 'theme.json: contrast.decorative must be a list of token names');
    }
    if (!pairsOk || !decorativeOk) auditable = false;
  }

  for (const sel of unsupportedRootRules(css)) errors.push(`${name}.css: \`${sel}\` sets tokens the checker cannot place: use :root or :root[data-attr='value'] (each attribute once) at the top level`);
  for (const x of nonCssWhitespace(css)) errors.push(spaceError(`${name}.css`, x));
  const blocks = rootBlocks(css);
  const base = new Set(blocks.filter((b) => !Object.keys(b.conds).length).flatMap((b) => Object.keys(b.decls)));
  for (const k of [...BASE_TOKENS, ...CODE_TOKENS]) need(base.has(k), `${name}.css: --${k} is not declared in a plain :root rule (a theme sets every base and code token itself)`);
  for (const r of ROLES) need(new RegExp(`\\.${r}\\b`).test(strip(css)), `${name}.css: the type role .${r} is not defined`);

  for (const v of Object.values(variantsOk ? manifest.variants : {}).filter(isVariant)) for (const val of v.values) {
    if (val === v.default) continue;
    need(blocks.some((b) => b.conds[attrKey(v)] === val), `${name}.css: no :root[${v.attr}='${val}'] rule: the variant "${val}" changes nothing`);
  }
  if (manifest.tones) need(blocks.some((b) => b.conds['data-tone']), `${name}.css: theme.json says "tones": true but no :root[data-tone='…'] rule exists`);

  need(/import\s+['"]\.\.\/neutral\.css['"]/.test(indexTs) && /import\s+['"]\.\.\/kit\/kit\.css['"]/.test(indexTs) && indexTs.indexOf('neutral.css') < indexTs.indexOf('kit.css') && indexTs.indexOf('kit.css') < indexTs.indexOf(`./${name}.css`),
    `index.ts: must import ../neutral.css, then ../kit/kit.css, then ./${name}.css, in that order`);
  need(/export\s+const\s+fonts\b/.test(indexTs) && /export\s+const\s+variants\b/.test(indexTs), 'index.ts: must export `fonts` and `variants`');

  need(readme != null, 'README.md is missing');
  if (readme && /https?:\/\//.test(readme)) need(/checked\s+20\d\d-\d\d-\d\d/i.test(readme), 'README.md has links but no "checked YYYY-MM-DD"');
  if (repoDeps) for (const p of Array.isArray(manifest.packages) ? manifest.packages : []) need(p in repoDeps, `package.json: "${p}" (a font of this theme) is not a dependency`);
  if (previews === false) warnings.push('no preview in docs/media/themes/ (npm run gallery -- ' + name + ' makes it)');
  return { errors, warnings, auditable };
}

// ── cli ────────────────────────────────────────────────────────────────────────────────────────────────────────────
function checkTheme(name, themesDir, repo) {
  try { return checkThemeFiles(name, themesDir, repo); }
  catch (e) { return { name, errors: [`internal error while checking: ${e.message} (${(e.stack ?? '').split('\n')[1]?.trim() ?? 'no stack'})`], warnings: [], notes: [], checked: 0, looks: 0, tones: 0 }; } // one broken theme never hides the others
}

function checkThemeFiles(name, themesDir, repo) {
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
  if (!lint.auditable) { out.warnings.push('contrast not checked: fix the theme.json errors above first'); return out; }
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
  const unplaced = unsupportedRootRules(css).map((sel) => `\`${sel}\` sets tokens the checker cannot place: use :root or :root[data-attr='value'] (each attribute once) at the top level`);
  const spaces = nonCssWhitespace(css).map((x) => spaceError(basename(file), x));
  return { name: basename(file), errors: [...unplaced, ...spaces, ...a.failures.map((f) => `contrast ${f}`)], warnings: [], notes: a.notes, checked: a.checked, looks: a.looks, tones: a.tones };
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

/**
 * Is this file the script node was started with? Real paths on both sides: argv[1] keeps a symlinked project path while
 * import.meta.url is already resolved (as in upgrade.mjs). An argv[1] that is not a file ("-" when a module is piped in on
 * stdin) is not this script, so an import stays inert instead of throwing.
 */
function isEntrypoint() {
  try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}
if (isEntrypoint()) process.exit(main(process.argv.slice(2)));
