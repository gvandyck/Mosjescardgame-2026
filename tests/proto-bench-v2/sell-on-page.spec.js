// Bench v2: Sell cards and Sell bulk are on the Collection itself, and in your menu too
// (Gandalf, 25 Dec 2026: "Re-add the sell cards and sell bulk buttons to collection view").
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
for (const [name, viewport, mobile] of [['phone-360', { width: 360, height: 740 }, true], ['phone-412', { width: 412, height: 820 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });
    test('both sell buttons are on the Collection, fit and work; the menu still has them', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave;
        S.reset(); S.create('Gandalf');
        S.changeMe((p) => {
          p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 };
          window.MOSJES_DECK.cards.slice(0, 12).forEach((c) => { for (let i = 0; i < 4; i++) window.MosjesCopies.add(p, c.id, 'normal'); });
        });
      });
      await page.goto(URL + '#collection');
      await page.reload();
      const btns = page.locator('#screen .coll-tools .sell-btns button');
      await expect(btns).toHaveText(['Sell cards', 'Sell bulk']);
      const r = await page.evaluate(() => {
        const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
        const all = [...document.querySelectorAll('#screen .coll-tools button')].filter((e) => e.getClientRects().length), sell = all.filter((e) => e.closest('.sell-btns'));
        const hit = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
        return { wide: document.documentElement.scrollWidth - innerWidth, out: sell.filter((e) => box(e).l < 0 || box(e).r > innerWidth).length, small: sell.filter((e) => e.offsetHeight < 44 || e.scrollWidth > e.clientWidth).length,
          over: sell.flatMap((s) => all.filter((o) => o !== s && hit(box(s), box(o))).map((o) => o.textContent)) };
      });
      expect(r).toEqual({ wide: 0, out: 0, small: 0, over: [] });
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/sell-on-page-' + name + '.png' });
      await btns.nth(1).click();
      await expect(page.locator('.bulk-pop')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('.bulk-pop')).toHaveCount(0);
      await btns.nth(0).click();
      await expect(page.locator('#screen .coll.sell-mode')).toHaveCount(1);
      await expect(btns).toHaveCount(0);   // picking: the bar below has Cancel and Sell
      await page.locator('#screen [data-do=sellcancel]').click();
      await expect(btns).toHaveCount(2);
      await menuButton(page, 'Cards', 'Sell cards');
      await expect(page.locator('#screen .coll.sell-mode')).toHaveCount(1);
      expect(errors).toEqual([]);
    });
  });
}
