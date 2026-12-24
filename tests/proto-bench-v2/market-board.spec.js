// Bench v2 Market board, direction B (Gandalf, 20 Dec 2026): the Today card and All cards with kind tabs, subtype chips,
// friend faces, search and the Filters sheet. Phone (390) by default; one desktop check.
// Run: BENCH_PORT=5592 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/market-board.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const DESK = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };

async function seeded(page, extra) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((x) => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld;
    S.reset(); W.reset(); S.create('Gandalf');
    const cfg = window.MosjesMarketConfig;
    cfg.swing.amount = 0; cfg.npcs.boosterEveryDays = 1e9; cfg.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; });
    const st = W.load();
    st.stock.push({ id: 'prime1', cardId: 'coert-tech-savant', grade: 10, finish: 'holo', holo: true, scores: C.scoresFor(10, Math.random), cert: 90002, at: 1, inAt: 1 });
    st.stock.push({ id: 'cheap1', cardId: 'kannetje-melk', grade: 9.5, finish: 'normal', holo: false, scores: C.scoresFor(9.5, Math.random), cert: 90003, at: 1, inAt: 1 });
    W.save();
    if (x) window.eval(x);
  }, extra || '');
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('.mk-today')).toBeVisible();
  return errors;
}
const kindCount = async (page, k) => +(await page.locator('[data-kind="' + k + '"] em').textContent());
const shown = async (page) => +((await page.locator('.mk-count').textContent()).match(/\d+/)[0]);

test('the board has Today and All cards; no loose, shelf or players rows and no separate banners', async ({ page }) => {
  const errors = await seeded(page);
  await expect(page.locator('.mk-today h2')).toHaveText('Today');
  await expect(page.locator('.mk-today-clock')).toContainText('New deals in');
  await expect(page.locator('.mk-t-dhd, .mk-flag-ic.up')).toHaveCount(0);   // 21 Dec: no Daily Deals heading, no riser row
  await expect(page.locator('.mk-t-deal')).toHaveCount(3);
  await expect(page.locator('.mk-t-deal .btn, .mk-t-prime .btn')).toHaveCount(0);   // no Buy buttons on the Today card
  for (const gone of ['.mk-loose', '.mk-shelf', '.mk-players', '.mk-banner.trend', '.mk-banner.hot', '.mk-banner.trader', '.mk-fold', '.mk-mine', '.mk-away'])
    await expect(page.locator('.market-page ' + gone)).toHaveCount(0);
  // no help text under or beside a section title (Gandalf, 21 Dec); Today's went on 24 Dec
  await expect(page.locator('.mk-today-hd small')).toHaveCount(0);
  await expect(page.locator('.mk-board > .mk-hd small, .mk-from .mk-hd small')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('kind tabs count every card, and the counts add up; subtype chips change per kind', async ({ page }) => {
  await seeded(page);
  const all = await kindCount(page, 'all');
  let sum = 0;
  for (const k of ['mosje', 'piecie', 'snelle', 'place', 'energy']) sum += await kindCount(page, k);
  expect(sum).toBe(all);
  await page.locator('[data-kind=mosje]').click();
  await expect(page.locator('.mk-chips').first()).toContainText('Physical');
  await expect(page.locator('.mk-chips').first()).toContainText('Creative');
  expect(await shown(page)).toBe(await kindCount(page, 'mosje'));
  await page.locator('[data-sub=Digital]').click();
  const digital = +(await page.locator('[data-sub=Digital] em').textContent());
  expect(await shown(page)).toBe(digital);
  expect(await kindCount(page, 'mosje')).toBe(sum - (await kindCount(page, 'piecie')) - (await kindCount(page, 'snelle')) - (await kindCount(page, 'place')) - (await kindCount(page, 'energy')));   // a chip never changes the tab counts
  await page.locator('[data-kind=energy]').click();
  await expect(page.locator('.mk-chips').first()).toContainText('Special Energy');
  await page.locator('[data-kind=place]').click();
  await expect(page.locator('.mk-chips').first()).toContainText('Boost attacks');
  await expect(page.locator('.mk-chips').first()).toContainText('Less damage');
});

test('Piecies: Tool shows a second row; a card with three subtypes counts under each', async ({ page }) => {
  await seeded(page);
  await page.locator('[data-kind=piecie]').click();
  for (const s of ['Substance', 'Tool', 'Food', 'Trick', 'Attack', 'Gear (not a tool)']) await expect(page.locator('.mk-chips').first()).toContainText(s);
  await expect(page.locator('.mk-chips-2')).toHaveCount(0);
  await page.locator('[data-q]').fill('Malibu');
  await expect(page.locator('.mk-count')).toHaveText('1 card');
  for (const s of ['substance', 'tool', 'food']) await expect(page.locator('[data-sub=' + s + '] em')).toHaveText('1');
  await page.locator('[data-sub=tool]').click();
  await expect(page.locator('.mk-chips-2')).toContainText('All tools');
  await expect(page.locator('[data-tool=food] em')).toHaveText('1');
  await page.locator('[data-tool=pet]').click();
  await expect(page.locator('.mk-empty')).toBeVisible();   // Malibu Cola is no pet
  await page.locator('[data-clear=q]').click();
  expect(await shown(page)).toBe(+(await page.locator('[data-tool=pet] em').textContent()));
  await expect(page.locator('.mk-tile[data-card=tony]')).toBeVisible();   // Tony is a pet
});

test('friend faces: tap Michelle to see only her cards (Tuk is Michelle), tap again to clear', async ({ page }) => {
  await seeded(page);
  await page.locator('[data-kind=mosje]').click();
  const face = page.locator('.mk-face[data-friend=Michelle]');
  const n = +(await face.locator('em').textContent());
  await face.click();
  await expect(face).toHaveAttribute('aria-pressed', 'true');
  expect(await shown(page)).toBe(n);
  await expect(page.locator('.mk-tile[data-card=tuk-healing-spirit]')).toBeVisible();
  await expect(page.locator('.mk-active')).toContainText('Michelle');
  await page.locator('.mk-face[data-friend=Michelle]').click();
  expect(await shown(page)).toBe(await kindCount(page, 'mosje'));
});

test('the Filters sheet counts live and only applies on Show; slabs and loose copies show on the tile', async ({ page }) => {
  await seeded(page, "window.MosjesSave.changeMe((p) => { window.MosjesCopies.add(p, 'protein-shake', 'normal'); });");
  // a loose copy for sale: sell one raw to the Market (js/app/sell-raw.js path, through the service)
  await page.evaluate(async () => { const p = window.MosjesSave.me(), c = window.MosjesCopies.list(p, 'protein-shake')[0]; await window.MarketService.sellRaw([{ id: 'protein-shake', uid: c.uid }]); location.hash = 'dashboard'; });
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('.mk-today')).toBeVisible();
  await page.locator('[data-filters]').click();
  const sheet = page.locator('.mk-fsheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-fs=show]')).toHaveText('Show ' + (await shown(page)) + ' cards');
  await sheet.locator('[data-opt="sale|slab"]').click();
  await expect(sheet.locator('[data-fs=show]')).toHaveText('Show 2 cards');   // the two slabs the Market holds
  expect(await shown(page)).toBeGreaterThan(2);   // nothing applied yet
  await sheet.locator('[data-fs=show]').click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.mk-count')).toHaveText('2 cards');
  await expect(page.locator('[data-fcount]')).toHaveText('1');
  await expect(page.locator('.mk-cell:has([data-card=kannetje-melk]) .mk-tags')).toContainText('1 slab');
  await page.locator('[data-filters]').click();
  await sheet.locator('[data-opt="sale|loose"]').click();
  await sheet.locator('[data-opt="grade|10"]').click();
  await expect(sheet.locator('[data-fs=show]')).toHaveText('Show 0 cards');   // loose copies have no grade
  await sheet.locator('[data-opt="grade|any"]').click();
  await sheet.locator('[data-fs=show]').click();
  await expect(page.locator('.mk-cell:has([data-card=protein-shake]) .mk-tags')).toContainText('1 loose');
  await page.locator('.mk-active [data-clear=all]').click();
  expect(await shown(page)).toBe(await kindCount(page, 'all'));
});

test('Today: tap the Prime slab or a deal → the Look dialog → Buy', async ({ page }) => {
  const errors = await seeded(page);
  await expect(page.locator('.mk-t-prime')).toContainText('Coert');
  // less text (Gandalf, 24 Dec): another slab takes the spot after a buy, so it is never "the only one"
  await expect(page.locator('.mk-today')).not.toContainText('only one');
  await expect(page.locator('.mk-today-hd')).not.toContainText('highlights');
  await page.locator('.mk-t-prime').click();
  const look = page.locator('.mk-look');
  await expect(look).toContainText('Prime slab');
  await expect(look).not.toContainText('only one');
  await look.locator('[data-look=go]').click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('.mk-msg')).toContainText('Bought');
  expect(await page.evaluate(() => window.MosjesSave.me().slabs.some((s) => s.cardId === 'coert-tech-savant' && s.grade === 10))).toBe(true);

  const deal = page.locator('.mk-t-deal').first();
  const id = (await deal.getAttribute('data-today')).slice(5);
  await deal.click();
  await expect(look).toContainText('Daily Deal');
  await expect(look).toContainText('Market price · first come, first served');
  await look.locator('[data-look=go]').click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(page.locator('.mk-msg')).toContainText('Bought');
  await expect(page.locator('.mk-t-deal[data-today="deal:' + id + '"]')).toContainText('Sold to you');
  expect(errors).toEqual([]);
});

test('the trending row: Show filters All cards to that friend', async ({ page }) => {
  await seeded(page, "const W = window.MosjesMarketWorld, s = W.load(); s.trending = { friend: 'Gandoe', starts: 0, ends: W.now() + 864e5 }; W.save();");
  const row = page.locator('.mk-flag', { hasText: 'is trending' });
  await expect(row).toContainText('Gandoe is trending');
  await row.locator('[data-trendshow]').click();
  await expect(page.locator('.mk-face[data-friend=Gandoe]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.mk-tile[data-card=gandoe-destroyer]')).toBeVisible();
  await expect(page.locator('.mk-tags .hot').first()).toHaveText('×1.5');
});

test.describe('desktop 1280', () => {
  test.use(DESK);
  test('Today: the Prime slab beside three deals that line up; 24 tiles then Show more', async ({ page }) => {
    await seeded(page);
    const prime = await page.locator('.mk-t-prime').boundingBox(), deals = await page.locator('.mk-t-deals').boundingBox();
    expect(prime.x + prime.width).toBeLessThanOrEqual(deals.x);
    const tops = await page.locator('.mk-t-deal .mk-t-dname').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    await expect(page.locator('.mk-grid .mk-cell')).toHaveCount(24);
    await page.locator('[data-more]').click();
    await expect(page.locator('.mk-grid .mk-cell')).toHaveCount(48);
  });
});
