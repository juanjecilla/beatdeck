import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { BASE_TOKENS, CODE_TOKENS, ROLES, contractLint, contrastAudit, cascade, parseColor, ratio, rootBlocks } from '../../scripts/theme-check.mjs';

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

test('cascade: more conditions win over source order, then later wins', () => {
  const b = rootBlocks(`:root[data-variant='night'][data-tone='sun'] { --a: 3 } :root { --a: 0 } :root[data-tone='sun'] { --a: 1 } :root[data-variant='night'] { --a: 2 }`);
  assert.equal(cascade(b, {}).a, '0');
  assert.equal(cascade(b, { 'data-tone': 'sun' }).a, '1');
  assert.equal(cascade(b, { 'data-variant': 'night' }).a, '2');
  assert.equal(cascade(b, { 'data-variant': 'night', 'data-tone': 'sun' }).a, '3');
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
