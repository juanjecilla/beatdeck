// The offline check fails a build that references anything outside itself, but lets data URLs through:
// XML namespaces shown in code snippets are text on a slide, never fetched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const script = resolve(import.meta.dirname, '../../scripts/check-offline.mjs');

function check(js) {
  const dir = mkdtempSync(join(tmpdir(), 'bd-offline-'));
  try {
    mkdirSync(join(dir, 'dist/assets'), { recursive: true });
    writeFileSync(join(dir, 'dist/assets/index.js'), js);
    return spawnSync(process.execPath, [script, join(dir, 'dist'), join(dir, 'deck')], { encoding: 'utf8' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('an Android XML namespace in a code snippet is not a remote reference (0.9.1)', () => {
  const r = check('const s = \'<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:app="http://schemas.android.com/apk/androidx.appfunctions">\';');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('a real remote reference still fails the check', () => {
  const r = check('fetch("https://example.com/analytics.js");');
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /example\.com/);
});

test('the Android namespace is allowed as an xmlns value only: the same URL fetched or linked still fails', () => {
  for (const js of [
    'fetch("https://schemas.android.com/apk/res/android");',
    'fetch("http://schemas.android.com/apk/androidx.appfunctions");',
    'const a = `<a href="http://schemas.android.com/apk/res/android">`;',
  ]) assert.equal(check(js).status, 1, js);
  // escaped quotes, as in a code line inside a string
  assert.equal(check('const l = "<X xmlns:appfn=\\"http://schemas.android.com/apk/androidx.appfunctions\\"";').status, 0);
});

test('the allowance is the android apk namespace only, not the whole domain', () => {
  const r = check('fetch("https://schemas.android.com/other/tracker.js");');
  assert.equal(r.status, 1);
});
