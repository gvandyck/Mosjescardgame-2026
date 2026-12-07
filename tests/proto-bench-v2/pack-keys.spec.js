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
