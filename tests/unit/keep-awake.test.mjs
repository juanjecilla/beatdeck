// Keep-awake (0.9.0): the OS inhibitor `present` runs beside the server, the doctor's checks, and how upgrade moves a talk to them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { inhibitorPlan, previewArgs } from '../../scripts/present.mjs';
import { keepAwakeCheck, nodeAtLeast } from '../../scripts/doctor.mjs';
import { nonLoopbackHost } from '../../scripts/lib.mjs';

const repo = resolve(import.meta.dirname, '../..');
const has = (...cmds) => (c) => cmds.includes(c);

test('macOS: caffeinate keeps the display and system awake for as long as the server lives', () => {
  assert.deepEqual(inhibitorPlan('darwin', 4242, has('caffeinate')), { cmd: 'caffeinate', args: ['-di', '-w', '4242'], label: 'caffeinate' });
});
test('macOS without caffeinate: reports it, does not throw', () => assert.deepEqual(inhibitorPlan('darwin', 1, has()), { unavailable: 'caffeinate not found' }));
test('Linux: systemd-inhibit holds idle and sleep until the server pid ends', () => {
  const p = inhibitorPlan('linux', 77, has('systemd-inhibit', 'tail'));
  assert.equal(p.cmd, 'systemd-inhibit');
  assert.ok(p.args.includes('--what=idle:sleep') && p.args.includes('--pid=77'));
});
test('Linux without systemd-inhibit, and Windows: no inhibitor, a reason', () => {
  assert.ok(inhibitorPlan('linux', 1, has()).unavailable);
  assert.match(inhibitorPlan('win32', 1, has('caffeinate')).unavailable, /win32/);
});

test('present serves on loopback only, and picks the example with --mode', () => {
  assert.ok(previewArgs().join(' ').includes('--host 127.0.0.1'));
  assert.ok(!previewArgs().includes('--mode'));
  assert.deepEqual(previewArgs('kernel-panic').slice(2, 4), ['--mode', 'kernel-panic']);
});

test('nonLoopbackHost: a LAN address or a bare --host is flagged, loopback is not', () => {
  assert.equal(nonLoopbackHost('vite preview --host 127.0.0.1 --port 4173'), null);
  assert.equal(nonLoopbackHost('vite preview --host=localhost'), null);
  assert.equal(nonLoopbackHost('vite preview --host 0.0.0.0'), '0.0.0.0');
  assert.equal(nonLoopbackHost('vite preview --host=192.168.1.5 --open'), '192.168.1.5');
  assert.equal(nonLoopbackHost('vite preview --host --port 4173'), '0.0.0.0');
  assert.equal(nonLoopbackHost('vite preview --host="127.0.0.1"'), null);
  assert.equal(nonLoopbackHost("vite preview --host '192.168.1.5'"), '192.168.1.5');
  assert.equal(nonLoopbackHost('node scripts/present.mjs'), null);
  assert.equal(nonLoopbackHost(undefined), null);
});

test('doctor: Node is compared whole, not by major', () => {
  assert.equal(nodeAtLeast('22.11.0', '>=22.12.0'), false);
  assert.equal(nodeAtLeast('22.12.0', '>=22.12.0'), true);
  assert.equal(nodeAtLeast('24.1.0', '>=22.12.0'), true);
  assert.equal(nodeAtLeast('20.19.0', '^22'), false);
  assert.equal(nodeAtLeast('22.0.1', '22.x'), true);
  assert.equal(nodeAtLeast('18.0.0', undefined), true);
});

test('doctor: keep-awake tool per OS', () => {
  assert.ok(keepAwakeCheck('darwin', has('caffeinate')).ok);
  assert.ok(keepAwakeCheck('darwin', has()).warn);
  assert.ok(keepAwakeCheck('linux', has('systemd-inhibit', 'tail')).ok);
  assert.match(keepAwakeCheck('linux', has()).warn, /systemd-inhibit and tail not found/);
  assert.match(keepAwakeCheck('linux', has('systemd-inhibit')).warn, /^keep-awake: tail not found/);
  assert.match(keepAwakeCheck('win32', has()).warn, /PowerToys Awake/);
});

// upgrade: the old stock `present` moves to the new script, a customised one stays and says so, `doctor` is added
function upgradePresent(present) {
  const real = mkdtempSync(join(realpathSync(tmpdir()), 'bd-present-'));
  try {
    mkdirSync(join(real, 'scripts'));
    cpSync(join(repo, 'scripts/upgrade.mjs'), join(real, 'scripts/upgrade.mjs'));
    writeFileSync(join(real, 'package.json'), JSON.stringify({ name: 'my-talk', version: '0.0.1', scripts: { present }, dependencies: {}, devDependencies: {} }));
    const r = spawnSync(process.execPath, [join(real, 'scripts/upgrade.mjs'), '--from', repo], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const scripts = JSON.parse(readFileSync(join(real, 'package.json'), 'utf8')).scripts;
    return { scripts, out: r.stdout, hasPresentMjs: readFileSync(join(real, 'scripts/present.mjs'), 'utf8').length > 0, hasDoctor: readFileSync(join(real, 'scripts/doctor.mjs'), 'utf8').length > 0 };
  } finally { rmSync(real, { recursive: true, force: true }); }
}
test('upgrade moves the stock `present` to scripts/present.mjs, adds `doctor` and both scripts', () => {
  const r = upgradePresent('npm run build && vite preview --host 127.0.0.1 --port 4173 --strictPort --open');
  assert.equal(r.scripts.present, 'node scripts/present.mjs');
  assert.equal(r.scripts.doctor, 'node scripts/doctor.mjs');
  assert.ok(r.hasPresentMjs && r.hasDoctor);
  assert.ok(!('present:kernel-panic' in r.scripts), 'the example script stays in the beatdeck repo');
});
test('upgrade keeps a customised `present` and tells the user', () => {
  const r = upgradePresent('npm run build && vite preview --host 0.0.0.0 --open');
  assert.equal(r.scripts.present, 'npm run build && vite preview --host 0.0.0.0 --open');
  assert.match(r.out, /customised/);
});
