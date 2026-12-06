// Build the deck, serve it locally and open it, keeping the machine awake while the server runs.
//
//   npm run present                     node scripts/present.mjs [--mode <example>]
//
// Keep-awake has two layers: the stage holds a Screen Wake Lock while fullscreen (src/beatdeck/wakeLock.ts), and this
// script wraps the preview server in the OS's own inhibitor, which also covers a demo in another app (the tab is
// hidden, so the browser drops its lock), a windowed rehearsal and a browser that refuses the lock.
//   macOS    caffeinate -di -w <server pid>        (ships with the OS)
//   Linux    systemd-inhibit --what=idle:sleep …   (when installed): keeps the machine from suspending; dimming and the
//            screen lock are the desktop's own timers, which it does not stop
//   Windows  no inhibitor: PowerToys Awake, or Settings → Power
import { spawn, spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The inhibitor to run beside the server: { cmd, args, label }, or { unavailable } with the reason.
 * `has(cmd)` says whether a command is on the PATH.
 */
export function inhibitorPlan(platform, pid, has) {
  if (platform === 'darwin') {
    return has('caffeinate')
      ? { cmd: 'caffeinate', args: ['-di', '-w', String(pid)], label: 'caffeinate' }
      : { unavailable: 'caffeinate not found' };
  }
  if (platform === 'linux') {
    return has('systemd-inhibit') && has('tail')
      ? { cmd: 'systemd-inhibit', args: ['--what=idle:sleep', '--who=beatdeck', '--why=presenting', '--mode=block', 'tail', `--pid=${pid}`, '-f', '/dev/null'], label: 'systemd-inhibit (stops suspend; dimming and screen lock are your desktop\'s own settings)' }
      : { unavailable: `${['systemd-inhibit', 'tail'].filter((c) => !has(c)).join(' and ')} not found` };
  }
  return { unavailable: `no inhibitor for ${platform}` };
}

export const onPath = (cmd) => spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { stdio: 'ignore' }).status === 0;

/** The arguments of `vite preview` for a deck (`mode` picks an example, beatdeck repo only). */
export const previewArgs = (mode) => [
  'node_modules/vite/bin/vite.js', 'preview', ...(mode ? ['--mode', mode] : []),
  '--host', '127.0.0.1', '--port', '4173', '--strictPort', '--open',
];

function main() {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--mode');
  const mode = i >= 0 ? argv[i + 1] : undefined;

  const build = spawnSync(process.execPath, ['scripts/build.mjs', ...(mode ? ['--mode', mode] : [])], { stdio: 'inherit' });
  if (build.status !== 0) process.exit(build.status ?? 1);

  const server = spawn(process.execPath, previewArgs(mode), { stdio: 'inherit' });
  const plan = inhibitorPlan(process.platform, server.pid, onPath);
  let inhibitor = null;
  let stopping = false;
  if ('unavailable' in plan) {
    console.warn(`keep-awake: ${plan.unavailable}; the stage still holds a wake lock while fullscreen. Run \`npm run doctor\`.`);
  } else {
    inhibitor = spawn(plan.cmd, plan.args, { stdio: 'ignore' });
    inhibitor.on('error', (e) => console.warn(`keep-awake: ${plan.cmd} failed (${e.message}). Run \`npm run doctor\`.`));
    // an inhibitor that dies while the server runs (logind refused it) has not protected anything
    inhibitor.on('exit', (code, sig) => { if (!stopping) console.warn(`keep-awake: ${plan.cmd} stopped early (${sig ?? `exit ${code}`}); the machine may sleep. Run \`npm run doctor\`.`); });
    console.log(`keep-awake: ${plan.label} active (pid ${inhibitor.pid}), released when this stops`);
  }

  const stop = () => { stopping = true; inhibitor?.kill(); server.kill(); };
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, stop);
  process.on('exit', () => inhibitor?.kill());
  server.on('exit', (code) => { stopping = true; inhibitor?.kill(); process.exit(code ?? 0); });
}

// real paths on both sides: argv[1] keeps a symlinked project path, import.meta.url is already resolved
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main();
