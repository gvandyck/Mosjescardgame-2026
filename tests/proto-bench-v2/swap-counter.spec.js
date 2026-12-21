// Bench v2 Swap counter offers (Gandalf, 21 Dec 2026: "a friend wants to trade his Gandoe 8020 for 3 slabs of mine + money").
// On one device (?local: two profiles are the two players). Coert puts his Gandoe up, Gandalf offers one slab, Coert counters
// with 3 of Gandalf's slabs + 500 coins, Gandalf says yes: everything moved, nothing doubled. And the back and forth: a
// counter back, a No, the owner adding coins himself.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/swap-counter.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };
const go = async (page, r) => { await page.evaluate((x) => { location.hash = x; }, r); await expect(page.locator('body')).toHaveAttribute('data-route', r); };
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();
const as = async (page, name) => {
  await page.evaluate((n) => { const S = window.MosjesSave; S.use(S.findByName(n).id); location.hash = 'dashboard'; }, name);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
};
const state = (page) => page.evaluate(() => {
  const S = window.MosjesSave, w = window.MosjesMarketWorld.load();
  const of = (n) => { const p = S.profiles().find((x) => x.name === n); return { coins: p.coins, slabs: p.slabs.map((s) => s.cert).sort((a, b) => a - b) }; };
  return { g: of('Gandalf'), c: of('Coert'), posts: (w.swapPosts || []).length, offers: (w.swapOffers || []).length };
});
const coinsField = (page, k) => page.locator('.mk-confirm [data-swap-' + k + ']');

async function twoPlayers(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    const mk = (id, cardId, grade, cert) => ({ id, cardId, grade, finish: 'normal', holo: false, scores: C.scoresFor(grade, Math.random), cert, at: cert });
    const player = (name, slabs) => {
      S.create(name);
      S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; p.slabs = slabs; p.slabVault = { featured: slabs[0].id, open: null }; });
    };
    S.reset(); window.MosjesMarketWorld.reset();
    player('Gandalf', [mk('g1', 'kannetje-melk', 9, 101), mk('g2', 'coert-tech-savant', 8, 102), mk('g3', 'gandoe-cloude-wizard', 7, 103), mk('g4', 'ming-natural', 6, 104)]);
    player('Coert', [mk('c1', 'gandoe-destroyer', 10, 8020), mk('c2', 'kannetje-melk', 5, 201)]);
  });
  await as(page, 'Gandalf');
  await as(page, 'Coert');
  return errors;
}

/* Coert puts his Gandoe up; Gandalf offers one slab (g1). */
async function upAndOffer(page) {
  await page.evaluate(() => MarketService.swapPost('c1'));
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-offer]').click();
  await page.locator('#screen [data-slab=g1]').click();
  await page.locator('#screen [data-go-swap]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toContainText('Offer sent');
}

test('his Gandoe for 3 of my slabs + 500 coins: he counters, I say yes, everything moves', async ({ page }) => {
  const errors = await twoPlayers(page);
  await upAndOffer(page);

  // Coert counters: g1 (offered) + g2, g3 from Gandalf's vault, and 500 coins from Gandalf
  await as(page, 'Coert');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-offer')).toContainText('Gandalf offers');
  await page.locator('#screen [data-counter]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'swap-counter');
  await expect(page.locator('#screen [data-slab=g1]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#screen [data-slab=g4]')).toBeVisible();
  await page.locator('#screen [data-slab=g2]').click();
  await page.locator('#screen [data-slab=g3]').click();
  await expect(page.locator('#screen [data-go-counter]')).toHaveText('Send: 1 for 3');
  if (SHOTS) { await page.setViewportSize({ width: 1920, height: 1080 }); await shot(page, 'swap-counter-0-pick'); await page.setViewportSize({ width: 390, height: 844 }); }
  await page.locator('#screen [data-go-counter]').click();
  await coinsField(page, 'theirs').fill('500');
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Counter sent to Gandalf.');
  await expect(page.locator('#screen .sw-offer')).toContainText('Your counter to Gandalf');
  await expect(page.locator('#screen .sw-offer')).toContainText('Waiting for Gandalf');
  let s = await state(page);
  expect(s.g.slabs).toEqual([102, 103, 104]);   // only g1 is held so far; nothing else moved yet
  expect(s.g.coins).toBe(3000);

  // Gandalf sees the counter and says yes
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  const card = page.locator('#screen .sw-mine', { hasText: 'Coert counters' });
  await expect(card).toContainText('You add 500 coins');
  await expect(card.locator('figure')).toHaveCount(4);   // the 3 asked + his Gandoe: every card shows
  if (SHOTS) { await page.setViewportSize({ width: 1920, height: 1080 }); await card.scrollIntoViewIfNeeded(); await shot(page, 'swap-counter-1-asked'); await page.setViewportSize({ width: 390, height: 844 }); }
  await page.locator('#screen [data-ask-yes]').click();
  await expect(page.locator('.mk-confirm')).toContainText('You give');
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Swapped! It is in your vault.');

  s = await state(page);
  expect(s.g.slabs).toEqual([104, 8020]);
  expect(s.c.slabs).toEqual([101, 102, 103, 201]);
  expect(s.g.coins).toBe(2500);
  expect(s.c.coins).toBe(3500);
  expect(s.posts).toBe(0);
  expect(s.offers).toBe(0);
  await expect(page.locator('#screen .sw-news')).toContainText('Swapped with Coert');
  expect(errors).toEqual([]);
});

test('back and forth: I counter back, he says no, he counters again adding coins himself, I say yes', async ({ page }) => {
  const errors = await twoPlayers(page);
  await upAndOffer(page);

  // Coert asks for g1 + g2 + g3
  await as(page, 'Coert');
  await page.evaluate(() => MarketService.getSwaps().then((d) => MarketService.swapCounter(d.mine[0].offers[0].id, { slabs: ['g1', 'g2', 'g3'], cards: false, coins: 0, topUp: 0 })));

  // Gandalf counters back through the screen: g1 + g2 only, and 100 coins
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-recounter]').click();
  await expect(page.locator('#screen [data-slab=g1]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#screen [data-slab=g2]').click();
  await page.locator('#screen [data-go-counter]').click();
  await coinsField(page, 'mine').fill('100');
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Counter sent to Coert.');
  let s = await state(page);
  expect(s.g.slabs).toEqual([103, 104]);
  expect(s.g.coins).toBe(2900);

  // Coert says no to accepting it as is: he counters again, g2 + g3, and he adds 300 himself
  await as(page, 'Coert');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-offer')).toContainText('Gandalf offers');
  await page.locator('#screen [data-counter]').click();
  await page.locator('#screen [data-slab=g1]').click();
  await page.locator('#screen [data-slab=g3]').click();
  await page.locator('#screen [data-go-counter]').click();
  await coinsField(page, 'theirs').fill('0');
  await coinsField(page, 'mine').fill('300');
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Counter sent to Gandalf.');

  // Gandalf first says no (his offer stays as it was), then Coert counters the same again and Gandalf says yes
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await expect(page.locator('#screen .sw-mine', { hasText: 'Coert counters' })).toContainText('Coert adds 300 coins');
  await page.locator('#screen [data-ask-no]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('You said no. Your offer stays.');
  s = await state(page);
  expect(s.g.slabs).toEqual([103, 104]);
  expect(s.g.coins).toBe(2900);
  await as(page, 'Coert');
  await page.evaluate(() => MarketService.getSwaps().then((d) => MarketService.swapCounter(d.mine[0].offers[0].id, { slabs: ['g2', 'g3'], cards: false, coins: 0, topUp: 300 })));
  // the owner can't take the old offer while his own counter waits
  expect(await page.evaluate(() => MarketService.getSwaps().then((d) => MarketService.swapAccept(d.mine[0].offers[0].id)))).toHaveProperty('error');
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-ask-yes]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Swapped! It is in your vault.');

  s = await state(page);
  expect(s.g.slabs).toEqual([101, 104, 8020]);   // g1 came back home, g2 + g3 went
  expect(s.c.slabs).toEqual([102, 103, 201]);
  expect(s.g.coins).toBe(3300);   // his 100 came back, and Coert's 300 on top
  expect(s.c.coins).toBe(2700);
  expect(s.posts + s.offers).toBe(0);
  expect(errors).toEqual([]);
});

// Both sides (Gandalf, 21 Dec: "pick from my collection AND theirs"): Coert puts DJ 8020 up, Gandalf offers 3 of his slabs
// and asks for Coert's other slab (c2) on top. Coert says yes: c1 + c2 go to Gandalf, the 3 go to Coert.
test('both sides: I offer 3 of mine for his DJ 8020 + his other slab, he says yes', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => MarketService.swapPost('c1'));
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-offer]').click();
  for (const id of ['g1', 'g2', 'g3']) await page.locator('#screen [data-slab=' + id + ']').click();
  await page.locator('#screen [data-side=get]').click();
  await expect(page.locator('#screen [data-more=c2]')).toBeVisible();
  await page.locator('#screen [data-more=c2]').click();
  await expect(page.locator('#screen [data-go-swap]')).toHaveText('Offer 3 for 2');
  if (SHOTS) { await page.setViewportSize({ width: 1920, height: 1080 }); await shot(page, 'swap-both-0-ask'); await page.setViewportSize({ width: 390, height: 844 }); }
  await page.locator('#screen [data-go-swap]').click();
  await expect(page.locator('.mk-confirm')).toContainText('You want');
  await yes(page);
  await expect(page.locator('.mk-msg')).toContainText('Offer sent');
  await expect(page.locator('#screen .sw-mine figure')).toHaveCount(5);   // my 3 + his 2, all as cards

  await as(page, 'Coert');
  await go(page, 'market-swap');
  const card = page.locator('#screen .sw-offer', { hasText: 'Gandalf offers' });
  await expect(card.locator('figure')).toHaveCount(5);
  await page.locator('#screen [data-yes]').click();
  await yes(page);
  const s = await state(page);
  expect(s.g.slabs).toEqual([104, 201, 8020]);
  expect(s.c.slabs).toEqual([101, 102, 103]);
  expect(s.g.coins).toBe(3000);
  expect(s.c.coins).toBe(3000);
  expect(s.offers).toBe(0);
  expect(errors).toEqual([]);
});

// The owner counters by adding one of his own (You give tab), the offerer says yes: it finishes at once on one device.
test('both sides in a counter: he adds his own slab, I say yes', async ({ page }) => {
  const errors = await twoPlayers(page);
  await upAndOffer(page);
  await as(page, 'Coert');
  await go(page, 'market-swap');
  await page.locator('#screen [data-counter]').click();
  await page.locator('#screen [data-slab=g2]').click();
  await page.locator('#screen [data-tab=give]').click();
  await page.locator('#screen [data-more=c2]').click();
  await expect(page.locator('#screen [data-go-counter]')).toHaveText('Send: 2 for 2');
  await page.locator('#screen [data-go-counter]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Counter sent to Gandalf.');

  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  const card = page.locator('#screen .sw-mine', { hasText: 'Coert counters' });
  await expect(card.locator('figure')).toHaveCount(4);   // asked g1 + g2, you get his Gandoe + c2
  await page.locator('#screen [data-ask-yes]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Swapped! It is in your vault.');
  const s = await state(page);
  expect(s.g.slabs).toEqual([103, 104, 201, 8020]);
  expect(s.c.slabs).toEqual([101, 102]);
  expect(errors).toEqual([]);
});

// Sort chips on both tabs (Gandalf, 21 Dec): Grade puts the highest grade first, a second tap turns it round.
test('sort chips on the offer screen and the counter screen', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => MarketService.swapPost('c1'));
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  await page.locator('#screen [data-offer]').click();
  const first = () => page.locator('#screen .tr-vault [data-slab]').first();
  await page.locator('#screen [data-sort=grade]').click();
  await expect(first()).toHaveAttribute('data-slab', 'g1');   // grade 9
  await page.locator('#screen [data-sort=grade]').click();
  await expect(first()).toHaveAttribute('data-slab', 'g4');   // grade 6, turned round
  await page.locator('#screen [data-slab=g1]').click();
  await page.locator('#screen [data-go-swap]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toContainText('Offer sent');

  await as(page, 'Coert');
  await go(page, 'market-swap');
  await page.locator('#screen [data-counter]').click();
  await page.locator('#screen [data-sort=grade]').click();
  await page.locator('#screen [data-sort=grade]').click();
  // the slab already in the offer stays first; the rest lowest grade first
  await expect(page.locator('#screen .tr-vault [data-slab]').nth(1)).toHaveAttribute('data-slab', 'g4');
  await page.locator('#screen [data-tab=give]').click();
  await expect(page.locator('#screen [data-sort]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

// Gandalf, 21 Dec: "I'm missing the Gym". Coert has more than 60 slabs; the counter asks Gandalf's slab and gives Coert's OLDEST
// slab on top. The list of Coert's slabs sent along with a counter holds 60, newest first: the asked one fell off, so Gandalf's
// screen showed only the post. The slabs a counter gives must always be in it.
test('a counter gives an old slab of a big vault: the other side sees it too, and gets it', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => {
    const C = window.MosjesCopies;
    window.MosjesSave.changeMe((p) => {
      for (let i = 0; i < 65; i++) p.slabs.push({ id: 'f' + i, cardId: 'kannetje-melk', grade: 4, finish: 'normal', holo: false, scores: C.scoresFor(4, Math.random), cert: 300 + i, at: 300 + i });
    });
  });
  await upAndOffer(page);
  await as(page, 'Coert');
  await go(page, 'market-swap');
  await page.locator('#screen [data-counter]').click();
  await page.locator('#screen [data-tab=give]').click();
  await page.locator('#screen [data-more=c2]').click();
  await expect(page.locator('#screen [data-go-counter]')).toHaveText('Send: 2 for 1');
  await page.locator('#screen [data-go-counter]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Counter sent to Gandalf.');
  await expect(page.locator('#screen .sw-offer', { hasText: 'Your counter' }).locator('figure')).toHaveCount(3);   // Coert: g1 for Gandoe + c2

  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  const card = page.locator('#screen .sw-mine', { hasText: 'Coert counters' });
  await expect(card.locator('figure')).toHaveCount(3);   // Gandalf sees the same: g1 for Gandoe + c2
  await page.locator('#screen [data-ask-yes]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('Swapped! It is in your vault.');
  const s = await state(page);
  expect(s.g.slabs).toEqual([102, 103, 104, 201, 8020]);
  expect(errors).toEqual([]);
});

// 21 Dec ("how am I supposed to agree if I can't see?"): a counter whose slab list misses a slab he gives (sent before the
// fix) keeps Yes off, with a note, until his game sends the list again.
test('a counter naming a slab of his that can not be shown: Yes stays off', async ({ page }) => {
  const errors = await twoPlayers(page);
  await upAndOffer(page);
  await as(page, 'Coert');
  expect((await page.evaluate(() => { const o = MosjesMarketWorld.load().swapOffers[0]; return MarketService.swapCounter(o.id, { slabs: ['g1'], cards: false, coins: 0, topUp: 0, more: ['c2'] }); })).countered).toBe(true);
  await page.evaluate(() => { const w = MosjesMarketWorld.load(); w.swapOffers[0].ownerVault = []; MosjesMarketWorld.save(); });   // as before the fix
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  const card = page.locator('#screen .sw-mine', { hasText: 'Coert counters' });
  await expect(card).toContainText('not shown yet');
  await expect(card.locator('[data-ask-yes]')).toBeDisabled();
  expect(errors).toEqual([]);
});
