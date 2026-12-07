// Bench v2: "Sell bulk" in the Collection (Gandalf, 7 Dec 2026). One tap + one yes sells every spare plain copy of 8.5 or
// lower for the single-sell prices added up. Kept: your best copy of every card, your deck, every shiny copy, every 9 and
// up. Phone and desktop.
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sell-bulk
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ID = 'michelle-iron-tuk';   // in the Sterke Jongens starter
const me = (page) => page.evaluate(() => window.MosjesSave.me());

/* The starter (every card in the deck) plus five more Michelles: plain 7, plain 8, plain 10, a 'wavey' 7 and a Confetti 7. */
async function setup(page, extra = true) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(({ ID, extra }) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Seller');
    window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => {
      p.coins = 100;
      if (!extra) return;
      [['normal', 7], ['normal', 8], ['normal', 10], ['holo', 7], ['confetti', 7]].forEach(([f, n]) => {
        const c = window.MosjesCopies.add(p, ID, f);
        c.scores = { centering: n, corners: n, surface: n, print: n, v: 2 };
      });
      p.copies[ID][p.copies[ID].length - 2].finish = 'wavey';   // a foil this file has never heard of: kept all the same
    });
  }, { ID, extra });
  await page.goto(URL + '#collection');
  await page.reload();
  return errors;
}
/* What selling these copies one by one pays. */
const single = (page, grades) => page.evaluate(({ ID, grades }) => grades.reduce((a, n) => a +
  window.MosjesSellRaw.price(ID, { finish: 'normal', scores: { centering: n, corners: n, surface: n, print: n, v: 2 } }), 0), { ID, grades });

for (const vp of [{ name: 'Phone 412', size: { width: 412, height: 915 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });

    test('one yes sells every spare plain copy of 8.5 or lower and keeps best, deck, shiny and 9+ copies', async ({ page }) => {
      const errors = await setup(page);
      const before = await me(page);
      const spare = before.copies[ID].slice(1, 3).map((c) => c.uid);   // the plain 7 and 8; the spare plain 10 stays
      const pay = await single(page, [7, 8]);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/sell-bulk-button-' + vp.size.width + '.png' });

      await expect(page.locator('#screen [data-do=sellbulk]')).toHaveText('Sell bulk');
      await page.locator('#screen [data-do=sellbulk]').click();
      const box = page.locator('.mk-confirm');
      await expect(box).toContainText('Sell 2 spare cards?');
      await expect(box).not.toContainText(/fee/i);
      await expect(box.locator('.bulk-sum .get dd')).toHaveText(String(pay));
      if (SHOTS) await page.screenshot({ path: SHOTS + '/sell-bulk-confirm-' + vp.size.width + '.png' });
      expect((await me(page)).coins).toBe(100);   // nothing happens before the yes

      await box.locator('[data-c=yes]').click();
      await expect(page.locator('#screen .sell-done')).toContainText('Sold 2 copies for ' + pay + ' coins');
      const p = await me(page);
      expect(p.coins).toBe(100 + pay);
      expect(p.copies[ID].map((c) => c.uid)).toEqual(before.copies[ID].map((c) => c.uid).filter((u) => spare.indexOf(u) < 0));
      expect(p.collection[ID]).toBe(4);   // the deck copy, the plain 10, the new foil, the Confetti (best)
      expect(p.deck).toEqual(before.deck);
      Object.keys(before.collection).filter((id) => id !== ID).forEach((id) => expect(p.collection[id]).toBe(before.collection[id]));
      expect(errors).toEqual([]);
    });

    test('Cancel sells nothing', async ({ page }) => {
      const errors = await setup(page);
      const before = await me(page);
      await page.locator('#screen [data-do=sellbulk]').click();
      await page.locator('.mk-confirm [data-c=no]').click();
      await expect(page.locator('.mk-confirm')).toHaveCount(0);
      expect(await me(page)).toEqual(before);
      expect(errors).toEqual([]);
    });

    test('nothing spare: it says so, and sells nothing', async ({ page }) => {
      const errors = await setup(page, false);
      // The starter has no copies outside the deck.
      await page.locator('#screen [data-do=sellbulk]').click();
      await expect(page.locator('#screen .sell-done')).toContainText('No spare cards to sell');
      await expect(page.locator('.mk-confirm')).toHaveCount(0);
      expect((await me(page)).coins).toBe(100);
      expect(errors).toEqual([]);
    });
  });
}

test('without a deck copy, your best copy of a card still stays; 9s and up are never sold in one go', async ({ page }) => {
  const errors = await setup(page, false);
  const r = await page.evaluate((ID) => {
    const S = window.MosjesSave, B = window.MosjesSellBulk;
    const sc = (n) => ({ centering: n, corners: n, surface: n, print: n, v: 2 });
    S.changeMe((p) => { p.deck = []; for (let i = 0; i < 4; i++) window.MosjesCopies.add(p, ID, 'normal'); p.copies[ID].forEach((c, i) => { c.scores = sc(i < 2 ? 9 : 8); }); });
    const p = S.me(), best = window.MosjesCopies.bestCopy(p, ID).uid, picked = B.picks(p).filter((x) => x.id === ID);
    const nines = p.copies[ID].filter((c) => window.MosjesCopies.gradeOfCopy(c) >= 9).map((c) => c.uid);
    return { best, picked: picked.map((x) => x.uid), nines, eights: p.copies[ID].length - nines.length, quote: B.quote(p).coins, sum: B.picks(p).reduce((a, x) => a + x.coins, 0) };
  }, ID);
  expect(r.nines).toHaveLength(2);
  expect(r.picked).toHaveLength(r.eights);
  expect(r.picked).not.toContain(r.best);
  r.nines.forEach((u) => expect(r.picked).not.toContain(u));
  expect(r.quote).toBe(r.sum);   // the single prices added up
  expect(errors).toEqual([]);
});
