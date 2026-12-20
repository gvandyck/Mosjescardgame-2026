// Gandalf, 20 Dec 2026: the population report, like PSA's Population tab (js/market/pop.js, js/app/pop-ui.js).
// How many slabs of a card exist across all players, per version and grade. Counted when a grade is REVEALED (never when it
// is sent: that would give the grade away) and when the Market makes a slab. Online: cloud/pop-rules.cloud.mjs.
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'proto-bench-v2/slab-population\.spec'
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

const ID = 'kannetje-melk';
/* Sends one Kannetje Melk of `grade` in `finish` with the game's own send; returns the id at the grader. */
async function send(page, grade, finish) {
  return page.evaluate(async ([id, grade, finish]) => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    if (!S.me()) { S.create('Gandalf'); S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); }
    S.changeMe((p) => {
      p.coins = 10000;
      C.add(p, id, finish);
      const list = p.copies[id];
      list[list.length - 1].scores = C.scoresFor(grade, Math.random);
    });
    return (await window.MosjesSlabs.send(id, S.me().copies[id].length - 1)).sent.id;
  }, [ID, grade, finish]);
}
const reveal = (page, sentId) => page.evaluate(async (sid) => { window.MosjesSlabs.rush(sid); return window.MosjesSlabs.reveal(sid); }, sentId);
const pop = (page, version) => page.evaluate(async ([id, v]) => {
  const r = window.MosjesPop.of((await window.MarketService.pop()).cards, id, v);
  return { total: r.total, tens: r.tens, rows: r.rows };
}, [ID, version]);

test('a grade counts when it is revealed, not when it is sent', async ({ page }) => {
  await page.goto(URL);
  const sid = await send(page, 8, 'normal');
  expect((await pop(page, 'normal')).total).toBe(0);   // at the grader: nobody can read the grade off the numbers
  await reveal(page, sid);
  expect(await pop(page, 'normal')).toEqual({ total: 1, tens: 0, rows: [{ grade: 8, n: 1 }] });
});

test('the slab page shows only the grade 10s per finish, its own finish marked', async ({ page }) => {
  await page.goto(URL);
  await reveal(page, await send(page, 10, 'holo'));
  await reveal(page, await send(page, 9, 'holo'));
  await reveal(page, await send(page, 10, 'normal'));
  await reveal(page, await send(page, 10, 'normal'));
  const ten = await page.evaluate(() => window.MosjesSave.me().slabs.find((s) => s.grade === 10 && s.finish === 'holo').id);
  await page.evaluate((id) => window.MosjesSlabs.open(id), ten);
  const box = page.locator('.pop-box');
  await expect(box.locator('h3')).toHaveText('Grade 10s');
  const chips = await box.locator('.pop-tens li').evaluateAll((l) => l.map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
  expect(chips).toEqual(['COMMON 2', 'HOLO 1', 'CONFETTI 0', 'WAVEY 0', 'FUZZY 0']);
  await expect(box.locator('li.here')).toContainText('Holo');
  await expect(box.locator('.pop-tile, .pop-row')).toHaveCount(0);   // no tiles or bars any more (Gandalf: too confusing)
  if (SHOTS) { await page.waitForTimeout(800); await box.scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + '/slab-population-1920.png' }); }
  await page.setViewportSize({ width: 390, height: 844 });
  const fits = await box.evaluate((el) => el.scrollWidth <= el.clientWidth);
  expect(fits).toBe(true);
  if (SHOTS) { await box.scrollIntoViewIfNeeded(); await page.screenshot({ path: SHOTS + '/slab-population-phone.png' }); }
});

test('a slab the Market makes is counted too', async ({ page }) => {
  await page.goto(URL);
  await send(page, 7, 'normal');   // a player, nothing revealed
  const r = await page.evaluate(async () => {
    const before = (await window.MarketService.pop()).cards;
    const { deals } = await window.MarketService.getWeeklyDeals();
    const slab = (await window.MarketService.buyDeal(deals[0].id)).slab;
    const after = (await window.MarketService.pop()).cards, P = window.MosjesPop, v = P.version(slab);
    return { before: P.of(before, slab.cardId, v).total, after: P.of(after, slab.cardId, v).total };
  });
  expect(r.after).toBe(r.before + 1);
});

test('the Collection card pop-up says how many are slabbed by all players', async ({ page }) => {
  await page.goto(URL);
  await reveal(page, await send(page, 10, 'normal'));
  await reveal(page, await send(page, 9, 'normal'));
  await page.evaluate((id) => { window.MosjesSave.changeMe((p) => { window.MosjesCopies.add(p, id, 'normal'); }); window.Shell.go('collection'); }, ID);
  await page.locator('#screen [data-card="' + ID + '"]').first().click();
  await expect(page.locator('.coll-view .pop-line')).toHaveText('Grade 10s: Common 1');
});

test('the Market\'s Look closer shows the population', async ({ page }) => {
  await page.goto(URL);
  await reveal(page, await send(page, 9, 'normal'));
  await page.evaluate(() => window.MosjesMarketLook.open(window.MosjesSave.me().slabs[0], { title: 'Market' }));
  await expect(page.locator('.mk-look .pop-box li.here')).toHaveText(/Common\s*0/);
});

test('a slab the one-time recount already counted is never counted again', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const P = window.MosjesPop, s = { cardId: 'gym', grade: 9.5, finish: 'vissa', cert: 40 };
    return { old: P.counts({ upTo: 40 }, s), fresh: P.counts({ upTo: 39 }, s), version: P.version(s), entry: P.added({ wavey: { '9.5': 2 } }, s) };
  });
  expect(r).toEqual({ old: false, fresh: true, version: 'wavey', entry: { wavey: { '9.5': 3 } } });
});
