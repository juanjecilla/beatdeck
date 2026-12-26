import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { BASE_TOKENS, CODE_TOKENS, ROLES, contractLint, contrastAudit, cascade, nonCssWhitespace, parseColor, ratio, resolveVars, rootBlocks, rootConds, unsupportedRootRules } from '../../scripts/theme-check.mjs';

const repo = resolve(import.meta.dirname, '../..');
const ABS = (hex) => parseColor(hex);

test('ratio: WCAG reference values', () => {
  assert.equal(ratio(ABS('#000000'), ABS('#ffffff')).toFixed(2), '21.00');
  assert.equal(ratio(ABS('#ffffff'), ABS('#ffffff')).toFixed(2), '1.00');
  assert.equal(ratio(ABS('#767676'), ABS('#ffffff')).toFixed(2), '4.54'); // the lightest grey that passes AA on white
  assert.ok(ratio(ABS('#777777'), ABS('#ffffff')) < 4.5);
});

test('parseColor: hex (3/6/8), rgb(), rgba(); anything else is null', () => {
  assert.deepEqual(parseColor('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(parseColor('#0a0b0c'), { r: 10, g: 11, b: 12, a: 1 });
  assert.equal(parseColor('#00000080').a.toFixed(2), '0.50');
  assert.deepEqual(parseColor('rgba(244, 236, 216, 0.4)'), { r: 244, g: 236, b: 216, a: 0.4 });
  assert.equal(parseColor('color-mix(in srgb, red, blue)'), null);
  assert.equal(parseColor('papayawhip'), null);
});

test('parseColor: percentages, the space syntax with alpha, clamping; anything malformed is null', () => {
  const half = parseColor('rgb(50%, 50%, 50%)');
  assert.deepEqual([half.r, half.g, half.b, half.a], [127.5, 127.5, 127.5, 1]); // a percentage is of 255, not a count
  assert.deepEqual(parseColor('rgb(100% 0% 0% / 50%)'), { r: 255, g: 0, b: 0, a: 0.5 });
  assert.deepEqual(parseColor('rgb(0 0 0 / 0.25)'), { r: 0, g: 0, b: 0, a: 0.25 });
  assert.deepEqual(parseColor('rgb(300, -4, 0)'), { r: 255, g: 0, b: 0, a: 1 }); // clamped, like CSS
  // a missing channel used to stay `undefined`, which is not NaN: the ratio became NaN and `NaN < 4.5` is false, so it passed
  for (const bad of ['rgb(0)', 'rgb(1, 2)', 'rgb(1, 2, 3, 4, 5)', 'rgb()', 'rgb(a, b, c)', 'rgb(1, 2, 3', 'rgb(none 0 0)', 'rgb(1e, 2, 3)']) assert.equal(parseColor(bad), null, bad);
});

test('resolveVars: a fallback may hold parentheses and other var()s; what it cannot resolve stays as it is', () => {
  const t = { ink: '#111111', soft: 'var(--ink)', cyc: 'var(--cyc)' };
  assert.equal(resolveVars('var(--missing, rgb(0, 0, 0))', t), 'rgb(0, 0, 0)');
  assert.equal(resolveVars('var(--ink, rgb(0, 0, 0))', t), '#111111'); // the first ")" used to end the match and leave one behind
  assert.equal(resolveVars('var(--a, var(--b, #fff))', t), '#fff');
  assert.equal(resolveVars('var(--soft)', t), '#111111');
  assert.equal(resolveVars('var(--nope)', t), 'var(--nope)');
  assert.equal(resolveVars('var(--cyc)', t), 'var(--cyc)');
  assert.equal(resolveVars('var(--ink', t), 'var(--ink');
});

test('rootBlocks reads only :root rules (with their attribute conditions), not comments or other selectors', () => {
  const css = `/* :root { --x: red } */ :root { --a: #111; } .t-meta { --b: #222; }
    :root[data-variant='night'] { --a: #eee; } :root[data-variant='night'][data-tone='sun'], :root[data-tone='sun'] { --c: #333 }`;
  const b = rootBlocks(css);
  assert.equal(b.length, 4);
  assert.deepEqual(b[0].conds, {});
  assert.deepEqual(b[1].conds, { 'data-variant': 'night' });
  assert.deepEqual(b[2].conds, { 'data-variant': 'night', 'data-tone': 'sun' });
  assert.deepEqual(b[3].conds, { 'data-tone': 'sun' });
});

test('rootBlocks: an attribute value may be unquoted, single- or double-quoted', () => {
  const b = rootBlocks(`:root[data-tone=night] { --a: 1 } :root[data-tone="sun"] { --a: 2 } :root[ data-variant = 'night' ][data-tone=sun] { --a: 3 }`);
  assert.deepEqual(b.map((x) => x.conds), [{ 'data-tone': 'night' }, { 'data-tone': 'sun' }, { 'data-variant': 'night', 'data-tone': 'sun' }]);
});

test('an unquoted tone selector applies to its tone only, never to every look', () => {
  // it used to parse as a plain :root rule, so the black ground reached the default tone too
  const a = contrastAudit(rootBlocks(css(tokens()) + ':root[data-tone=night] { --bg: #000000; }'), { variants: {} });
  assert.ok(a.failures.length > 0);
  assert.ok(a.failures.every((f) => f.startsWith('night: ')), a.failures.join('\n'));
});

test('rootConds / unsupportedRootRules: a :root rule the checker cannot place is reported, not read as "always"', () => {
  assert.equal(rootConds('.t-meta'), undefined);
  assert.deepEqual(rootConds(':root'), {});
  for (const odd of [':root[data-tone]', ':root[data-tone~=sun]', ":root[data-tone='sun' i]", ':root.dark', ':root:not([data-y])']) assert.equal(rootConds(odd), null, odd);
  const sheet = `:root { --a: #fff } :root[data-x] { --a: #000 } :root.dark, :root:not([data-y]) { --b: #111 } :root.plain { color: red }
    @media (prefers-color-scheme: dark) { :root { --a: #222 } } @font-face { font-family: X; src: url(x.woff2) }`;
  assert.deepEqual(unsupportedRootRules(sheet), [':root[data-x]', ':root.dark', ':root:not([data-y])', '@media (prefers-color-scheme: dark) { :root }']);
  assert.equal(rootBlocks(sheet).length, 1); // only the plain :root
});

test('rootConds: a repeated attribute cannot be placed (the browser counts each one in the specificity, and two values never match)', () => {
  for (const odd of [':root[data-tone=x][data-tone=x]', ":root[data-tone='x'][data-tone='y']", ':root[data-variant=night][data-tone=sun][data-variant=night]']) assert.equal(rootConds(odd), null, odd);
  assert.deepEqual(rootConds(':root[data-variant=night][data-tone=sun]'), { 'data-variant': 'night', 'data-tone': 'sun' }); // different attributes are fine
  // the case that fooled the checker: the first rule is more specific, so the browser keeps its colour and not the later rule's
  const sheet = ':root[data-tone=x][data-tone=x] { --ink: #cccccc !important; } :root[data-tone=x] { --ink: #111111 !important; }';
  assert.deepEqual(unsupportedRootRules(sheet), [':root[data-tone=x][data-tone=x]']);
  assert.deepEqual(rootBlocks(sheet).map((b) => b.conds), [{ 'data-tone': 'x' }]);
  assert.deepEqual(unsupportedRootRules(sheet.replaceAll(' !important', '')), [':root[data-tone=x][data-tone=x]']); // it never depended on !important
  // so a theme that does it fails the contract, instead of passing on the wrong colour
  const e = lint({ css: good().css + ' ' + sheet }).errors;
  assert.ok(e.some((m) => m.includes(':root[data-tone=x][data-tone=x]') && m.includes('cannot place')), e.join('\n'));
});

test('rootConds: names a browser matches case-insensitively are read that way (attribute names, :root); values keep their case', () => {
  assert.deepEqual(rootConds(':root[DATA-TONE=x]'), { 'data-tone': 'x' });
  assert.deepEqual(rootConds(":root[Data-Variant='Night']"), { 'data-variant': 'Night' }); // data-* values are case-sensitive: Night is not night
  assert.deepEqual(rootConds(':ROOT[data-tone=x]'), { 'data-tone': 'x' });
  assert.deepEqual(rootConds(':Root'), {});
  // one attribute twice, whatever the case: not placed (R50)
  for (const odd of [':root[data-tone=x][DATA-TONE=x]', ':ROOT[Data-Tone=x][data-tone=y]']) assert.equal(rootConds(odd), null, odd);
  assert.deepEqual(unsupportedRootRules(':ROOT[data-tone=x][DATA-TONE=x] { --ink: #ffffff }'), [':ROOT[data-tone=x][DATA-TONE=x]']);
  // so a rule spelled that way applies, as it does in a browser: ink #f0f0f0 on the (light) ground fails in the night look
  const base = css(tokens());
  for (const spelled of [":root[DATA-VARIANT='night']", ":ROOT[data-variant='night']"]) {
    const r = contrastAudit(rootBlocks(`${base} ${spelled} { --ink: #f0f0f0; }`), manifest);
    assert.ok(r.failures.some((f) => /^night \/ default: ink on bg/.test(f)), `${spelled}\n${r.failures.join('\n')}`);
  }
});

test('a variant attr in theme.json is read the way the CSS side is: attribute names ignore case, in the audit and in the contract check (R55)', () => {
  // R52 made :root[DATA-VARIANT=night] and :root[data-variant=night] one rule; theme.json must be read the same way, or an
  // `attr: "DATA-VARIANT"` (which getAttribute/setAttribute and a selector treat as data-variant) stops matching its rules
  const upper = { variants: { look: { attr: 'DATA-VARIANT', values: ['day', 'night'], default: 'day' } } };
  for (const m of [manifest, upper]) for (const spelled of ['data-variant', 'DATA-VARIANT']) {
    const r = contrastAudit(rootBlocks(`${css(tokens())} :root[${spelled}='night'] { --ink: #f0f0f0; }`), m);
    assert.ok(r.failures.some((f) => /^night \/ default: ink on bg/.test(f)), `theme.json ${m.variants.look.attr}, css ${spelled}\n${r.failures.join('\n')}`);
  }
  const g = good();
  const upperJson = { ...g.manifest, variants: { look: { ...g.manifest.variants.look, attr: 'DATA-VARIANT' } } };
  assert.deepEqual(lint({ manifest: upperJson }).errors, []); // the night rule is there, spelled data-variant
  assert.ok(lint({ manifest: upperJson, css: g.css.replace(NIGHT, '') }).errors.some((m) => m.includes("'night'")), 'with no night rule at all it is still an error');
});

test('rootConds: CSS whitespace is space, tab, line feed, carriage return and form feed; any other space belongs to a name or a value (R56)', () => {
  const NB = '\u00A0';
  // Chromium (checked 2026-12-26): all of these match <html data-tone="x">
  for (const ws of [' ', '\t', '\n', '\r', '\f', ' \t\r\n\f']) assert.deepEqual(rootConds(`:root[${ws}data-tone${ws}=${ws}x${ws}]`), { 'data-tone': 'x' }, JSON.stringify(ws));
  // none of these does: the character is part of the attribute name, which no element has
  for (const stray of [NB, '\u000B', '\u2003', '\u3000', '\uFEFF']) {
    for (const bad of [`:root[${stray}data-tone=x]`, `:root[data-tone${stray}=x]`]) assert.equal(rootConds(bad), null, JSON.stringify(bad));
  }
  // or of the value: a value that is not "x", which no tone of the theme is
  assert.deepEqual(rootConds(`:root[data-tone=${NB}x]`), { 'data-tone': `${NB}x` });
  assert.deepEqual(rootConds(`:root[data-tone=x${NB}]`), { 'data-tone': `x${NB}` });
  assert.deepEqual(rootConds(`:root[data-tone='${NB}x']`), { 'data-tone': `${NB}x` });
  // so a rule the browser never applies is reported and not applied: the night look keeps the day ink, which is sound
  const rule = `:root[${NB}data-variant='night'] { --ink: #f0f0f0; }`;
  assert.deepEqual(unsupportedRootRules(rule), [`:root[${NB}data-variant='night']`]);
  assert.deepEqual(contrastAudit(rootBlocks(`${css(tokens())} ${rule}`), manifest).failures, []);
});

test('nonCssWhitespace: the spaces JS reads as space and CSS does not, outside strings and comments (R56)', () => {
  const NB = '\u00A0';
  assert.deepEqual(nonCssWhitespace(`:root { --ink: #111; }\n.a { color:${NB}red; }`), [{ code: 'U+00A0', name: 'no-break space', line: 2, count: 1 }]);
  assert.deepEqual(nonCssWhitespace(`.a {${NB}}${NB}\n.b {\u000B}`).map((x) => [x.code, x.line, x.count]), [['U+00A0', 1, 2], ['U+000B', 2, 1]]);
  assert.deepEqual(nonCssWhitespace('\uFEFF:root { --ink: #111 }'), []); // a BOM at the very start is dropped when a stylesheet is decoded
  assert.equal(nonCssWhitespace(':root { --ink: #111 }\n\uFEFF.a { }')[0].name, 'byte-order mark'); // anywhere else it is part of a name
  // CSS keeps these as text inside a string or a comment, so they are fine there, and the line numbers do not move
  assert.deepEqual(nonCssWhitespace(`/* a${NB}\nb */ .a::after { content: "${NB}"; } .b::before { content: '\\'${NB}'; }`), []);
  assert.deepEqual(nonCssWhitespace(`/* one\ntwo */\n.a { color:${NB}red }`).map((x) => x.line), [3]);
  // ASCII whitespace and other characters are untouched; a comment that never closes runs to the end of the file
  assert.deepEqual(nonCssWhitespace('.a {\tcolor:\tred;\r\n\f}\n.é { content: "→" }'), []);
  assert.deepEqual(nonCssWhitespace(`.a { } /* ${NB}`), []);
});

test('theme:check says where a stray no-break space is, in a theme folder and in a bare .css file (R56)', () => {
  const NB = '\u00A0';
  const e = lint({ css: `${good().css}\n.panel { padding:${NB}8px }` }).errors;
  assert.ok(e.some((m) => m.startsWith('demo.css:2: U+00A0 (no-break space)') && m.includes('outside a string or comment')), e.join('\n'));
  assert.deepEqual(lint({ css: `${good().css}\n.panel::after { content: "${NB}" }` }).errors, []); // as text it is fine
  // the forms the other `\s` in the checker would have read as plain spaces; Chromium (checked 2026-12-26): another property, a value that is no colour, not important
  for (const decl of [`--ink${NB}: #ffffff`, `--ink:${NB}#ffffff`, `--ink: #ffffff !${NB}important`]) {
    assert.ok(lint({ css: `${good().css} :root { ${decl}; }` }).errors.some((m) => m.includes('U+00A0')), decl);
  }
  const dir = mkdtempSync(join(tmpdir(), 'bd-themecheck-ws-'));
  try {
    mkdirSync(join(dir, 'themes'));
    cpSync(join(repo, 'themes/neutral.css'), join(dir, 'themes/neutral.css'));
    const file = join(dir, 'x.css');
    writeFileSync(file, `${good().css}\n.panel { padding:${NB}8px }`);
    const r = spawnSync(process.execPath, [join(repo, 'scripts/theme-check.mjs'), file, '--themes-dir', join(dir, 'themes')], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /x\.css:2: U\+00A0 \(no-break space\)/);
    writeFileSync(file, good().css);
    assert.equal(spawnSync(process.execPath, [join(repo, 'scripts/theme-check.mjs'), file, '--themes-dir', join(dir, 'themes')], { cwd: dir, encoding: 'utf8' }).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('cascade: more conditions win over source order, then later wins', () => {
  const b = rootBlocks(`:root[data-variant='night'][data-tone='sun'] { --a: 3 } :root { --a: 0 } :root[data-tone='sun'] { --a: 1 } :root[data-variant='night'] { --a: 2 }`);
  assert.equal(cascade(b, {}).a, '0');
  assert.equal(cascade(b, { 'data-tone': 'sun' }).a, '1');
  assert.equal(cascade(b, { 'data-variant': 'night' }).a, '2');
  assert.equal(cascade(b, { 'data-variant': 'night', 'data-tone': 'sun' }).a, '3');
});

test('cascade: !important beats specificity and source order, like the browser; the flag is not part of the value', () => {
  const ink = (sheet, attrs = {}) => cascade(rootBlocks(sheet), attrs).ink;
  // the flag is read off the value, whatever its spelling
  for (const flag of ['!important', '! important', '!IMPORTANT', ' !important ']) assert.equal(ink(`:root { --ink: #cccccc${flag}; }`), '#cccccc', flag);
  // inside one rule an earlier !important survives a later normal declaration; at equal priority the later one wins
  assert.equal(ink(':root { --ink: #cccccc !important; --ink: #111111; }'), '#cccccc');
  assert.equal(ink(':root { --ink: #111111; --ink: #cccccc !important; }'), '#cccccc');
  assert.equal(ink(':root { --ink: #111111 !important; --ink: #cccccc !important; }'), '#cccccc');
  assert.equal(ink(':root { --ink: #111111; --ink: #cccccc; }'), '#cccccc');
  // across rules: an important plain :root beats a normal rule that is more specific and later; among important ones, specificity decides
  const night = { 'data-variant': 'night' };
  assert.equal(ink(":root { --ink: #cccccc !important; } :root[data-variant='night'] { --ink: #111111; }", night), '#cccccc');
  assert.equal(ink(":root { --ink: #cccccc !important; } :root[data-variant='night'] { --ink: #111111 !important; }", night), '#111111');
  assert.equal(ink(":root { --ink: #cccccc !important; } :root[data-variant='night'] { --ink: #111111 !important; }"), '#cccccc'); // night does not apply
  // the flag belongs to its token: the other tokens of the rule stay normal
  const b = rootBlocks(":root { --ink: #cccccc !important; --bg: #ffffff; } :root[data-variant='night'] { --ink: #111111; --bg: #000000; }");
  assert.deepEqual(cascade(b, night), { ink: '#cccccc', bg: '#000000' });
});

test('contrastAudit judges the colour the browser keeps: an !important token is not hidden by a later normal one', () => {
  const hidden = contrastAudit(rootBlocks(css(tokens()) + ':root { --ink: #cccccc !important; --ink: #111111; }'), { variants: {} });
  assert.ok(hidden.failures.some((f) => /ink on bg/.test(f)), hidden.failures.join('\n'));
  const later = contrastAudit(rootBlocks(css(tokens()) + ":root { --ink: #cccccc !important; } :root[data-variant='night'] { --ink: #111111; }"), manifest);
  assert.ok(later.failures.some((f) => /^night \/ default: ink on bg/.test(f)), later.failures.join('\n'));
  // and a lone !important value is read as a colour, not reported as an unreadable one
  assert.deepEqual(contrastAudit(rootBlocks(css(tokens()) + ':root { --ink: #111111 !important; }'), { variants: {} }).failures, []);
});

const tokens = (over = {}) => ({
  bg: '#ffffff', surface: '#f4f4f4', ink: '#111111', 'ink-2': '#333333', 'ink-3': '#555555', accent: '#a00000', 'accent-strong': '#a00000',
  ok: '#0b6b3a', warning: '#7a4b00', fault: '#a00000', 'op-accent': '#8fb4ff', 'op-accent-strong': '#1f3fbf',
  'code-bg': '#ffffff', ...Object.fromEntries(CODE_TOKENS.filter((c) => c !== 'code-bg').map((c) => [c, '#222222'])), ...over,
});
const css = (t) => `:root { ${Object.entries(t).map(([k, v]) => `--${k}: ${v};`).join(' ')} }`;
const NIGHT = `:root[data-variant='night'] { --bg: #0b0b0b; --surface: #181818; --ink: #f2f2f2; --ink-2: #d0d0d0; --ink-3: #a8a8a8; --accent: #ff8a5c; --ok: #3ccf91; --warning: #ffbd2e; --fault: #ff7b72; --code-bg: #0b0b0b; ${CODE_TOKENS.filter((c) => c !== 'code-bg').map((c) => `--${c}: #e0e0e0;`).join(' ')} }`;
const manifest = { variants: { look: { attr: 'data-variant', values: ['day', 'night'], default: 'day' } } };

test('contrastAudit passes a sound theme and counts what it checked', () => {
  const a = contrastAudit(rootBlocks(css(tokens()) + NIGHT), manifest);
  assert.deepEqual(a.failures, []);
  assert.equal(a.looks, 2);
  assert.ok(a.checked > 40);
});

test('contrastAudit names the look, the pair and the colours that fail', () => {
  const a = contrastAudit(rootBlocks(css(tokens({ 'ink-3': '#999999' }))), { variants: {} });
  assert.equal(a.failures.length, 2); // on bg and on surface
  assert.match(a.failures[0], /^default: ink-3 on bg {2}2\.\d\d {2}\(#999999 on #ffffff\)/);
});

test('contrastAudit checks every variant × tone: a tone that breaks only in night is caught', () => {
  const tone = `:root[data-tone='sun'] { --accent: #ffd600; }`; // yellow on white fails; on the night ground it would pass
  const a = contrastAudit(rootBlocks(css(tokens()) + NIGHT + tone), manifest);
  assert.ok(a.failures.some((f) => f.startsWith('day / sun: accent on bg')));
  assert.ok(!a.failures.some((f) => f.startsWith('night / sun')), 'the tone rule has the same specificity as the variant rule here, but the night accent is declared before it');
});

test('contrastAudit: decorative tokens are noted, not failed; unreadable colours are errors', () => {
  const a = contrastAudit(rootBlocks(css(tokens({ accent: '#ffd600' }))), { variants: {}, contrast: { decorative: ['accent'] } });
  assert.deepEqual(a.failures, []);
  assert.deepEqual(a.notes, ['accent is decorative (not checked)']);
  const b = contrastAudit(rootBlocks(css(tokens({ ink: 'color-mix(in srgb, red, blue)' }))), { variants: {} });
  assert.ok(b.failures.some((f) => /cannot read ink/.test(f)));
});

test('contrastAudit resolves var() between tokens', () => {
  const a = contrastAudit(rootBlocks(css(tokens({ 'ink-2': 'var(--ink)', 'code-plain': 'var(--ink-3)' }))), { variants: {} });
  assert.deepEqual(a.failures, []);
});

test('contrastAudit: `surface: false` skips text-on-surface; extra pairs are checked', () => {
  const t = tokens({ surface: '#222222' }); // ink on this surface would fail
  assert.ok(contrastAudit(rootBlocks(css(t)), { variants: {} }).failures.length > 0);
  const a = contrastAudit(rootBlocks(css(t)), { variants: {}, contrast: { surface: false } });
  assert.deepEqual(a.failures, []);
  const b = contrastAudit(rootBlocks(css(t)), { variants: {}, contrast: { surface: false, pairs: [['ink-3', '#777777']] } });
  assert.equal(b.failures.length, 1);
});

// ── contract ───────────────────────────────────────────────────────────────────────────────────────────────────────
const good = () => {
  const t = tokens({ hair: 'rgba(0,0,0,.1)', 'hair-strong': 'rgba(0,0,0,.3)', 'font-sans': 'Inter', 'font-mono': 'Mono' });
  return {
    name: 'demo',
    manifest: { name: 'demo', title: 'Demo', summary: 'x', packages: [], fonts: ['400 24px Inter'], variants: { look: { attr: 'data-variant', values: ['day', 'night'], default: 'day' } }, room: 'both' },
    css: css(t) + NIGHT + ` ${ROLES.map((r) => `.${r} { }`).join(' ')}`,
    indexTs: "import '../neutral.css';\nimport '../kit/kit.css';\nimport './demo.css';\nexport const fonts = [];\nexport const variants = {};",
    readme: '# demo\nsee https://example.org (checked 2026-12-26)',
  };
};
const lint = (over = {}) => contractLint({ dir: 'x', ...good(), ...over });

test('contrastAudit: a colour with missing channels is an error, never a NaN that passes', () => {
  const a = contrastAudit(rootBlocks(css(tokens({ ink: 'rgb(0)' }))), { variants: {} });
  assert.ok(a.failures.some((f) => /cannot read ink/.test(f)));
  assert.ok(!a.failures.some((f) => /NaN/.test(f)));
});

test('contrastAudit reads percentage channels and var() fallbacks the way CSS does', () => {
  const white = contrastAudit(rootBlocks(css(tokens({ ink: 'rgb(100%, 100%, 100%)' }))), { variants: {} });
  assert.ok(white.failures.some((f) => /ink on bg {2}1\.00/.test(f)), 'white on white is 1.00:1 (a percentage used to count as 100 of 255)');
  const fb = contrastAudit(rootBlocks(css(tokens({ ink: 'var(--ink-2, rgb(0, 0, 0))' }))), { variants: {} });
  assert.deepEqual(fb.failures, []);
});

test('contrastAudit: bg and code-bg must be opaque; a translucent surface is read as it sits on bg', () => {
  const white = Object.fromEntries(CODE_TOKENS.filter((c) => c !== 'code-bg').map((c) => [c, '#ffffff']));
  const dark = tokens({ bg: '#000000', surface: 'rgba(255, 255, 255, 0.1)', ink: '#ffffff', 'ink-2': '#eeeeee', 'ink-3': '#dddddd', accent: '#ffffff', ok: '#66ff99', warning: '#ffdd66', fault: '#ff9999', ...white, 'code-bg': '#111111' });
  const run = (over = {}) => contrastAudit(rootBlocks(css({ ...dark, ...over })), { variants: {} });
  assert.deepEqual(run().failures, []); // a faint white veil on black is #1a1a1a: white ink reads
  const veil = run({ surface: 'rgba(255, 255, 255, 0.9)' }); // 90% white on black is light grey: white ink does not
  assert.ok(veil.failures.some((f) => f.startsWith('default: ink on surface')), veil.failures.join('\n'));
  // a CodeBlock can sit on the stage, a panel or a sheet, so a code-bg with alpha has no backdrop to be read on
  for (const clear of ['#ffffff00', '#ffffff80', 'rgba(0, 0, 0, 0.5)']) {
    const a = run({ 'code-bg': clear });
    assert.ok(a.failures.some((f) => /code-bg must be opaque/.test(f)), `${clear}: ${a.failures.join('\n')}`);
    assert.ok(!a.failures.some((f) => /code-plain on code-bg/.test(f)), 'the code tokens are not read against a guessed backdrop');
  }
  const bad = run({ bg: 'rgba(0, 0, 0, 0.5)' });
  assert.ok(bad.failures.some((f) => /bg must be an opaque/.test(f)));
});

test('contrastAudit checks ok/warning/fault in every tone, not only the default one', () => {
  const violet = ":root[data-tone='violet'] { --bg: #5b2bd1; --surface: #3a1a8a; --ink: #ffffff; --ink-2: #ffffff; --ink-3: #ffffff; --accent: #ffd23f; ";
  const a = contrastAudit(rootBlocks(css(tokens()) + violet + '}'), { variants: {} });
  assert.ok(a.failures.some((f) => f.startsWith('violet: warning on bg')), a.failures.join('\n')); // dark amber on violet
  const fixed = contrastAudit(rootBlocks(css(tokens()) + violet + '--ok: #7af5c0; --warning: #ffd070; --fault: #ffc9c4; }'), { variants: {} });
  assert.deepEqual(fixed.failures, []);
});

test('a variant without values neither crashes the audit nor stops the contract check', () => {
  const bad = { look: { attr: 'data-variant' } };
  assert.doesNotThrow(() => contrastAudit(rootBlocks(css(tokens())), { variants: bad }));
  const l = lint({ manifest: { ...good().manifest, variants: bad, darkVariant: 'night' } });
  assert.equal(l.auditable, false);
  assert.ok(l.errors.some((m) => m.includes('variant "look"')));
  assert.equal(lint().auditable, true);
});


test('contractLint: a complete theme has no errors', () => assert.deepEqual(lint().errors, []));
test('contractLint: base and code tokens are all required, in a plain :root', () => {
  assert.equal([...BASE_TOKENS, ...CODE_TOKENS].length, 14 + 17);
  const g = good();
  const e = lint({ css: g.css.replace('--code-kw:', '--code-kwx:') }).errors;
  assert.ok(e.some((m) => m.includes('--code-kw is not declared')));
  const night = lint({ css: g.css.replace(':root {', ":root[data-variant='day'] {") }).errors; // tokens only inside a variant do not count
  assert.ok(night.some((m) => m.includes('--bg is not declared')));
});
test('contractLint: the five type roles are required', () => {
  assert.ok(lint({ css: good().css.replace('.t-numeral', '.t-other') }).errors.some((m) => m.includes('.t-numeral')));
});
test('contractLint: a declared variant must change something; tones need rules', () => {
  const g = good();
  assert.ok(lint({ css: g.css.replace(NIGHT, '') }).errors.some((m) => m.includes("'night'")));
  assert.ok(lint({ manifest: { ...g.manifest, tones: true } }).errors.some((m) => m.includes('tones')));
});
test('contractLint: manifest shape, name = folder, room, darkVariant', () => {
  const g = good();
  assert.ok(lint({ manifest: { ...g.manifest, name: 'other' } }).errors.some((m) => m.includes('"name"')));
  assert.ok(lint({ manifest: { ...g.manifest, room: 'sunny' } }).errors.some((m) => m.includes('"room"')));
  assert.ok(lint({ manifest: { ...g.manifest, darkVariant: 'dusk' } }).errors.some((m) => m.includes('darkVariant')));
  assert.ok(lint({ manifest: { ...g.manifest, variants: { look: { attr: 'data-variant', values: ['day'], default: 'day' } } } }).errors.some((m) => m.includes('≥ 2')));
});
test('contractLint: index.ts import order and exports', () => {
  assert.ok(lint({ indexTs: "import './demo.css';\nimport '../neutral.css';\nimport '../kit/kit.css';\nexport const fonts = []; export const variants = {};" }).errors.some((m) => m.includes('in that order')));
  assert.ok(lint({ indexTs: good().indexTs.replace('export const variants = {};', '') }).errors.some((m) => m.includes('export')));
});
test('contractLint: README with links needs a check date; font packages must be dependencies', () => {
  assert.ok(lint({ readme: '# demo\nhttps://example.org' }).errors.some((m) => m.includes('checked')));
  assert.ok(lint({ manifest: { ...good().manifest, packages: ['@fontsource/nope'] }, repoDeps: { inter: '1' } }).errors.some((m) => m.includes('@fontsource/nope')));
});

test('contractLint: a :root rule it cannot place is an error', () => {
  const e = lint({ css: good().css + ' :root[data-tone] { --accent: #000000 }' }).errors;
  assert.ok(e.some((m) => m.includes(':root[data-tone]') && m.includes('cannot place')));
});
test('contractLint: a theme.json that is not an object, or has a bad contrast block, is an error, not an exception', () => {
  for (const m of [null, [], 'x', 3]) assert.deepEqual(lint({ manifest: m }).errors, ['theme.json must be a JSON object']);
  const g = good().manifest;
  const pairs = lint({ manifest: { ...g, contrast: { pairs: ['ink'] } } });
  assert.ok(pairs.errors.some((e) => e.includes('contrast.pairs')));
  assert.equal(pairs.auditable, false);
  assert.ok(lint({ manifest: { ...g, contrast: 'x' } }).errors.some((e) => e.includes('"contrast" must be an object')));
  assert.ok(lint({ manifest: { ...g, contrast: { decorative: 'accent' } } }).errors.some((e) => e.includes('contrast.decorative')));
  assert.ok(lint({ manifest: { ...g, packages: 'inter' }, repoDeps: {} }).errors.some((e) => e.includes('"packages"')));
});
test('contractLint: "Checked 2026-12-26" counts as a check date', () => {
  assert.deepEqual(lint({ readme: '# demo\nChecked 2026-12-26. https://example.org' }).errors, []);
});

// ── cli ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('cli: checks a theme folder, prints ✓/✕ and exits 0/1; --json is parseable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bd-themecheck-'));
  try {
    mkdirSync(join(dir, 'themes/kit'), { recursive: true });
    mkdirSync(join(dir, 'themes/demo'));
    cpSync(join(repo, 'themes/neutral.css'), join(dir, 'themes/neutral.css'));
    cpSync(join(repo, 'themes/kit/kit.css'), join(dir, 'themes/kit/kit.css'));
    const g = good();
    const write = (f, s) => writeFileSync(join(dir, 'themes/demo', f), s);
    write('theme.json', JSON.stringify(g.manifest));
    write('demo.css', g.css);
    write('index.ts', g.indexTs);
    write('README.md', g.readme);
    const run = (...a) => spawnSync(process.execPath, [join(repo, 'scripts/theme-check.mjs'), ...a, '--themes-dir', join(dir, 'themes')], { cwd: dir, encoding: 'utf8' });
    const ok = run('demo');
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /^✓ demo/);
    write('demo.css', g.css.replace('--ink: #111111', '--ink: #cccccc'));
    const bad = run('demo');
    assert.equal(bad.status, 1);
    assert.match(bad.stdout, /✕ demo/);
    assert.match(bad.stdout, /ink on bg/);
    const j = JSON.parse(run('all', '--json').stdout);
    assert.equal(j[0].name, 'demo');
    assert.ok(j[0].errors.length > 0);
    assert.equal(run('nope').status, 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('cli: runs when it is started through a symlink, so a failing theme cannot pass in silence', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bd-themecheck-'));
  try {
    mkdirSync(join(dir, 'themes/kit'), { recursive: true });
    mkdirSync(join(dir, 'themes/demo'));
    cpSync(join(repo, 'themes/neutral.css'), join(dir, 'themes/neutral.css'));
    cpSync(join(repo, 'themes/kit/kit.css'), join(dir, 'themes/kit/kit.css'));
    const g = good();
    const write = (f, c) => writeFileSync(join(dir, 'themes/demo', f), c);
    write('theme.json', JSON.stringify(g.manifest));
    write('demo.css', g.css);
    write('index.ts', g.indexTs);
    write('README.md', g.readme);
    // a project that reaches the engine's scripts/ through a link: argv[1] keeps the link, import.meta.url is the real file
    symlinkSync(join(repo, 'scripts'), join(dir, 'scripts'));
    const run = (...a) => spawnSync(process.execPath, [join(dir, 'scripts/theme-check.mjs'), ...a, '--themes-dir', join(dir, 'themes')], { cwd: dir, encoding: 'utf8' });
    const ok = run('demo');
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /^✓ demo/);
    write('demo.css', g.css.replace('--ink: #111111', '--ink: #cccccc'));
    const bad = run('demo');
    assert.equal(bad.status, 1, 'a failing theme exited 0 through the link: ' + bad.stdout + bad.stderr);
    assert.match(bad.stdout, /✕ demo/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('importing the checker runs nothing: from a script, from stdin (argv[1] is "-"), and through a path that needs URL-encoding', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bd-themecheck-'));
  try {
    symlinkSync(join(repo, 'scripts'), join(dir, 'a #b%c')); // Node resolves the link, so the checker loads from its real path
    for (const checker of [join(repo, 'scripts/theme-check.mjs'), join(dir, 'a #b%c/theme-check.mjs')]) {
      const url = pathToFileURL(checker).href;
      writeFileSync(join(dir, 'importer.mjs'), `import ${JSON.stringify(url)}; console.log('inert');`);
      const script = spawnSync(process.execPath, [join(dir, 'importer.mjs')], { cwd: dir, encoding: 'utf8' });
      assert.equal(script.status, 0, script.stdout + script.stderr);
      assert.equal(script.stdout.trim(), 'inert');
      // `node --input-type=module -` has no script file: process.argv[1] is "-", which is not a path that exists
      const stdin = spawnSync(process.execPath, ['--input-type=module', '-'], { cwd: dir, input: `await import(${JSON.stringify(url)}); console.log('inert');`, encoding: 'utf8' });
      assert.equal(stdin.status, 0, stdin.stdout + stdin.stderr);
      assert.equal(stdin.stdout.trim(), 'inert');
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('cli: `all --json` still reports every theme when one theme.json is malformed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bd-themecheck-'));
  try {
    mkdirSync(join(dir, 'themes/kit'), { recursive: true });
    cpSync(join(repo, 'themes/neutral.css'), join(dir, 'themes/neutral.css'));
    cpSync(join(repo, 'themes/kit/kit.css'), join(dir, 'themes/kit/kit.css'));
    const g = good();
    for (const [name, manifest] of [['demo', g.manifest], ['broken', { ...g.manifest, name: 'broken', variants: { look: { attr: 'data-variant' } }, contrast: 'x' }]]) {
      mkdirSync(join(dir, 'themes', name));
      const write = (f, c) => writeFileSync(join(dir, 'themes', name, f), c);
      write('theme.json', JSON.stringify(manifest));
      write(`${name}.css`, g.css);
      write('index.ts', g.indexTs.replace('./demo.css', `./${name}.css`));
      write('README.md', g.readme);
    }
    const r = spawnSync(process.execPath, [join(repo, 'scripts/theme-check.mjs'), 'all', '--json', '--themes-dir', join(dir, 'themes')], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    const j = JSON.parse(r.stdout);
    assert.deepEqual(j.map((x) => x.name).sort(), ['broken', 'demo']);
    assert.deepEqual(j.find((x) => x.name === 'demo').errors, []);
    const broken = j.find((x) => x.name === 'broken');
    assert.ok(broken.errors.some((e) => e.includes('variant "look"')));
    assert.ok(broken.warnings.some((w) => w.includes('contrast not checked')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
