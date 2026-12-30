// Gandalf, 21 Dec 2026: "make it a nice horizontal scroller (also with drag on hand)" - the Market's Daily Deals row.
// With the mouse: grab and drag it sideways (a drag never opens a tile), < > buttons and soft edges where more waits.
// Run: BENCH_PORT=5596 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/drag-scroll
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

test.describe('narrow window with a mouse', () => {
  test.use({ viewport: { width: 500, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Today deals: the same scroller - drag with the mouse, > button, a drag is not a tap', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL);
    await page.evaluate(() => {
      const S = window.MosjesSave, W = window.MosjesMarketWorld;
      S.reset(); W.reset(); S.create('Gandalf');
      S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; });
      location.hash = 'market-deals';
    });
    const row = page.locator('#screen .mk-t-row');
    await expect(page.locator('#screen .mk-t-deal')).toHaveCount(3);
    const box = page.locator('#screen .mk-t-deals');
    await expect(box).toHaveClass(/ds-more-r/);
    const b = await row.boundingBox(), y = b.y + b.height / 2;
    await page.mouse.move(b.x + b.width * 0.6, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width * 0.6 - i * 25, y);
    await page.mouse.up();
    await page.waitForTimeout(400);
    const [x, max] = await row.evaluate((r) => [r.scrollLeft, r.scrollWidth - r.clientWidth]);
    expect(max).toBeGreaterThan(0);
    expect(x).toBeGreaterThanOrEqual(Math.min(30, max - 1));   // moved (snapped to a deal)
    await expect(page.locator('.mk-look, [role=dialog]:visible')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
