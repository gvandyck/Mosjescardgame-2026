// Bench v2: sell many raw copies at once from the Collection (Gandalf, 6 Dec 2026).
// "Sell cards" → each tap on a card picks one more copy (plainest, most worn first), − puts one back,
// "Sell" sells them all after one yes. Never a copy in your deck, never your best copy. Phone and desktop.
// Run: BENCH_PORT=5547 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sell-pick
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ID = 'michelle-iron-tuk';   // a Rare in the Sterke Jongens starter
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
      const at = (n) => page.evaluate(({ ID, n }) => window.MosjesSellRaw.price(ID, { finish: 'normal', scores: { centering: n, corners: n, surface: n, print: n, v: 2 } }), { ID, n });
      const worn = await at(7), plain = await at(10);   // the worn 7 goes first, then the plain 10: both pay the same (the grade stays secret)
      expect(plain).toBe(worn);
      await page.locator('#screen [data-do=sellmode]').click();
      await expect(page.locator('#screen .sell-bar [data-do=sellnow]')).toBeDisabled();
      await expect(cell(page, ID).locator('.pick-free')).toHaveText('4 to sell');   // every copy can go (6 Dec: "Yes, with a warning")
      await expect(cell(page, lone)).not.toHaveClass(/no-sell/);
      await expect(page.locator('#screen .sell-sum')).toContainText('0 copies');

      const tap = () => cell(page, ID).locator('[data-card]').click();
      await tap();
      await expect(cell(page, ID)).toHaveClass(/picked/);
      await expect(page.locator('#screen .sell-sum')).toContainText('1 copy · ' + worn + ' coins');
      await tap();
      await expect(cell(page, ID).locator('.pick-badge')).toContainText('2/4');
      await expect(cell(page, ID).locator('.pick-badge')).not.toHaveClass(/warn/);   // two spares: no warning yet
      await expect(page.locator('#screen .sell-sum')).toContainText('2 copies · ' + (worn + plain) + ' coins');
      await tap();   // the third: a deck copy, the badge warns
      await expect(cell(page, ID).locator('.pick-badge')).toContainText('3/4');
      await expect(cell(page, ID).locator('.pick-badge')).toHaveClass(/warn/);
      await cell(page, ID).locator('[data-unpick]').click();
      await expect(cell(page, ID).locator('.pick-badge')).toContainText('2/4');
      // The bar stays on screen while you scroll.
      const bar = await page.locator('#screen .sell-bar').boundingBox();
      expect(bar.y + bar.height).toBeLessThanOrEqual(vp.size.height);
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/sell-pick-' + vp.size.width + '.png' }); }

      await page.locator('#screen [data-do=sellnow]').click();
      await expect(page.locator('.mk-confirm')).toContainText((worn + plain) + ' coins');
      await expect(page.locator('.mk-confirm .sell-warn')).toHaveCount(0);   // spares only: no warning
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).coins).toBe(100 + worn + plain);
      await expect(page.locator('#screen .sell-done')).toContainText('Sold 2 copies for ' + (worn + plain) + ' coins');
      await expect(page.locator('#screen .sell-bar')).toHaveCount(0);
      const p = await me(page);
      expect(p.collection[ID]).toBe(2);
      expect(p.copies[ID].map((c) => c.uid)).toEqual(keep);   // the worn 7 and the plain 10 went; deck copy and Holo stayed
      expect(p.deck).toContain(keep[0]);
      expect(p.collection[lone]).toBe(1);
      expect(errors).toEqual([]);
    });

    // Gandalf, 6 Dec: "select the worst cards first so you don't sell expensive 10/10 cards".
    test('Sell cards lists the cheapest cards first', async ({ page }) => {
      const { errors } = await setup(page);
      await page.locator('#screen [data-do=sellmode]').click();
      await expect(page.locator('#screen [data-sort=value]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#screen [data-sort=value] .sort-dir')).toHaveText('↑');
      const order = await page.locator('#screen .coll-grid [data-card]').evaluateAll((b) => b.map((x) => x.dataset.card));
      const prices = await page.evaluate((order) => { const p = window.MosjesSave.me(), P = window.MosjesSellPick;
        return order.map((id) => { const i = P.sellable(p, id)[0]; return i == null ? null : window.MosjesSellRaw.price(id, window.MosjesCopies.list(p, id)[i]); }); }, order);
      const owned = prices.filter((x) => x != null);
      expect(owned.length).toBeGreaterThan(3);
      expect(owned).toEqual(owned.slice().sort((a, b) => a - b));            // cheapest first
      expect(prices.slice(0, owned.length).every((x) => x != null)).toBe(true);   // cards with nothing to sell come last
      expect(errors).toEqual([]);
    });

    // Gandalf, 7 Dec: "with Sell Cards you need to sort while selecting".
    test('changing the sort while selecting keeps the picks and the total', async ({ page }) => {
      const { errors } = await setup(page);
      const grid = () => page.locator('#screen .coll-grid [data-card]').evaluateAll((b) => b.map((x) => x.dataset.card));
      const byKey = (key) => page.evaluate((key) => { const D = window.MOSJES_DECK.cards.slice().sort((a, b) => (a.number || 0) - (b.number || 0)), p = window.MosjesSave.me();
        return window.MosjesCollSort.order(D, p, key).map((c) => c.id).filter((id) => p.collection[id]); }, key);
      await page.locator('#screen [data-do=sellmode]').click();
      await cell(page, ID).locator('[data-card]').click();
      await cell(page, ID).locator('[data-card]').click();
      const sum = await page.locator('#screen .sell-sum').textContent();
      for (const key of ['rarity', 'number', 'value']) {
        await page.locator('#screen [data-sort=' + key + ']').click();
        await expect(page.locator('#screen [data-sort=' + key + ']')).toHaveAttribute('aria-pressed', 'true');
        if (key !== 'value') expect(await grid()).toEqual(await byKey(key));
        await expect(cell(page, ID).locator('.pick-badge')).toContainText('2/4');
        await expect(page.locator('#screen .sell-sum')).toHaveText(sum);
      }
      // Value from another sort is high first; a second tap turns it low first again. The picks stay.
      await expect(page.locator('#screen [data-sort=value] .sort-dir')).toHaveText('↓');
      const prices = async () => page.evaluate((ids) => { const p = window.MosjesSave.me();
        return ids.map((id) => window.MosjesSellRaw.price(id, window.MosjesCopies.list(p, id)[window.MosjesSellPick.sellable(p, id)[0]])); }, await grid());
      const dear = await prices();
      expect(dear).toEqual(dear.slice().sort((a, b) => b - a));
      await page.locator('#screen [data-sort=value]').click();
      await expect(page.locator('#screen [data-sort=value] .sort-dir')).toHaveText('↑');
      await expect(page.locator('#screen .sell-sum')).toHaveText(sum);
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/sell-sort-' + vp.size.width + '.png' }); }
      // The Collection keeps its own sort; Sell cards starts on Value low first again.
      await page.locator('#screen [data-do=sellcancel]').click();
      await expect(page.locator('#screen [data-sort=number]')).toHaveAttribute('aria-pressed', 'true');
      await page.locator('#screen [data-do=sellmode]').click();
      await expect(page.locator('#screen [data-sort=value] .sort-dir')).toHaveText('↑');
      expect(errors).toEqual([]);
    });

    test('your last copy, in your deck: it can be sold, after a warning; it leaves the deck', async ({ page }) => {
      const { errors, lone } = await setup(page);
      await page.locator('#screen [data-do=sellmode]').click();
      await expect(cell(page, lone).locator('.pick-free')).toHaveText('1 to sell');
      await cell(page, lone).locator('[data-card]').click();
      await expect(cell(page, lone).locator('.pick-badge')).toHaveClass(/warn/);
      await page.locator('#screen [data-do=sellnow]').click();
      await expect(page.locator('.mk-confirm .sell-warn')).toHaveCount(2);
      await expect(page.locator('.mk-confirm')).toContainText('Your last copy');
      await expect(page.locator('.mk-confirm')).toContainText('In your deck');
      const uid = (await me(page)).copies[lone][0].uid;
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect.poll(async () => (await me(page)).collection[lone] || 0).toBe(0);
      expect((await me(page)).deck).not.toContain(uid);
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
