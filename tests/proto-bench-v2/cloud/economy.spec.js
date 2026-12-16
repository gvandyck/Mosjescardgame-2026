// Bench v2 cloud save: everything a player earns is saved to their account (Gandalf, 2 Dec: "make sure the packs/droprates/game,
// startdecks are all accounted for"). On the Firebase emulator, through the real game code and the real firestore.rules:
// starter deck, buying (1 and the bundle), the free weekly pack, opening packs (cards + finishes + condition), the drop rates,
// grading a slab, coins for a won bot game. The server copy is checked after every step, and again after a reload.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner' };

/* Firestore REST value → plain JS. */
const plain = (v) => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? +v.integerValue
  : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : v.stringValue);
async function server(request) {
  const r = await request.get(FS + '/v1/projects/' + P + '/databases/(default)/documents/players', { headers: OWNER });
  const d = ((await r.json()).documents || [])[0];
  return d ? plain({ mapValue: { fields: d.fields } }) : null;
}
const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
const total = (col) => Object.values(col || {}).reduce((n, x) => n + x, 0);
const copies = (cp) => Object.values(cp || {}).reduce((n, l) => n + l.length, 0);
const me = (page) => page.evaluate(() => MosjesSave.me());

test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

test('Everything a player earns lands in their cloud account', async ({ page, request }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('newfriend@test.nl'));
  await page.fill('#name', 'New Friend');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'starter');   // new account: pick a starter deck first (2 Dec)
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await saved(page);

  // 1. The starter deck: the 30 cards of the picked deck (Sterke Jongens), 500 coins.
  const deck = await page.evaluate(() => fetch('data/deck.json').then((r) => r.json()));
  const sj = deck.decks.find((d) => d.id === 'sterke-jongens');
  const deckSize = 30;
  let s = await server(request);
  expect(s.coins).toBe(500);
  expect(total(s.collection)).toBe(deckSize);
  expect(copies(s.copies)).toBe(deckSize);
  expect(Object.keys(s.collection).sort()).toEqual(Object.keys(sj.cards).sort());
  expect(s.starterDeck).toMatchObject({ id: 'sterke-jongens', name: sj.name });

  // 2. Buy one booster and the 5-pack bundle, claim the free weekly pack (only once).
  const buy = await page.evaluate(() => { MosjesSave.changeMe((p) => { p.coins += 1050; }); return [MosjesStore.buy('obby-crew', 1), MosjesStore.buy('obby-crew', 5), MosjesStore.claimFree(), MosjesStore.claimFree()]; });
  expect(buy.map((r) => !!r.ok)).toEqual([true, true, true, false]);   // 300 + 1250 = all 1550 coins; the free pack only once
  expect((await page.evaluate(() => MosjesStore.buy('obby-crew', 1))).ok).toBeFalsy();   // 0 coins left
  await saved(page);
  s = await server(request);
  expect(s.coins).toBe(0);
  expect(s.packs).toEqual({ 'obby-crew': 6, 'free-weekly': 1 });
  expect(typeof s.daily.packClaimed).toBe('string');

  // 3. Open every pack: each card becomes a copy with a finish and four condition scores.
  //    No boosters for a new level here: how many levels these packs bring depends on the luck of the cards.
  const opened = await page.evaluate(() => {
    MosjesSinks.level.packEvery = 100000;
    const out = [];
    for (const id of ['obby-crew', 'free-weekly']) while ((MosjesSave.me().packs[id] || 0) > 0) out.push(MosjesStore.open(id));
    return out;
  });
  const pulled = opened.reduce((n, o) => n + o.cards.length, 0);
  expect(opened).toHaveLength(7);
  await saved(page);
  s = await server(request);
  expect(s.packs).toEqual({});
  expect(total(s.collection)).toBe(deckSize + pulled);
  expect(copies(s.copies)).toBe(deckSize + pulled);
  for (const list of Object.values(s.copies)) for (const c of list) {
    expect(['normal', 'holo', 'confetti', 'wavey', 'dubbel']).toContain(c.finish);
    expect(Object.keys(c.scores).sort()).toEqual(['centering', 'corners', 'print', 'surface', 'v']);
  }
  const foil = opened.flatMap((o) => o.cards).filter((c) => c.finish !== 'normal').length;
  expect(Object.values(s.copies).flat().filter((c) => c.finish !== 'normal').length).toBe(foil);

  // 4. Grade a slab: rarity x finish fee, up to 3900 (top up first), the copy leaves the collection, the slab is saved with its grade.
  await page.evaluate(() => MosjesSave.changeMe((p) => { p.coins += 4000; }));
  const before = (await me(page)).coins;
  // A card with a loose copy (not in the deck): the packs are random, so a fixed card (Jeffrey) was often all in the deck.
  const loose = await page.evaluate(() => Object.keys(MosjesSave.me().collection).find((id) => MosjesSave.me().collection[id] > 0));
  const slab = await page.evaluate((id) => MosjesSlabs.seal(id, 0), loose);
  expect(slab.error).toBeFalsy();
  await saved(page);
  s = await server(request);
  expect(s.coins).toBe(before - (await page.evaluate((sl) => MosjesSlabs.fee(sl.cardId, sl.finish), slab.slab)));
  expect(s.slabs).toHaveLength(1);
  expect(s.slabs[0].cardId).toBe(loose);
  expect(s.slabs[0].grade).toBeGreaterThanOrEqual(1);
  expect(total(s.collection)).toBe(deckSize + pulled - 1);

  // 5. A won and a lost bot game: +200 and +0 coins (7 Dec), the stats count them.
  const coins = (await me(page)).coins;
  await page.evaluate(() => { UI.st.mode = 'bot'; const players = [{ deckId: 'starter', ko: [] }, { deckId: 'bot', ko: [] }]; UI.onGameOver({ winner: 0, players }); UI.onGameOver({ winner: 1, players }); });
  await saved(page);
  s = await server(request);
  expect(s.coins).toBe(coins + 200);
  expect(s.stats).toMatchObject({ games: 2, wins: 1, losses: 1 });
  expect(s.stats.packsOpened).toBe(7);   // 7 Dec: every opened pack is counted, and it is in the cloud save

  // 6. Reload: the game shows exactly what the server has.
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  const after = await me(page);
  expect({ coins: after.coins, cards: total(after.collection), slabs: after.slabs.length, stats: after.stats })
    .toEqual({ coins: s.coins, cards: total(s.collection), slabs: 1, stats: s.stats });
  expect(errors).toEqual([]);
});

test('The drop rates online are the ones in packs.json', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  // The same roll the Store uses; 20,000 boosters: the last slot is Holo ~25% and Confetti ~1% (BUILD-DECISIONS.md).
  const r = await page.evaluate(async () => {
    const data = await fetch('data/packs.json').then((x) => x.json());
    const last = data.packs.find((p) => p.id === 'obby-crew').slots.slice(-1)[0];
    const n = 20000, f = { normal: 0, holo: 0, confetti: 0 };
    for (let i = 0; i < n; i++) { const fin = MosjesStore.roll('obby-crew').map((c) => c.finish).filter((x) => x !== 'normal'); f[fin[0] || 'normal']++; }   // only the last slot can have a finish
    return { holo: f.holo / n * 100, confetti: f.confetti / n * 100, want: last };
  });
  expect(r.holo).toBeGreaterThan(r.want.holo * (1 - r.want.confetti / 100) - 1.5);
  expect(r.holo).toBeLessThan(r.want.holo + 1.5);
  expect(r.confetti).toBeGreaterThan(0.6);
  expect(r.confetti).toBeLessThan(1.5);
});
