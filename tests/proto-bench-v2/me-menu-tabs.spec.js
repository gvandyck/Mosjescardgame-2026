// Bench v2: the Settings tabs in your menu swipe sideways when they don't fit; with a mouse they get a soft thin scroll bar
// (Gandalf, 25 Dec 2026: "in case this doesnt fit, make it horizontally scrollable with finger, same on desktop").
import { test, expect } from '@playwright/test';
import { openSettings } from './helpers-me-menu.js';

const SHOTS = process.env.SHOT_DIR;
test.use({ launchOptions: { executablePath: process.env.CHROMIUM || undefined, ignoreDefaultArgs: ['--hide-scrollbars'] } });

for (const [name, viewport, mobile, width] of [['phone', { width: 320, height: 640 }, true, 0], ['desktop', { width: 1920, height: 1080 }, false, 280]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });
    test('tabs that do not fit scroll sideways, and the chosen one stays in sight', async ({ page }) => {
      await page.goto('/prototypes/bench-v2/index.html?local');
      await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); });
      await page.goto('/prototypes/bench-v2/index.html?local#dashboard');
      await page.reload();
      if (width) await page.addStyleTag({ content: '#me-menu.me-menu { width: ' + width + 'px; }' });   // the menu is wide enough today: make it narrow
      await openSettings(page, 'Game');
      const row = page.locator('#me-menu .me-tabs');
      const at = () => row.evaluate((r) => ({ over: r.scrollWidth - r.clientWidth, left: r.scrollLeft, bar: r.offsetHeight - r.clientHeight, cut: [...r.children].some((b) => b.scrollWidth > b.clientWidth) }));
      const start = await at();
      expect(start.over).toBeGreaterThan(0);
      expect(start).toMatchObject({ left: 0, cut: false, bar: mobile ? 0 : 12 });
      if (SHOTS) await page.screenshot({ path: SHOTS + '/tabs-' + name + '.png' });
      const b = await row.boundingBox(), y = b.y + 20;
      if (mobile) {
        const c = await page.context().newCDPSession(page);
        const t = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
        await t('touchStart', 240);
        for (let x = 230; x >= 100; x -= 10) await t('touchMove', x);
        await t('touchEnd');
      } else { await page.mouse.move(b.x + 60, y); await page.mouse.wheel(200, 0); }
      await expect.poll(async () => (await at()).left).toBeGreaterThan(0);
      await expect(page.locator('#me-menu')).toHaveCount(1);
      await row.getByRole('button', { name: 'Showcase' }).click();
      const seen = await row.evaluate((r) => { const q = r.querySelector('[aria-pressed=true]').getBoundingClientRect(), w = r.getBoundingClientRect(); return q.left >= w.left && q.right <= w.right + 0.5; });
      expect(seen).toBe(true);
      expect((await at()).left).toBeGreaterThan(0);
    });
  });
}
