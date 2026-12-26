// Gandalf (7 Dec 2026): "HOTKEYS: rip pack = SPACEbar / Reveal All = A / Next pack > SPACEBAR (this is the loop)".
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const step = (page) => page.locator('#screen').getAttribute('data-step');
const left = (page) => page.evaluate(() => window.MosjesSave.me().packs['obby-crew'] || 0);

test('Space → A → Space loops through the packs; Space does nothing once none are left', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 2 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  await page.evaluate(() => { window.MosjesStore.roll = () => ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'energy-physical'].map((id) => ({ id, finish: 'normal' })); });

  for (const n of [1, 0]) {
    await expect.poll(() => step(page)).toBe('sealed');
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');   // a second press while it rips opens nothing more
    await expect.poll(() => step(page)).toBe('reveal');
    expect(await left(page)).toBe(n);
    await page.keyboard.press('a');
    await expect.poll(() => step(page)).toBe('summary');
    await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
    await page.keyboard.press('Space');
  }
  // No pack left: the haul shows Back to the shop and Space stays on the haul.
  await page.waitForTimeout(300);
  expect(await step(page)).toBe('summary');
  expect(await page.evaluate(() => window.Shell.current())).toBe('packs');
  expect(errors).toEqual([]);
});

// Gandalf (26 Dec 2026): "set Z as hotkey for the Auto Unpacker (for users) on/off toggle".
for (const [name, viewport, mobile] of [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe('Z, ' + name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    test('Z switches Auto on and off; held, with Ctrl, in a pop-up, or without packs it does nothing', async ({ page }, info) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const auto = page.locator('#screen [data-do=auto]');
      const on = () => page.evaluate(() => window.MosjesPackAuto.on());
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave;
        S.reset(); S.create('Coert');
        S.changeMe((p) => { p.packs = { 'obby-crew': 3 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
      });
      await page.goto(URL + '#packs');
      await page.reload();
      await expect.poll(() => step(page)).toBe('sealed');
      await page.evaluate(() => {
        window.MosjesSinks.level.packEvery = 100000;   // no free level-up boosters
        window.MosjesStore.roll = () => ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'energy-physical'].map((id) => ({ id, finish: 'normal' }));
      });

      await page.keyboard.press('Control+z');
      expect(await on()).toBe(false);
      await page.evaluate(() => { const d = document.createElement('div'); d.id = 'fake-pop'; d.setAttribute('aria-modal', 'true'); document.body.append(d); });
      await page.keyboard.press('z');
      expect(await on()).toBe(false);
      await page.evaluate(() => document.getElementById('fake-pop').remove());

      await page.keyboard.down('z');
      await page.keyboard.down('z');   // held: the repeat does not switch it off again
      await page.keyboard.up('z');
      expect(await on()).toBe(true);
      await expect(auto).toHaveText('Stop');
      await page.screenshot({ path: info.outputPath('on.png') });
      await expect.poll(() => left(page), { timeout: 20000 }).toBe(2);   // it really opens packs
      await page.keyboard.press('Z');   // Shift or Caps Lock works too
      expect(await on()).toBe(false);
      await expect(auto).toHaveText('Auto');
      await page.waitForTimeout(2500);
      expect(await left(page)).toBe(2);
      await page.screenshot({ path: info.outputPath('off.png') });

      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.packs = {}; }));
      await page.goto(URL + '#home');
      await page.goto(URL + '#packs');
      await page.keyboard.press('z');
      expect(await on()).toBe(false);
      expect(errors).toEqual([]);
    });
  });
}
