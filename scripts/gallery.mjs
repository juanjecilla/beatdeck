#!/usr/bin/env node
// Builds the theme gallery (examples/gallery) for one theme or all of them, checks it, and writes its previews.
//
//   npm run gallery -- swiss                one theme
//   npm run gallery -- all                  every theme under themes/ that has a theme.json, one after the other
//   npm run gallery -- swiss --verify       also walk every beat (scripts/verify.mjs, about a minute)
//   --strict      audit warnings fail too        --no-tsc     skip the type check (the first theme of a run does it)
//   --out=<dir>   write the previews there instead of docs/media/themes/
//
// For each theme:
//   1 · theme:check             the contract and every text pair's contrast, across variants and tones
//   2 · vite build              examples/gallery with BEATDECK_THEME=<name> (vite.gallery.config.ts) → dist-gallery-<name>/
//   3 · check-offline           no remote reference in the build
//   4 · every beat, in every variant of the theme
//         · the frame audit (overflow, clipping, covered text); errors fail, warnings print (--strict: fail)
//         · no console error, the variant really is on <html>
//         · every font spec of theme.json is backed by a loaded @font-face of that weight and style
//         · the code samples hit every token kind (the gallery's own guard)
//   5 · previews                docs/media/themes/<name>[-<variant>].png (a contact sheet) and <name>-thumb.png (480×270)
// Port 4176 is used for the shots (and 4174 by --verify): do not keep a preview open on them. Repo-only: init removes this.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditFrame, contactSheet, coveredWarnings, edgeWarnings, launchBrowser, name, settle, startServer } from './lib.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
process.chdir(root);
const args = process.argv.slice(2);
const flag = (k) => args.includes(`--${k}`);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const wanted = args.filter((a) => !a.startsWith('--'));
const STRICT = flag('strict');
const OUT = opt('out') ?? 'docs/media/themes';

/** Every token kind the gallery's code samples must show (prompt and dim have no --code-* token of their own). */
const KINDS = ['kw', 'str', 'num', 'com', 'doc', 'dtag', 'ann', 'fn', 'type', 'prop', 'tag', 'attr', 'prompt', 'flag', 'var', 'err', 'dim'];

const known = readdirSync('themes').filter((d) => existsSync(join('themes', d, 'theme.json'))).sort();
if (!wanted.length) {
  console.error('usage: npm run gallery -- <theme|all> [--verify] [--strict] [--no-tsc] [--out=<dir>]');
  console.error(`themes: ${known.join(', ') || '(none)'}`);
  process.exit(1);
}
const names = wanted.includes('all') ? known : wanted;
for (const n of names) {
  if (!known.includes(n)) { console.error(`✕ gallery: no theme "${n}" (themes/${n}/theme.json). Known: ${known.join(', ')}`); process.exit(1); }
}

const node = (script, argv, opts = {}) => spawnSync(process.execPath, [script, ...argv], opts);

// several themes: one process each (a failure or a crash stays with its theme), the type check once
if (names.length > 1) {
  const failed = [];
  names.forEach((n, i) => {
    console.log(`\n── ${n} (${i + 1}/${names.length}) ──`);
    const r = node('scripts/gallery.mjs', [n, ...args.filter((a) => a.startsWith('--') && !(i > 0 && a === '--no-tsc')), ...(i > 0 ? ['--no-tsc'] : [])], { stdio: 'inherit' });
    if (r.status !== 0) failed.push(n);
  });
  console.log(`\n${failed.length ? `✕ ${failed.length} of ${names.length} failed: ${failed.join(', ')}` : `✓ ${names.length} themes`}`);
  process.exit(failed.length ? 1 : 0);
}

const n = names[0];
const theme = JSON.parse(readFileSync(`themes/${n}/theme.json`, 'utf8'));
const dist = `dist-gallery-${n}`;
const problems = [];
const fail = (m) => { problems.push(m); console.log(`  ✕ ${m}`); };

// 0 · types (examples/gallery re-exports the default theme: it proves the gallery compiles, not this theme)
if (!flag('no-tsc')) {
  const t = node('node_modules/typescript/bin/tsc', ['--noEmit', '-p', '.'], { encoding: 'utf8' });
  if (t.status !== 0) { console.log(t.stdout + t.stderr); console.error('✕ gallery: type check failed'); process.exit(1); }
}

// 1 · the contract and the contrast
console.log(`1 · theme:check ${n}`);
if (node('scripts/theme-check.mjs', [n], { stdio: 'inherit' }).status !== 0) { console.error(`✕ ${n}: theme:check failed, nothing built`); process.exit(1); }

// 2 · build
console.log(`2 · build → ${dist}/`);
const built = node('node_modules/vite/bin/vite.js', ['build', '--config', 'vite.gallery.config.ts', '--mode', 'gallery', '--outDir', dist], { encoding: 'utf8', env: { ...process.env, BEATDECK_THEME: n } });
if (built.status !== 0) { console.log(built.stdout + built.stderr); console.error(`✕ ${n}: build failed`); process.exit(1); }

// 3 · offline
if (node('scripts/check-offline.mjs', [dist, 'examples/gallery'], { stdio: 'inherit' }).status !== 0) { console.error(`✕ ${n}: remote references in the build`); process.exit(1); }

// 4 · every beat, in every variant
const axis = Object.values(theme.variants ?? {})[0] ?? null;
const runs = axis ? axis.values.map((value) => ({ attr: axis.attr, value, label: `${n}-${value}` })) : [{ attr: null, value: null, label: n }];
mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), `gallery-${n}-`));
const { base, stop } = await startServer({ dist, port: 4176 });
const browser = await launchBrowser();
let beatCount = 0;
const kinds = new Set();
let fontsChecked = false;
let thumbFrom = null;

for (const run of runs) {
  console.log(`4 · ${run.value ? `${axis.attr}="${run.value}"` : 'one look'}`);
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  if (run.attr) await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(`beatdeck:${k}`, v); } catch { /* storage blocked */ } }, [run.attr, run.value]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}?capture=1#1.1`);
  await page.waitForFunction(() => window.__beatdeck, null, { timeout: 30000 });
  const beats = await page.evaluate(() => window.__beatdeck.beats);
  const all = beats.flatMap((bs, s) => bs.map((_, b) => [s + 1, b + 1]));
  beatCount = all.length;
  const shots = [];

  for (const [s, b] of all) {
    await page.goto('about:blank');
    await page.goto(`${base}?capture=1#${s}.${b}`);
    await page.waitForFunction(() => window.__beatdeck && document.fonts.status === 'loaded');
    await settle(page);
    const file = join(tmp, `${run.label}-${name(s, b)}.png`);
    await page.screenshot({ path: file });
    shots.push({ file, label: `${s}.${b}` });
    if (s === 1 && b === 1 && (!axis || run.value === axis.default)) thumbFrom = file;

    const { errors: found, warnings: small, edges, covered } = await page.evaluate(auditFrame);
    const warnings = [...small, ...edgeWarnings(edges), ...coveredWarnings(covered)];
    for (const e of found) fail(`${s}.${b}: ${e}`);
    for (const w of warnings) { if (STRICT) fail(`${s}.${b}: ${w}`); else console.log(`    (warning) ${s}.${b}: ${w}`); }
    if (run.attr) {
      const got = await page.evaluate((a) => document.documentElement.getAttribute(a), run.attr);
      if (got !== run.value) fail(`${s}.${b}: <html ${run.attr}> is ${got}, wanted ${run.value}: the variant did not apply`);
    }
    if (run === runs[0]) {
      const here = await page.evaluate(() => [...document.querySelectorAll('.bd-code [class*="tk-"]')].flatMap((e) => [...e.classList].filter((c) => c.startsWith('tk-')).map((c) => c.slice(3))));
      here.forEach((k) => kinds.add(k));
    }
  }

  // the fonts: every spec of theme.json must be backed by a loaded face of that weight and style (a missing weight is
  // synthesised or substituted silently, and a thumbnail would not show it)
  if (!fontsChecked) {
    fontsChecked = true;
    const missing = await page.evaluate(async (specs) => {
      await document.fonts.ready;
      const out = [];
      for (const spec of specs) {
        await document.fonts.load(spec).catch(() => []);
        const m = spec.match(/^(?:(italic|oblique)\s+)?(\d{3})\s+[\d.]+px\s+(.+)$/);
        if (!m) { out.push(`${spec} (cannot parse)`); continue; }
        const [, style, weight, family] = m;
        const fam = family.replace(/^["']|["']$/g, '');
        const ok = [...document.fonts].some((f) => {
          if (f.family.replace(/^["']|["']$/g, '') !== fam || f.status !== 'loaded') return false;
          const [lo, hi = lo] = f.weight.split(' ').map(Number);
          const italic = f.style !== 'normal';
          return +weight >= lo && +weight <= hi && italic === !!style;
        });
        if (!ok) out.push(spec);
      }
      return out;
    }, theme.fonts);
    for (const spec of missing) fail(`font ${spec}: no loaded @font-face with that weight/style (import the weight in themes/${n}/index.ts, or fix theme.json fonts)`);
  }
  errors.forEach((e) => fail(`console: ${e}`));

  const sheet = join(OUT, `${run.label}.png`);
  await contactSheet(await browser.newPage(), shots, sheet);
  console.log(`  contact sheet → ${sheet}`);
  await ctx.close();
}

const absent = KINDS.filter((k) => !kinds.has(k));
if (absent.length) fail(`the gallery's code samples show no "${absent.join('", "')}" token (examples/gallery/screens.tsx)`);

// the thumbnail: the title beat of the default variant, 480×270
if (thumbFrom) {
  const p = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await p.setContent(`<style>html,body{margin:0}img{display:block;width:480px;height:270px}</style><img src="data:image/png;base64,${readFileSync(thumbFrom).toString('base64')}">`);
  await p.screenshot({ path: join(OUT, `${n}-thumb.png`) });
  console.log(`  thumbnail → ${join(OUT, `${n}-thumb.png`)}`);
}
await browser.close();
stop();
rmSync(tmp, { recursive: true, force: true });

// 5 · the walk (own server, own port)
if (flag('verify') && !problems.length) {
  console.log('5 · verify');
  if (node('scripts/verify.mjs', [dist, `artifacts/verify-gallery-${n}`], { stdio: 'inherit' }).status !== 0) fail('verify failed');
}

console.log(problems.length
  ? `✕ ${n}: ${problems.length} problem(s)`
  : `✓ ${n} · ${beatCount} beats × ${runs.length} look(s) · ${theme.fonts.length} font specs loaded · ${KINDS.length} token kinds · previews in ${OUT}/`);
process.exit(problems.length ? 1 : 0);
