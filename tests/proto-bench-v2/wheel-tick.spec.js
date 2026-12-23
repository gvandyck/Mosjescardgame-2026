// The Daily spin pointer flicks on every tick (26 Dec): while the wheel turns, the pin gets its own animation.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
test('the spin pointer flicks while the wheel turns', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#dashboard'); await page.reload();
  await page.locator('#screen .hm-spin [data-wheel-spin]').first().click();
  await expect(page.locator('.wspin')).toHaveAttribute('data-state', 'ready');
  await page.locator('.wspin [data-wspin=spin]').click();
  await expect(page.locator('.wspin')).toHaveAttribute('data-state', 'spinning');
  const flicks = await page.evaluate(() => new Promise((resolve) => {
    let n = 0; const t0 = performance.now();
    const look = () => {
      n = Math.max(n, document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains('wspin-pin')).length);
      if (performance.now() - t0 < 3000) requestAnimationFrame(look); else resolve(n);
    };
    look();
  }));
  expect(flicks).toBeGreaterThan(0);
});
