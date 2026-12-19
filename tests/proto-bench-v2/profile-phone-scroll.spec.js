// Bench v2 Profile on a phone (Gandalf, 19 Dec, Pixel 8 Pro: "Mobile profile is broken, cant see slabs and can't scroll down").
// Chrome's bars leave about 412 x 630 of page. The showcase slabs must fit, and a swipe up must scroll the page.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs profile-phone-scroll
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, P = window.MOSJES_PACKS;
    const ids = Object.keys(P.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 3);
    S.reset(); S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => {
      p.coins = 64052;
      p.slabs = [10, 9, 8].map((g, i) => ({ id: 's' + i, cardId: ids[i], grade: g, finish: i ? 'normal' : 'confetti', at: i + 1, cert: 100 + i }));
    });
  });
  await page.goto(URL + '#profile');
}

for (const [name, w, h] of [['pixel-chrome', 412, 630], ['pixel-full', 412, 820]]) {
  test.describe(name, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    test('the showcase slabs fit on screen and a swipe scrolls the page', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      const slab = page.locator('#screen .pf-show .pf-slab').first(), worth = slab.locator('.pf-slab-worth');
      await expect(slab).toBeVisible();
      await page.waitForTimeout(400);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/profile-' + name + '-top.png' });
      // the first slab, its label and its worth are whole, above the menu at the bottom
      const nav = await page.locator('#app-nav').boundingBox(), b = await slab.boundingBox(), wb = await worth.boundingBox();
      expect(wb.y + wb.height, 'its worth too').toBeLessThanOrEqual(nav.y);
      expect(b.y + b.height, 'the first slab ends above the menu').toBeLessThanOrEqual(nav.y);
      // no side scroll: all three slabs sit whole inside the screen width (Gandalf, 19 Dec: "just resize slabs to fit width")
      const row = await page.locator('#screen .pf-show').evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth,
        boxes: [...el.querySelectorAll('.pf-slab')].map((x) => x.getBoundingClientRect()).map((r) => [r.left, r.right]) }));
      expect(row.sw, 'no side scroll').toBeLessThanOrEqual(row.cw + 1);
      expect(row.boxes.length).toBe(3);
      for (const [l, r] of row.boxes) { expect(l).toBeGreaterThanOrEqual(0); expect(r).toBeLessThanOrEqual(w); }
      // a finger swipe up from the middle of the slab scrolls the page down
      const cdp = await page.context().newCDPSession(page);
      const swipe = async (x, y, up) => {   // real touch events (synthesizeScrollGesture ignores touch-action)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * up / 10 }] }); await page.waitForTimeout(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(400);
      };
      await swipe(Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2), 250);
      expect(await page.evaluate(() => window.scrollY), 'the page scrolled').toBeGreaterThan(100);
      for (let i = 0; i < 12; i++) await swipe(200, 500, 300);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/profile-' + name + '-end.png' });
      expect(await page.evaluate(() => window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4), 'reached the end').toBe(true);
      expect(errors).toEqual([]);
    });
  });
}
