// Bench v2 "Ask for a card" (Gandalf, 26 Dec 2026): you ask for a card (grade, version, No.), your friends see it as a banner on
// Home and Trades, and a click takes them to the Swap picker with their copies of that card. What they offer goes up for trade
// and stands under "Found for you" with the one who asked. On one device (?local: two profiles are the two players).
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/card-ask.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const go = async (page, r) => { await page.evaluate((x) => { location.hash = x; }, r); await expect(page.locator('body')).toHaveAttribute('data-route', r); };
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();
const as = async (page, name) => {
  await page.evaluate((n) => { const S = window.MosjesSave; S.use(S.findByName(n).id); location.hash = 'dashboard'; }, name);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
};

async function players(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    const mk = (id, cardId, grade, finish, no) => Object.assign({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 100, at: 1 }, no ? { topper: { no, of: no } } : {});
    const player = (name, slabs, raw) => {
      S.create(name);
      S.changeMe((p) => {
        p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; p.slabs = slabs; p.slabVault = { featured: slabs[0].id, open: null };
        raw.forEach(([cardId, finish, uid]) => C.put(p, cardId, { finish, scores: C.scoresFor(9, Math.random), got: 1, uid }));
      });
    };
    S.reset(); window.MosjesMarketWorld.reset();
    player('Gandoe', [mk('g', 'kannetje-melk', 9, 'holo')], []);
    player('Coert', [mk('c1', 'ming-natural', 10, 'dubbel', 1), mk('c2', 'ming-natural', 10, 'dubbel', 2), mk('c3', 'gandoe-destroyer', 7, 'normal')], [['ming-natural', 'holo', 'c-raw']]);
    player('Michelle', [mk('m', 'gandoe-destroyer', 8, 'normal')], []);
  });
  await as(page, 'Coert');
  await as(page, 'Gandoe');
  return errors;
}

for (const [size, w, h] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test.describe(size, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: size === 'phone', hasTouch: size === 'phone', deviceScaleFactor: 2 });
    const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/' + size + '-' + name + '.png' }); } };

    test('ask, banner, offer, found, swapped', async ({ page }) => {
      const errors = await players(page);

      // Gandoe asks for Ming, a Fuzzy 10, No. 2
      await go(page, 'market-swap');
      await page.locator('#screen [data-ask-new]').click();
      const pop = page.locator('.ask-pop');
      await expect(pop.locator('[data-c=yes]')).toBeDisabled();
      await pop.locator('[data-ask-q]').fill('ming');
      await shot(page, '1-pick');
      await pop.locator('[data-ask-card="ming-natural"]').click();
      /* No. is always there (Gandalf, 26 Dec: "you removed no.1 selector"); picking one makes it a 10, a lower grade drops it. */
      const on = (sel) => expect(pop.locator(sel)).toHaveAttribute('aria-pressed', 'true');
      await on('[data-ask-num="0"]');
      await pop.locator('[data-ask-num="1"]').click();
      await on('[data-ask-num="1"]');
      await on('[data-ask-grade="10"]');
      await pop.locator('[data-ask-grade="9"]').click();
      await on('[data-ask-num="0"]');
      await pop.locator('[data-ask-finish="dubbel"]').click();
      await pop.locator('[data-ask-finish="holo"]').click();   // more than one version (26 Dec)
      await expect(pop.locator('[data-ask-finish][aria-pressed=true]')).toHaveCount(2);
      await pop.locator('[data-ask-no]').fill('12');
      await on('[data-ask-grade="10"]');
      await expect(pop.locator('[data-ask-num][aria-pressed=true]')).toHaveCount(0);
      await pop.locator('[data-ask-num="2"]').click();
      await expect(pop.locator('[data-ask-no]')).toHaveValue('');
      await shot(page, '2-details');
      await pop.locator('[data-c=yes]').click();
      const own = page.locator('#screen .mk-banner.ask');
      await expect(own).toContainText('You are looking for Ming · The Natural');
      await expect(own).toContainText('Grade 10 · Holo or Fuzzy · No. 2');
      await shot(page, '3-own');

      // Coert sees it on Home; it opens the picker with only his Mings, the one asked for first
      await as(page, 'Coert');
      const bar = page.locator('#screen .mk-banner.ask');
      await expect(bar).toContainText('Gandoe is looking for Ming · The Natural');
      await expect(bar).toContainText('Grade 10 · Holo or Fuzzy · No. 2');
      await expect(bar).toContainText('You have it');
      await shot(page, '4-home');
      await bar.click();
      await expect(page.locator('body')).toHaveAttribute('data-route', 'swap-pick');
      await expect(page.locator('#screen .sw-target')).toContainText('Gandoe is looking for');
      await expect(page.locator('#screen [data-slab]')).toHaveCount(2);
      await expect(page.locator('#screen [data-slab]').first()).toHaveAttribute('data-slab', 'c2');
      await expect(page.locator('#screen [data-slab=c2]')).toContainText('Grade 10 · ✦ Fuzzy · No. 2');
      await page.locator('#screen [data-slab=c1]').click();
      await page.locator('#screen [data-slab=c2]').click();
      await expect(page.locator('#screen [data-go-swap]')).toHaveText('Offer these 2 to Gandoe');
      await shot(page, '5-offer');
      await page.locator('#screen [data-go-swap]').click();
      await yes(page);
      await expect(page.locator('.mk-msg')).toContainText('Gandoe');

      // Gandoe finds it under "Found for you", offers a slab, Coert says yes: the ask goes away by itself
      await as(page, 'Gandoe');
      expect(await page.evaluate(() => window.MarketService.getNews(0).then((n) => n.newSwaps))).toBe(2);
      await go(page, 'market-swap');
      const found = page.locator('#screen section[aria-label="Found for you"]');
      await expect(found.locator('.sw-tile')).toHaveCount(2);
      await expect(found).toContainText('from Coert');
      await expect(found).toContainText('No. 2');
      await shot(page, '6-found');
      await found.locator('.sw-tile', { hasText: 'No. 2' }).locator('[data-offer]').click();
      await page.locator('#screen [data-slab=g]').click();
      await page.locator('#screen [data-go-swap]').click();
      await yes(page);
      await as(page, 'Coert');
      await go(page, 'market-swap');
      await page.locator('#screen .sw-offer [data-yes]').click();
      await yes(page);
      await expect(page.locator('#screen .sw-news')).toContainText('Swapped with Gandoe');
      await as(page, 'Gandoe');
      await go(page, 'market-swap');
      await expect(page.locator('#screen .sw-news')).toContainText('Swapped with Coert');
      await expect(page.locator('#screen .mk-banner.ask')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}

for (const [size, w, h] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test.describe(size + ' six', () => {
    test.use({ viewport: { width: w, height: h }, isMobile: size === 'phone', hasTouch: size === 'phone', deviceScaleFactor: 2 });
    test('six asks at once, like things up for trade; a seventh waits; each comes down on its own', async ({ page }) => {
      await players(page);
      const r = await page.evaluate(async () => {
        const A = window.MosjesAsks, out = [];
        const ids = ['kannetje-melk', 'gandoe-destroyer', 'binti-sharp-tongue', 'coert-tech-savant', 'gandoe-cloude-wizard'];
        for (const cardId of ids) out.push((await A.put({ cardId, grade: 'any', finish: [], no: 0 })).error || 'ok');
        out.push((await A.put({ cardId: ids[0], grade: 'any', finish: [], no: 0 })).error);
        return out;
      });
      expect(r).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'You already ask for this.']);
      await go(page, 'market-swap');
      const own = page.locator('#screen section.mk-banner.ask');
      await expect(own).toHaveCount(5);
      await page.locator('#screen [data-ask-new]').click();
      await page.locator('.ask-pop [data-ask-card="ming-natural"]').click();
      await page.locator('.ask-pop [data-c=yes]').click();
      await expect(own).toHaveCount(6);
      await expect(page.locator('#screen [data-ask-new]')).toBeDisabled();
      await expect(page.locator('#screen [data-ask-new]')).toHaveText('6 asks up');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + size + '-7-six.png' });

      // Coert: at most two on Home, the ones he has first; all six on Trades
      await as(page, 'Coert');
      const bars = page.locator('#screen button.mk-banner.ask');
      await expect(bars).toHaveCount(1);   // "Nice or Ice?" takes the other place until you opened it (28 Dec)
      await page.evaluate(() => window.MosjesVotes.see('vote'));
      await as(page, 'Coert');
      await expect(bars).toHaveCount(2);
      await expect(bars.nth(0)).toContainText('You have it');
      await expect(bars.nth(1)).toContainText('You have it');
      if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/' + size + '-8-home-six.png' }); }
      await go(page, 'market-swap');
      await expect(bars).toHaveCount(6);
      await page.locator('#screen button.mk-banner.ask', { hasText: 'Destroyer' }).click();
      await expect(page.locator('#screen .sw-target')).toContainText('Destroyer');
      await expect(page.locator('#screen [data-slab]')).toHaveCount(1);

      await as(page, 'Gandoe');
      await go(page, 'market-swap');
      await own.filter({ hasText: 'Ming' }).locator('[data-ask-drop]').click();
      await expect(own).toHaveCount(5);
      await expect(own.filter({ hasText: 'Ming' })).toHaveCount(0);
      await expect(page.locator('#screen [data-ask-new]')).toBeEnabled();
    });
  });
}

test('without the card you are told so; the one who asked can take it down', async ({ page }) => {
  await players(page);
  await page.evaluate(() => window.MosjesAsks.put({ cardId: 'ming-natural', grade: 'raw', finish: [], no: 0 }));
  await as(page, 'Michelle');
  await page.locator('#screen .mk-banner.ask').click();
  await expect(page.locator('#screen .sw-none')).toHaveText('You have no Ming · The Natural to offer.');
  await as(page, 'Gandoe');
  await expect(page.locator('#screen .mk-banner.ask')).toHaveCount(0);   // your own stands on Trades only
  await go(page, 'market-swap');
  await page.locator('#screen [data-ask-drop]').click();
  await expect(page.locator('#screen .mk-banner.ask')).toHaveCount(0);
  await as(page, 'Michelle');
  await expect(page.locator('#screen .mk-banner.ask')).toHaveCount(0);
});
