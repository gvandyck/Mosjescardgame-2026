// Bench v2: the Profile page (Gandalf, 6 Dec 2026: estimated worth of your cards, slabs and coins; opened from your name
// in the Lobby's top bar) and the Collection's sort (# / Value / Rarity: "Holo > rare > uncommon etc").
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs profile
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const sc = { centering: 9, corners: 9, surface: 9, print: 9, v: 2 };

// A common (plain + Holo), an uncommon (plain), a rare (plain); one slab of the rare, grade 9.
async function seed(page) {
  await page.goto(URL);
  return page.evaluate((sc) => {
    const S = window.MosjesSave, P = window.MOSJES_PACKS;
    const of = (t) => Object.keys(P.rarity).find((id) => P.rarity[id] === t && window.MosjesEngine.def(id));
    const ids = { common: of('common'), uncommon: of('uncommon'), rare: of('rare') };
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: {}, slabs: [] });
      p.copies = { [ids.common]: [{ finish: 'normal', scores: sc }, { finish: 'holo', scores: sc }], [ids.uncommon]: [{ finish: 'normal', scores: sc }], [ids.rare]: [{ finish: 'normal', scores: sc }] };
      Object.keys(p.copies).forEach((id) => { p.collection[id] = p.copies[id].length; });
      window.MosjesCopies.sync(p);
      p.slabs.push({ id: 'sl1', cardId: ids.rare, grade: 9, finish: 'normal', at: 1 });
    });
    const slab = window.MosjesMarketPrices.live(ids.rare, 9, 'normal', 1, false);
    // shop prices: common 25 + common Holo 75 + uncommon 50 + rare 125 = 275
    return { ids, slab, total: 275 + slab + 1000 };
  }, sc);
}
const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the Lobby name opens Profile, which adds up cards, slabs and coins', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const s = await seed(page);
      await page.goto(URL + '#dashboard');
      await page.locator('.dash-top a.who').click();
      await expect(page).toHaveURL(/#profile$/);
      await expect(page.locator('.pf-total [data-k=total]')).toHaveText(num(s.total));
      await expect(page.locator('.pf-stat[data-k=cards] b')).toHaveText('275');
      await expect(page.locator('.pf-stat[data-k=cards] span')).toHaveText('4 loose copies');
      await expect(page.locator('.pf-stat[data-k=slabs] b')).toHaveText(num(s.slab));
      await expect(page.locator('.pf-top li').first()).toContainText('Slab · grade 9');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/profile-' + name + '.png' });
      expect(errors).toEqual([]);
    });

    test('Collection sorts by Value and by Rarity (Holo first, then Rare > Uncommon > Common)', async ({ page }) => {
      const s = await seed(page);
      await page.goto(URL + '#collection');
      const order = () => page.locator('#screen .coll-grid [data-card]').evaluateAll((b) => b.map((x) => x.dataset.card));
      await page.locator('[data-sort=rarity]').click();
      expect(await order()).toEqual([s.ids.common, s.ids.rare, s.ids.uncommon]);
      await page.locator('[data-sort=value]').click();
      expect(await order()).toEqual([s.ids.rare, s.ids.common, s.ids.uncommon]);   // rare 125 > common Holo 75 > uncommon 50
      await expect(page.locator('[data-sort=value]')).toHaveAttribute('aria-pressed', 'true');
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/coll-sort-' + name + '.png' });
    });
  });
}

// Gandalf, 6 Dec 2026: "have the top 3 slabs showcased in the top with the cool hover".
test('Profile: your top 3 slabs on top (most valuable in the middle) with the holo tilt; a tap opens the slab pop-up', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { ids } = await seed(page);
  await page.evaluate((ids) => window.MosjesSave.changeMe((p) => {
    p.slabs.push({ id: 'sl2', cardId: ids.rare, grade: 10, finish: 'holo', at: 2 }, { id: 'sl3', cardId: ids.common, grade: 8, finish: 'normal', at: 3 },
      { id: 'sl4', cardId: ids.uncommon, grade: 7, finish: 'normal', at: 4 });
  }), ids);
  await page.goto(URL + '#profile');
  const show = page.locator('#screen .pf-show .pf-slab');
  await expect(show).toHaveCount(3);
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl2');   // the Holo 10 is worth most
  await expect(page.locator('#screen .pf-show .holo-host, #screen .pf-show .slab-hl').first()).toBeAttached();   // the holo tilt wrapper
  await page.locator('#screen .pf-slab.first').click();
  await expect(page.locator('.mk-look')).toHaveCount(1);
  expect(await page.evaluate(() => location.hash)).toBe('#profile');
});

// Gandalf, 6 Dec 2026: "option: select for showcase (not based on value, based on user pick)".
test('Profile: choose your showcase slabs; your first pick stands in the middle; By value goes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { ids } = await seed(page);
  await page.evaluate((ids) => window.MosjesSave.changeMe((p) => {
    p.slabs.push({ id: 'sl2', cardId: ids.rare, grade: 10, finish: 'holo', at: 2 }, { id: 'sl3', cardId: ids.common, grade: 8, finish: 'normal', at: 3 });
  }), ids);
  await page.goto(URL + '#profile');
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl2');   // by value at first
  await page.locator('#screen [data-pf=pick]').click();
  await page.locator('#screen [data-pf-pick=sl3]').click();
  await expect(page.locator('#screen [data-pf-pick=sl3] .pf-pick-n')).toHaveText('1');
  await page.locator('#screen [data-pf=done]').click();
  await expect(page.locator('#screen .pf-show .pf-slab')).toHaveCount(1);
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl3');   // the cheapest, because you picked it
  await page.reload();
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl3');   // saved
  await page.locator('#screen [data-pf=pick]').click();
  await page.locator('#screen [data-pf=value]').click();
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl2');
});
