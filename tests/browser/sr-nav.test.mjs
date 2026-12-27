// Regression (R43): Space on a focused Previous/Next button of the theme kit's SrNav did not press that button.
// The stage's key handler treats Space as "next" and always calls preventDefault() on it; on a focused <button> a
// prevented keydown means the browser never arms the button, so the keyup that should click it did nothing, and in
// fullscreen the stage advanced as well. SrNav's buttons now keep Space to themselves.
// Runs the poster example (it carries SrNav): scene 3 has three beats, so 3.2 has a Previous and a Next.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, startServer } from '../../scripts/lib.mjs';

let srv, browser;
before(async () => { srv = await startServer({ dev: true, mode: 'poster', port: 4293 }); browser = await launchBrowser(); });
after(async () => { await browser?.close(); srv?.stop(); });

async function open(hash, { fullscreen = false } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // the stage only advances on Space in fullscreen, and headless cannot enter it: say it is
  if (fullscreen) await page.addInitScript(() => Object.defineProperty(document, 'fullscreenElement', { get: () => document.documentElement, configurable: true }));
  await page.goto(`${srv.base}${hash}`);
  await page.getByRole('button', { name: 'Previous step' }).waitFor({ state: 'attached', timeout: 15000 });
  await page.waitForFunction((h) => location.hash === h, hash, { timeout: 5000 });
  return { page, errors };
}
const settled = async (page, hash) => { // the position reached, and that it stays there (a second, stray move would show up)
  await page.waitForFunction((h) => location.hash === h, hash, { timeout: 5000 });
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => location.hash), hash);
};

test('Space on a focused Previous button goes back one beat (outside fullscreen too)', async () => {
  const { page, errors } = await open('#3.2');
  await page.getByRole('button', { name: 'Previous step' }).focus();
  await page.keyboard.press('Space');
  await settled(page, '#3.1');
  assert.deepEqual(errors, []);
  await page.close();
});

test('Space on a focused Next button goes forward one beat', async () => {
  const { page } = await open('#3.2');
  await page.getByRole('button', { name: 'Next step' }).focus();
  await page.keyboard.press('Space');
  await settled(page, '#3.3');
  await page.close();
});

test('in fullscreen, Space on Previous still goes back: the stage does not take the key as "next"', async () => {
  const { page } = await open('#3.2', { fullscreen: true });
  await page.getByRole('button', { name: 'Previous step' }).focus();
  await page.keyboard.press('Space');
  await settled(page, '#3.1');
  await page.close();
});

test('Space elsewhere is still the stage\'s key: it advances in fullscreen', async () => {
  const { page } = await open('#3.2', { fullscreen: true });
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'BODY'); // nothing focused but the page
  await page.keyboard.press('Space');
  await settled(page, '#3.3');
  await page.close();
});
