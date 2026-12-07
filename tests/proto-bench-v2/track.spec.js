// Bench v2 "Track" a card in the real browser (Gandalf, 7 Dec 2026): track from All cards, the badge when it is for sale,
// stop from the Tracked row. Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;

test('track a card, see it when it is for sale, stop again', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf');
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = 'market';
  });
  const tile = page.locator('#screen .mk-cell').first();
  await expect(tile).toBeVisible();
  const id = await tile.locator('.mk-tile').getAttribute('data-card');
  await tile.locator('[data-track]').click();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-choose.png' });
  await page.locator('.mk-confirm label', { hasText: 'Loose cards' }).click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(tile.locator('[data-track]')).toHaveText('Tracking');
  await expect(page.locator('.mk-tracked li')).toHaveText(/none for sale/);
  expect(await page.evaluate((c) => window.MosjesTrack.get(c), id)).toEqual({ slabs: true, loose: false, off: [] });

  await page.evaluate((cardId) => {
    const W = window.MosjesMarketWorld, st = W.load();
    st.stock.push({ id: 't1', cardId, grade: 9, finish: 'holo', holo: true, scores: window.MosjesCopies.scoresFor(9, Math.random), cert: 1, at: W.now(), inAt: W.now() });
    W.save(); location.hash = 'collection';
  }, id);
  await expect(page.locator('.dnav a[href="#market"] .trk-dot').first()).toHaveText('1');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-badge.png' });
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('.mk-tracked li.hit')).toHaveText(/1 for sale/);
  await page.locator('.mk-tracked').scrollIntoViewIfNeeded();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-board.png' });
  await page.locator('.mk-tracked [data-card]').click();
  await expect(page.locator('.mk-card-page [data-track]')).toHaveText('Tracking');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-card.png' });
  await page.evaluate(() => { location.hash = 'market'; });
  await page.locator('.mk-tracked [data-untrack]').click();
  await expect(page.locator('.mk-tracked li')).toHaveCount(0);
  await expect(page.locator('.dnav a[href="#market"] .trk-dot')).toHaveCount(0);
  expect(errors).toEqual([]);
});
