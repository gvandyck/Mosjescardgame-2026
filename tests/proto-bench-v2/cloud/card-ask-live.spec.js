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
  await a.locator('#screen [data-ask-new]').click({ timeout: 20000 });
  await a.locator('[data-ask-card="ming-natural"]').click();
  await a.locator('[data-ask-grade="10"]').click();
  await a.locator('[data-ask-no]').fill('2');
  await yes(a);
  await expect(a.locator('#screen .mk-banner.ask')).toContainText('Grade 10 · No. 2', { timeout: 20000 });
  expect(await asks(request)).toBe(1);
  /* A second one takes a place of its own (swapAsks/{uid}_2). */
  expect(await a.evaluate(() => MosjesAsks.put({ cardId: 'kannetje-melk', grade: 'raw', finish: ['holo', 'wavey'], no: 0 }).then((r) => r.error || 'ok'))).toBe('ok');
  expect(await asks(request)).toBe(2);

  await b.goto(URL);
  await expect(b.locator('#screen .mk-banner.ask')).toHaveCount(2, { timeout: 30000 });
  const bar = b.locator('#screen .mk-banner.ask', { hasText: 'Ming' });
  await expect(bar).toContainText('Gandoe is looking for Ming · The Natural', { timeout: 30000 });
  await bar.click();
  await b.locator('#screen [data-slab=c2]').click();
  await b.locator('#screen [data-go-swap]').click();
  await yes(b);
  await expect(b.locator('.mk-msg')).toContainText('It is up for trade.', { timeout: 20000 });

  await expect(a.locator('#screen section[aria-label="Found for you"] .sw-tile')).toContainText('from Coert', { timeout: 20000 });
  await a.locator('#screen .mk-banner.ask', { hasText: 'Ming' }).locator('[data-ask-drop]').click();
  await expect(a.locator('#screen .mk-banner.ask', { hasText: 'Ming' })).toHaveCount(0, { timeout: 20000 });
  expect(await asks(request)).toBe(1);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});
