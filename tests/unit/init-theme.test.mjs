import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { colorScheme, pruneDeps, pruneLock, tonesFile, wireTheme } from '../../scripts/theme-wire.mjs';

const repo = resolve(import.meta.dirname, '../..');
const read = (f) => readFileSync(join(repo, f), 'utf8');
const poster = JSON.parse(read('themes/poster/theme.json'));
const asTheme = (m) => ({ name: m.name, variants: m.variants, tones: m.tones, darkVariant: m.darkVariant });

// ── wiring text ────────────────────────────────────────────────────────────────────────────────────────────────────
for (const [label, file] of [['the blank starter', 'templates/blank/deck/index.tsx'], ['the demo deck', 'deck/index.tsx']]) {
  test(`wireTheme: a theme with a variant and tones, in ${label}`, () => {
    const out = wireTheme(read(file), asTheme(poster));
    assert.ok(out, 'the deck has the shape init knows');
    assert.match(out, /import \{ fonts, variants, darkVariant \} from '\.\.\/themes\/poster';/);
    assert.doesNotMatch(out, /neutral\.css/, 'the theme module imports neutral.css itself');
    assert.doesNotMatch(out, /fonts: \[/, 'the hand-written font list is gone');
    assert.match(out, /\n {2}fonts,\n {2}variants,\n/);
    assert.match(out, /import \{ ToneTheme, VariantToggle \} from '\.\.\/themes\/kit';/);
    assert.match(out, /import \{ TONES \} from '\.\/tones';/);
    assert.match(out, /<>\n {6}<VariantToggle variant=\{variants\.look\} dark=\{darkVariant\} \/>\n {6}<ToneTheme tones=\{TONES\} \/>\n/);
    assert.ok(out.indexOf("from 'beatdeck'") < out.indexOf("from '../themes/poster'"), 'beatdeck first: engine CSS before the theme\'s');
  });
}

test('wireTheme: a theme with neither variant nor tones only swaps the imports and the font list', () => {
  const out = wireTheme(read('templates/blank/deck/index.tsx'), { name: 'plain', variants: {}, tones: false });
  assert.match(out, /import \{ fonts \} from '\.\.\/themes\/plain';/);
  assert.doesNotMatch(out, /themes\/kit|VariantToggle|ToneTheme|tones/);
  assert.match(out, /\n {2}fonts,\n/);
  assert.doesNotMatch(out, /variants/);
});

test('wireTheme: a variant without a dark twin passes no `dark`', () => {
  const out = wireTheme(read('templates/blank/deck/index.tsx'), { name: 'amber', variants: { look: { attr: 'data-variant', values: ['green', 'amber'], default: 'green' } }, tones: false });
  assert.match(out, /import \{ fonts, variants \} from '\.\.\/themes\/amber';/);
  assert.match(out, /<VariantToggle variant=\{variants\.look\} \/>/);
});

test('wireTheme: a deck that is not in the shape init knows is left alone (null, never half-wired)', () => {
  const src = read('templates/blank/deck/index.tsx');
  assert.equal(wireTheme(src.replace("import '../themes/neutral.css';\n", ''), asTheme(poster)), null, 'no neutral import');
  assert.equal(wireTheme(src.replace(/fonts: \[[^\]]*\],/, ''), asTheme(poster)), null, 'no font list');
  assert.equal(wireTheme(src.replace('<>', '<div>').replace('</>', '</div>'), asTheme(poster)), null, 'no fragment to put the toggle in');
  assert.equal(wireTheme(wireTheme(src, asTheme(poster)), asTheme(poster)), null, 'already wired');
});

test('tonesFile: lists the tones the theme defines and starts empty', () => {
  const out = tonesFile({ name: 'poster', css: read('themes/poster/poster.css') });
  const listed = out.match(/The poster theme defines: ([^.\n]*)\./)?.[1].split(', ');
  assert.ok(listed && ['violet', 'sun', 'teal', 'night'].every((t) => listed.includes(t)), `tones listed: ${listed}`);
  assert.equal(new Set(listed).size, listed.length, 'each tone once');
  assert.match(out, /export const TONES: Record<string, string> = \{\n\};/);
});

test('colorScheme: a bright or dark theme says so; a theme for both says what its default look is', () => {
  assert.equal(colorScheme({ room: 'bright' }), 'light');
  assert.equal(colorScheme({ room: 'dark' }), 'dark');
  assert.equal(colorScheme(poster), 'light', 'poster opens on day');
  const dusk = { room: 'both', variants: { look: { default: 'night' } }, darkVariant: 'night' };
  assert.equal(colorScheme(dusk), 'dark');
});

// ── fonts and the lockfile ─────────────────────────────────────────────────────────────────────────────────────────
const themes = { a: { packages: ['x', 'shared'] }, b: { packages: ['y', 'shared'] }, c: { packages: [] } };

test('pruneDeps: removes the fonts of every theme but the one kept; a package the kept theme lists stays; engine deps are never touched', () => {
  const deps = () => ({ react: '1', x: '1', y: '1', shared: '1' });
  let d = deps();
  assert.deepEqual(pruneDeps(d, themes, 'a'), ['y']);
  assert.deepEqual(Object.keys(d), ['react', 'x', 'shared']);
  d = deps();
  assert.deepEqual(pruneDeps(d, themes, null).sort(), ['shared', 'x', 'y'], 'neutral/light: no theme font at all');
  assert.deepEqual(Object.keys(d), ['react']);
  d = deps();
  assert.deepEqual(pruneDeps(d, themes, 'c').sort(), ['shared', 'x', 'y']);
});

test('pruneLock: the lockfile loses the same packages, so `npm ci` still finds it in step with package.json', () => {
  const lock = { packages: { '': { dependencies: { react: '1', x: '1' } }, 'node_modules/react': {}, 'node_modules/x': {} } };
  pruneLock(lock, ['x', 'not-there']);
  assert.deepEqual(Object.keys(lock.packages), ['', 'node_modules/react']);
  assert.deepEqual(lock.packages[''].dependencies, { react: '1' });
});

// ── init itself, in a copy of the repo ─────────────────────────────────────────────────────────────────────────────
function copyOfRepo() {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'bd-init-'));
  for (const f of ['package.json', 'package-lock.json', 'tsconfig.json', 'index.html', 'LICENSE', 'deck', 'templates', 'themes', 'skills']) {
    if (existsSync(join(repo, f))) cpSync(join(repo, f), join(dir, f), { recursive: true });
  }
  mkdirSync(join(dir, 'scripts'));
  for (const f of ['init', 'upgrade', 'theme-wire', 'theme-check']) cpSync(join(repo, `scripts/${f}.mjs`), join(dir, `scripts/${f}.mjs`));
  mkdirSync(join(dir, 'examples/gallery'), { recursive: true });
  mkdirSync(join(dir, 'src/beatdeck'), { recursive: true }); // init's "is this a beatdeck copy" guard
  return dir;
}
const init = (dir, ...args) => spawnSync(process.execPath, [join(dir, 'scripts/init.mjs'), ...args], { encoding: 'utf8' });
const json = (dir, f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const allFonts = ['@fontsource-variable/inter', '@fontsource-variable/jetbrains-mono'];

test('init --theme poster: wires the module, keeps only poster\'s fonts, and leaves a lockfile `npm ci` accepts', () => {
  const dir = copyOfRepo();
  try {
    const r = init(dir, '--title', 'A talk', '--theme', 'poster');
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.match(r.stdout, /poster theme/);
    const pkg = json(dir, 'package.json');
    const fontDeps = Object.keys(pkg.dependencies).filter((k) => k.startsWith('@fontsource'));
    assert.deepEqual(fontDeps.sort(), [...allFonts, ...poster.packages].sort());
    const lock = json(dir, 'package-lock.json');
    assert.deepEqual(Object.keys(lock.packages['']?.dependencies ?? {}).filter((k) => k.startsWith('@fontsource')).sort(), fontDeps.sort());
    assert.deepEqual(Object.keys(lock.packages).filter((k) => k.includes('fontsource')).sort(), fontDeps.map((k) => `node_modules/${k}`).sort());
    const deck = readFileSync(join(dir, 'deck/index.tsx'), 'utf8');
    assert.match(deck, /from '\.\.\/themes\/poster'/);
    assert.match(deck, /<VariantToggle variant=\{variants\.look\} dark=\{darkVariant\} \/>/);
    assert.match(readFileSync(join(dir, 'deck/tones.ts'), 'utf8'), /defines: .*violet/);
    assert.ok(existsSync(join(dir, 'themes/swiss')) === existsSync(join(repo, 'themes/swiss')), 'every theme folder stays, whichever one was picked');
    assert.ok(existsSync(join(dir, 'themes/kit/kit.css')));
    assert.ok(!existsSync(join(dir, 'examples')) && !existsSync(join(dir, 'scripts/init.mjs')) && !existsSync(join(dir, 'scripts/theme-wire.mjs')));
    assert.match(readFileSync(join(dir, 'index.html'), 'utf8'), /name="color-scheme" content="light"/, 'poster opens on day');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('init (no --theme) and init --theme light: no theme font at all', () => {
  for (const args of [[], ['--theme', 'light']]) {
    const dir = copyOfRepo();
    try {
      const r = init(dir, ...args);
      assert.equal(r.status, 0, r.stderr + r.stdout);
      const fontDeps = Object.keys(json(dir, 'package.json').dependencies).filter((k) => k.startsWith('@fontsource'));
      assert.deepEqual(fontDeps.sort(), allFonts);
      assert.doesNotMatch(readFileSync(join(dir, 'deck/index.tsx'), 'utf8'), /themes\/kit|VariantToggle/);
      assert.ok(!existsSync(join(dir, 'deck/tones.ts')));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('init --theme <unknown>: exits 1, lists the themes, and has deleted nothing', () => {
  const dir = copyOfRepo();
  try {
    const r = init(dir, '--theme', 'nope');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /unknown theme "nope"/);
    assert.match(r.stderr, /neutral, light, .*poster/);
    assert.ok(existsSync(join(dir, 'examples/gallery')) && existsSync(join(dir, 'scripts/init.mjs')) && existsSync(join(dir, 'templates')), 'the project is untouched');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('init --theme constructor / __proto__: inherited object properties are not themes (R45)', () => {
  for (const bad of ['constructor', '__proto__']) {
    const dir = copyOfRepo();
    try {
      const r = init(dir, '--theme', bad);
      assert.equal(r.status, 1, `${bad}: ${r.stdout}${r.stderr}`);
      assert.match(r.stderr, new RegExp(`unknown theme "${bad}"`));
      assert.ok(existsSync(join(dir, 'examples/gallery')) && existsSync(join(dir, 'scripts/init.mjs')) && existsSync(join(dir, 'templates')), `${bad}: the project is untouched`);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('init --theme poster --demo: the demo deck is wired the same way', () => {
  const dir = copyOfRepo();
  try {
    const r = init(dir, '--theme', 'poster', '--demo');
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.match(readFileSync(join(dir, 'deck/index.tsx'), 'utf8'), /from '\.\.\/themes\/poster'[\s\S]*<ToneTheme tones=\{TONES\} \/>/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
