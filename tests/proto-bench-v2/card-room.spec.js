// Bench v2: the card counter on the screens (Gandalf, 16 Dec 2026). The sum itself: card-room.test.ts.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-room   (SHOTS=<folder> also saves every picture)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [[1920, 1080], [412, 915], [360, 740]];
const num = (n) => n.toLocaleString('en-GB');

/* A player with about n loose cards; then the real limit, or room for `left` more cards. */
async function player(page, n, left = null, packs = {}) {
  await page.goto(URL);
  await page.evaluate((count) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Counter');
    window.MosjesSave.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 5000;
      const ids = window.MOSJES_DECK.cards.filter((c) => !c.foilOnly).map((c) => c.id);
      for (let i = 0; i < count; i++) window.MosjesCopies.add(p, ids[i % ids.length], i % 9 ? 'normal' : 'holo');
      ids.forEach((id) => { p.seen[id] = true; });
    });
  }, n);
  await go(page, '#collection');   // the first visit writes a new player's level record (xp) and deck once
  await expect.poll(() => page.evaluate(() => { const p = window.MosjesSave.me(); return !!(p.xp && p.deck); })).toBe(true);
  await go(page, '#dashboard');
  await page.evaluate((pk) => { window.MosjesSave.changeMe((p) => { p.packs = pk; }); }, packs);   // not the free boosters of its levels
  if (left !== null) await page.evaluate((k) => { const S = window.MosjesStore; S.saveMax = S.saveSize() + k * 150 + 100; }, left);
}
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const shot = (page, name) => (process.env.SHOTS ? page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }) : null);
async function tidy(page, sel) {
  const r = await page.evaluate((s) => ({
    page: document.documentElement.scrollWidth - innerWidth,
    cut: [...document.querySelectorAll(s)].filter((e) => e.scrollWidth > e.clientWidth + 1).length
  }), sel);
  expect(r).toEqual({ page: 0, cut: 0 });
}

const STATES = [['small', 45, null], ['large', 6000, null], ['nearly', 6000, 145], ['full', 6000, 0]];
for (const [w, h] of SIZES) {
  for (const [name, n, left] of STATES) {
    test(name + ' at ' + w, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width: w, height: h }, deviceScaleFactor: w > 1000 ? 1 : 2, isMobile: w < 1000, hasTouch: w < 1000 });
      const page = await ctx.newPage();
      await player(page, n, left, { 'obby-crew': 2 });
      for (const [screen, where] of [['collection', '.coll-counts'], ['store', '.shop-side']]) {
        await go(page, '#' + screen);
        await expect(page.locator('body')).toHaveAttribute('data-route', screen);
        const line = page.locator(where + ' .card-room'), c = await page.evaluate(() => window.MosjesStore.cards());
        await expect(line).toHaveText(num(n) + ' / ' + num(c.max) + ' total cards' + (c.near ? ' + 10 in unopened packs' : ''));
        await expect(page.locator('.mk-banner.space')).toHaveCount(c.near ? 1 : 0);
        if (name === 'nearly') await expect(page.locator('.mk-banner.space b')).toHaveText('Room for 135 more cards');   // 2 packs wait
        if (name === 'nearly') await expect(page.locator('.mk-banner.space span')).toContainText('Plus your unopened packs.');
        if (name === 'full') await expect(page.locator('.mk-banner.space.full')).toContainText('No room for more cards');
        await tidy(page, '.card-room, .mk-banner.space, .coll-counts .count');
        await page.waitForTimeout(400);
        await shot(page, screen + '-' + name + '-' + w);
      }
      await go(page, '#packs');
      await expect(page.locator('.rip-status')).toHaveText({ nearly: 'Room for 145 more cards', full: 'Save almost full: sell some cards' }[name] || '');
      await page.waitForTimeout(400);
      if (left !== null) await shot(page, 'packs-' + name + '-' + w);
      await ctx.close();
    });
  }
}

test('unopened packs that need the last space say so', async ({ page }) => {
  await player(page, 60, 52, { 'obby-crew': 10 });
  await go(page, '#collection');
  await expect(page.locator('.mk-banner.space.full b')).toHaveText('Your unopened packs need the last space');
});

/* Gandalf, 27 Dec 2026: the counter read 3,924 / 6,210 while the Shop said full. The packs that keep the difference are named. */
for (const [w, h] of SIZES) {
  test('the counter and the Shop name the cards in your unopened packs at ' + w, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await player(page, 3924, 2286, { 'obby-crew': 450 });
    for (const [screen, where] of [['collection', '.coll-counts'], ['store', '.shop-side']]) {
      await go(page, '#' + screen);
      await expect(page.locator(where + ' .card-room')).toHaveText('3,924 / 6,210 total cards + 2,250 in unopened packs');
      await tidy(page, '.card-room, .mk-banner.space, .coll-counts .count');
      await page.waitForTimeout(400);
      await shot(page, screen + '-waiting-' + w);
    }
    expect(await page.evaluate(() => window.MosjesStore.buy('obby-crew', 8).error)).toBe('Your save only has room for 7 more.');
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.packs['obby-crew'] = 460; }));
    expect(await page.evaluate(() => window.MosjesStore.buy('obby-crew', 1).error)).toBe('Your unopened packs need the last space: sell some cards');
  });
}

test('tapping the bar: Sell bulk in the Collection, the Collection from the Shop; selling clears it', async ({ page }) => {
  await player(page, 1500, 20);
  await go(page, '#store');
  await page.locator('.mk-banner.space').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'collection');
  await page.locator('.mk-banner.space').click();
  await page.locator('[data-c=yes]').click();
  await expect(page.locator('.sell-done')).toContainText('Sold');
  await expect(page.locator('.mk-banner.space')).toHaveCount(0);
  const c = await page.evaluate(() => window.MosjesStore.cards());
  expect(c.owned).toBeLessThan(1500);
  await expect(page.locator('.coll-counts .card-room')).toHaveText(num(c.owned) + ' / ' + num(c.max) + ' total cards');
});
