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
//   · theme.json: name (= folder), title, summary, packages, fonts, variants (at most one axis, named "look"), room, tones
//     (false, or a map of the gallery's scene ids to the theme's tones: {"02": "violet"})
//   · <name>.css declares, in plain `:root`, the base tokens and all 17 --code-* tokens, and the five type roles;
//     outside `:root` a text colour (`color:`) is a var(), never a literal, so that the contrast check sees it
//     (a literal that is not text, or not meant to be read, carries a `/* decorative */` comment after it)
//   · index.ts imports neutral.css → kit/kit.css → ./<name>.css, and exports fonts and variants (and darkVariant when theme.json has one), and reads only keys theme.json declares
//   · every font spec is "[italic] <weight> <size>px <family>"; every text colour outside :root is a var() (or inherit/currentColor/unset), and so is every colour token the audit reads
//   · every non-default variant value has a [data-variant='…'] rule; a theme with `tones` has [data-tone='…'] rules
//   · README.md; links in it carry "checked YYYY-MM-DD"
// Contrast: it cascades neutral.css → kit.css → <name>.css the way the browser would for
// <html data-variant="…" data-tone="…"> (rule specificity first, then source order), for every variant value × every tone
// (+ none), and requires 4.5:1 for:
//   · ink, ink-2, ink-3, accent on bg, and on surface (`contrast.surface: false` opts out: a theme whose panels re-scope the
//     tokens, which must then list the panel's ink, accent and ok/warning/fault pairs in `contrast.pairs` itself)
//   · every --code-* on --code-bg, which must be opaque (a code block sits on the stage, a panel or a sheet: its backdrop is not known)
//   · ok, warning, fault on bg and surface, in every tone (a tone whose ground they do not read on restates them)
//   · --op-accent on the operator UI (#161616), white on --op-accent-strong
//   · `contrast.pairs` of theme.json: extra [foreground, background] token pairs (a token name or a #hex)
// `contrast.decorative` lists tokens that are never text (they are reported, not failed).
// Colours must be hex or rgb()/rgba() in the comma syntax or the space syntax, read as a browser reads them (or var(--other), fallbacks
// included): a token the checker cannot read, or that a browser would reject, is an error.
// `bg` must be opaque. A translucent --surface, or a background in `contrast.pairs`, is read as sitting on `bg` (panels do).
// The CSS (the theme's, and the neutral.css and kit.css under it) is read once, the way a browser's tokenizer reads it (see scanCss).
// What a browser would recover from by dropping or cutting something is an error, never a guess, and a stylesheet with such a problem is not audited.
// Only top-level `:root` rules are read. `:root[data-x='y']` (quotes optional) is a condition; any other rule that names `:root` and sets
// custom properties (`:root.dark`, `:is(:root)`, `:root[data-x]`, a repeated attribute, one inside @media) cannot be placed, so it is an error, never ignored.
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

// ── a stylesheet the way a browser's tokenizer reads it ────────────────────────────────────────────────────────────
// A regex over CSS is wrong for some input: a `}` or `;` inside a string, a comment between two tokens, a line break that
// ends a string, a rule written inside another one. So CSS is read in one place, here, and nothing else looks at raw text.
// The rules follow CSS Syntax Level 3 and were checked against Chromium on 2026-12-27 (tests R57–R60, and a differential fuzz
// that compares what this reads with getComputedStyle). Where a browser would recover by dropping or cutting something, this
// reports a problem instead of guessing: a theme is plain CSS, and a stylesheet with a problem is not audited.
const isSpace = (c) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f'; // CSS whitespace, and nothing else
const isLineBreak = (c) => c === '\n' || c === '\r' || c === '\f'; // CRLF is one line break
const isHexDigit = (c) => c !== undefined && /^[0-9a-f]$/i.test(c);
const NAME_CHAR = /[\w\u0080-\uFFFF-]/; // what continues a name: `myurl(` is a function called myurl, not url(
const UNPRINTABLE = /[\u0000-\u0008\u000B\u000E-\u001F\u007F]/;
const CLOSES = { ')': '(', ']': '[', '}': '{' };
const MAX_PROBLEMS = 20;
const trimCss = (s) => s.replace(/^[ \t\r\n\f]+|[ \t\r\n\f]+$/g, ''); // not trim(): JS also trims U+00A0, which CSS keeps

/**
 * One pass over a stylesheet: { code, text, match, problems, note }.
 *   code     same length as the input, with every comment blanked to spaces and the inside of every string and unquoted
 *            url() replaced by `_`. Braces, brackets, parentheses and semicolons left in it are syntax, so structure is read here.
 *   text     the same, but strings and urls keep their characters: selectors and values are cut out of it.
 *   match    for each ( [ { and its closer, the index of the other one (-1 elsewhere). A bracket that has no partner is blanked to `_` in `code`.
 *   problems { at, line, message }: a comment, string, url( or bracket that is never closed, a line break that ends a string,
 *            a backslash outside a string, a closer that closes nothing. (parseSheet adds the ones about rules.)
 * Strings end at their quote, at the end of the file, or at an unescaped line break (LF, CR or FF), which is then read as syntax again.
 * A backslash followed by a line break (CRLF is one) goes on to the next line; a hex escape takes up to six digits and one space.
 */
export function scanCss(css) {
  const n = css.length;
  const code = new Array(n);
  const text = new Array(n);
  const match = new Int32Array(n).fill(-1);
  const problems = [];
  const stack = [];
  const lineAt = (at) => { let line = 1; for (let k = 0; k < at; k++) if (css.charCodeAt(k) === 10) line++; return line; };
  const note = (at, message) => { if (problems.length < MAX_PROBLEMS) problems.push({ at, line: lineAt(at), message }); };
  const keep = (from, to) => { for (let k = from; k < to; k++) code[k] = text[k] = css[k]; };
  const blank = (from, to) => { for (let k = from; k < to; k++) code[k] = text[k] = css[k] === '\n' ? '\n' : ' '; };
  const mask = (from, to) => { for (let k = from; k < to; k++) { text[k] = css[k]; code[k] = css[k] === '\n' ? '\n' : '_'; } };

  /** A string from its opening quote; returns where reading goes on. */
  const string = (start) => {
    const quote = css[start];
    let k = start + 1;
    let closed = false;
    while (k < n) {
      const c = css[k];
      if (c === quote) { closed = true; break; }
      if (isLineBreak(c)) break; // a bad string: the line break is not part of it, and what follows is syntax
      if (c !== '\\') { k++; continue; }
      const next = css[k + 1];
      if (next === undefined) k++;
      else if (next === '\r' && css[k + 2] === '\n') k += 3;
      else if (isHexDigit(next)) {
        let m = k + 1;
        for (let d = 0; d < 6 && isHexDigit(css[m]); d++) m++;
        if (css[m] === '\r' && css[m + 1] === '\n') m += 2; else if (isSpace(css[m])) m++;
        k = m;
      } else k += 2; // an escaped character, a line break included
    }
    const end = Math.min(k, n);
    code[start] = text[start] = quote;
    mask(start + 1, end);
    if (closed) { code[k] = text[k] = quote; return k + 1; }
    note(start, k < n
      ? 'a string that a line break ends: CSS starts over at the line break, so the rest is read as syntax (close the string, or escape the line break with \\)'
      : 'a string that is never closed: it runs to the end of the file (add the closing quote)');
    return end;
  };

  /** `url(` at `start`: a quoted argument is an ordinary function, an unquoted one is a single token that swallows { } ; whole. */
  const url = (start) => {
    let j = start + 4;
    while (j < n && isSpace(css[j])) j++;
    if (css[j] === '"' || css[j] === "'") { keep(start, start + 4); stack.push({ ch: '(', at: start + 3 }); return start + 4; }
    let bad = false;
    let k = j;
    while (k < n && css[k] !== ')') {
      const c = css[k];
      if (c === '\\') { if (k + 1 >= n || isLineBreak(css[k + 1])) { bad = true; k++; } else k += 2; continue; }
      if (isSpace(c)) { let m = k; while (m < n && isSpace(css[m])) m++; if (css[m] !== ')') bad = true; k = m; continue; }
      if (c === '"' || c === "'" || c === '(' || UNPRINTABLE.test(c)) bad = true;
      k++;
    }
    const end = k < n ? k + 1 : n;
    keep(start, start + 3);
    mask(start + 3, end);
    if (k >= n) note(start, 'a url( that is never closed: it runs to the end of the file (add the closing parenthesis)');
    else if (bad) note(start, 'a url() a browser rejects: an unquoted url holds no space, quote or ( inside (quote it)');
    return end;
  };

  let i = 0;
  while (i < n) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      if (close < 0) note(i, 'a comment that is never closed: everything after it is part of it (add */)');
      const stop = close < 0 ? n : close + 2;
      blank(i, stop);
      i = stop;
    } else if (c === '"' || c === "'") i = string(i);
    else if ((c === 'u' || c === 'U') && /^url\(/i.test(css.slice(i, i + 4)) && !(i > 0 && NAME_CHAR.test(css[i - 1]))) i = url(i);
    else if (c === '\\') {
      note(i, 'a backslash outside a string (an escape in a name or selector): the checker does not read those, and a theme needs none');
      code[i] = '_'; text[i] = c;
      if (i + 1 < n && !isLineBreak(css[i + 1])) { code[i + 1] = '_'; text[i + 1] = css[i + 1]; i += 2; } else i++;
    } else if (c === '(' || c === '[' || c === '{') { stack.push({ ch: c, at: i }); code[i] = text[i] = c; i++; }
    else if (c === ')' || c === ']' || c === '}') {
      const top = stack[stack.length - 1];
      if (top && top.ch === CLOSES[c]) { stack.pop(); match[top.at] = i; match[i] = top.at; code[i] = text[i] = c; }
      else { note(i, `a ${c} that closes nothing: remove it`); code[i] = '_'; text[i] = c; }
      i++;
    } else { code[i] = text[i] = c; i++; }
  }
  for (const open of stack) { note(open.at, `a ${open.ch} that is never closed: add its ${{ '(': ')', '[': ']', '{': '}' }[open.ch]}`); code[open.at] = '_'; }
  problems.sort((a, b) => a.at - b.at);
  return { code: code.join(''), text: text.join(''), match, problems, note };
}

/** The comment-free, string-free skeleton of a stylesheet (see scanCss). */
const strip = (css) => scanCss(css).code;

const BANG = /[ \t\r\n\f]*![ \t\r\n\f]*important[ \t\r\n\f]*$/i;
/** `@` starts an at-rule only when a name follows: `@media`, `@-x`, `@--x`, `@_x`. After `@"";` or `@1;` it is a delimiter and the rest is a selector. */
const startsName = (code, at) => /^(?:-?[A-Za-z_\u0080-\uFFFF]|--)/.test(code.slice(at, at + 2));

/**
 * Every style rule of a stylesheet, one entry per selector of a comma list: { selector, list, decls: { token: value }, important, atRules }
 * (`list` is every selector of the comma list the rule was written with: a browser drops the rule whole when one of them is invalid),
 * and the problems found on the way. `important` is the set of tokens whose declaration in the rule is `!important` (their value
 * in `decls` has the flag removed). `atRules` are the at-rule preludes the rule sits inside (`@media …`).
 * What a browser does is followed, not guessed:
 *   · a statement at-rule (@import, @charset, @layer a, b;) ends at its `;` and is not a rule; CDO and CDC (`<!--`, `-->`) between the rules of the sheet are dropped
 *   · at the top of the sheet a `;` that is not ending an at-rule is part of the next selector, which the browser then drops: a problem, and that rule is not read
 *   · a comma list with an empty selector (`:root, { }`) is dropped whole: a problem, and not read
 *   · a rule inside a style rule (CSS nesting) means `.outer .inner`, never a top-level rule: a problem, and not read
 *   · a custom property's value ends at the first `;` outside ( ) [ ] { }; braces in it are data, and an empty value (`--x:;`) is a value
 *   · a rule inside an at-rule is read (rootBlocks and unsupportedRootRules decide what to do with it); items in an at-rule's body that end in `;` are declarations
 * When there are problems the rules are what could be read; callers report the problems and do not audit them.
 */
export function parseSheet(css) {
  const sc = scanCss(css);
  const { code, text, match } = sc;
  const rules = [];
  const skipSpace = (from, to) => { let k = from; while (k < to && isSpace(code[k])) k++; return k; };

  /** The `!` delimiters at the top level of a value (not inside ( ) [ ] { } or a string) between `from` and `to`: only a trailing `!important` is allowed in one. */
  const looseBangs = (from, to) => {
    let count = 0;
    for (let k = from; k < to; k++) {
      const c = code[k];
      if (c === '(' || c === '[' || c === '{') k = match[k];
      else if (c === '!') count++;
    }
    return count;
  };

  /** The custom properties set in the body of a style rule, between `from` and `to`. */
  const readDeclarations = (from, to) => {
    const decls = {};
    const important = new Set();
    let i = from;
    for (;;) {
      i = skipSpace(i, to);
      if (i >= to) break;
      if (code[i] === ';') { i++; continue; }
      const custom = code.startsWith('--', i);
      let k = i;
      let block = -1;
      while (k < to && code[k] !== ';') {
        const c = code[k];
        if (c === '(' || c === '[' || (c === '{' && custom)) k = match[k] + 1;
        else if (c === '{') { block = k; break; }
        else k++;
      }
      if (block >= 0) { sc.note(i, 'a rule inside a rule (CSS nesting): the checker reads top-level rules only, so write it at the top level'); i = match[block] + 1; continue; }
      const name = custom ? /^--([\w-]+)[ \t\r\n\f]*:/.exec(code.slice(i, k)) : null;
      if (name) {
        const from = i + name[0].length;
        const value = trimCss(text.slice(from, k));
        const flagged = BANG.test(value);
        if (looseBangs(from, k) > (flagged ? 1 : 0)) sc.note(i, `--${name[1]} holds a ! that is not !important: a browser drops the whole declaration (remove the !)`);
        else if (!(important.has(name[1]) && !flagged)) { decls[name[1]] = trimCss(value.replace(BANG, '')); if (flagged) important.add(name[1]); }
      }
      i = k + 1;
    }
    return { decls, important };
  };

  /** The items between `from` and `to`: the sheet itself, or (nested) the body of an at-rule. */
  const walk = (from, to, nested, atRules) => {
    let i = from;
    for (;;) {
      i = skipSpace(i, to);
      if (i >= to) return;
      if (!nested && code.startsWith('<!--', i)) { i += 4; continue; }
      if (!nested && code.startsWith('-->', i)) { i += 3; continue; }
      const atRule = code[i] === '@' && startsName(code, i + 1);
      let k = i;
      let block = -1;
      let stray = false;
      while (k < to) {
        const c = code[k];
        if (c === '(' || c === '[') { k = match[k] + 1; continue; }
        if (c === '{') { block = k; break; }
        if (c === ';') { if (atRule || nested) break; stray = true; }
        k++;
      }
      if (atRule) {
        if (block >= 0) { walk(block + 1, match[block], true, [...atRules, text.slice(i, block).replace(/\s+/g, ' ').trim()]); i = match[block] + 1; }
        else i = k + 1;
        continue;
      }
      if (block < 0) { i = k + 1; continue; } // a declaration in an at-rule's body, or what is left at the end of the sheet
      const next = match[block] + 1;
      if (stray) { sc.note(i, 'a ; in front of a selector: a browser takes it as part of the selector and drops the rule (remove the ;)'); i = next; continue; }
      const selectors = [];
      let part = i;
      for (let s = i; s <= block; s++) {
        if (s === block || code[s] === ',') { selectors.push(trimCss(text.slice(part, s))); part = s + 1; }
        else if (code[s] === '(' || code[s] === '[') s = match[s];
      }
      if (selectors.some((x) => !x)) { sc.note(i, 'an empty selector in a list: a browser drops the whole rule (remove the extra comma)'); i = next; continue; }
      const { decls, important } = readDeclarations(block + 1, match[block]);
      for (const selector of selectors) rules.push({ selector, list: selectors, decls, important, atRules });
      i = next;
    }
  };
  walk(0, code.length, false, []);
  sc.problems.sort((a, b) => a.at - b.at);
  return { rules, problems: sc.problems };
}

const styleRules = (css) => parseSheet(css).rules;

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
 * An attribute name and an unquoted value must be CSS identifiers (`night`, `-a`, `_a`; not `02`, `-1`, `a.b`, `a;b`, `!`): a
 * browser drops the whole rule when they are not, so reading them as written would apply a rule that never applies. A quoted
 * value is text, but one with a backslash (an escape this does not undo) or a raw line break (it ends the string) is not read.
 */
const IDENT = /^(?:--|-?[A-Za-z_\u0080-\uFFFF])[\w\u0080-\uFFFF-]*$/; // Chromium's selector parser, checked 2026-12-27: never accepts less than this
export function rootConds(selector) {
  if (!ROOT.test(selector)) return undefined;
  const rest = selector.slice(':root'.length);
  const attr = /\[[ \t\r\n\f]*([\w-]+)[ \t\r\n\f]*=[ \t\r\n\f]*(?:'([^']*)'|"([^"]*)"|([^ \t\r\n\f\]'"=]+))[ \t\r\n\f]*\]/y;
  const conds = {};
  while (attr.lastIndex < rest.length) {
    const m = attr.exec(rest);
    const name = m?.[1].toLowerCase();
    if (!m || Object.hasOwn(conds, name) || !IDENT.test(m[1])) return null;
    const value = m[2] ?? m[3] ?? m[4];
    if (m[4] !== undefined ? !IDENT.test(value) : /[\\\n\r\f]/.test(value)) return null;
    conds[name] = value;
  }
  return conds;
}

/**
 * A rule is applied only when every selector of its list is valid, and the checker can judge no selector but a plain `:root`
 * (`1q`, `.1q` and `:hovr` look like selectors and are not): so a `:root` rule is placed from a list of plain `:root` rules only.
 */
const onlyRoots = (list) => list.every((m) => rootConds(m));

/** The plain `:root[...]` rules of a stylesheet: { conds: { 'data-x': 'y' }, decls: { token: value }, important: Set of tokens, order }. */
export function rootBlocks(css, fileOrder = 0) {
  const blocks = [];
  let n = 0;
  for (const r of styleRules(css)) {
    const conds = rootConds(r.selector);
    if (!conds || r.atRules.length || !onlyRoots(r.list)) continue; // not :root, a selector we cannot read (unsupportedRootRules), inside an at-rule, or in a list with anything else
    blocks.push({ conds, decls: r.decls, important: r.important, order: fileOrder * 1e6 + n++ });
  }
  return blocks;
}

/** A selector that names `:root` somewhere: `:is(:root)`, `html:root`, `:not(.q):root`. Not `:rootx`, and not `:root` inside a string. */
const NAMES_ROOT = /:root(?![\w-])/i;
const withoutStrings = (selector) => selector.replace(/"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'/g, '""');

/**
 * Rules that set custom properties on a selector naming `:root` that `rootBlocks` cannot place: `:root.dark`, `:root[data-x]`,
 * `:is(:root, .q)`, `html:root`, a plain `:root` inside an at-rule. Each can change a token on <html> that the audit read from a
 * plain `:root` rule, and reading it as "always" or "never" would make the contrast check say something untrue, so they are
 * errors. Returns the selectors, with their at-rule when there is one.
 * (A selector that matches <html> without naming `:root`, `html[data-variant=…]` or `*`, is not found here: it is the business
 * of the literal-override lint, which looks at every selector that is not plain `:root`.)
 */
export function unsupportedRootRules(css) {
  const seen = new Set();
  return styleRules(css)
    .filter((r) => r.list.some((m) => NAMES_ROOT.test(withoutStrings(m))) && Object.keys(r.decls).length && (!onlyRoots(r.list) || r.atRules.length))
    .filter((r) => !seen.has(r.list) && seen.add(r.list)) // a list is one rule: named once
    .map((r) => (r.atRules.length ? `${r.atRules.join(' ')} { ${r.list.join(', ')} }` : r.list.join(', ')));
}

/** The errors for unsupportedRootRules, each starting with the file it is in (`demo.css: …`). */
const unplacedErrors = (file, css) => unsupportedRootRules(css).map((sel) => `${file}: \`${sel}\` sets tokens the checker cannot place: use :root or :root[data-attr='value'] (each attribute once) at the top level`);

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
const clamp = (v, scale) => Math.min(scale, Math.max(0, v));
const COLOR_NUMBER = /[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/y; // a CSS <number>: `5.` is not one, `1e2` is
const STARTS_NAME = /^(?:-[A-Za-z_\u0080-\uFFFF-]|[A-Za-z_\u0080-\uFFFF])/; // what makes a number a dimension: 5px, 1e, 1_0
/** The inside of rgb( ) cut the way the tokenizer cuts it: [{ k: 'n' | 'p' | ',' | '/', v }], or null at anything else (a name, a unit, a bracket). */
function colorArgs(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (isSpace(c)) { i++; continue; } // a comment was blanked to spaces: it separates tokens, like whitespace does
    if (c === ',' || c === '/') { out.push({ k: c }); i++; continue; }
    COLOR_NUMBER.lastIndex = i;
    const m = COLOR_NUMBER.exec(src);
    if (!m) return null;
    i += m[0].length;
    if (STARTS_NAME.test(src.slice(i, i + 2))) return null;
    if (src[i] === '%') { out.push({ k: 'p', v: parseFloat(m[0]) }); i++; } else out.push({ k: 'n', v: parseFloat(m[0]) });
  }
  return out;
}
/**
 * #rgb / #rgba / #rrggbb / #rrggbbaa / rgb() / rgba() → { r, g, b, a }, or null for anything a browser would not read as a colour.
 * rgb() and rgba() are one function with two syntaxes (checked in Chromium on 2026-12-27):
 *   comma:  `n, n, n` or `p, p, p`, then an optional `, alpha`: all three channels numbers or all percentages
 *   space:  `v v v`, then an optional `/ alpha`: any mix of numbers and percentages
 * Mixing the two (`rgb(1 2, 3)`, `rgb(1, 2, 3 / 0.5)`), a missing or extra separator, or a `none` is no colour. Channels clamp to 0–255 and round to
 * a whole number, as the browser paints them (`50%` is 128), and alpha clamps to 0–1.
 */
export function parseColor(v) {
  v = trimCss(v);
  let m = v.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = v.match(/^rgba?\(([^]*)\)$/i);
  if (!m) return null;
  const args = colorArgs(m[1]);
  if (!args) return null;
  const shape = args.map((t) => t.k).join('');
  const comma = /^[np],[np],[np](?:,[np])?$/.test(shape) && shape[0] === shape[2] && shape[2] === shape[4];
  if (!comma && !/^[np][np][np](?:\/[np])?$/.test(shape)) return null;
  const values = args.filter((t) => t.k === 'n' || t.k === 'p');
  const [r, g, b] = values.slice(0, 3).map((t) => Math.round(clamp(t.k === 'p' ? (t.v / 100) * 255 : t.v, 255))); // a browser keeps 8 bits per channel
  const alpha = values[3];
  return { r, g, b, a: alpha ? clamp(alpha.k === 'p' ? alpha.v / 100 : alpha.v, 1) : 1 };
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

/** Those characters in `css`, outside strings, urls and comments, one entry per character: { code: 'U+00A0', name, line (the first), count }. */
export function nonCssWhitespace(css) {
  const { code: text } = scanCss(css); // strings, urls and comments keep their lines and lose their characters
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

/**
 * Everything wrong with how a stylesheet is written, as messages that start with `file:line:`. `structural` is true when the
 * rules could not be read the way a browser reads them (a string or bracket left open, a rule inside a rule…): what the
 * stylesheet says is then not known, so nothing that depends on it is checked.
 */
export function cssProblems(file, css) {
  const sheet = parseSheet(css);
  return {
    structural: sheet.problems.length > 0,
    errors: [...sheet.problems.map((p) => `${file}:${p.line}: ${p.message}`), ...nonCssWhitespace(css).map((x) => spaceError(file, x))],
  };
}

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

// ── literal text colours ─────────────────────────────────────────────────────────────────────────────────────────────
const ROOT_ONLY = /^:root(?:\[[^\]]+\])*(?:\s*,\s*:root(?:\[[^\]]+\])*)*$/i; // :ROOT is :root
/** What a text colour outside :root may be: a token, or a keyword that adds no colour of its own (it follows the parent's). */
const TOKEN_OR_INHERITED = /^(?:var\(|inherit\b|currentcolor\b|unset\b)/i;
const DECORATIVE_MARK = '\u0000';

/**
 * The rules whose selector is not made of `:root` alone: { selector, body }. Comments are read first: a commented-out
 * declaration is not one, a brace in a comment is not a rule, and `/* decorative *\/` leaves DECORATIVE_MARK behind.
 * (`html:root`, `html[data-variant=…]`, `.stage` and `:root, .stage` all count as outside: the cascade reads `:root` only.)
 */
function* rulesOutsideRoot(css) {
  const clean = css
    .replace(/\/\*([\s\S]*?)\*\//g, (_, c) => (/decorative/i.test(c) ? ` ${DECORATIVE_MARK} ` : ' '))
    // a statement at-rule (`@import '@fontsource/x';`, `@charset`, `@layer a, b;`) has no block: left in, the `@` inside its string
    // starts the next rule's selector in the middle of it (`fontsource/x'; :root`) and `:root` no longer looks like `:root`
    .replace(/@[\w-]+[^{};]*;/g, ' ');
  for (const m of clean.matchAll(/([^{}@]+?)\s*{([^{}]*)}/g)) {
    const selector = m[1].replace(/\s+/g, ' ').trim();
    if (selector && !ROOT_ONLY.test(selector)) yield { selector, body: m[2] };
  }
}

/**
 * `color:` declarations outside `:root` whose value is not a `var()` (the contrast check reads tokens only, so any other
 * text colour (a hex, a named colour, rgb(), color-mix()…) would escape it). `inherit`, `currentColor` and `unset` add no
 * colour of their own and pass. `/* decorative *\/` right after the declaration, or before its `;`, opts it out.
 * Comments are read first: a commented-out declaration is not one, and a brace in a comment is not a rule.
 * The property name and `:root` ignore case, as they do in a browser (`COLOR: #fff` is a text colour, `:ROOT` is `:root`).
 */
export function literalTextColors(css) {
  const out = [];
  for (const { selector, body } of rulesOutsideRoot(css)) {
    for (const d of body.matchAll(/(?<![\w-])color\s*:\s*([^;}]+?)\s*(;|$)\s*(\u0000)?/gi)) {
      const decorative = !!d[3] || d[1].includes(DECORATIVE_MARK);
      const value = d[1].replace(DECORATIVE_MARK, '').trim();
      if (!TOKEN_OR_INHERITED.test(value) && !decorative) out.push({ selector, value });
    }
  }
  return out;
}

/** The colour tokens `contrastAudit` reads. Hairlines, `--accent-strong` and the font stacks draw no text it judges. */
const AUDITED_TOKENS = new Set(['bg', 'surface', 'ink', 'ink-2', 'ink-3', 'accent', 'ok', 'warning', 'fault', 'op-accent', 'op-accent-strong', ...CODE_TOKENS]);

/**
 * Declarations of a token the contrast audit reads (AUDITED_TOKENS) under a selector other than `:root`, whose value is
 * not a `var()`: { selector, token, value }. The cascade reads `:root` rules only, so `html[data-variant='night'] { --ink: #fff }`
 * or `.stage { --bg: #000 }` would change a colour the audit never sees. A `var()` (and `inherit`/`unset`) is fine: the kit's
 * `.bd-code { --ink: var(--code-plain) }` re-scopes onto tokens that are judged where they are declared. `/* decorative *\/`
 * opts a declaration out. Custom property names are case-sensitive (`--Ink` is not `--ink`). `extraTokens` are the
 * token names a theme lists in `contrast.pairs`: the audit reads those too.
 */
export function literalTokenOverrides(css, extraTokens = []) {
  const audited = new Set([...AUDITED_TOKENS, ...extraTokens]);
  const out = [];
  for (const { selector, body } of rulesOutsideRoot(css)) {
    for (const d of body.matchAll(/(?<![\w-])--([\w-]+)\s*:\s*([^;}]+?)\s*(;|$)\s*(\u0000)?/g)) {
      if (!audited.has(d[1])) continue;
      const decorative = !!d[4] || d[2].includes(DECORATIVE_MARK);
      const value = d[2].replace(DECORATIVE_MARK, '').trim();
      if (!TOKEN_OR_INHERITED.test(value) && !decorative) out.push({ selector, token: d[1], value });
    }
  }
  return out;
}

// ── font specs ───────────────────────────────────────────────────────────────────────────────────────────────────────
// theme.json `fonts` are document.fonts.load() specs; the gallery proves each one is backed by a loaded @font-face.
const FONT_SPEC = /^(?:(italic|oblique)\s+)?(\d{3})\s+[\d.]+px\s+(.+)$/;
const unquote = (f) => String(f).replace(/^["']|["']$/g, '');

/** "800 100px \"Orbitron Variable\"" → { italic, weight, family }, or null when it is not "[italic] <weight> <size>px <family>". */
export function parseFontSpec(spec) {
  const m = typeof spec === 'string' ? spec.match(FONT_SPEC) : null;
  return m ? { italic: !!m[1], weight: Number(m[2]), family: unquote(m[3]) } : null;
}

/** A FontFace `weight` as [low, high]: "400", "100 900", or the keywords a face may report instead ("normal" is 400, "bold" 700). */
export function weightRange(weight) {
  const keyword = { normal: 400, bold: 700 };
  const nums = String(weight ?? 'normal').trim().split(/\s+/).map((w) => keyword[w.toLowerCase()] ?? Number(w));
  if (!nums.length || nums.length > 2 || nums.some((n) => !Number.isFinite(n))) return null;
  return [nums[0], nums[1] ?? nums[0]];
}

/** The specs that no loaded face backs. `faces` are { family, weight, style, status } read from document.fonts. */
export function missingFonts(specs, faces) {
  const out = [];
  for (const spec of specs) {
    const want = parseFontSpec(spec);
    if (!want) { out.push(`${spec} (cannot parse)`); continue; }
    const backed = faces.some((f) => {
      if (unquote(f.family) !== want.family || f.status !== 'loaded') return false;
      const range = weightRange(f.weight);
      return !!range && want.weight >= range[0] && want.weight <= range[1] && (f.style !== 'normal') === want.italic;
    });
    if (!backed) out.push(spec);
  }
  return out;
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
  for (const f of Array.isArray(manifest.fonts) ? manifest.fonts : []) if (typeof f === 'string') need(parseFontSpec(f), `theme.json: font spec "${f}" is not "[italic] <weight> <size>px <family>" (the gallery cannot match it to a loaded face)`);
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
  const axes = Object.keys(variantsOk ? manifest.variants : {});
  need(axes.length <= 1, 'theme.json: at most one variant axis per theme (the toggle and the gallery cycle one)');
  need(axes.every((k) => k === 'look'), 'theme.json: the variant axis is named "look" (init and the gallery wire `variants.look`)');
  if (manifest.contrast && typeof manifest.contrast === 'object' && !Array.isArray(manifest.contrast) && manifest.contrast.surface === false) {
    const fgs = (Array.isArray(manifest.contrast.pairs) ? manifest.contrast.pairs : []).filter(isPair).map((pr) => pr[0]);
    for (const st of ['ok', 'warning', 'fault']) need(fgs.some((f) => new RegExp(`(^|-)${st}$`).test(f)), `theme.json: contrast.surface is false (panels re-scope the tokens), so list the panel's ${st} colour in contrast.pairs, e.g. ["panel-${st}", "panel"]: nothing else checks it`);
  }

  const written = cssProblems(`${name}.css`, css);
  errors.push(...written.errors);
  if (written.structural) auditable = false; // what the rules say is not known, so the checks below would only repeat the damage
  else {
    errors.push(...unplacedErrors(`${name}.css`, css));
    const blocks = rootBlocks(css);
    const base = new Set(blocks.filter((b) => !Object.keys(b.conds).length).flatMap((b) => Object.keys(b.decls)));
    for (const k of [...BASE_TOKENS, ...CODE_TOKENS]) need(base.has(k), `${name}.css: --${k} is not declared in a plain :root rule (a theme sets every base and code token itself)`);
    for (const r of ROLES) need(new RegExp(`\\.${r}\\b`).test(strip(css)), `${name}.css: the type role .${r} is not defined`);

    for (const v of Object.values(variantsOk ? manifest.variants : {}).filter(isVariant)) for (const val of v.values) {
      if (val === v.default) continue;
      need(blocks.some((b) => b.conds[attrKey(v)] === val), `${name}.css: no :root[${v.attr}='${val}'] rule: the variant "${val}" changes nothing`);
    }
    const toneRules = new Set(blocks.map((b) => b.conds['data-tone']).filter(Boolean));
    if (manifest.tones === undefined || manifest.tones === false) {
      need(!toneRules.size, `${name}.css defines :root[data-tone='…'] rules but theme.json has no "tones": list the tones the gallery shows ({"02": "violet"})`);
    } else if (manifest.tones === true) {
      // the shape before the gallery: a flag. Themes copied into a talk with it keep checking; the gallery shows no tone for it
      need(toneRules.size > 0, `theme.json has "tones": true but ${name}.css defines no :root[data-tone='…'] rule`);
      warnings.push('theme.json: "tones": true is the old shape; list the tones the gallery shows ({"02": "violet"}) to see them in the previews');
    } else {
      need(manifest.tones && typeof manifest.tones === 'object' && !Array.isArray(manifest.tones), 'theme.json: "tones" must be false, or a map of the gallery\'s scene ids to tones ({"02": "violet"})');
      for (const [scene, tone] of Object.entries(manifest.tones && typeof manifest.tones === 'object' ? manifest.tones : {})) {
        need(toneRules.has(tone), `theme.json: tones["${scene}"] is "${tone}", which has no :root[data-tone='${tone}'] rule`);
      }
    }
    const pairTokens = (Array.isArray(manifest.contrast?.pairs) ? manifest.contrast.pairs : []).filter(isPair).flat().filter((t) => !t.startsWith('#'));
    for (const l of literalTokenOverrides(css, pairTokens)) errors.push(`${name}.css: \`${l.selector}\` sets --${l.token}: ${l.value} outside :root. The contrast check reads :root rules only: declare the colour as a token in :root and point at it with var(), or add /* decorative */ after it`);
    for (const l of literalTextColors(css)) errors.push(`${name}.css: \`${l.selector}\` sets color: ${l.value} outside :root. Use a token so the contrast check sees it, or add /* decorative */ after it`);
  }

  need(/import\s+['"]\.\.\/neutral\.css['"]/.test(indexTs) && /import\s+['"]\.\.\/kit\/kit\.css['"]/.test(indexTs) && indexTs.indexOf('neutral.css') < indexTs.indexOf('kit.css') && indexTs.indexOf('kit.css') < indexTs.indexOf(`./${name}.css`),
    `index.ts: must import ../neutral.css, then ../kit/kit.css, then ./${name}.css, in that order`);
  need(/export\s+const\s+fonts\b/.test(indexTs) && /export\s+const\s+variants\b/.test(indexTs), 'index.ts: must export `fonts` and `variants`');
  if (manifest.darkVariant) need(/export\s+const\s+darkVariant\b/.test(indexTs), 'index.ts: theme.json names a darkVariant, so index.ts must `export const darkVariant` (init imports it into the deck)');
  // index.ts may read only the keys theme.json declares: `theme.darkVariant` on a manifest without one is TS2339 in the talk that picks the theme (R47)
  const code = indexTs.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const bound = /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]\.\/theme\.json['"]/.exec(code)?.[1];
  if (bound) {
    const reads = code.replace(/'[^'\n]*'|"[^"\n]*"/g, '""'); // './theme.json' is not a read of theme.json
    for (const key of new Set([...reads.matchAll(new RegExp(`\\b${bound}\\.([A-Za-z_$][\\w$]*)`, 'g'))].map((m) => m[1]))) {
      need(key in manifest, `index.ts: reads ${bound}.${key}, but theme.json has no "${key}" (TypeScript rejects it in a talk that picks this theme: drop the read or declare the key)`);
    }
  }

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
  const engine = engineSheets(themesDir);
  out.errors.push(...engine.errors);
  if (!lint.auditable || engine.structural) { out.warnings.push('contrast not checked: fix the errors above first'); return out; }
  const a = contrastAudit([...engine.blocks, ...rootBlocks(css, 2)], manifest);
  out.errors.push(...a.failures.map((f) => `contrast ${f}`));
  Object.assign(out, { notes: a.notes, checked: a.checked, looks: a.looks, tones: a.tones });
  return out;
}

/**
 * What every theme builds on: themes/neutral.css (required) and themes/kit/kit.css. They are read the way the theme is: a stray
 * space or an unclosed string there changes a token the theme never wrote, so their problems are reported, naming the file.
 * { blocks (rootBlocks, in cascade order), errors, structural }
 */
function engineSheets(themesDir) {
  const out = { blocks: [], errors: [], structural: false };
  for (const [order, file, path] of [[0, 'neutral.css', join(themesDir, 'neutral.css')], [1, 'kit.css', join(themesDir, 'kit/kit.css')]]) {
    if (!existsSync(path)) {
      // a talk made before the kit has no kit.css and needs none; without neutral.css there is no base to read
      if (order === 0) { out.errors.push(`${file}: not found in ${themesDir} (run theme:check from the root of a beatdeck project, or give --themes-dir)`); out.structural = true; }
      continue;
    }
    const css = readFileSync(path, 'utf8');
    const written = cssProblems(file, css);
    out.errors.push(...written.errors);
    out.structural ||= written.structural;
    if (!written.structural) out.errors.push(...unplacedErrors(file, css));
    out.blocks.push(...rootBlocks(css, order));
  }
  return out;
}

function checkCssFile(file, themesDir) {
  const css = readFileSync(file, 'utf8');
  const label = basename(file);
  const written = cssProblems(label, css);
  const engine = engineSheets(themesDir);
  const out = { name: label, errors: [...written.errors, ...engine.errors], warnings: [], notes: [], checked: 0, looks: 0, tones: 0 };
  if (written.structural || engine.structural) { out.warnings.push('contrast not checked: fix the errors above first'); return out; }
  const attrs = new Map();
  for (const b of rootBlocks(css)) for (const [k, v] of Object.entries(b.conds)) if (k !== 'data-tone') attrs.set(k, [...(attrs.get(k) ?? []), v]);
  const variants = Object.fromEntries([...attrs].map(([attr, vals]) => [attr, { attr, values: ['(none)', ...new Set(vals)], default: '(none)' }]));
  const a = contrastAudit([...engine.blocks, ...rootBlocks(css, 2)], { variants });
  const unplaced = unplacedErrors(label, css);
  out.errors = [...unplaced, ...out.errors, ...a.failures.map((f) => `contrast ${f}`)];
  Object.assign(out, { notes: a.notes, checked: a.checked, looks: a.looks, tones: a.tones });
  return out;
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
if (isEntrypoint()) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) {
    if (e?.code !== 'ENOENT' && e?.code !== 'ENOTDIR') throw e; // a path the user gave is not there: say which, no stack trace
    console.error(`theme-check: ${e.path ?? e.message} not found`);
    process.exitCode = 2;
  }
}
