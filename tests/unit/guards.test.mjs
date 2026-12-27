// Static guards for fixes that cannot run in a unit test (another OS, a GitHub runner). They read the source and
// fail if the fixed pattern comes back. The workflows themselves are only exercised by their triggers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const repo = resolve(import.meta.dirname, '../..');
const read = (f) => readFileSync(join(repo, f), 'utf8');

// R3: fs.cpSync fails on Windows paths with non-ASCII characters in Node 24.
test('scripts never use fs.cpSync', () => {
  for (const f of readdirSync(join(repo, 'scripts')).filter((x) => x.endsWith('.mjs'))) {
    assert.doesNotMatch(read(`scripts/${f}`), /\bcpSync\s*\(/, `scripts/${f} uses cpSync`);
  }
});

// R15: a later `git fetch` overwrote FETCH_HEAD (the merge took the wrong commit); a failed PR lookup took the
// force-push path; upstream tags were imported into the fork.
test('upstream-sync keeps the upstream SHA, never force-pushes over an open sync PR, fetches without tags', () => {
  const y = read('.github/workflows/upstream-sync.yml');
  assert.match(y, /upstream_sha=\$\(git rev-parse FETCH_HEAD\)/);
  // the SHA must be taken before any later fetch overwrites FETCH_HEAD
  const shaCapture = y.indexOf('upstream_sha=$(git rev-parse FETCH_HEAD)');
  const laterFetch = y.indexOf('git fetch origin main');
  assert.ok(shaCapture >= 0 && laterFetch > shaCapture, 'capture the upstream SHA before the later fetch');
  // a failed lookup must stop the job: the assignment stands alone, with no `|| echo 0` fallback to the force-push path
  assert.match(y, /^[ \t]*open_prs=\$\(gh pr list --head sync\/upstream --state open --json number --jq length\)[ \t]*$/m);
  assert.doesNotMatch(y, /open_prs=.*\|\|/, 'no fallback on the lookup');
  assert.equal((y.match(/open_prs=/g) ?? []).length, 1, 'one assignment, so a later one cannot take over the branch');
  assert.match(y, /git merge --no-edit "\$upstream_sha"/);
  assert.doesNotMatch(y, /git merge --no-edit FETCH_HEAD/);
  assert.match(y, /git fetch --no-tags upstream/);
  assert.doesNotMatch(y, /git fetch --tags/);
  assert.match(y, /"true" \][\s\S]*?git push origin sync\/upstream[\s\S]*?else[\s\S]*?git push --force origin sync\/upstream/);
});

// R14: tag only from main, notes validated before the tag exists, tag and Release checked apart.
test('release workflow tags only from main and validates the notes before tagging', () => {
  const y = read('.github/workflows/release.yml');
  assert.match(y, /if: github\.ref == 'refs\/heads\/main'/);
  const notes = y.indexOf('changelog-section.mjs "${version}" > notes.md', y.indexOf('else'));
  const tag = y.indexOf('git tag -a');
  assert.ok(notes > 0 && tag > notes, 'notes are generated before git tag');
  assert.match(y, /gh release view/);
});

// R45: the gallery asked every theme module for a default export and `darkVariant`, which the contract does not require:
// a module with only `fonts` and `variants` passed theme:check and then failed the gallery build. The gallery's theme module
// is generated, with the manifest and `darkVariant` taken from theme.json.
test('the gallery builds its theme module from theme.json, not from extra exports of index.ts', () => {
  const v = read('vite.gallery.config.ts');
  assert.match(v, /export \* from \$\{JSON\.stringify\(`\$\{dir\}\/index\.ts`\)\}/);
  assert.match(v, /import manifest from \$\{JSON\.stringify\(`\$\{dir\}\/theme\.json`\)\}/);
  assert.match(v, /export default manifest/);
  assert.match(v, /export const darkVariant = manifest\.darkVariant/);
  assert.doesNotMatch(v, /return target;/, 'resolveId must return the generated module, not the theme\'s index.ts');
});

// R46: the generated module wrote the checkout's path between hand-typed quotes: a checkout under /tmp/O'Connor/ ended the string
// early and the gallery build failed with "Unexpected identifier". A path goes into generated source through JSON.stringify.
test('the gallery never puts a path into generated source between hand-typed quotes', () => {
  const v = read('vite.gallery.config.ts');
  assert.doesNotMatch(v, /'\$\{dir\}/, "a path in '${dir}...' breaks on an apostrophe in the checkout's path");
  assert.doesNotMatch(v, /"\$\{dir\}/, 'a path in "${dir}..." breaks on a quote in the checkout\'s path');
});

// R47: tsconfig did not include themes/, and only poster's module is imported by anything in this repo, so 23 theme modules were never type-checked.
// starfield and western read `theme.darkVariant` from a theme.json that has none: a talk that picked either failed `npm run build` with TS2339.
test('tsconfig type-checks themes/, so a theme module that does not compile fails `npm run typecheck` here and not in a talk', () => {
  const { include } = JSON.parse(read('tsconfig.json'));
  assert.ok(include.includes('themes'), `tsconfig.json include is ${JSON.stringify(include)}: it must list "themes"`);
});

// R46: export and verify cleared their output directory before startServer refused a busy port, so a busy port cost the previous
// run's evidence. The port is checked before the first deletion, in the multi-locale branch too.
for (const script of ['export', 'verify']) {
  test(`${script} checks the preview port before it deletes its previous output`, () => {
    const src = read(`scripts/${script}.mjs`);
    const check = src.indexOf('await assertPortFree(');
    assert.ok(check > 0, `${script}.mjs must call assertPortFree`);
    assert.ok(check < src.indexOf('rmSync(OUT'), `${script}.mjs deletes OUT before it checks the port`);
  });
}
