// One broken record, written by one player, must never stop everyone else's Market or Auto battle (security fixes,
// 8 Dec 2026). Emulator only: each record is planted straight into the database, as if it were already there.
import { test, expect } from '@playwright/test';
import { wipe, plant, join, go } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });

const slab = (more) => Object.assign({ cardId: 'bodyguard', grade: 9, finish: 'normal', at: Date.now(), inAt: Date.now() }, more);
const TRAP = { toString: 'x', valueOf: 'x' };   // text or a number can't be made of this

async function marketStillWorks(browser, request) {
  await plant(request, 'stock/good', slab({ cardId: 'jeffrey-strongman' }));
  const page = await join(browser, open, 'ann@test.com', 'Ann');
  await go(page, 'market');
  await expect(page.locator('.mk-board .mk-tile').first()).toBeVisible();
  await expect(page.locator('.mk-shelf [data-stockbuy=good]')).toBeVisible();
  expect(page.errors).toEqual([]);
  return page;
}

test('a slab of a card that does not exist does not stop the Market', async ({ browser, request }) => {
  await plant(request, 'stock/bad', slab({ cardId: 'no-such-card' }));
  await marketStillWorks(browser, request);
});

test('a slab with a trap for a name does not stop the Market', async ({ browser, request }) => {
  await plant(request, 'stock/bad', slab({ rival: 'bot:npc-max', rivalName: TRAP, takeAt: Date.now() + 36e5 }));
  await marketStillWorks(browser, request);
});

test('a listing and a sale full of nonsense do not stop the Market', async ({ browser, request }) => {
  await plant(request, 'listings/bad', { status: 'open', seller: 'someone', sellerName: 'M', price: 100, ends: Date.now() + 36e5, slab: { cardId: 'no-such-card', grade: 9 } });
  await plant(request, 'sales/Sbad', { kind: 'market', ref: 'bad', t: Date.now(), price: 1, buyer: 'bot:npc-max', buyerName: TRAP, cardId: 'bodyguard', grade: 9 });
  const page = await marketStillWorks(browser, request);
  await go(page, 'market-history');
  await expect(page.locator('.mk-loading')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('a broken list of Daily Deals does not stop the Market', async ({ browser, request }) => {
  await plant(request, 'market/world', { v: 1, heat: {}, offset: 0, lastTick: Date.now(), bots: false, dealIds: 5, trendPlan: { week: 'x', times: 5 } });
  await marketStillWorks(browser, request);
});

test('a broken card count does not stop the Market', async ({ browser, request }) => {
  await plant(request, 'benchSupply/mal', { counts: { 'bodyguard|normal': TRAP }, updatedAt: Date.now() });
  await marketStillWorks(browser, request);
});

test('broken decks are left out of Auto battle, and the good one stays', async ({ browser, request }) => {
  const deck = (name, cards) => ({ name, deckName: 'Deck', cards, size: 1, updatedAt: Date.now() });
  await plant(request, 'benchDecks/trap', deck('Trap', { bodyguard: TRAP }));
  await plant(request, 'benchDecks/ghost', deck('Ghost', { 'no-such-card': 5, 'jeffrey-strongman': 1 }));
  await plant(request, 'benchDecks/nomosje', deck('Nomosje', { 'energy-physical': 20 }));   // the redraw never ends
  await plant(request, 'benchDecks/heap', deck('Heap', { 'jeffrey-strongman': 1, 'energy-physical': 1000000000 }));
  await plant(request, 'benchDecks/good', deck('Goodie', { 'jeffrey-strongman': 2, 'energy-physical': 20 }));
  const page = await join(browser, open, 'ann@test.com', 'Ann');
  await go(page, 'autobattle');
  await expect(page.locator('.ab-opp.friend')).toHaveCount(1);
  await expect(page.locator('.ab-opp.friend')).toContainText('Goodie');
  expect(page.errors).toEqual([]);
});
