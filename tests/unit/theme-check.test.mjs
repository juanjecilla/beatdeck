import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { BASE_TOKENS, CODE_TOKENS, ROLES, contractLint, contrastAudit, cascade, literalTextColors, literalTokenOverrides, missingFonts, nonCssWhitespace, parseColor, parseFontSpec, ratio, resolveVars, rootBlocks, rootConds, unsupportedRootRules, weightRange } from '../../scripts/theme-check.mjs';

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

test('parseColor reads rgb() the way a browser does: mixed separators, a stray comma or slash and `5.` are no colour; exponents and adjacent tokens are (R64)', () => {
  // Chromium, checked 2026-12-27. The comma syntax takes commas only and one kind of channel; the space syntax takes spaces, any
  // mix of kinds and `/ alpha`. A value a browser rejects makes `var(--ink)` invalid at computed-value time: the text falls back to
  // the inherited colour, so reading it as a colour here would pass a contrast the page never shows.
  for (const bad of [
    'rgb(1,2/3)', 'rgb(1 2,3)', 'rgb(1,2 3)', 'rgb(1,2,3/0.5)', 'rgb(1 2 3, 0.5)', 'rgb(1 2 3 0.5)', 'rgb(1 / 2 3)', 'rgb(1, 2 , 3 / 4)',
    'rgb(0%, 0, 0)', 'rgb(0, 0%, 0)', 'rgb(5., 5, 5)', 'rgb(1, 2, 3,)', 'rgb(1 2 3,)', 'rgb(1 2 3 /)', 'rgb(,1,2,3)', 'rgb(1,,2,3)', 'rgb(1 2 3 / 0.5 / 0.5)',
    'rgb(5px 0 0)', 'rgb(1_0, 0, 0)', 'rgb(1 -x 3)', 'rgb(50 % 0 0)', 'rgb(.5.5 0 0)', 'rgb (1,2,3)', 'rgb(calc(1) 2 3)', 'rgb(1,2,3) )',
  ]) assert.equal(parseColor(bad), null, bad);
  assert.deepEqual(parseColor('rgb(1e2, 1, 5)'), { r: 100, g: 1, b: 5, a: 1 });
  assert.deepEqual(parseColor('RGB(1E+2 0 0)'), { r: 100, g: 0, b: 0, a: 1 });
  assert.deepEqual(parseColor('rgb(1.5e1 0 0)'), { r: 15, g: 0, b: 0, a: 1 });
  assert.deepEqual(parseColor('rgb(1e2%, 0%, 0%)'), { r: 255, g: 0, b: 0, a: 1 });
  assert.deepEqual(parseColor('rgb(0 0 0 / 1e-1)'), { r: 0, g: 0, b: 0, a: 0.1 });
  assert.deepEqual(parseColor('rgb(0%0% 120%)'), { r: 0, g: 0, b: 255, a: 1 }); // two percentage tokens side by side
  assert.deepEqual(parseColor('rgb(1-2 3)'), { r: 1, g: 0, b: 3, a: 1 }); // `1` and `-2`
  assert.deepEqual(parseColor('rgb(1+2 3)'), { r: 1, g: 2, b: 3, a: 1 });
  assert.deepEqual(parseColor('rgb(0% 0 255)'), { r: 0, g: 0, b: 255, a: 1 }); // the space syntax may mix numbers and percentages
  assert.deepEqual(parseColor('rgb(0, 0, 0, 50%)'), { r: 0, g: 0, b: 0, a: 0.5 }); // and the comma syntax a percentage alpha
  assert.deepEqual(parseColor('rgb(0\n0\t0/0.5)'), { r: 0, g: 0, b: 0, a: 0.5 });
  assert.deepEqual(parseColor('rgb(12.5 0.5 254.5)'), { r: 13, g: 1, b: 255, a: 1 }); // a browser keeps 8 bits per channel, and rounds half up
  assert.deepEqual(parseColor('rgb(127.4, 127.6, 0.49)'), { r: 127, g: 128, b: 0, a: 1 });
});

test('parseColor: percentages, the space syntax with alpha, clamping; anything malformed is null', () => {
  const half = parseColor('rgb(50%, 50%, 50%)');
  assert.deepEqual([half.r, half.g, half.b, half.a], [128, 128, 128, 1]); // a percentage is of 255, not a count; 127.5 paints as 128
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
  // a comma list is one rule, so it is named once, whole (R66)
  assert.deepEqual(unsupportedRootRules(sheet), [':root[data-x]', ':root.dark, :root:not([data-y])', '@media (prefers-color-scheme: dark) { :root }']);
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

// ── a stylesheet the way a browser's tokenizer reads it (R57–R60) ──────────────────────────────────────────────────
// Every value below was read from Chromium on 2026-12-27: --ink computed on <html> after a first `:root { --ink: #ffffff; }`
// (so "#ffffff" means the rule under test did not apply, and "" that it declared an empty value).
const BASE_INK = ':root { --ink: #ffffff; }';
const inkAfter = (src) => cascade(rootBlocks(`${BASE_INK} ${src}`), {}).ink;

test('braces and semicolons inside a string or an unquoted url() are text: they start no rule and end no declaration (R57)', () => {
  for (const src of [
    '.x { content: "} :root { --ink: #111111 } ."; }',
    ".x { content: '} :root { --ink: #111111 } .'; }",
    ':root { content: "; --ink: #111111;"; }',
    ':root { --x: "} :root { --ink: #111111 } "; }',
    '.x { background: url(}:root{--ink:#111111}.); }',
    '@font-face { src: url(x;--ink:#111111.woff2); }',
  ]) assert.equal(inkAfter(src), '#ffffff', src);
  // a string goes on after an escaped line break (CRLF is one), and a hex escape takes one space or line break after its digits
  for (const br of ['\n', '\r\n', '\r', '\f']) assert.equal(inkAfter(`.x { content: "a\\${br}} :root { --ink: #111111 } ."; }`), '#ffffff', JSON.stringify(br));
  assert.equal(inkAfter('.x { content: "\\41\n} :root { --ink: #111111 } ."; }'), '#ffffff');
  // the syntax after a string is read: a second :root rule still wins
  assert.equal(inkAfter('.x { content: "}"; } :root { --ink: #111111; }'), '#111111');
});

test('a bare carriage return or form feed ends a string like a line feed, so the space after it is not hidden; an escaped CRLF does not end it (R57)', () => {
  const NB = '\u00A0';
  for (const br of ['\r', '\f', '\n']) {
    const src = `:root { --ink: #ffffff; } .x { content: "a${br}} :root { --ink${NB}: #111111 } ."; }`;
    assert.deepEqual(nonCssWhitespace(src).map((x) => x.code), ['U+00A0'], JSON.stringify(br));
  }
  for (const br of ['\n', '\r\n', '\r', '\f']) assert.deepEqual(nonCssWhitespace(`.a { content: "x\\${br}${NB}y"; }`), [], JSON.stringify(br));
});

test('what a browser recovers from by dropping or cutting something is an error, not a guess; valid text is not (R57)', () => {
  const cases = [
    ['a string that a line break ends', '.x { content: "a\n"; }'],
    ['a string that a line break ends', '.x { content: "a\r"; }'],
    ['a string that a line break ends', '.x { content: "a\f"; }'],
    ['a string that is never closed', '.x { content: "never closed'],
    ['a comment that is never closed', '.x { } /* never closed'],
    ['a url( that is never closed', '.x { background: url(never-closed'],
    ['a url() a browser rejects', '.x { background: url(a b); }'],
    ['a { that is never closed', ':root { --ink: #111111; '],
    ['a } that closes nothing', '} :root { --ink: #111111; }'],
    ['a ) that closes nothing', ':root { --ink: #111111 ) ; }'],
    ['a backslash outside a string', ':root { --in\\6b : #111111; }'],
  ];
  for (const [what, src] of cases) {
    const e = lint({ css: `${good().css}\n${src}` }).errors;
    assert.ok(e.some((m) => /^demo\.css:2: /.test(m) && m.includes(what)), `${JSON.stringify(src)}: ${e.join(' | ')}`);
  }
  // the line is the one where the string starts
  assert.ok(lint({ css: `${good().css}\n.a { }\n.b { content: "x\n"; }` }).errors.some((m) => m.startsWith('demo.css:3: a string that a line break ends')));
  for (const src of ['.x { content: "a\\\nb"; }', '.x { content: "a\\\r\nb"; }', ".x { content: '\"'; }", '.x { background: url(x.png); }', '.x { background: url( "a b" ); }', '.x::after { content: "\\{ \\} ( [ /*"; }']) {
    assert.deepEqual(lint({ css: `${good().css}\n${src}` }).errors, [], JSON.stringify(src));
  }
});

/** A temp project holding the real engine sheets and the `good()` theme as themes/demo; `run(...args)` is theme:check in it. */
function engineProject(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'bd-themecheck-engine-'));
  try {
    mkdirSync(join(dir, 'themes/kit'), { recursive: true });
    mkdirSync(join(dir, 'themes/demo'));
    cpSync(join(repo, 'themes/neutral.css'), join(dir, 'themes/neutral.css'));
    cpSync(join(repo, 'themes/kit/kit.css'), join(dir, 'themes/kit/kit.css'));
    const g = good();
    for (const [f, text] of [['theme.json', JSON.stringify(g.manifest)], ['demo.css', g.css], ['index.ts', g.indexTs], ['README.md', g.readme]]) writeFileSync(join(dir, 'themes/demo', f), text);
    const run = (...a) => spawnSync(process.execPath, [join(repo, 'scripts/theme-check.mjs'), ...a, '--themes-dir', join(dir, 'themes')], { cwd: dir, encoding: 'utf8' });
    fn({ dir, run, css: g.css });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('theme:check scans the engine sheets a theme imports (neutral.css, kit.css), not only the theme: a stray space there is an error that names the file (R58)', () => {
  const NB = '\u00A0';
  for (const sheet of ['neutral.css', 'kit/kit.css']) {
    engineProject(({ dir, run, css }) => {
      assert.equal(run('demo').status, 0, 'the sheets of the engine are clean');
      // Chromium: `--op-accent:<U+00A0>#ffffff` keeps the space in the value, which is no colour; read through trim() it is white on the operator ground and passes
      appendFileSync(join(dir, 'themes', sheet), `\n:root { --op-accent:${NB}#ffffff; }\n`);
      const bad = run('demo');
      assert.equal(bad.status, 1, `${sheet}: ${bad.stdout}${bad.stderr}`);
      assert.match(bad.stdout, new RegExp(`${sheet.split('/').pop().replace('.', '\\.')}:\\d+: U\\+00A0 \\(no-break space\\)`), sheet);
      writeFileSync(join(dir, 'x.css'), css); // a bare .css file is audited on top of the same sheets
      const bare = run(join(dir, 'x.css'));
      assert.equal(bare.status, 1, `${sheet}: ${bare.stdout}${bare.stderr}`);
      assert.match(bare.stdout, /U\+00A0 \(no-break space\)/);
    });
  }
});

test('a rule inside another rule is no top-level rule, and a stray ; in front of a selector makes a browser drop that rule (R59)', () => {
  for (const src of [
    '.x { :root { --ink: #111111; } }', // CSS nesting: `.x :root`, which matches nothing
    '.x { color: red; :root { --ink: #111111; } }',
    'a { } ; :root { --ink: #111111; }', // the ; starts the next prelude, which is no selector
    '@import "a";; :root { --ink: #111111; }',
  ]) assert.equal(inkAfter(src), '#ffffff', src);
  // a statement at-rule ends at its own ;, and a string in it hides its own ;
  assert.equal(inkAfter('@import "a;b"; :root { --ink: #111111; }'), '#111111');
  assert.equal(inkAfter('@charset "utf-8"; @layer a, b; :root { --ink: #111111; }'), '#111111');
  // nesting is valid CSS that the checker does not read, so it says so instead of skipping it in silence
  for (const src of ['.x { :root { --ink: #111111; } }', ':root { &[data-variant=night] { --ink: #111111; } }', ':root { @media print { --ink: #111111; } }']) {
    assert.ok(lint({ css: `${good().css}\n${src}` }).errors.some((m) => m.includes('a rule inside a rule')), src);
  }
  assert.ok(lint({ css: `${good().css}\na { } ; :root { --ink: #111111; }` }).errors.some((m) => m.includes('a ; in front of a selector')));
});

test('a comment between two tokens separates them: `#1/**/2/**/3` is not the colour #123 (R60)', () => {
  assert.equal(parseColor(inkAfter(':root { --ink:#1/**/2/**/3 }')), null); // Chromium keeps the text "#1/**/2/**/3"
  for (const src of [':root { --ink:/* c */ #111111 /* d */; }', ':root { --ink/**/:#111111 }', ':root { --ink:#111111/**/!important; --ink:#222222 }', ':root { --ink: #111111 /* x */ ! /* y */ important; --ink:#222222 }']) {
    assert.equal(inkAfter(src), '#111111', src); // around a name or a value a comment is just space
  }
});

test('a declaration is read as a browser reads it: an empty value is a value, a ; inside ( ) [ ] { } ends nothing, an empty selector drops the rule (R60)', () => {
  assert.equal(inkAfter(':root { --ink:; }'), ''); // declared, and empty: the earlier #ffffff is gone
  assert.equal(inkAfter(':root { --x: (a;--ink:#111111); }'), '#ffffff');
  assert.equal(inkAfter(':root { --x: [a;--ink:#111111]; }'), '#ffffff');
  assert.equal(inkAfter(':root { --x: {a;b}; --ink: #111111; }'), '#111111');
  assert.equal(inkAfter(':root, { --ink: #111111; }'), '#ffffff');
  assert.equal(inkAfter(':root, .x { --ink: #111111; }'), '#ffffff'); // a :root shares its rule with nothing else: the checker cannot tell whether `.x` is valid (R66)
  assert.equal(inkAfter(':root{\n--ink\n:\n#111111\n}'), '#111111');
});

test('a comment between colour tokens is a boundary, not nothing: `rgb(0/**/0,0)` has a space and a comma, which is no colour (R64)', () => {
  assert.equal(parseColor(inkAfter(':root { --ink: rgb(0/**/0,0); }')), null);
  assert.equal(parseColor(inkAfter(':root { --ink: rgb(0,/**/0,/**/0); }')) !== null, true);
  assert.deepEqual(parseColor(inkAfter(':root { --ink: rgb(0/**/0/**/0); }')), { r: 0, g: 0, b: 0, a: 1 });
});

test('`@` starts an at-rule only before a name: after `@"";` or `@1;` a browser has a selector that is invalid, so it drops the next rule (R62)', () => {
  // Chromium, checked 2026-12-27: `@` + a quote, `:`, a digit, a space, `-` alone or nothing is a delimiter, not an at-keyword
  for (const src of ['@"";', '@:();', '@1;', '@ x;', '@-;', '@;']) {
    assert.equal(inkAfter(`${src} :root { --ink: #111111; }`), '#ffffff', src);
    assert.ok(lint({ css: `${good().css}\n${src} :root { --ink: #111111; }` }).errors.some((m) => m.includes('a ; in front of a selector')), src);
  }
  // `@` + a letter, `_`, a non-ASCII letter, `-x` or `--x` is an (unknown) at-rule, and a statement one ends at its ;
  for (const src of ['@-x;', '@--x;', '@_x;', '@\u00e9;', '@media-x;', '@import "a";']) {
    assert.equal(inkAfter(`${src} :root { --ink: #111111; }`), '#111111', src);
    // this test is about the stray-`;` error: a valid at-rule statement in front of :root must not raise it
    assert.deepEqual(lint({ css: `${good().css}\n${src} :root { --ink: #111111; }` }).errors.filter((m) => m.includes('in front of a selector')), [], src);
  }
});

test('a custom property value with a ! that is not !important is invalid: a browser drops the declaration and keeps the earlier one (R63)', () => {
  // Chromium, checked 2026-12-27: a delimiter `!` at the top of a custom property value makes the declaration invalid
  for (const decl of ['--ink:!', '--ink:#111111 !', '--ink:#111111 !foo', '--ink:#111111 ! important !important', '--ink:#111111 !important !important']) {
    assert.equal(inkAfter(`:root { ${decl}; }`), '#ffffff', decl);
    assert.ok(lint({ css: `${good().css}\n:root { ${decl}; }` }).errors.some((m) => m.includes('a ! that is not !important')), decl);
  }
  // inside ( ) [ ] { } or a string a ! is data; the flag at the end is not a loose one
  for (const decl of ['--x: f(!)', '--x: [!]', '--x: {!}', '--x: "!"', "--x: '!'"]) {
    assert.equal(inkAfter(`:root { ${decl}; --ink: #111111; }`), '#111111', decl);
    assert.deepEqual(lint({ css: `${good().css}\n:root { ${decl}; }` }).errors, [], decl);
  }
  assert.equal(inkAfter(':root { --ink: #111111 ! important; }'), '#111111');
  assert.equal(inkAfter(':root { --ink:!important; }'), ''); // an empty value, and important
  assert.equal(inkAfter(':root { --x: !; --ink: #111111; }'), '#111111'); // the declaration after the bad one is still read
});

test('a selector that names :root inside another selector sets tokens the checker cannot place: an error, not a silent skip (R61)', () => {
  // each one matches <html> and can change a token that a plain :root rule set: Chromium, checked 2026-12-27
  for (const sel of [':is(:root, .q)', ':is(:root)', ':where(:root)', 'html:root', '*:root', ':not(.q):root', ':is(.q, :ROOT)', ':is(:root)[data-variant=night]', '.q :root']) {
    const src = `${sel} { --ink: #111111; }`;
    assert.deepEqual(unsupportedRootRules(src), [sel], sel);
    assert.equal(inkAfter(src), '#ffffff', `${sel}: it is not read`);
    const errors = lint({ css: `${good().css}\n${src}` }).errors;
    assert.ok(errors.some((m) => m.includes(`\`${sel}\``) && m.includes('cannot place')), `${sel}: ${errors.join(' | ')}`);
  }
  assert.deepEqual(unsupportedRootRules('@media print { :is(:root) { --ink: #111111; } }'), ['@media print { :is(:root) }']);
  // a rule that names no :root, or only names it in a string or as part of a longer name, is about something else; one that sets no custom property sets no token
  for (const src of ['.q { --ink: #111111; }', '[data-x=":root"] { --ink: #111111; }', ".q[data-x=':root'] { --ink: #111111; }", ':rootx { --ink: #111111; }', ':not(:root-x) { --ink: #111111; }', 'html:root { color: red; }']) {
    assert.deepEqual(unsupportedRootRules(src), [], src);
    // this test is about the "cannot place" error: a rule that does not name :root must not raise it
    assert.deepEqual(lint({ css: `${good().css}\n${src}` }).errors.filter((m) => m.includes('cannot place')), [], src);
  }
  assert.deepEqual(unsupportedRootRules(':root[data-x=":root"] { --ink: #111111; }'), []); // a plain :root rule, whatever its attribute value says
});

test('the engine sheets are held to the same reading: a :root rule the checker cannot place in neutral.css or kit.css is an error that names the file (R61)', () => {
  for (const sheet of ['neutral.css', 'kit/kit.css']) {
    engineProject(({ dir, run, css }) => {
      appendFileSync(join(dir, 'themes', sheet), '\n:is(:root) { --op-accent: #ffffff; }\n');
      const file = sheet.split('/').pop();
      const bad = run('demo');
      assert.equal(bad.status, 1, `${sheet}: ${bad.stdout}${bad.stderr}`);
      assert.ok(bad.stdout.includes(`${file}: \`:is(:root)\` sets tokens the checker cannot place`), `${sheet}: ${bad.stdout}`);
      writeFileSync(join(dir, 'x.css'), css);
      const bare = run(join(dir, 'x.css'));
      assert.equal(bare.status, 1, `${sheet}: ${bare.stdout}${bare.stderr}`);
      assert.ok(bare.stdout.includes(`${file}: \`:is(:root)\` sets tokens the checker cannot place`), `${sheet}: ${bare.stdout}`);
    });
  }
});

test('a browser drops a rule whole when one selector in its list is invalid: an attribute name or an unquoted value that is not an identifier, or a member the checker cannot judge, places nothing (R66)', () => {
  // Chromium, checked 2026-12-27: every rule below is invalid (the only selector, or one of the list), so --ink stays at the first rule
  const inkFor = (src, attrs) => cascade(rootBlocks(`${BASE_INK} ${src}`), attrs).ink;
  const night = { 'data-variant': 'night' };
  for (const [src, attrs] of [
    [':root[data-variant=02] { --ink: #111111; }', { 'data-variant': '02' }], // an unquoted value must be an identifier: quote it
    [':root[data-variant=a.b] { --ink: #111111; }', { 'data-variant': 'a.b' }],
    [':root[data-variant=-1] { --ink: #111111; }', { 'data-variant': '-1' }],
    [':root[data-variant=a;b] { --ink: #111111; }', { 'data-variant': 'a;b' }],
    [':root[data-variant=!] { --ink: #111111; }', { 'data-variant': '!' }],
    [':root[1x=night] { --ink: #111111; }', { '1x': 'night' }], // so must an attribute name
    [':root[data-variant=night], :root[e=!] { --ink: #111111; }', night], // one invalid member drops the whole list, the valid one too
    [':root[data-variant=night], :root[1x=a] { --ink: #111111; }', night],
    [':root[data-variant=night], 1q { --ink: #111111; }', night],
    [':root[data-variant=night], .1q { --ink: #111111; }', night],
    [':root[data-variant=night], :hovr { --ink: #111111; }', night],
    // the checker cannot tell a good member from a bad one, so a :root shares its rule with nothing that is not a plain :root
    [':root, .x { --ink: #111111; }', {}],
    ['.x, :root { --ink: #111111; }', {}],
    [':root[data-variant=night], .x { --ink: #111111; }', night],
  ]) {
    assert.equal(inkFor(src, attrs), '#ffffff', src);
    assert.deepEqual(unsupportedRootRules(src), [src.slice(0, src.indexOf(' {'))], src); // named once, as the whole list
    const errors = lint({ css: `${good().css}\n${src}` }).errors;
    assert.ok(errors.some((m) => m.includes(`\`${src.slice(0, src.indexOf(' {'))}\``) && m.includes('cannot place')), `${src}: ${errors.join(' | ')}`);
  }
  // an escape is not unescaped and a raw line break ends a string: such a quoted value is not read either
  for (const sel of [":root[data-variant='ni\\ght']", ':root[data-variant="ni\\ght"]', ":root[data-variant='a\nb']", ":root[data-variant='a\rb']", ":root[data-variant='a\fb']"]) {
    assert.equal(rootConds(sel), null, JSON.stringify(sel));
  }
  // what is valid stays placed: identifiers (`-a`, `--a`, `_a` and `é` too), quoted values of any other text, and a list of plain :root rules
  for (const [src, attrs, want] of [
    [':root[data-variant=night] { --ink: #111111; }', night, '#111111'],
    [':root[data-variant=-a] { --ink: #111111; }', { 'data-variant': '-a' }, '#111111'],
    [':root[data-variant=--a] { --ink: #111111; }', { 'data-variant': '--a' }, '#111111'],
    [':root[data-variant=_a] { --ink: #111111; }', { 'data-variant': '_a' }, '#111111'],
    [':root[data-variant=\u00e9] { --ink: #111111; }', { 'data-variant': '\u00e9' }, '#111111'],
    [":root[data-variant='02'] { --ink: #111111; }", { 'data-variant': '02' }, '#111111'],
    [':root[data-variant="a.b"] { --ink: #111111; }', { 'data-variant': 'a.b' }, '#111111'],
    [":root[data-variant='-1'] { --ink: #111111; }", { 'data-variant': '-1' }, '#111111'],
    [":root[data-variant='a;b'] { --ink: #111111; }", { 'data-variant': 'a;b' }, '#111111'],
    [':root, :root[data-variant=night] { --ink: #111111; }', {}, '#111111'],
    [':root[data-variant=night], :root[data-tone=sun] { --ink: #111111; }', { 'data-tone': 'sun' }, '#111111'],
    [':root[data-variant=night], :root[data-tone=sun] { --ink: #111111; }', { 'data-tone': 'moon' }, '#ffffff'],
  ]) {
    assert.equal(inkFor(src, attrs), want, src);
    assert.deepEqual(unsupportedRootRules(src), [], src);
  }
  // a list with no :root in it is about something else
  assert.deepEqual(unsupportedRootRules('.x, 1q { --ink: #111111; }'), []);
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

test('theme:check run outside a project, or on a file that is not there, says what is missing instead of throwing a stack trace (R65)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bd-lost-'));
  try {
    writeFileSync(join(dir, 'x.css'), ':root { --ink: #111111; }');
    const run = (...a) => spawnSync(process.execPath, [join(repo, 'scripts/theme-check.mjs'), ...a], { cwd: dir, encoding: 'utf8' });
    // no themes/neutral.css: the cascade has no base to read, so the audit stops with a named error (status 1)
    const bare = run('x.css');
    assert.equal(bare.status, 1, bare.stdout + bare.stderr);
    assert.match(bare.stdout, /neutral\.css: not found/);
    assert.match(bare.stdout, /beatdeck project/);
    assert.doesNotMatch(bare.stderr, /\n\s+at /, 'no stack trace');
    // a file or a themes folder that does not exist is a usage error (status 2)
    const nope = run('nope.css');
    assert.equal(nope.status, 2, nope.stdout + nope.stderr);
    assert.match(nope.stderr, /nope\.css/);
    assert.doesNotMatch(nope.stderr, /\n\s+at /, 'no stack trace');
    const all = run('all', '--themes-dir', join(dir, 'missing'));
    assert.equal(all.status, 2, all.stdout + all.stderr);
    assert.match(all.stderr, /missing/);
    assert.doesNotMatch(all.stderr, /\n\s+at /, 'no stack trace');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('contrastAudit: a colour a browser rejects is an error that names the token, not a colour read leniently (R64)', () => {
  for (const ink of ['rgb(1,2/3)', 'rgb(0/**/0,0)', 'rgb(1 2 3 0.5)', 'rgb(5., 5, 5)', 'rgb(0%, 0, 0)']) {
    const a = contrastAudit(rootBlocks(css(tokens({ ink }))), { variants: {} });
    assert.ok(a.failures.some((f) => /cannot read ink/.test(f)), ink);
  }
});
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
test('contractLint: tones are a map of scene ids to tones that have a rule; no tone rule without a map', () => {
  const g = good();
  const sun = ":root[data-tone='sun'] { --accent: #8a2006; }";
  const toned = { ...g.manifest, tones: { '02': 'sun' } };
  assert.deepEqual(lint({ manifest: toned, css: g.css + sun }).errors, []);
  assert.ok(lint({ manifest: toned, css: g.css }).errors.some((m) => m.includes("tones[\"02\"] is \"sun\"")), 'a tone the CSS does not define');
  assert.ok(lint({ manifest: g.manifest, css: g.css + sun }).errors.some((m) => m.includes("defines :root[data-tone='…'] rules but theme.json has no \"tones\"")));
  assert.deepEqual(lint({ manifest: { ...g.manifest, tones: false } }).errors, [], 'false = no tones');
  assert.ok(lint({ manifest: { ...g.manifest, tones: ['sun'] }, css: g.css + sun }).errors.some((m) => m.includes('"tones" must be false, or a map')));
});
test('contractLint: one variant axis, named "look"', () => {
  const g = good();
  const two = { ...g.manifest.variants, size: { attr: 'data-size', values: ['s', 'l'], default: 's' } };
  assert.ok(lint({ manifest: { ...g.manifest, variants: two }, css: g.css + ":root[data-size='l'] { --ink: #000; }" }).errors.some((m) => m.includes('at most one variant axis')));
  const named = { phosphor: g.manifest.variants.look };
  assert.ok(lint({ manifest: { ...g.manifest, variants: named } }).errors.some((m) => m.includes('named "look"')));
});
test('literalTextColors: a literal text colour outside :root is found; tokens, :root and /* decorative */ are not', () => {
  const found = literalTextColors(`:root { color: #fff; } .a { color: var(--ink); } .b { color: #123456; } .c { color: rgba(0,0,0,.5); } .d { color: #fff; /* decorative */ } .e { background: #fff; border-color: red; } .f { color: white }`);
  assert.deepEqual(found.map((f) => f.selector), ['.b', '.c', '.f']);
  assert.ok(lint({ css: good().css + ' .t-x { color: #abcdef; }' }).errors.some((m) => m.includes('.t-x') && m.includes('#abcdef')));
});
test('contractLint: opting out of the surface check means listing the panel\'s status colours yourself', () => {
  const g = good();
  const noPairs = { ...g.manifest, contrast: { surface: false, pairs: [['panel-ink', 'panel']] } };
  const e = lint({ manifest: noPairs }).errors;
  for (const st of ['ok', 'warning', 'fault']) assert.ok(e.some((m) => m.includes(`panel's ${st} colour`)), st);
  const all = { ...g.manifest, contrast: { surface: false, pairs: [['panel-ok', 'bg'], ['sheet-warning', 'bg'], ['fault', 'bg']] } };
  assert.deepEqual(lint({ manifest: all }).errors.filter((m) => m.includes('contrast.surface')), []);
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
  assert.deepEqual(lint({ readme: '# demo\nhttps://example.org\nChecked 2026-12-26.' }).errors, [], 'the date may open a sentence');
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


// ── R45: what a theme's index.ts, theme.json and CSS must say for the gallery and `init` to work ───────────────────────────
test('literalTextColors: outside :root every text colour must be a var(); only inherit, currentColor and unset are exempt', () => {
  const found = literalTextColors(`.a { color: red; } .b { color: transparent; } .c { color: hsl(0 0% 0%); } .d { color: CanvasText; } .e { color: color-mix(in srgb, red, blue); } .f { color: var(--ink) !important; } .g { color: inherit; } .h { color: currentColor; } .i { color: red; /* decorative */ } .j { color: red !important; } .k { color: unset; }`);
  assert.deepEqual(found.map((f) => f.selector), ['.a', '.b', '.c', '.d', '.e', '.j']);
});
test('literalTextColors: a commented-out declaration is not a declaration; a brace inside a comment breaks nothing', () => {
  assert.deepEqual(literalTextColors('.label { /* color: #fff; */ color: var(--ink); }'), []);
  assert.deepEqual(literalTextColors('/* .x { y } */ .label { color: #fff; }').map((f) => f.selector), ['.label']);
  assert.deepEqual(literalTextColors('.label { color: #fff /* decorative */; }'), [], '/* decorative */ before the semicolon opts out too');
  assert.deepEqual(literalTextColors('.label { color: #fff; /* a note */ }').map((f) => f.selector), ['.label']);
});

test('literalTextColors: the property name and :root ignore case, like in a browser', () => {
  assert.deepEqual(literalTextColors('.a { COLOR: #ffffff; } .b { Color : red }').map((f) => f.value), ['#ffffff', 'red']);
  assert.deepEqual(literalTextColors('.a { COLOR: VAR(--ink); } .b { Color: Inherit }'), []); // keywords and function names ignore case too
  assert.deepEqual(literalTextColors(':ROOT { color: #fff } :Root[data-variant=night] { COLOR: #000 }'), []); // :root rules are not judged here
  assert.deepEqual(literalTextColors('.a:ROOT { color: #fff }').map((f) => f.selector), ['.a:ROOT']); // only a selector that IS :root is exempt
  assert.deepEqual(literalTextColors('.a { --COLOR: #fff; background-COLOR: #fff }'), []); // a longer name is not `color`
});

test('literalTokenOverrides: a colour the audit reads must not be set to a literal under a selector the cascade does not read', () => {
  const found = (c) => literalTokenOverrides(c).map((f) => `${f.selector} { --${f.token}: ${f.value} }`);
  // each of these changes a colour the cascade never sees, so the audit would pass what the browser draws
  assert.deepEqual(found('html[data-variant=night] { --ink: #ffffff }'), ['html[data-variant=night] { --ink: #ffffff }']);
  assert.deepEqual(found('html:root { --bg: #000000 }'), ['html:root { --bg: #000000 }']);
  assert.deepEqual(found('.stage { --accent: red; --code-bg: #101010; --op-accent: #fff }'), ['.stage { --accent: red }', '.stage { --code-bg: #101010 }', '.stage { --op-accent: #fff }']);
  assert.deepEqual(found(':root, .stage { --ink: #111111 }'), [':root, .stage { --ink: #111111 }']);
  assert.deepEqual(found('@media (min-width: 1px) { .a { --surface: rgb(0 0 0) } }'), ['.a { --surface: rgb(0 0 0) }']);
  assert.deepEqual(found('.a { --ink: color-mix(in srgb, var(--ink) 80%, transparent) }'), ['.a { --ink: color-mix(in srgb, var(--ink) 80%, transparent) }']);
  // these are read by the cascade, are a var() (judged where it is declared), or are not a colour the audit reads
  assert.deepEqual(found(":root { --ink: #fff } :ROOT[data-variant='night'] { --ink: #000 } :root[data-variant=night][data-tone=sun], :root[data-tone=sun] { --bg: #123456 }"), []);
  assert.deepEqual(found('.bd-code { --ink: var(--code-plain); --accent: var(--code-fn, #fff); --ink-2: inherit; --ink-3: unset }'), []);
  assert.deepEqual(found('.panel { --hair: rgba(20, 18, 15, 0.22); --hair-strong: #000; --accent-strong: #123456; --font-sans: serif }'), []);
  assert.deepEqual(found('.a { --my-ink: #fff; --Ink: #fff; --ink-x: #fff; ink: #fff; --code-bgx: #000 }'), []); // custom property names are case-sensitive
  assert.deepEqual(found('.a { --ink: #fff; /* decorative */ } .b { --bg: #000 /* decorative */; }'), []);
  assert.deepEqual(found('.a { /* --ink: #fff; */ color: var(--ink) }'), []); // a commented-out declaration is not one
  // an @import of a scoped package ends in a `;` and holds an `@`: it must not leak into the next rule's selector (it made `:root` look like another selector)
  const imported = ":root { --ink: #111111; color: #fff }";
  for (const head of ["@import '@fontsource/inter/400.css';", '@charset "utf-8"; @import url("@fontsource-variable/fraunces/opsz-italic.css");', '@layer base, theme;']) {
    assert.deepEqual(found(`${head} ${imported}`), [], head);
    assert.deepEqual(literalTextColors(`${head} ${imported}`), [], head);
    assert.deepEqual(found(`${head} .a { --ink: #fff }`), ['.a { --ink: #fff }'], head); // and a real override after it is still found
  }
  assert.deepEqual(found('@font-face { font-family: X; src: url(x.woff2) } @media (min-width: 1px) { .a { --bg: #000 } }'), ['.a { --bg: #000 }']); // block at-rules are left alone
  // a token a theme lists in contrast.pairs is read by the audit too
  assert.deepEqual(literalTokenOverrides('.panel { --sheet-ink: #000000; --sheet-x: #fff }', ['sheet-ink']).map((f) => f.token), ['sheet-ink']);
  const withPairs = lint({ manifest: { ...good().manifest, contrast: { pairs: [['sheet-ink', 'sheet'], ['#ffffff', 'sheet']] } }, css: good().css + ' :root { --sheet-ink: #111111; --sheet: #ffffff; } .panel { --sheet-ink: #eeeeee; --sheet: var(--bg); }' }).errors;
  assert.deepEqual(withPairs.filter((m) => /outside :root/.test(m)).map((m) => (m.match(/--[\w-]+: [#\w]+/) ?? [])[0]), ['--sheet-ink: #eeeeee'], withPairs.join('\n'));
  // the contract reports it, naming the selector, the token and the value; the kit's own re-scoping passes
  const e = lint({ css: good().css + ' html[data-variant=night] { --ink: #ffffff; }' }).errors;
  assert.ok(e.some((m) => m.includes('html[data-variant=night]') && m.includes('--ink') && m.includes('#ffffff') && /outside :root/.test(m)), e.join('\n'));
  assert.deepEqual(lint({ css: good().css + ' .bd-code { --ink: var(--code-plain); }' }).errors, []);
});
test('contractLint: a darkVariant in theme.json needs `export const darkVariant` in index.ts (init imports it)', () => {
  const g = good();
  const manifest = { ...g.manifest, darkVariant: 'night' };
  assert.ok(lint({ manifest }).errors.some((m) => m.includes('index.ts') && m.includes('darkVariant')));
  assert.deepEqual(lint({ manifest, indexTs: `${g.indexTs}\nexport const darkVariant = 'night';` }).errors, []);
  assert.deepEqual(lint().errors, [], 'a theme without a darkVariant needs no such export');
});
// R47: starfield and western exported `theme.darkVariant` from an index.ts whose theme.json has no such key. Nothing in this repo type-checked
// those modules, so the first sign was TS2339 in a talk that picked either theme. A module may only read the keys its theme.json declares.
test('contractLint: index.ts may read only the theme.json keys that exist (a missing one fails `tsc` in the talk that picks the theme)', () => {
  const g = good();
  const reads = `${g.indexTs}\nimport theme from './theme.json';\nexport const darkVariant: string | undefined = theme.darkVariant;`;
  const e = lint({ indexTs: reads }).errors;
  assert.ok(e.some((m) => m.includes('index.ts') && m.includes('theme.darkVariant') && m.includes('theme.json')), e.join('\n'));
  assert.deepEqual(lint({ manifest: { ...g.manifest, darkVariant: 'night' }, indexTs: reads }).errors, [], 'a key theme.json declares is fine');
  assert.deepEqual(lint({ indexTs: `${g.indexTs}\nimport theme from './theme.json';\nexport const f2: string[] = theme.fonts;` }).errors, [], 'fonts is always declared');
  const imp = `${g.indexTs}\nimport theme from './theme.json';`;
  const two = lint({ indexTs: `${imp}\nexport const a = theme.nope; export const b = theme.nope; export const c = theme.alsoNope;` }).errors.filter((m) => m.includes('index.ts: reads'));
  assert.equal(two.length, 2, 'one message per missing key, not per read');
  assert.deepEqual(lint({ indexTs: `${imp}\n// theme.nope in a comment\n/* theme.nope too */\nexport const u = 'https://x.test/theme.nope';` }).errors.filter((m) => m.includes('index.ts: reads')).length, 0, 'comments are not reads');
  const renamed = lint({ indexTs: `${g.indexTs}\nimport manifest from './theme.json';\nexport const x = manifest.nope;` }).errors;
  assert.ok(renamed.some((m) => m.includes('manifest.nope')), 'the default import may have any local name');
});
test('contractLint: "tones": true (the shape before the gallery) is a warning, not an error, and still needs tone rules', () => {
  const g = good();
  const withTone = `${g.css} :root[data-tone='sun'] { --bg: #ffffff; }`;
  const r = lint({ manifest: { ...g.manifest, tones: true }, css: withTone });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((m) => m.includes('"tones": true')));
  assert.ok(lint({ manifest: { ...g.manifest, tones: true } }).errors.some((m) => m.includes('no :root[data-tone')));
  assert.ok(lint({ manifest: { ...g.manifest, tones: 'yes' }, css: withTone }).errors.some((m) => m.includes('"tones" must be')));
});
test('contractLint: every theme.json font spec must be "[italic] <weight> <size>px <family>"', () => {
  const g = good();
  assert.ok(lint({ manifest: { ...g.manifest, fonts: ['400 24px Inter', 'bold Inter'] } }).errors.some((m) => m.includes('bold Inter')));
  assert.deepEqual(lint({ manifest: { ...g.manifest, fonts: ['italic 400 24px "Inter Variable"'] } }).errors, []);
});
test('parseFontSpec / weightRange: the spec grammar, and the keywords a FontFace may report', () => {
  assert.deepEqual(parseFontSpec('800 100px "Orbitron Variable"'), { italic: false, weight: 800, family: 'Orbitron Variable' });
  assert.deepEqual(parseFontSpec('italic 400 24px Inter'), { italic: true, weight: 400, family: 'Inter' });
  assert.equal(parseFontSpec('bold 24px Inter'), null);
  assert.equal(parseFontSpec(7), null);
  assert.deepEqual(weightRange('400'), [400, 400]);
  assert.deepEqual(weightRange('100 900'), [100, 900]);
  assert.deepEqual(weightRange('normal'), [400, 400]);
  assert.deepEqual(weightRange('bold'), [700, 700]);
  assert.deepEqual(weightRange(undefined), [400, 400]);
  assert.equal(weightRange('heavy'), null);
});
const face = (family, weight, style = 'normal', status = 'loaded') => ({ family, weight, style, status });
test('missingFonts: a face that reports "normal" or "bold" backs weight 400 or 700 (Number("normal") is NaN)', () => {
  assert.deepEqual(missingFonts(['400 24px Inter', '700 24px Inter'], [face('Inter', 'normal'), face('Inter', 'bold')]), []);
});
test('missingFonts: ranges, quoted families, italics and faces that did not load', () => {
  assert.deepEqual(missingFonts(['800 24px "Inter Variable"'], [face('"Inter Variable"', '100 900')]), []);
  assert.deepEqual(missingFonts(['400 24px Inter'], [face('Inter', '700')]), ['400 24px Inter']);
  assert.deepEqual(missingFonts(['italic 400 24px Inter'], [face('Inter', '400')]), ['italic 400 24px Inter']);
  assert.deepEqual(missingFonts(['400 24px Inter'], [face('Inter', '400', 'normal', 'unloaded')]), ['400 24px Inter']);
  assert.deepEqual(missingFonts(['nonsense'], []), ['nonsense (cannot parse)']);
});
