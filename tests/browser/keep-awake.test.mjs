// Keep-awake: the stage holds a Screen Wake Lock while fullscreen, releases it on exit, takes it again when the tab
// comes back visible, and warns once (never throws) when the browser refuses.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, startServer } from '../../scripts/lib.mjs';

let srv, browser;
before(async () => { srv = await startServer({ dev: true, port: 4292 }); browser = await launchBrowser(); });
after(async () => { await browser?.close(); srv?.stop(); });

// a recording stand-in for navigator.wakeLock; `reject` makes request() fail like a refusing browser
const stub = (reject) => {
  const log = { requests: 0, releases: 0 };
  window.__lock = log;
  Object.defineProperty(navigator, 'wakeLock', {
    configurable: true,
    value: {
      request: async () => {
        log.requests++;
        if (log.hold) { // the browser has not answered yet: log.grant(true) refuses, log.grant() lets it through
          const refuse = await new Promise((r) => { log.grant = r; });
          if (refuse) throw new DOMException('refused', 'NotAllowedError');
        } else if (reject) throw new DOMException('refused', 'NotAllowedError');
        const l = new EventTarget();
        l.release = async () => { log.releases++; l.dispatchEvent(new Event('release')); };
        log.drop = () => l.dispatchEvent(new Event('release')); // the browser taking the lock back (tab hidden)
        return l;
      },
    },
  });
};

async function stage(reject) {
  const page = await browser.newPage();
  const warnings = [];
  page.on('console', (m) => { if (m.type() === 'warning') warnings.push(m.text()); });
  await page.addInitScript(stub, reject);
  await page.goto(`${srv.base}#2.1`); // scene 2 has no `auto` beat, so nothing advances by itself
  await page.waitForFunction(() => window.__beatdeck, null, { timeout: 15000 });
  return { page, warnings };
}
const lock = (page) => page.evaluate(() => ({ ...window.__lock, fs: !!document.fullscreenElement }));

test('F takes the lock, F again releases it', async () => {
  const { page, warnings } = await stage(false);
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 1, null, { timeout: 5000 });
  assert.equal((await lock(page)).fs, true);
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.releases === 1, null, { timeout: 5000 });
  assert.deepEqual(warnings, []);
  await page.close();
});

test('the browser dropping the lock (tab hidden) is followed by taking it again when visible, still fullscreen', async () => {
  const { page } = await stage(false);
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 1, null, { timeout: 5000 });
  await page.evaluate(() => {
    window.__lock.drop();
    document.dispatchEvent(new Event('visibilitychange')); // visible: the stand-in leaves visibilityState alone
  });
  await page.waitForFunction(() => window.__lock.requests === 2, null, { timeout: 5000 });
  assert.equal((await lock(page)).fs, true);
  await page.close();
});

test('a refused lock warns once and the deck keeps working', async () => {
  const { page, warnings } = await stage(true);
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 1, null, { timeout: 5000 });
  await page.keyboard.press('f'); // leave, then enter again: fullscreen is async, so wait for each state
  await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 5000 });
  await page.waitForTimeout(500); // Chrome ignores a fullscreen request made the instant after leaving it
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 2, null, { timeout: 5000 });
  assert.equal(warnings.filter((w) => w.includes('keep-awake unavailable')).length, 1);
  await page.keyboard.press('ArrowRight'); // still navigates
  await page.waitForFunction(() => location.hash === '#2.2', null, { timeout: 5000 });
  await page.close();
});

// Regressions found in review of 0.9.0 (R-rows in docs/REGRESSIONS.md)
const startAnother = (page) => page.evaluate(async () => {
  const { startKeepAwake } = await import('/src/beatdeck/wakeLock.ts');
  window.__off = startKeepAwake();
});

test('a stage started while already fullscreen takes the lock (hot reload)', async () => {
  const { page } = await stage(false);
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 1, null, { timeout: 5000 });
  await startAnother(page); // no fullscreenchange follows: it must look at the page itself
  await page.waitForFunction(() => window.__lock.requests === 2, null, { timeout: 5000 });
  await page.close();
});

test('a lock granted after the stage stopped is released, not kept', async () => {
  const { page } = await stage(false);
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 1, null, { timeout: 5000 });
  await page.evaluate(() => { window.__lock.hold = true; });
  await startAnother(page);
  await page.waitForFunction(() => window.__lock.requests === 2, null, { timeout: 5000 }); // asked, no answer yet
  await page.evaluate(() => { window.__off(); window.__lock.grant(); });
  await page.waitForFunction(() => window.__lock.releases === 1, null, { timeout: 5000 });
  await page.close();
});

test('a tab shown again while a request is pending is retried if that request is refused', async () => {
  const { page } = await stage(false);
  await page.evaluate(() => { window.__lock.hold = true; });
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.__lock.requests === 1, null, { timeout: 5000 });
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.__lock.grant(true); });
  await page.waitForFunction(() => window.__lock.requests === 2, null, { timeout: 5000 });
  await page.close();
});

test('no lock in the presenter window or in capture mode', async () => {
  for (const q of ['?view=presenter', '?capture=1']) {
    const page = await browser.newPage();
    await page.addInitScript(stub, false);
    await page.goto(`${srv.base}${q}#1.1`);
    await page.waitForTimeout(800);
    await page.evaluate(() => document.documentElement.requestFullscreen?.().catch(() => {}));
    await page.waitForTimeout(300);
    assert.equal((await lock(page)).requests, 0, q);
    await page.close();
  }
});
