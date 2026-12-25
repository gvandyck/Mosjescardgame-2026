// Bench v2: with Zilver in the cabinet, Brons is behind you: it shows in bronze as "Reached", never grey with a price,
// also after the cards that earned it are gone (Coert, 24 Dec 2026: "this trophy can't be bronze"). And The Protector,
// which has no Common version, counts for Brons as a Holo.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-lower-tier
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';

async function open(page, placed, keep) {
  await page.goto(URL);
  await page.evaluate(([tier, all]) => {
    const S = window.MosjesSave; S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000, collection: {}, copies: {} });
      p.slabs = window.MOSJES_DECK.cards.filter((c) => all || !c.foilOnly)
        .map((c, i) => ({ id: 's' + i, cardId: c.id, grade: 8, finish: c.foilOnly ? 'holo' : 'normal', at: 1 }));
      if (tier) p.flex = { trophies: { collection: tier } };
    });
  }, [placed, keep]);
  await page.goto(URL + '#profile');
  await menuButton(page, 'Showcase', 'All trophies');
  await page.locator('.sc-sheet [data-tr-row=collection]').click();
  return page.locator('.sc-sheet .sc-tier');
}

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport, deviceScaleFactor: 2 });

    test('Zilver placed, a card sold since: Brons is Reached, in bronze, without a price', async ({ page }) => {
      const tiers = await open(page, 2, false);
      await expect(tiers.nth(1)).toContainText('Yours');
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' });
      await expect(tiers.nth(0)).toContainText('Reached');
      await expect(tiers.nth(0).locator('.sc-price')).toHaveCount(0);
      await expect(tiers.nth(0).locator('.tr-art.ghost')).toHaveCount(0);
      await expect(tiers.nth(2).locator('.sc-price')).toHaveCount(1);
      await expect(tiers.nth(2).locator('.tr-art.ghost')).toHaveCount(1);
    });

    test('a Holo Protector and every other card as Common: Brons is ready', async ({ page }) => {
      const tiers = await open(page, 0, true);
      await expect(page.locator('.sc-sheet .sc-ready')).toHaveText('Brons is ready.');
      await expect(tiers.nth(0)).toContainText('Any version');
    });
  });
}
