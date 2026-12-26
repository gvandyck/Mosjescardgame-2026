// The deck a friend fights in Auto battle is the one you have now (Gandalf, 24 Dec 2026: "i saw west had 249 cards in his
// deck while he says he has 0"). The published copy only ever grew: a card taken out stayed in it, and an empty deck was
// never put online at all. Emulator only.
import { test, expect } from '@playwright/test';
import { wipe, plant, join, go, DOCS, OWNER } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });

/* A player's published deck, straight from the database: { cards, size, wins }. */
async function online(request, uid) {
  const res = await request.get(DOCS + '/benchDecks/' + uid, { headers: OWNER });
  if (!res.ok()) return null;
  const f = (await res.json()).fields, cards = {};
  Object.entries((f.cards.mapValue && f.cards.mapValue.fields) || {}).forEach(([k, v]) => { cards[k] = +v.integerValue; });
  return { cards, size: +f.size.integerValue, wins: +((f.wins || {}).integerValue || 0) };
}
const uidOf = (page) => page.evaluate(() => MosjesSave.cloud.uid());
const mine = (page) => page.evaluate(() => MosjesDeck.counts(MosjesSave.me()));
const keep = (page, n) => page.evaluate((k) => { MosjesSave.changeMe((p) => { p.deck = p.deck.slice(0, k); }); }, n);
const row = (page, name) => page.locator('.ab-opp.friend', { hasText: name });

test('cards you take out leave the published deck too, without going Home; the record stays', async ({ browser, request }) => {
  const west = await join(browser, open, 'west@test.com', 'Westie'), uid = await uidOf(west);
  await expect.poll(async () => (await online(request, uid) || {}).cards).toEqual(await mine(west));
  await west.evaluate(() => { const a = MosjesSave.cloud.api(); return a.fs.updateDoc(a.fs.doc(a.db, 'benchDecks', MosjesSave.cloud.uid()), { wins: a.fs.increment(1) }); });
  await go(west, 'deck');
  await keep(west, 12);
  const now = await mine(west);
  await expect.poll(async () => (await online(request, uid)).cards, { timeout: 15000 }).toEqual(now);
  expect(await online(request, uid)).toMatchObject({ size: 12, wins: 1 });
  expect(west.errors).toEqual([]);
});

test('an emptied deck can’t be fought: the friend stays in the list with the button off', async ({ browser, request }) => {
  const west = await join(browser, open, 'west@test.com', 'Westie'), uid = await uidOf(west);
  await expect.poll(async () => !!(await online(request, uid))).toBe(true);
  const ann = await join(browser, open, 'ann@test.com', 'Ann');
  await go(ann, 'autobattle');
  await expect(row(ann, 'Westie').locator('.ab-go')).toHaveText('Fight');

  await go(west, 'deck');
  await keep(west, 0);
  await expect.poll(async () => (await online(request, uid)).cards, { timeout: 15000 }).toEqual({});

  /* Ann's list is still the old one: the tap looks again and starts nothing. */
  await row(ann, 'Westie').click();
  await expect(row(ann, 'Westie').locator('.ab-go')).toHaveText('Can’t play yet');
  await expect(row(ann, 'Westie')).toBeDisabled();
  expect(await ann.evaluate(() => Shell.current())).toBe('autobattle');
  expect(ann.errors).toEqual([]);
});

test('a fight uses the deck as it is at the tap, not as it was when the list loaded', async ({ browser, request }) => {
  const west = await join(browser, open, 'west@test.com', 'Westie'), uid = await uidOf(west);
  await expect.poll(async () => !!(await online(request, uid))).toBe(true);
  const ann = await join(browser, open, 'ann@test.com', 'Ann');
  await go(ann, 'autobattle');
  await expect(row(ann, 'Westie')).toContainText('30 cards');
  await go(west, 'deck');
  await keep(west, 12);
  const now = await mine(west);
  await expect.poll(async () => (await online(request, uid)).size, { timeout: 15000 }).toBe(12);
  await row(ann, 'Westie').click();
  await expect(ann.locator('body')).toHaveAttribute('data-route', 'game');
  expect(await ann.evaluate(() => UI.st.auto.decks[1].cards)).toEqual(now);
});

test('an old mixed-up copy (more cards than its own size says) is not fought', async ({ browser, request }) => {
  await plant(request, 'benchDecks/old', { name: 'Mixie', deckName: 'Deck', cards: { 'jeffrey-strongman': 2, 'energy-physical': 247 }, size: 30, updatedAt: 1 });
  await plant(request, 'benchDecks/good', { name: 'Goodie', deckName: 'Deck', cards: { 'jeffrey-strongman': 2, 'energy-physical': 20 }, size: 22, updatedAt: 1 });
  const ann = await join(browser, open, 'ann@test.com', 'Ann');
  await go(ann, 'autobattle');
  await expect(row(ann, 'Goodie').locator('.ab-go')).toHaveText('Fight');
  await expect(row(ann, 'Mixie').locator('.ab-go')).toHaveText('Old deck');
  await expect(row(ann, 'Mixie')).toBeDisabled();
  await expect(row(ann, 'Mixie')).not.toContainText('249');
  expect(ann.errors).toEqual([]);
});

/* Coert, 26 Dec 2026: he fixed his deck and played, but friends still saw "Can't play yet". On a slow connection the
   "no deck" of a moment before landed after the fixed deck, and nothing put the fixed one back. */
test('a deck fixed while the old "can’t play" is still on its way ends up online', async ({ browser, request }) => {
  const west = await join(browser, open, 'west@test.com', 'Westie'), uid = await uidOf(west);
  await expect.poll(async () => Object.keys((await online(request, uid) || { cards: {} }).cards).length).toBeGreaterThan(0);
  await go(west, 'deck');
  await west.waitForTimeout(3500);   // nothing waits any more
  await west.evaluate(() => {
    const a = MosjesSave.cloud.api(), real = a.fs;
    window.__late = 0;
    a.fs = Object.assign({}, real, { getDoc: (r) => (r.path.startsWith('benchDecks/')
      ? new Promise((ok) => setTimeout(ok, 1500)).then(() => real.getDoc(r)).finally(() => { window.__late += 1; }) : real.getDoc(r)) });
    window.__deck = MosjesSave.me().deck;
    MosjesSave.changeMe((p) => { p.deck = []; });
    MosjesAutoPool.publish();
    MosjesSave.changeMe((p) => { p.deck = window.__deck.slice(0, 12); });
    MosjesAutoPool.publish();
  });
  await west.waitForFunction(() => window.__late > 0);
  await west.waitForTimeout(5000);   // everything has landed
  expect(await online(request, uid)).toMatchObject({ size: 12, cards: await mine(west) });
  expect(west.errors).toEqual([]);
});
