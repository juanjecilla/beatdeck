// Checks this machine is ready to present and verify a deck. Read-only, apart from one question: Playwright's Chromium
// is installed on a yes when no Chrome or Edge is found. Nothing else is ever installed for you.
//
//   npm run doctor
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { nonLoopbackHost } from './lib.mjs';
import { onPath } from './present.mjs';

const ok = (m) => console.log(`✓ ${m}`);
const warn = (m) => { problems++; console.log(`⚠ ${m}`); };
let problems = 0;

/** The keep-awake tool of this OS and what to do when it is missing (`has` says if a command is on the PATH). */
export function keepAwakeCheck(platform, has) {
  if (platform === 'darwin') return has('caffeinate') ? { ok: 'keep-awake: caffeinate (built into macOS)' } : { warn: 'keep-awake: caffeinate not found (it ships with macOS; is /usr/bin on your PATH?)' };
  if (platform === 'linux') {
    const missing = ['systemd-inhibit', 'tail'].filter((c) => !has(c));
    if (!missing.length) return { ok: 'keep-awake: systemd-inhibit (stops suspend; dimming and screen lock are your desktop\'s own settings)' };
    return { warn: `keep-awake: ${missing.join(' and ')} not found. Install systemd and coreutils (Debian/Ubuntu: \`sudo apt install systemd coreutils\`); the stage still holds a wake lock while fullscreen` };
  }
  return { warn: 'keep-awake: `npm run present` cannot keep this OS awake. Use PowerToys Awake (Windows) or your power settings; the stage still holds a wake lock while fullscreen' };
}

/** Whether `version` reaches the lowest version a range names (`>=22.12.0`, `^22`, `22.x`); a range with no version passes. */
export function nodeAtLeast(version, range) {
  const m = /(\d+)(?:\.(\d+|x))?(?:\.(\d+|x))?/.exec(range ?? '');
  if (!m) return true;
  const want = [m[1], m[2], m[3]].map((n) => (n === undefined || n === 'x' ? 0 : Number(n)));
  const have = version.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (have[i] !== want[i]) return have[i] > want[i];
  return true;
}

async function hasBrowser() {
  for (const t of [...(process.env.BEATDECK_BROWSER ? [{ executablePath: process.env.BEATDECK_BROWSER }] : []), { channel: 'chrome' }, { channel: 'msedge' }, {}]) {
    try { await (await chromium.launch({ headless: true, ...t })).close(); return t.channel ?? t.executablePath ?? 'Playwright Chromium'; } catch { /* next */ }
  }
  return null;
}

async function main() {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const need = pkg.engines?.node;
  if (nodeAtLeast(process.versions.node, need)) ok(`Node ${process.versions.node}${need ? ` (needs ${need})` : ''}`); else warn(`Node ${process.versions.node}, this deck needs ${need}`);

  const browser = await hasBrowser();
  if (browser) ok(`browser for verify and export: ${browser}`);
  else {
    warn('no Chrome, Edge or Playwright Chromium: `npm run verify` cannot run');
    if (process.stdin.isTTY) {
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      const a = (await rl.question('  install Playwright Chromium now? [y/N] ')).trim().toLowerCase();
      rl.close();
      if (a === 'y' || a === 'yes') {
        const r = spawnSync('npx', ['playwright-core', 'install', 'chromium'], { stdio: 'inherit', shell: process.platform === 'win32' });
        if (r.status === 0) { problems--; ok('Playwright Chromium installed'); }
      }
    } else console.log('  run `npx playwright-core install chromium`, or install Google Chrome');
  }

  const k = keepAwakeCheck(process.platform, onPath);
  if (k.ok) ok(k.ok); else warn(k.warn);

  for (const [name, script] of Object.entries(pkg.scripts ?? {})) {
    const host = name.startsWith('present') ? nonLoopbackHost(script) : null;
    if (host) warn(`"${name}" serves on ${host}: over plain http that address has no wake lock, and others on the network can open the deck`);
  }
  if (existsSync('scripts/present.mjs') && !/present\.mjs/.test(pkg.scripts?.present ?? '')) warn('"present" does not run scripts/present.mjs, so no OS keep-awake (run `npm run upgrade`)');

  console.log(problems ? `\n${problems} thing${problems > 1 ? 's' : ''} to look at` : '\nready to present');
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
