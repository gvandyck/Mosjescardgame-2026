// Bench v2 Swap with raw cards (Gandalf, 20 Dec 2026: "i wanna be able to offer a raw card up for trade"). On one device
// (?local: two profiles are the two players). A raw card goes up, the other player offers a raw card and a slab for it, the
// swap: each copy arrives exactly as it left (same uid and scores). Others see the card and its finish, never a grade.
// A copy in your deck can't go. Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/swap-raw.spec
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
/* The uids of your copies of one card and finish. */
const uids = (page, cardId, finish) => page.evaluate(([id, f]) => window.MosjesCopies.list(window.MosjesSave.me(), id)
  .filter((c) => (c.finish || 'normal') === f).map((c) => c.uid).sort(), [cardId, finish]);

async function twoPlayers(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    const mk = (id, cardId, grade, finish, more) => Object.assign({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 100, at: 1 }, more);
    const player = (name, slabs, raw) => {
      S.create(name);
      S.changeMe((p) => {
        p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000; p.slabs = slabs; p.slabVault = { featured: slabs[0] ? slabs[0].id : null, open: null };
        raw.forEach(([cardId, finish, uid]) => C.put(p, cardId, { finish, scores: C.scoresFor(9, Math.random), got: 1, uid }));
      });
    };
    S.reset(); window.MosjesMarketWorld.reset();
    player('Gandalf', [mk('a', 'kannetje-melk', 9, 'holo')], [['ming-natural', 'holo', 'g-holo'], ['ming-natural', 'normal', 'g-norm']]);
    player('Coert', [mk('c', 'gandoe-destroyer', 7, 'normal', { cert: 800 })], [['binti-sharp-tongue', 'wavey', 'c-wavey']]);
  });
  await as(page, 'Coert');
  await as(page, 'Gandalf');
  return errors;
}

test('a raw card up, a raw card and a slab offered for it, swapped: every copy arrives exactly as it left', async ({ page }) => {
  const errors = await twoPlayers(page);
  const mine = await page.evaluate(() => window.MosjesCopies.list(window.MosjesSave.me(), 'ming-natural').find((c) => c.uid === 'g-holo'));

  // Gandalf puts his raw Holo Ming up
  await go(page, 'market-swap');
  await page.locator('#screen [data-up]').click();
  await page.locator('#screen [data-tab=raw]').click();
  await expect(page.locator('#screen [data-raw="ming-natural_holo"]')).toContainText('1 spare');
  await page.locator('#screen [data-raw="ming-natural_holo"]').click();
  await expect(page.locator('#screen [data-raw="ming-natural_holo"] .sw-count')).toHaveText('✓');
  await shot(page, 'swap-raw-1-pick');
  await page.locator('#screen [data-go-swap]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('It is up for trade.');
  expect(await uids(page, 'ming-natural', 'holo')).toEqual([]);
  expect(await uids(page, 'ming-natural', 'normal')).toEqual(['g-norm']);
  await expect(page.locator('#screen section[aria-label=Yours] .sw-tile')).toContainText('Raw card · ✦ Holo');

  // Coert sees the card and its finish, no grade; offers his raw Wavey Binti and his slab
  await as(page, 'Coert');
  await go(page, 'market-swap');
  const tile = page.locator('#screen section[aria-label="Up for trade"] .sw-tile');
  await expect(tile).toContainText('Raw card · ✦ Holo');
  await expect(tile).not.toContainText('Grade');
  await page.locator('#screen [data-offer]').click();
  await expect(page.locator('#screen .sw-target')).toContainText('Raw card · ✦ Holo');
  await page.locator('#screen [data-tab=raw]').click();
  await page.locator('#screen [data-raw="binti-sharp-tongue_wavey"]').click();
  await page.locator('#screen [data-tab=slabs]').click();
  await page.locator('#screen [data-slab=c]').click();
  await expect(page.locator('#screen [data-go-swap]')).toHaveText('Offer these 2');
  await page.locator('#screen [data-go-swap]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toContainText('Offer sent');
  expect(await uids(page, 'binti-sharp-tongue', 'wavey')).toEqual([]);
  await expect(page.locator('#screen .sw-mine')).toContainText('Raw card · ✦ Wavey');

  // Gandalf says yes
  await as(page, 'Gandalf');
  await go(page, 'market-swap');
  const card = page.locator('#screen .sw-offer');
  await expect(card).toContainText('Raw card · ✦ Wavey');
  await shot(page, 'swap-raw-2-offer');
  await card.locator('[data-yes]').click();
  await expect(page.locator('.mk-confirm')).toContainText('Binti · The Sharp Tongue (raw card · ✦ wavey)');
  await yes(page);
  await expect(page.locator('.mk-msg')).toContainText('Swapped!');
  expect(await uids(page, 'binti-sharp-tongue', 'wavey')).toEqual(['c-wavey']);
  expect((await page.evaluate(() => window.MosjesSave.me().slabs.map((s) => s.id))).sort()).toEqual(['a', 'c']);
  await expect(page.locator('#screen .sw-news')).toContainText('Swapped with Coert');

  // Coert has the very copy Gandalf put up: same uid, same scores
  await as(page, 'Coert');
  const got = await page.evaluate(() => window.MosjesCopies.list(window.MosjesSave.me(), 'ming-natural'));
  expect(got).toEqual([mine]);
  expect(await page.evaluate(() => window.MosjesSave.me().collection['ming-natural'])).toBe(1);
  expect(errors).toEqual([]);
});

test('a copy in your deck stays out; taking the post back brings the copy home', async ({ page }) => {
  const errors = await twoPlayers(page);
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.deck = ['g-norm'].concat((p.deck || []).filter((u) => u !== 'g-norm')); }));
  await go(page, 'market-swap');
  await page.locator('#screen [data-up]').click();
  await page.locator('#screen [data-tab=raw]').click();
  const inDeck = page.locator('#screen [data-raw="ming-natural_normal"]');
  await expect(inDeck).toHaveAttribute('aria-disabled', 'true');
  await expect(inDeck).toContainText('In your deck');
  await inDeck.click({ force: true });   // a tap does nothing
  await expect(page.locator('#screen [data-go-swap]')).toBeDisabled();
  // the search hides the rest
  await page.locator('#screen [data-find]').fill('ming');
  await expect(page.locator('#screen [data-raw]:visible')).toHaveCount(2);

  await page.locator('#screen [data-raw="ming-natural_holo"]').click();
  await page.locator('#screen [data-go-swap]').click();
  await yes(page);
  await expect(page.locator('.mk-msg')).toHaveText('It is up for trade.');
  await page.locator('#screen [data-unpost]').click();
  await expect(page.locator('.mk-msg')).toContainText('back');
  expect(await uids(page, 'ming-natural', 'holo')).toEqual(['g-holo']);
  expect(errors).toEqual([]);
});
