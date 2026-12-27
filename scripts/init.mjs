#!/usr/bin/env node
// Turns a fresh copy of the beatdeck repo into a clean talk project. Run once, right after degit:
//
//   npx degit juanjecilla/beatdeck my-talk && cd my-talk
//   npm run init -- --title "My talk" --author "Ada Lovelace" --lang en --theme swiss [--demo]
//
// Removes what belongs to the beatdeck repo, not to a talk (the Kernel Panic showcase and its non-MIT assets,
// the plugin marketplace files, beatdeck's README and screenshots, the example scripts), renames the package,
// and writes title / author / lang / theme into the deck. deck/ becomes a blank two-scene starter (title,
// questions); --demo keeps beatdeck's demo deck instead. --theme is neutral (default), light, or a theme of the collection
// (themes/<name>/): the deck imports its module (fonts, variants), and the font packages of the other themes leave package.json. Creates reference/ and docs/CONTENT-AUDIT.md +
// docs/RUNBOOK.md from the skill's templates. Deletes itself when done. All flags are optional.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forTalk, themeDirs, writeManifest } from './upgrade.mjs';
import { colorScheme, pruneDeps, pruneLock, tonesFile, wireTheme } from './theme-wire.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const p = (f) => resolve(root, f);
const argv = process.argv.slice(2);
const arg = (k, d) => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d;
};
const slug = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-talk';

if (!existsSync(p('src/beatdeck')) || !existsSync(p('deck'))) {
  console.error('init: run this from the root of a beatdeck copy (src/beatdeck and deck/ must exist).');
  process.exit(1);
}
if (existsSync(p('.git')) && existsSync(p('.claude-plugin'))) {
  console.error('init: this looks like the beatdeck repo itself (it has .git and .claude-plugin). Refusing to strip it.');
  process.exit(1);
}

const title = arg('title', null);
const author = arg('author', null);
const lang = arg('lang', null);
const theme = arg('theme', 'neutral');
const demo = argv.includes('--demo');
// the collection: themes/<name>/theme.json. An unknown theme stops here, before anything is deleted.
const themes = Object.fromEntries(themeDirs(root).map((n) => [n, JSON.parse(readFileSync(p(`themes/${n}/theme.json`), 'utf8'))]));
if (theme !== 'neutral' && theme !== 'light' && !Object.hasOwn(themes, theme)) { // own names only: `constructor` and `__proto__` are not themes
  console.error(`init: unknown theme "${theme}". Choose one of: neutral, light, ${Object.keys(themes).join(', ')}.`);
  process.exit(1);
}
const picked = Object.hasOwn(themes, theme) ? themes[theme] : null;
const name = slug(arg('name', title ?? basename(root)));
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
// fs.cpSync on directories fails with EIO on Windows paths with non-ASCII characters (Node 24): copy by hand
const copyDir = (from, to) => {
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) {
    const a = resolve(from, f), z = resolve(to, f);
    if (statSync(a).isDirectory()) copyDir(a, z); else copyFileSync(a, z);
  }
};
const edit = (f, fn) => { if (existsSync(p(f))) writeFileSync(p(f), fn(readFileSync(p(f), 'utf8'))); };

// 1 · what belongs to the beatdeck repo, not to a talk
// (templates/ is read below, then removed at the end)
for (const f of ['examples', '.claude-plugin', 'docs/media', 'README.md', 'CHANGELOG.md', '.coderabbit.yaml', '.github/workflows/ci.yml', '.github/workflows/release.yml', '.github/workflows/upstream-sync.yml', 'scripts/changelog-section.mjs', 'tests', 'docs/REGRESSIONS.md', 'vite.gallery.config.ts', 'scripts/gallery.mjs']) rmSync(p(f), { recursive: true, force: true });

// 1b · the deck: a blank two-scene starter (title, questions) unless --demo keeps beatdeck's demo
if (!demo) {
  // rename first: on Windows a directory deleted and recreated at once can fail with EIO
  const old = p(`.deck-demo-${process.pid}`);
  renameSync(p('deck'), old);
  copyDir(p('templates/blank/deck'), p('deck'));
  rmSync(old, { recursive: true, force: true });
}
mkdirSync(p('reference'), { recursive: true });
if (!existsSync(p('reference/README.md'))) {
  writeFileSync(p('reference/README.md'), `# Source material

The talk's source goes here, read-only once collected: the script or slides, real screenshots, logos,
photos. \`docs/CONTENT-AUDIT.md\` maps every part of it to the beats that carry it.
`);
}
mkdirSync(p('docs'), { recursive: true });
for (const [doc, tpl] of [['CONTENT-AUDIT.md', 'content-audit-template.md'], ['RUNBOOK.md', 'runbook-template.md']]) {
  const src = p(`skills/building-a-beatdeck/references/${tpl}`);
  if (!existsSync(p(`docs/${doc}`)) && existsSync(src)) writeFileSync(p(`docs/${doc}`), readFileSync(src, 'utf8').replace(/<talk title>/g, title ?? name));
}

// 2 · package.json: own name, no example scripts, no init
const pkg = JSON.parse(readFileSync(p('package.json'), 'utf8'));
const beatdeckVersion = pkg.version;
pkg.name = name;
pkg.version = '0.1.0';
pkg.description = title ?? 'A talk built with beatdeck';
delete pkg.repository;
delete pkg.license;
if (author) pkg.author = author; else delete pkg.author;
for (const k of Object.keys(pkg.scripts)) if (k.includes('kernel-panic') || k.endsWith(':i18n') || k === 'init' || k === 'gallery' || k === 'test' || k.startsWith('test:')) delete pkg.scripts[k];
const pruned = pruneDeps(pkg.dependencies, themes, picked ? theme : null); // the other themes' fonts: a talk installs only its own
writeFileSync(p('package.json'), JSON.stringify(pkg, null, 2) + '\n');
edit('package-lock.json', (s) => s.replace(/("name":\s*)"beatdeck"/g, `$1"${name}"`));
edit('package-lock.json', (s) => JSON.stringify(pruneLock(JSON.parse(s), pruned), null, 2) + '\n'); // keeps `npm ci` happy

// 3 · tsconfig / licence / agent guide: no references to the showcase
edit('tsconfig.json', (s) => forTalk('tsconfig.json', s));
edit('LICENSE', (s) => s.replace(/\n\nThe MIT license covers[\s\S]*$/, '\n'));
copyFileSync(p('templates/talk/AGENTS.md'), p('AGENTS.md'));
mkdirSync(p('.github/workflows'), { recursive: true });
copyFileSync(p('templates/talk/ci.yml'), p('.github/workflows/verify.yml'));

// 4 · the deck: title, author, lang, id, theme
if (title) edit('deck/deck.config.ts', (s) => s.replace(/title: '[^']*'/, `title: '${esc(title)}'`));
if (author) edit('deck/deck.config.ts', (s) => s.replace(/author: '[^']*'/, `author: '${esc(author)}'`));
// the demo's own facts must not leak into a talk: no QR to the beatdeck repo, no beatdeck tagline
edit('deck/deck.config.ts', (s) => s
  .replace(/qrUrl: '[^']*'/, "qrUrl: 'TODO'")
  .replace(/qrLabel: '[^']*'/, "qrLabel: ''")
  .replace(/subtitle: '[^']*'/, "subtitle: ''"));
let wired = false;
edit('deck/index.tsx', (s) => {
  s = s.replace(/id: '[^']*'/, `id: '${name}'`);
  if (lang) s = s.replace(/lang: '[^']*'/, `lang: '${esc(lang)}'`);
  if (theme === 'light' && !s.includes('light.css')) s = s.replace("import '../themes/neutral.css';", "import '../themes/neutral.css';\nimport '../themes/light.css';");
  if (picked) {
    const w = wireTheme(s, { name: theme, variants: picked.variants, tones: picked.tones, darkVariant: picked.darkVariant });
    if (w) { s = w; wired = true; }
    else console.warn(`! init: deck/index.tsx does not have the shape init expects, so the ${theme} theme is not wired in. Do it by hand: themes/${theme}/README.md.`);
  }
  return s;
});
if (wired && picked.tones && typeof picked.tones === 'object') writeFileSync(p('deck/tones.ts'), tonesFile({ name: theme, css: readFileSync(p(`themes/${theme}/${theme}.css`), 'utf8') }));
edit('index.html', (s) => {
  if (title) s = s.replace(/<title>[^<]*<\/title>/, `<title>${title.replace(/</g, '&lt;')}</title>`);
  if (lang) s = s.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
  if (theme === 'light') s = s.replace('content="dark"', 'content="light"');
  if (wired) s = s.replace('content="dark"', `content="${colorScheme(picked)}"`);
  return s;
});

// 5 · a README for the talk
writeFileSync(p('README.md'), `# ${title ?? name}

${author ? `${author} · ` : ''}built with [beatdeck](https://github.com/juanjecilla/beatdeck).

\`\`\`bash
npm install
npm run dev          # http://127.0.0.1:5173/#1.1
npm run present      # production build, opened locally (works offline)
npm run verify       # every beat checked → artifacts/verify/
npm run upgrade      # bring the engine up to date (never touches deck/)
\`\`\`

The talk lives in \`deck/\`. See \`AGENTS.md\`, \`skills/building-a-beatdeck/SKILL.md\` and, to hand the talk out, \`skills/exporting-a-beatdeck/SKILL.md\`.
`);

rmSync(p('templates'), { recursive: true, force: true });
rmSync(p('scripts/init.mjs'), { force: true });
rmSync(p('scripts/theme-wire.mjs'), { force: true });
writeManifest(root, beatdeckVersion, 'init'); // lets `npm run upgrade` tell your edits from beatdeck's files
console.log(`✓ ${name}: clean talk project${title ? ` "${title}"` : ''}${theme === 'light' ? ', light theme' : ''}${wired ? `, ${theme} theme` : ''}${demo ? ', with the demo deck' : ', blank deck'}. qrUrl is TODO in deck/deck.config.ts. Next: npm install && npm run dev`);
