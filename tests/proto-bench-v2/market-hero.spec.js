// Bench v2, the Market as one hero with five tabs (Gandalf, 30 Dec 2026): what you sell to the Market stands first on New; a
// trade asks for slabs and coins of both sides at once and can be countered; Best sellers counts slabs and raw cards together.
// On one device (?local: the profiles are the players). Run:
// BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-hero   (SHOT_DIR=<folder> for screenshots)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['desktop', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }], ['phone', {}]];
const go = async (page, r) => { await page.evaluate((x) => { location.hash = x; }, r); await expect(page.locator('body')).toHaveAttribute('data-route', r); };
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();
const send = (page) => page.locator('.tp .tp-acts .primary');
const as = async (page, name) => {
  await page.evaluate((n) => { const S = window.MosjesSave; S.use(S.findByName(n).id); location.hash = 'dashboard'; }, name);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
};
const have = (page) => page.evaluate(() => { const p = window.MosjesSave.me(); return { coins: p.coins, slabs: p.slabs.map((s) => s.id).sort() }; });

async function players(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, cfg = window.MosjesMarketConfig;
    const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish: finish || 'normal', holo: !!finish, scores: C.scoresFor(grade, Math.random), cert: 100, at: 1 });
    const player = (name, slabs, raw) => {
      S.create(name);
      S.changeMe((p) => {
        p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; p.slabs = slabs; p.slabVault = { featured: slabs[0].id, open: null };
        for (let i = 0; i < raw; i++) C.put(p, 'kannetje-melk', { finish: 'normal', scores: C.scoresFor(8, Math.random), got: 1, uid: name + i });
      });
    };
    S.reset(); window.MosjesMarketWorld.reset();
    cfg.npcs.boosterEveryDays = 1e9; cfg.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };
    player('Michelle', [mk('m1', 'ming-natural', 9), mk('m2', 'gandoe-destroyer', 8), mk('m3', 'binti-sharp-tongue', 7)], 0);
    player('Gandalf', [mk('g1', 'coert-tech-savant', 9, 'holo'), mk('g2', 'kannetje-melk', 9), mk('g3', 'jisca-maestro', 8), mk('g4', 'dikke-jonko', 7)], 3);
  });
  await as(page, 'Michelle');
  await as(page, 'Gandalf');
  return errors;
}

for (const [name, use] of SIZES) {
  test.describe(name, () => {
    test.use(use);
    const shot = async (page, n) => { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/' + name + '-' + n + '.png' }); } };

    test('five tabs in one card; a slab you sell stands first on New, for a bit more than you got', async ({ page }) => {
      const errors = await players(page);
      await go(page, 'market');
      for (const [route, label] of [['trader', 'Daggoe'], ['market-swap', 'Trades'], ['market-history', 'Sales'], ['market-deals', 'Deals'], ['market', 'New']]) {
        await page.locator('.mh-tab[href="#' + route + '"]').click();
        await expect(page.locator('body')).toHaveAttribute('data-route', route);
        await expect(page.locator('.mh-tab[aria-current=page]')).toContainText(label);
        await expect(page.locator('.mh-tab')).toHaveCount(5);
      }
      await page.locator('[data-mh-sell]').click();
      await page.locator('.tp [data-slab=g1]').click();
      await expect(send(page)).toContainText('Sell for');
      await send(page).click();
      await yes(page);
      await expect(page.locator('body')).toHaveAttribute('data-route', 'market');
      await expect(page.locator('#toast:visible')).toContainText('now new on the market');
      await expect(page.locator('.mh-cap')).toContainText('Coert');
      await expect(page.locator('.mh-cap')).toContainText('New on the market');
      const got = (await have(page)).coins - 3000, price = await page.evaluate(async () => (await window.MarketService.getStock()).stock.find((x) => x.cardId === 'coert-tech-savant').price);
      expect(price).toBeGreaterThan(got);
      await shot(page, 'new');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test('"You have it": ask for two of their slabs and coins at once; they counter, you say yes', async ({ page }) => {
      const errors = await players(page);
      await as(page, 'Michelle');
      await page.evaluate(() => window.MosjesAsks.put({ cardId: 'kannetje-melk', grade: 'any', finish: [], no: 0 }));
      await as(page, 'Gandalf');
      await go(page, 'market-swap');
      await page.locator('[data-ask]').click();
      await expect(page.locator('.tp [data-slab=g2]')).toHaveAttribute('aria-pressed', 'true');
      await page.locator('.tp [data-side=get]').click();
      await page.locator('.tp [data-slab=m1]').click();
      await page.locator('.tp [data-slab=m2]').click();
      const total = page.locator('.tp [data-side=get] .tp-total'), before = await total.textContent();
      await page.locator('.tp [data-coin]').fill('250');
      await page.locator('.tp [data-coin]').press('Enter');
      await expect(page.locator('.tp [data-side=get] .tp-c')).toContainText('250');
      await expect(total).not.toHaveText(before);   // the total above goes along
      await shot(page, 'give');
      await expect(send(page)).toHaveText('Send: 1 for 2');
      await send(page).click();
      await expect(page.locator('#toast:visible')).toHaveText('Offer sent to Michelle.');
      /* The message lies at the bottom, not as a bar under the buttons (Gandalf, 31 Dec: "bug"). */
      const box = (q) => page.locator(q).boundingBox(), told = await box('#toast'), acts = await box('.mh-acts'), hero = await box('.mh-hero');
      expect(told.y).toBeGreaterThan(acts.y + acts.height);
      expect(acts.y + acts.height).toBeLessThanOrEqual(hero.y);
      await expect(page.locator('#screen .mk-msg')).toHaveCount(0);
      await shot(page, 'offer-sent');
      await expect(page.locator('.sw-offer')).toContainText('Your offer is with Michelle');

      // Michelle: too much, one slab and 100 coins
      await as(page, 'Michelle');
      await go(page, 'market-swap');
      const card = page.locator('.sw-offer', { hasText: 'Gandalf has Kannetje Melk for you' });
      await expect(card.locator('[data-side-of=give] .mh-thing')).toHaveCount(2);
      await expect(card.locator('[data-side-of=give] .mh-and')).toContainText('250');
      await shot(page, 'asked');
      await card.locator('[data-wish-counter]').click();
      await expect(page.locator('.tp [data-slab=m1]')).toHaveAttribute('aria-pressed', 'true');   // filled in with what was asked
      await page.locator('.tp [data-slab=m1]').click();
      await page.locator('.tp [data-coin]').fill('100');
      await send(page).click();   // the typed coins go along without Add
      await expect(page.locator('#toast:visible')).toHaveText('Counter sent to Gandalf.');

      await as(page, 'Gandalf');
      await go(page, 'market-swap');
      await page.locator('.sw-offer [data-yes]').click();
      await yes(page);
      await expect(page.locator('#toast:visible')).toContainText('Traded!');
      expect(await have(page)).toEqual({ coins: 3100, slabs: ['g1', 'g3', 'g4', 'm2'] });
      await as(page, 'Michelle');
      expect(await have(page)).toEqual({ coins: 2900, slabs: ['g2', 'm1', 'm3'] });
      expect(errors).toEqual([]);
    });

    test('"You have it" with a yes: done at once, both sides right; a no keeps the card up', async ({ page }) => {
      const errors = await players(page);
      await as(page, 'Michelle');
      await page.evaluate(() => window.MosjesAsks.put({ cardId: 'kannetje-melk', grade: 'any', finish: [], no: 0 }));
      const ask = async () => {
        await as(page, 'Gandalf');
        await go(page, 'market-swap');
        await page.locator('[data-ask]').click();
        await page.locator('.tp [data-slab=g3]').click();   // one more of mine on top
        await page.locator('.tp [data-side=get]').click();
        await page.locator('.tp [data-slab=m1]').click();
        await expect(send(page)).toHaveText('Send: 2 for 1');
        await send(page).click();
        await expect(page.locator('#toast:visible')).toHaveText('Offer sent to Michelle.');
        await as(page, 'Michelle');
        await go(page, 'market-swap');
      };
      await ask();
      await page.locator('[data-wish-no]').click();
      await yes(page);
      await expect(page.locator('#toast:visible')).toHaveText('You said no.');
      await as(page, 'Gandalf');
      await go(page, 'market-swap');
      await expect(page.locator('.mh-ln', { hasText: 'Michelle said no, still up' })).toHaveCount(1);
      await page.locator('[data-unpost]').click();
      await expect(page.locator('#toast:visible')).toContainText('back in your vault');
      await ask();
      await page.locator('[data-wish-yes]').click();
      await yes(page);
      await expect(page.locator('#toast:visible')).toHaveText('Traded! It is in your vault.');
      expect(await have(page)).toEqual({ coins: 3000, slabs: ['g2', 'g3', 'm2', 'm3'] });
      await as(page, 'Gandalf');
      expect(await have(page)).toEqual({ coins: 3000, slabs: ['g1', 'g4', 'm1'] });
      expect(errors).toEqual([]);
    });

    test('Sales: Best sellers this week counts slabs and raw cards in one total', async ({ page }) => {
      const errors = await players(page);
      const mine = await page.evaluate(async () => {
        const M = window.MarketService, a = await M.quickSell('g1'), b = await M.quickSell('g3');
        const raw = await M.sellRaw([0, 1, 2].map((i) => ({ id: 'kannetje-melk', uid: 'Gandalf' + i })));
        return window.MosjesSave.me().coins - 3000;
      });
      await as(page, 'Michelle');
      await page.evaluate(() => window.MarketService.quickSell('m3'));
      await go(page, 'market-history');
      const best = page.locator('.mh-tile[aria-label="Best sellers this week"] li');
      await expect(best).toHaveCount(2);
      await expect(best.nth(0)).toContainText('Gandalf');
      await expect(best.nth(0)).toContainText('2 slabs, 3 raw');
      await expect(best.nth(0)).toContainText(String(mine).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
      await expect(best.nth(1)).toContainText('1 slab');
      await expect(page.locator('.mh-podium li')).toHaveCount(3);
      await shot(page, 'sales');
      expect(errors).toEqual([]);
    });

    test('a slab picker has the search, sort and filters of the Vault', async ({ page }) => {
      const errors = await players(page);
      await go(page, 'market-swap');
      await page.locator('[data-mh-sell]').click();
      await expect(page.locator('.tp [data-slab]')).toHaveCount(4);
      await page.locator('.tp .coll-search input').fill('jisca');
      await expect(page.locator('.tp [data-slab]')).toHaveCount(1);
      await page.locator('.tp .coll-search input').fill('');
      await page.locator('.tp [data-sort=grade]').click();
      await expect(page.locator('.tp [data-slab]').last()).toHaveAttribute('data-slab', 'g4');
      await page.keyboard.press('Escape');
      await expect(page.locator('.tp')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
