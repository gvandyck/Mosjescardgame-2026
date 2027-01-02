// Bench v2: one Volume slider for every sound, instead of Sound on / off (Gandalf, 30 Dec 2026: "let users have an audio
// slider for volume instead. i jumpscared when the autopack replayed that sound"). In your menu: Settings, Game.
// Loudness is measured at each sound's own output, not read from the setting.
import { test, expect } from '@playwright/test';
import { openSettings } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const slider = (page) => page.locator('#me-menu').getByRole('slider', { name: 'Volume' });

async function start(page, keys) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((k) => {
    ['sound', 'volume'].forEach((x) => localStorage.removeItem('mosjes.bench.' + x));
    Object.entries(k || {}).forEach(([a, b]) => localStorage.setItem('mosjes.bench.' + a, b));
    const S = window.MosjesSave; S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  }, keys);
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  return errors;
}
/* The loudest moment of the top-pull flute in its first second. */
const flute = (page) => page.evaluate(async () => {
  await new Promise((r) => setTimeout(r, 120));   // the meter still holds the last moment before the slider moved
  window.MosjesSfx.flute();
  let top = 0;
  const end = performance.now() + 1100;
  while (performance.now() < end) { await new Promise((r) => setTimeout(r, 15)); top = Math.max(top, window.MosjesSfx.debug().level); }
  return top;
});

for (const [name, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });

    test('the slider sets the volume, is remembered, and 0 is off', async ({ page }) => {
      const errors = await start(page);
      await openSettings(page, 'Game');
      await expect(page.locator('#me-menu').getByRole('switch', { name: 'Sound' })).toHaveCount(0);
      await expect(slider(page)).toHaveValue('100');           // as loud as it always was until you move it
      const b = await slider(page).boundingBox();
      expect(b.height).toBeGreaterThanOrEqual(40);
      await page.mouse.move(b.x + b.width - 13, b.y + b.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width * 0.3, b.y + b.height / 2, { steps: 8 });
      await page.mouse.up();
      const v = +(await slider(page).inputValue());
      expect(v).toBeGreaterThan(15); expect(v).toBeLessThan(45);
      await expect(page.locator('#me-menu .me-vol output')).toHaveText(String(v));
      await expect.poll(() => page.evaluate(() => window.MosjesSfx.debug().played)).toBe(1);   // letting go lets you hear it, once
      expect(await page.locator('#me-menu').evaluate((m) => m.scrollWidth - m.clientWidth)).toBe(0);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/volume-' + name + '.png' });
      await page.reload();
      await openSettings(page, 'Game');
      await expect(slider(page)).toHaveValue(String(v));
      await slider(page).fill('0');
      expect(await page.evaluate(() => window.MosjesSfx.on())).toBe(false);
      expect(errors).toEqual([]);
    });
  });
}

test('lower is really softer, and 0 plays nothing', async ({ page }) => {
  await start(page);
  await page.locator('[data-me-menu]:visible').first().click();   // browsers start audio after a tap
  const full = await flute(page);
  await page.evaluate(() => window.MosjesSfx.volume(40));
  const low = await flute(page);
  expect(full).toBeGreaterThan(0.01);
  expect(low).toBeGreaterThan(0);
  expect(low).toBeLessThan(full * 0.4);
  await page.evaluate(() => window.MosjesSfx.volume(0));
  const n = await page.evaluate(() => window.MosjesSfx.debug().played);
  expect(await flute(page)).toBeLessThan(0.0001);
  expect(await page.evaluate(() => window.MosjesSfx.debug().played)).toBe(n);
});

test('before your first tap nothing is saved up to burst out later', async ({ page }) => {
  await start(page);
  await page.evaluate(() => window.MosjesSfx.cash());
  await page.waitForTimeout(700);
  await page.locator('[data-me-menu]:visible').first().click();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.MosjesSfx.debug().played)).toBe(0);
});

test('the pack rip and the Daily spin follow the slider', async ({ page }) => {
  await start(page, { volume: '50' });
  await page.locator('[data-me-menu]:visible').first().click();
  const gains = () => page.evaluate(() => {
    window.MosjesTear.grab(0.1, 200); window.MosjesTear.release();
    window.MosjesWheelSound.unlock(); window.MosjesWheelSound.tick(0.1);
    return [window.MosjesTear.debug().gain, window.MosjesWheelSound.debug().gain];
  });
  const half = await gains();
  await page.evaluate(() => window.MosjesSfx.volume(100));
  const full = await gains();
  expect(full[0]).toBeCloseTo(0.12, 4); expect(full[1]).toBeCloseTo(0.14, 4);   // 100 = as loud as before
  expect(half[0]).toBeCloseTo(0.03, 4); expect(half[1]).toBeCloseTo(0.035, 4);
});

test('Sound was off: it stays off; the casino button brings your own volume back', async ({ page }) => {
  await start(page, { sound: 'off' });
  await openSettings(page, 'Game');
  await expect(slider(page)).toHaveValue('0');
  await slider(page).fill('35');
  expect(await page.evaluate(() => { const C = window.MosjesCasino; C.sound(false); const off = [C.sound(), window.MosjesSfx.volume(), C.level()]; C.sound(true); return [off, C.sound(), window.MosjesSfx.volume(), C.level()]; }))
    .toEqual([[false, 0, 0], true, 35, 0.35 * 0.35]);
});

test('the casino plays at your volume', async ({ page }) => {
  await start(page, { volume: '50' });
  await page.evaluate(() => { location.hash = '#casino'; });
  const f = page.frameLocator('#casino');
  await expect(f.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await f.locator('#sound').click();                            // off
  await expect(f.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await f.locator('#sound').click();                            // on: your volume, and a coin sound
  const casino = page.frames().find((x) => x.url().includes('casino.html'));
  await expect.poll(() => casino.evaluate(() => window.MGSound.gain())).toBeCloseTo(0.13 * 0.25, 4);
  expect(await page.evaluate(() => window.MosjesSfx.volume())).toBe(50);
});
