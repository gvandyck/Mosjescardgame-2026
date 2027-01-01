// Bench v2: a trade offer from a player shows a glass card at the bottom of every page (Gandalf, 1 Jan 2027: "give the other
// player a notification. i keep missing it lol"). It stays until you look or close it, and never covers a battle.
// Two profiles on one device are the two players. Online, live: cloud/offer-alert-live.spec.js.
// Run: BENCH_PORT=5621 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs offer-alert
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const shot = async (page, name) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }); } };
const go = async (page, r) => { await page.evaluate((x) => { location.hash = x; }, r); await expect(page.locator('body')).toHaveAttribute('data-route', r); };
const as = async (page, name, at = 'dashboard') => {
  await page.evaluate(([n, r]) => { const S = window.MosjesSave; S.use(S.findByName(n).id); location.hash = r; }, [name, at]);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', at);
};
const call = (page, m, ...a) => page.evaluate(([x, y]) => window.MarketService[x](...y), [m, a]);

/* Gandalf has Kannetje Melk up; Coert offers two slabs for it. Ends as Coert. */
async function offered(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 100, at: 1 });
    S.reset(); window.MosjesMarketWorld.reset();
    for (const [name, slabs] of [['Gandalf', [mk('a', 'kannetje-melk', 9, 'holo'), mk('b', 'gandoe-cloude-wizard', 8.5, 'normal')]],
      ['Coert', [mk('c', 'gandoe-destroyer', 7, 'normal'), mk('d', 'kannetje-melk', 8, 'normal')]]]) {
      S.create(name);
      S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; p.slabs = slabs; p.slabVault = { featured: slabs[0].id, open: null }; });
    }
  });
  await as(page, 'Gandalf');
  expect((await call(page, 'swapPost', 'a')).error).toBeUndefined();
  await as(page, 'Coert');
  await expect(page.locator('.of-bar')).toHaveCount(0);   // something up for trade is not an offer to you
  const post = (await call(page, 'getSwaps')).posts[0].id;
  expect((await call(page, 'swapOffer', post, ['c', 'd'], 0)).error).toBeUndefined();
}
const bar = (page) => page.locator('.of-bar');

for (const [name, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });

    test('an offer shows on every page until you look at it', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await offered(page);
      await as(page, 'Gandalf');
      await expect(bar(page)).toContainText('Coert makes you an offer');
      await expect(bar(page)).toContainText('Kannetje Melk');
      await shot(page, name + '-home');
      const box = await bar(page).boundingBox(), nav = await page.locator('.dnav').first().boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(12);
      expect(Math.abs(box.x * 2 + box.width - viewport.width)).toBeLessThan(2);
      if (mobile) expect(box.y + box.height).toBeLessThanOrEqual(nav.y);
      expect(await bar(page).evaluate((el) => getComputedStyle(el, '::before').backdropFilter)).toContain('blur');
      /* The slab's foil uses blend modes: loose in the bar they switch its blur off. */
      expect(await page.locator('.of-pic').evaluate((el) => getComputedStyle(el).isolation)).toBe('isolate');

      await go(page, 'collection');
      await expect(bar(page)).toBeVisible();
      await shot(page, name + '-collection');
      /* A small message comes up: they don't lie on top of each other. */
      await page.evaluate(() => window.UI.toast('Sent to grading.', 2000));
      const t = await page.locator('#toast').boundingBox(), b = await bar(page).boundingBox();
      expect(b.y + b.height).toBeLessThanOrEqual(t.y);

      await bar(page).getByRole('button', { name: 'View' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-route', 'market-swap');
      await expect(page.locator('.sw-offer')).toContainText('Coert makes you an offer');
      await expect(bar(page)).toHaveCount(0);
      await go(page, 'dashboard');
      await page.waitForTimeout(600);
      await expect(bar(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}

test('closed is closed, also after a reload; a counter offer is news for the other one', async ({ page }) => {
  await offered(page);
  await as(page, 'Gandalf', 'collection');
  await bar(page).getByRole('button', { name: 'Close' }).click();
  await expect(bar(page)).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(bar(page)).toHaveCount(0);
  const offer = (await call(page, 'getSwaps')).mine[0].offers[0].id;
  expect((await call(page, 'swapCounter', offer, { slabs: ['c'], coins: 500, topUp: 0, cards: false, more: [] })).error).toBeUndefined();
  await as(page, 'Coert');
  await expect(bar(page)).toContainText('Gandalf sends a counter offer');
});

test('two offers are one card, and a battle stays free', async ({ page }) => {
  await offered(page);
  await as(page, 'Gandalf');
  await call(page, 'swapPost', 'b');
  await as(page, 'Coert');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 'z', cardId: 'kannetje-melk', grade: 7, finish: 'normal', holo: false, cert: 9, at: 1, scores: window.MosjesCopies.scoresFor(7, Math.random) }]; }));
  const post = (await call(page, 'getSwaps')).posts.find((p) => p.slab.id === 'b').id;
  expect((await call(page, 'swapOffer', post, ['z'], 0)).error).toBeUndefined();
  await as(page, 'Gandalf');
  await expect(bar(page)).toContainText('2 offers for you');
  await expect(bar(page)).toContainText('Coert');
  await page.evaluate(() => { location.hash = 'game/watch'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'game');
  await expect(bar(page)).toHaveCount(0);
});

test('on a pack it goes away by itself, and is back on the next page', async ({ page }) => {
  await offered(page);
  await as(page, 'Gandalf');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.packs = { standard: 2 }; }));
  await go(page, 'packs');
  await expect(bar(page)).toBeVisible();
  await shot(page, 'phone-pack');
  await expect(bar(page)).toHaveCount(0, { timeout: 14000 });
  await go(page, 'collection');
  await expect(bar(page)).toBeVisible();
});
