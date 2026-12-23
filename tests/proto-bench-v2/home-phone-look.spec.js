// Phone Home look: the same cards as desktop (26 Dec). Screenshot only when SHOT_DIR is set.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
test('phone Home shows the five cards of the desktop Home', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  for (const sel of ['.hm-hero', '.hm-show', '.hm-chal', '.hm-spin', '.hm-worth']) await expect(page.locator('#screen .home-grid ' + sel)).toBeVisible();
  const small = await page.evaluate(() => [...document.querySelectorAll('#screen .btn, #screen .dnav-i, #screen a, #screen button')]
    .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44)
    .map((b) => b.className + ' | ' + b.textContent.trim().slice(0, 30) + ' | ' + b.getBoundingClientRect().height));
  console.log('SMALL', JSON.stringify(small));
  if (SHOTS) await page.screenshot({ path: SHOTS + '/home-phone-412-full.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('phone Home showcase shows the featured slab', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 }]; }));
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect(page.locator('#screen .hm-show [data-peek]')).toBeVisible();
  const box = await page.locator('#screen .hm-show').boundingBox();
  console.log('SHOW', JSON.stringify(box));
  if (SHOTS) await page.locator('#screen .hm-show').screenshot({ path: SHOTS + '/home-phone-showcase.png' });
});
