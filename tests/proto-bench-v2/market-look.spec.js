// Bench v2 Slab Market: "Look closer" (Gandalf, 3 Dec: "click each card like we have in Collection, before I buy/trade").
// Tap a Weekly Deal, a Market slab or a Trade-offer slab: it opens big with its grade report; Buy inside runs the same flow; Esc closes.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-look   (SHOT_DIR=<folder> for a screenshot)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 } });

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf');
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;   // only the slabs this spec puts there: no traders' boosters
    S.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 30000;
      const mk = (id, cardId, grade) => ({ id, cardId, grade, finish: 'normal', holo: false, scores: C.scoresFor(grade, Math.random), cert: 1, at: 1 });
      p.slabs = [mk('a', 'kannetje-melk', 9), mk('b', 'gandoe-cloude-wizard', 8.5)];
      p.slabVault = { featured: 'a', open: null, cert: 2 };
    });
  });
  return errors;
}

test('a Daily Deal opens big with its grade report; Buy inside goes to the same confirm; Esc closes', async ({ page }) => {
  const errors = await seeded(page);
  await page.evaluate(() => { location.hash = 'market-deals'; });
  const deal = page.locator('#screen .mk-t-deal').first();   // the Today card (20 Dec)
  await deal.click();
  const look = page.locator('.mk-look');
  await expect(look).toBeVisible();
  await expect(look.locator('.report .part')).toHaveCount(4);
  await expect(look).toContainText('Daily Deal');
  if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/market-look-1920.png' });
  await page.keyboard.press('Escape');
  await expect(look).toHaveCount(0);
  await deal.click();
  await look.locator('[data-look=go]').click();
  await expect(page.locator('.mk-confirm')).toBeVisible();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('#screen .mk-msg')).toContainText('Bought!');
  expect(errors).toEqual([]);
});

test('a Market slab on the card page and both sides of a Trade offer open big too', async ({ page }) => {
  const errors = await seeded(page);
  await page.evaluate(() => window.MarketService.quickSell('b'));
  await page.evaluate(() => window.MosjesMarketScreens.open('gandoe-cloude-wizard'));
  await page.locator('#screen [data-lookoffer^="stock:"]').click();
  await expect(page.locator('.mk-look')).toContainText(/Sold by (the Market|Trader)/);   // traders can afford it now that they pay less
  await expect(page.locator('.mk-look [data-look=go]')).toContainText('Buy');
  await page.locator('.mk-look [data-look=close]').first().click();
  await expect(page.locator('.mk-look')).toHaveCount(0);
  await page.evaluate(() => { location.hash = 'market-trades'; });
  await page.locator('#screen [data-side-of=get] [data-look]').first().click();
  await expect(page.locator('.mk-look')).toContainText('Trades');
  await page.locator('.mk-look').click({ position: { x: 5, y: 5 } });   // the backdrop closes it
  await expect(page.locator('.mk-look')).toHaveCount(0);
  await page.locator('#screen [data-side-of=give] [data-look]').first().click();
  await expect(page.locator('.mk-look')).toContainText('Trades');
  expect(errors).toEqual([]);
});
