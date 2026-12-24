// Bench v2, 24 Dec 2026: Auto opener speeds earned by level were gone after a reload. They were kept in a field the online
// save does not send (cloud-save.js KEYS); now they are read from p.xp.given, which it does.
// Run: npm run test:bench-cloud.
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go } from './emu.js';

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(({ request }) => wipe(request));

const chip = (page, id) => page.locator('#screen .auto-speed [data-speed="' + id + '"]');

for (const [name, size] of Object.entries({ desktop: { width: 1920, height: 1080 }, phone: { width: 390, height: 844 } })) {
  test('speeds earned at level 40 are still there after a reload (' + name + ')', async ({ browser }) => {
    const page = await join(browser, open, 'coert@test.nl', 'Coert');
    await page.setViewportSize(size);
    await page.evaluate(() => {
      const R = MosjesLevelRules;
      let total = 0;
      while (R.progress(total).level < 40) total += 10;
      MosjesSave.changeMe((p) => { MosjesLevel.settle(p); p.xp.total = total; MosjesLevel.settle(p); p.xp.seen = 40; });
    });
    await saved(page);
    await go(page, 'packs');
    await page.locator('#screen [data-speed-toggle]').click();
    await chip(page, '2.5x').click();
    await expect(page.locator('#screen [data-speed-toggle]')).toHaveText('2.5x');

    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-route', 'packs', { timeout: 20000 });
    await expect(page.locator('#screen [data-speed-toggle]')).toHaveText('2.5x');   // the picked speed still runs
    await page.locator('#screen [data-speed-toggle]').click();
    await expect(chip(page, '2x')).toBeEnabled();
    await expect(chip(page, '2.5x')).toBeEnabled();
    await expect(chip(page, '3x')).toBeDisabled();   // level 50: not earned yet
    if (process.env.SHOTS) { await saved(page); await page.waitForTimeout(700); }
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
    expect(page.errors).toEqual([]);
  });
}
