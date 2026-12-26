// Bench v2 Collection (Gandalf, 26 Dec 2026: "fix spacing"): the yellow "Sold …" line after a sale stuck to the Sort and
// Search row above it. It needs the same room above it as below it.
// Run: BENCH_PORT=5968 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs coll-sold-gap
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ID = 'michelle-iron-tuk';

for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]]) {
  test(name + ': the Sold line has room above it, as much as below it', async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto(URL);
    await page.evaluate((id) => {
      window.MosjesSave.reset(); window.MosjesSave.create('Seller'); window.MosjesCollection.giveStarter('sterke-jongens');
      window.MosjesSave.changeMe((p) => {
        for (let i = 0; i < 3; i++) window.MosjesCopies.add(p, id, 'normal');
        Object.values(p.copies).forEach((l) => l.forEach((c) => { c.got = Date.now() - 2 * 864e5; }));
      });
    }, ID);
    await page.goto(URL + '#collection');
    await page.reload();
    await menuButton(page, 'Cards', 'Sell cards');
    await page.locator('#screen .coll-grid [data-card="' + ID + '"]').click();
    await page.locator('#screen [data-do=sellnow]').click();
    await page.locator('.mk-confirm [data-c=yes]').click();
    const line = page.locator('#screen .sell-done');
    await expect(line).toContainText('Sold 1 copy');
    const gaps = await line.evaluate((el) => {
      el.getAnimations().forEach((a) => a.finish());
      const r = el.getBoundingClientRect(), top = (s) => document.querySelector(s).getBoundingClientRect();
      return { above: r.top - top('#screen .coll-tools').bottom, below: top('#screen .coll-n').top - r.bottom };
    });
    expect(gaps.above).toBeGreaterThanOrEqual(12);
    expect(Math.abs(gaps.above - gaps.below)).toBeLessThan(1);
    if (!SHOTS) return;
    await page.locator('#screen .coll-tools').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 200));
    await page.waitForTimeout(700);
    await page.screenshot({ path: SHOTS + '/' + name + '.png' });
  });
}
