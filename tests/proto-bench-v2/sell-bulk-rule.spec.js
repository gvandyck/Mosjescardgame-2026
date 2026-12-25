// Bench v2: Sell bulk picks exactly the lowest spare copies (Gandalf, 9 Dec 2026: "does sell bulk still pick the lowest
// cards, non-deck, non-holo, and sell those?"). A mixed collection: deck copies, shiny finishes, 9s and 10s, a single
// copy, slabs. Sell bulk must sell ONLY the plain (normal finish) copies of 8.5 or lower that are not in the deck and
// not the best copy of their card, pay the single-sell prices added up, write one 'sell' ledger entry, play the cash sound.
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sell-bulk-rule
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';


test('Sell bulk sells exactly the plain, non-deck, 8.5-or-lower spare copies, pays the ledger, touches nothing else', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const setup = await page.evaluate((scs) => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    S.reset(); S.create('Seller');
    window.MosjesCollection.giveStarter('sterke-jongens');
    const mk = (n) => ({ centering: n, corners: n, surface: n, print: n, v: 3 });
    let ids = null;
    S.changeMe((p) => {
      p.coins = 100;
      const inDeck = new Set(p.deck.map((u) => Object.values(p.copies).flat().find((c) => c.uid === u)).filter(Boolean).map((c) => c.uid));
      const deckIds = Object.keys(p.copies).filter((id) => p.copies[id].some((c) => inDeck.has(c.uid)));
      const A = deckIds[0];                                                       // a card in the deck
      const others = window.MOSJES_DECK.cards.map((c) => c.id).filter((id) => deckIds.indexOf(id) < 0);
      const B = others[0], D = others[1];                                         // not in the deck
      p.copies[A].forEach((c) => { c.scores = mk(7); });                          // the deck copy is low (7) and must still stay
      const add = (id, finish, n) => { const c = C.add(p, id, finish); c.scores = mk(n); return c.uid; };
      ids = { A, B, D,
        sellA: [add(A, 'normal', 7), add(A, 'normal', 8), add(A, 'normal', 8.5)],
        keepA: [add(A, 'normal', 9), add(A, 'normal', 10), add(A, 'holo', 7), add(A, 'confetti', 7), add(A, 'wavey', 7), add(A, 'dubbel', 7)],
        sellB: [add(B, 'normal', 7), add(B, 'normal', 8)], keepB: [add(B, 'normal', 8.5)],   // 8.5 is B's best plain copy
        keepD: [add(D, 'normal', 7)] };                                           // the only copy of D: it is its best copy
      p.slabs = [{ id: 'sTEST1', cardId: A, grade: 10, at: 1, scores: mk(10), cert: 'TEST-1', finish: 'normal', holo: false, own: true }];
    });
    window.__cash = 0; const old = window.MosjesSfx.cash; window.MosjesSfx.cash = () => { window.__cash++; return old && old(); };
    return ids;
  }, null);
  await page.goto(URL + '#collection');
  await page.reload();
  await page.evaluate(() => { window.__cash = 0; const old = window.MosjesSfx.cash; window.MosjesSfx.cash = () => { window.__cash++; return old && old(); }; });

  const before = await page.evaluate(() => JSON.parse(JSON.stringify(window.MosjesSave.me())));
  const sellUids = setup.sellA.concat(setup.sellB);
  const pay = await page.evaluate(({ sellUids, ids }) => {
    const p = window.MosjesSave.me();
    return [ids.A, ids.B].reduce((a, id) => a + p.copies[id].filter((c) => sellUids.indexOf(c.uid) >= 0).reduce((s, c) => s + window.MosjesSellRaw.price(id, c), 0), 0);
  }, { sellUids, ids: setup });

  await menuButton(page, 'Cards', 'Sell bulk');
  const box = page.locator('.mk-confirm');
  await expect(box).toContainText('Sell ' + sellUids.length + ' spare cards?');
  await expect(box.locator('.bulk-sum .get dd')).toHaveText(String(pay));
  expect((await page.evaluate(() => window.MosjesSave.me().coins))).toBe(100);   // nothing happens before the yes
  await box.locator('[data-c=yes]').click();
  await expect(page.locator('#screen .sell-done')).toContainText('Sold ' + sellUids.length + ' copies for ' + pay + ' coins');

  const after = await page.evaluate(() => JSON.parse(JSON.stringify(window.MosjesSave.me())));
  const uidsOf = (p) => Object.values(p.copies).flat().map((c) => c.uid);
  // exactly the expected copies are gone, everything else is still there, unchanged
  expect(uidsOf(before).filter((u) => uidsOf(after).indexOf(u) < 0).sort()).toEqual(sellUids.slice().sort());
  expect(uidsOf(after).length).toBe(uidsOf(before).length - sellUids.length);
  expect(after.deck).toEqual(before.deck);
  expect(after.slabs).toEqual(before.slabs);
  Object.keys(before.copies).forEach((id) => before.copies[id].filter((c) => sellUids.indexOf(c.uid) < 0)
    .forEach((c) => expect(after.copies[id].find((x) => x.uid === c.uid)).toEqual(c)));
  // coins: paid once, in the ledger under 'sell'
  expect(after.coins).toBe(100 + pay);
  const day = Object.keys(after.ledger.days).sort().pop();
  expect(after.ledger.days[day].by.sell).toBe(pay);
  expect(after.ledger.days[day].in - ((before.ledger && before.ledger.days[day] && before.ledger.days[day].in) || 0)).toBe(pay);
  expect(await page.evaluate(() => window.__cash)).toBe(1);   // the cash register
  expect(errors).toEqual([]);
});
