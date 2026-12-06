// Bench v2: sell many raw copies at once from the Collection (Gandalf, 6 Dec 2026).
// "Sell cards" → each tap on a card picks one more copy (plainest, most worn first), − puts one back,
// "Sell" sells them all after one yes. Never a copy in your deck, never your best copy. Phone and desktop.
// Run: BENCH_PORT=5547 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sell-pick
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ID = 'michelle-iron-tuk';   // a Rare (125 coins) in the Sterke Jongens starter
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const r = (n) => ({ centering: n, corners: n, surface: n, print: n, v: 2 });
const cell = (page, id) => page.locator('#screen .cell:has([data-card="' + id + '"])');

/* The starter (its Michelle is in the deck) plus three more Michelles: a worn 7, a plain 10 and a Holo 9 (the best). */
async function setup(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const lone = await page.evaluate(({ ID, scores }) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Seller');
    window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => {
      p.coins = 100;
      ['normal', 'normal', 'holo'].forEach((f, i) => { window.MosjesCopies.add(p, ID, f); const l = p.copies[ID]; l[l.length - 1].scores = scores[i]; }); Object.values(p.copies).forEach((l) => l.forEach((c) => { c.got = Date.now() - 2 * 864e5; }));   // had for 2 days: full price (a new card sells for less)
    });
    const p = window.MosjesSave.me();
    return Object.keys(p.collection).find((id) => p.collection[id] === 1);   // one copy, in your deck: nothing to sell
  }, { ID, scores: [r(7), r(10), r(9)] });
  await page.goto(URL + '#collection');
  await page.reload();
  return { errors, lone };
}

for (const vp of [{ name: 'Phone 412', size: { width: 412, height: 915 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });

    test('pick copies tap by tap, put one back, sell them all at once', async ({ page }) => {
      const { errors, lone } = await setup(page);
      const before = await me(page);
      const keep = [before.copies[ID][0].uid, before.copies[ID][3].uid];   // the deck copy and the Holo (best)
      await page.locator('#screen [data-do=sellmode]').click();
      await expect(page.locator('#screen .sell-hint')).toBeVisible();
      await expect(page.locator('#screen .sell-bar [data-do=sellnow]')).toBeDisabled();
      await expect(cell(page, ID).locator('.pick-free')).toHaveText('2 to sell');
      await expect(cell(page, lone)).toHaveClass(/no-sell/);
      await cell(page, lone).locator('[data-card]').click();   // nothing to sell there: no pick, no viewer
      await expect(page.locator('.coll-view')).toHaveCount(0);
      await expect(page.locator('#screen .sell-sum')).toContainText('0 copies');

      const tap = () => cell(page, ID).locator('[data-card]').click();
      await tap();
      await expect(cell(page, ID)).toHaveClass(/picked/);
      await expect(page.locator('#screen .sell-sum')).toContainText('1 copy · 125 coins');
      await tap(); await tap();   // the third tap: only 2 can go
      await expect(cell(page, ID).locator('.pick-badge')).toContainText('2/2');
      await expect(page.locator('#screen .sell-sum')).toContainText('2 copies · 250 coins');
      await cell(page, ID).locator('[data-unpick]').click();
      await expect(cell(page, ID).locator('.pick-badge')).toContainText('1/2');
      await tap();
      // The bar stays on screen while you scroll.
      const bar = await page.locator('#screen .sell-bar').boundingBox();
      expect(bar.y + bar.height).toBeLessThanOrEqual(vp.size.height);
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/sell-pick-' + vp.size.width + '.png' }); }

      await page.locator('#screen [data-do=sellnow]').click();
      await expect(page.locator('.mk-confirm')).toContainText('250 coins');
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).coins).toBe(350);
      await expect(page.locator('#screen .sell-done')).toContainText('Sold 2 copies for 250 coins');
      await expect(page.locator('#screen .sell-bar')).toHaveCount(0);
      const p = await me(page);
      expect(p.collection[ID]).toBe(2);
      expect(p.copies[ID].map((c) => c.uid)).toEqual(keep);   // the worn 7 and the plain 10 went; deck copy and Holo stayed
      expect(p.deck).toContain(keep[0]);
      expect(p.collection[lone]).toBe(1);
      expect(errors).toEqual([]);
    });

    test('Cancel sells nothing and forgets the picks', async ({ page }) => {
      const { errors } = await setup(page);
      await page.locator('#screen [data-do=sellmode]').click();
      await cell(page, ID).locator('[data-card]').click();
      await page.locator('#screen [data-do=sellcancel]').click();
      await expect(page.locator('#screen .sell-bar')).toHaveCount(0);
      expect((await me(page)).coins).toBe(100);
      expect((await me(page)).collection[ID]).toBe(4);
      // Out of pick mode a tap opens the card again.
      await cell(page, ID).locator('[data-card]').click();
      await expect(page.locator('.coll-view')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.locator('#screen [data-do=sellmode]').click();
      await expect(cell(page, ID).locator('.pick-badge')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
