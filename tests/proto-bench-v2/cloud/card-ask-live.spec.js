// Bench v2 "Ask for a card" online (26 Dec 2026): real accounts on the Firebase emulator, the real rules. One player asks, the
// other sees the banner, offers the card, it is found; the ask is a document of its own and saves are only touched by the swap.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { URL, DOCS, OWNER, wipe, join, saved, go } from './emu.js';

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(({ request }) => wipe(request));
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();
const asks = async (request) => ((await (await request.get(DOCS + '/swapAsks', { headers: OWNER })).json()).documents || []).length;

test('ask, banner with the other player, offer, found, taken down', async ({ browser, request }) => {
  const a = await join(browser, open, 'gandoe@test.nl', 'Gandoe'), b = await join(browser, open, 'coert@test.nl', 'Coert');
  /* The free signature every account gets shows as a present on the next visit: open it, close it. */
  for (const x of [a, b]) await x.addLocatorHandler(x.locator('.gift-pop'), () => x.keyboard.press('Escape'), { noWaitAfter: true });
  await b.evaluate(() => MosjesSave.changeMe((p) => { p.slabs = [{ id: 'c2', cardId: 'ming-natural', grade: 10, finish: 'dubbel', holo: true, cert: 617, at: 1, topper: { no: 2, of: 2 },
    scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } }]; }));
  await saved(b);

  await go(a, 'market-swap');
  await a.locator('#screen [data-mh-ask]').click({ timeout: 20000 });
  await a.locator('[data-ask-card="ming-natural"]').click();
  await a.locator('[data-ask-grade="10"]').click();
  await a.locator('[data-ask-no]').fill('2');
  await yes(a);
  await expect(a.locator('#screen .mh-ln:has([data-ask-drop])')).toContainText('Grade 10 · No. 2', { timeout: 20000 });
  expect(await asks(request)).toBe(1);
  /* A second one takes a place of its own (swapAsks/{uid}_2). */
  expect(await a.evaluate(() => MosjesAsks.put({ cardId: 'kannetje-melk', grade: 'raw', finish: ['holo', 'wavey'], no: 0 }).then((r) => r.error || 'ok'))).toBe('ok');
  expect(await asks(request)).toBe(2);

  await b.evaluate(() => window.MosjesVotes.see('vote'));   // "Nice or Ice?" takes one of the two places until you opened it
  await b.goto(URL);
  await expect(b.locator('#screen .mk-banner.ask')).toHaveCount(2, { timeout: 30000 });
  const bar = b.locator('#screen .mk-banner.ask', { hasText: 'Ming' });
  await expect(bar).toContainText('Gandoe is looking for Ming · The Natural', { timeout: 30000 });
  await bar.click();
  await expect(b.locator('.tp [data-slab=c2]')).toHaveAttribute('aria-pressed', 'true');
  await b.locator('.tp .tp-acts .primary').click();
  await expect(b.locator('#toast:visible')).toContainText('It is up for trade.', { timeout: 20000 });

  await expect(a.locator('#screen .mh-ln', { hasText: 'you asked for it' })).toContainText('Coert trades this', { timeout: 20000 });
  await a.locator('#screen .mh-ln', { hasText: 'You want this, Grade 10' }).locator('[data-ask-drop]').click();
  await expect(a.locator('#screen .mh-ln', { hasText: 'You want this, Grade 10' })).toHaveCount(0, { timeout: 20000 });
  expect(await asks(request)).toBe(1);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});

// "You have it" with what you want for it (Gandalf, 30 Dec 2026): Coert asks for a slab of Gandoe and 200 coins at once, and adds
// one of his own. Gandoe says yes; Coert's game finishes it by itself. Every slab and coin ends in exactly one place.
test('you have it, for one of their slabs and coins; they say yes and it is done by itself; Best sellers counts online', async ({ browser, request }) => {
  const a = await join(browser, open, 'gandoe@test.nl', 'Gandoe'), b = await join(browser, open, 'coert@test.nl', 'Coert');
  const refused = [];
  for (const x of [a, b]) {
    await x.addLocatorHandler(x.locator('.gift-pop'), () => x.keyboard.press('Escape'), { noWaitAfter: true });
    x.on('console', (m) => { if (/permission|PERMISSION/.test(m.text())) refused.push(m.text()); });
  }
  const give = (page, list) => page.evaluate((l) => MosjesSave.changeMe((p) => { p.coins = 3000; p.slabs = l.map(([id, cardId, cert]) => ({ id, cardId, grade: 9, finish: 'normal', holo: false, cert, at: 1, scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 3 } })); }), list);
  await give(a, [['a1', 'gandoe-destroyer', 1], ['a2', 'jisca-maestro', 2]]); await saved(a);
  await give(b, [['b1', 'ming-natural', 11], ['b2', 'kannetje-melk', 12], ['b3', 'dikke-jonko', 13]]); await saved(b);
  expect((await a.evaluate(() => MosjesAsks.put({ cardId: 'ming-natural', grade: 'any', finish: [], no: 0 }))).error).toBeUndefined();

  await b.goto(URL);
  await expect(b.locator('body')).toHaveAttribute('data-route', 'dashboard', { timeout: 20000 });
  await go(b, 'market-swap');
  await b.locator('#screen [data-ask]').click({ timeout: 30000 });
  await b.locator('.tp [data-slab=b2]').click();
  await b.locator('.tp [data-side=get]').click();
  await b.locator('.tp [data-slab=a1]').click({ timeout: 20000 });
  await b.locator('.tp [data-coin]').fill('200');
  await b.locator('.tp .tp-acts .primary').click();
  await expect(b.locator('#toast:visible')).toHaveText('Offer sent to Gandoe.', { timeout: 20000 });
  await saved(b);

  await go(a, 'market-swap');
  const card = a.locator('.sw-offer', { hasText: 'Coert has Ming' });
  await expect(card.locator('[data-side-of=give] .mh-and')).toContainText('200', { timeout: 30000 });
  await card.locator('[data-wish-yes]').click();
  await yes(a);
  await expect(a.locator('#toast:visible')).toContainText('You said yes', { timeout: 20000 });
  const has = (page) => page.evaluate(() => { const p = MosjesSave.me(); return [p.coins, ...p.slabs.map((s) => s.cert).sort((x, y) => x - y)]; });
  await expect.poll(() => has(b), { timeout: 40000 }).toEqual([3200, 1, 13]);
  await expect.poll(() => has(a), { timeout: 40000 }).toEqual([2800, 2, 11, 12]);

  /* A sale to the Market is counted for everyone to see. */
  expect((await b.evaluate(() => MarketService.quickSell('b3'))).error).toBeUndefined();
  await expect.poll(() => a.evaluate(async () => (await MarketService.getWeekSales()).map((x) => [x.name, x.slabs, x.raw])), { timeout: 20000 }).toEqual([['Coert', 1, 0]]);
  expect(refused).toEqual([]);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});
