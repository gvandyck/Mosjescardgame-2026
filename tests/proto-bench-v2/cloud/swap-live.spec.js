// Bench v2 Swap online (8 Dec 2026): real accounts on the Firebase emulator, the real online code (js/market/swap-fire.js)
// and the real firestore.rules. After every step each slab is in exactly one place; the one who offered gets their side
// also when they were away; nothing can be written by hand that would copy or take a slab.
// Run: npm run test:bench-cloud. On other emulator ports (when 8080 / 9099 are in use): EMU_FS=8686 EMU_AUTH=9699.
import { test, expect } from '@playwright/test';
import { plant } from './emu.js';

const URL = '/prototypes/bench-v2/index.html?emulator';
const FS_PORT = +(process.env.EMU_FS || 8080), AUTH_PORT = +(process.env.EMU_AUTH || 9099);
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:' + FS_PORT, AUTH = 'http://127.0.0.1:' + AUTH_PORT;
const SKIP = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const SHOTS = process.env.SHOT_DIR;
const plain = (v) => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'integerValue' in v ? +v.integerValue
  : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : v.stringValue);
const docs = async (request, col) => ((await (await request.get(DOCS + '/' + col + '?pageSize=300', { headers: SKIP })).json()).documents || [])
  .map((d) => Object.assign(plain({ mapValue: { fields: d.fields } }), { _id: d.name.split('/').pop() }));
const player = async (request, name) => (await docs(request, 'players')).find((p) => p.name === name);
const certs = async (request, name) => (await player(request, name)).slabs.map((s) => s.cert).sort((a, b) => a - b);

/* Where every slab is now, by cert. A save holds it, or a post (up, or won and waiting to be collected), or an offer that
   is open or turned down. An accepted offer is only the record: its slabs are already in the owner's save. */
async function everywhere(request) {
  const [players, posts, offers] = await Promise.all(['players', 'swapPosts', 'swapOffers'].map((c) => docs(request, c)));
  return [...players.flatMap((p) => p.slabs || []), ...posts.map((p) => p.slab), ...offers.filter((o) => o.status !== 'accepted').flatMap((o) => o.slabs)]
    .map((s) => s.cert).sort((a, b) => a - b);
}

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.post(DOCS + '/allowlist?documentId=gandalf@test.nl', { headers: SKIP, data: { fields: { admin: { booleanValue: true } } } });
  /* As live: the open / closed switch exists, so every rule also reads it (it counts towards a rule's 1000 steps). */
  await plant(request, 'site/status', { closed: true, shut: false });
});

const route = (page) => page.locator('body');
async function join(browser, email, name, slabs) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS_PORT) });
  });
  const page = await ctx.newPage();
  page.errors = []; page.refused = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (/permission|PERMISSION|\[swap\]|swap not readable/.test(m.text())) page.refused.push(m.text()); });
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(route(page)).toHaveAttribute('data-route', 'dashboard');
  await page.evaluate((list) => {
    const mk = (s) => Object.assign({ grade: 9, finish: 'normal', holo: false, at: 1, scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 2 } }, s);
    MosjesSave.changeMe((p) => { p.slabs = list.map(mk); });
  }, slabs);
  await saved(page);
  return page;
}
const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
const call = (page, method, ...args) => page.evaluate(([m, a]) => MarketService[m](...a), [method, args]);
const go = async (page, r) => { await page.evaluate((x) => Shell.go(x), r); await expect(route(page)).toHaveAttribute('data-route', r); };
const yes = (page) => page.locator('.mk-confirm [data-c=yes]').click();
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };

const MINE = [
  { id: 'a', cardId: 'kannetje-melk', cert: 4711, finish: 'holo', holo: true, studio: { case: 'red' }, signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0, at: 1, name: 'Gandalf' } },
  { id: 'b', cardId: 'gandoe-cloude-wizard', cert: 4712, grade: 8.5 },
  { id: 'r', cardId: 'coert-tech-savant', cert: 4713, grade: 10, finish: 'wavey', holo: true, topper: { no: 3 }, signedBy: 'obby', sign: { x: 0.4, y: 0.6, r: 0, at: 1 }, ruil: { week: 2971, at: 1 } }
];
/* The same ids as Gandalf's on purpose ('a'): two players' slab ids are not unique between them. */
const THEIRS = [801, 802, 803, 804, 805, 806].map((cert, i) => ({ id: i ? 'c' + i : 'a', cardId: i % 2 ? 'kannetje-melk' : 'gandoe-destroyer', cert, grade: 7 }));

test('two players swap through the screens; the one who offered was away; every slab stays in one place', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  const all = await everywhere(request);
  expect(all).toHaveLength(9);
  const before = (await player(request, 'Gandalf')).slabs.find((s) => s.id === 'a');

  await a.evaluate(() => MosjesSlabs.open('a'));
  await a.locator('#screen [data-do=swap]').click();
  await yes(a);
  await expect(a.locator('#toast:visible')).toHaveText('It is up for trade.', { timeout: 20000 });
  await saved(a);
  expect(await certs(request, 'Gandalf')).toEqual([4712, 4713]);
  expect((await docs(request, 'swapPosts')).map((p) => p.slab.cert)).toEqual([4711]);
  expect(await everywhere(request)).toEqual(all);
  await go(a, 'slabs');
  await expect(a.locator('[data-swap-held] .slab-tile')).toHaveCount(1, { timeout: 20000 });

  // Coert offers two through the screens, then closes the game
  await go(b, 'market-swap');
  await b.locator('#screen [data-offer]').click({ timeout: 20000 });
  await b.locator('.tp [data-slab=a]').click();
  await b.locator('.tp [data-slab=c1]').click();
  await b.locator('.tp .tp-acts .primary').click();
  await expect(b.locator('#toast:visible')).toContainText('Offer sent', { timeout: 20000 });
  await saved(b);
  expect(await certs(request, 'Coert')).toEqual([803, 804, 805, 806]);
  expect(await everywhere(request)).toEqual(all);
  await b.goto('about:blank');

  await go(a, 'market-swap');
  await expect(a.locator('.sw-offer')).toContainText('Coert makes you an offer', { timeout: 20000 });
  await shot(a, 'swap-live-offer');
  await a.locator('[data-yes]').click();
  await yes(a);
  await expect(a.locator('.mh-tile[aria-label="What happened"]')).toContainText('Coert', { timeout: 20000 });
  await saved(a);
  expect(await certs(request, 'Gandalf')).toEqual([801, 802, 4712, 4713]);
  expect((await docs(request, 'swapPosts')).map((p) => p.status)).toEqual(['done']);
  expect(await everywhere(request)).toEqual(all);

  // Coert comes back: told and given, from the Home screen, nothing to click
  await b.goto(URL);
  await expect.poll(async () => certs(request, 'Coert'), { timeout: 30000 }).toEqual([803, 804, 805, 806, 4711]);
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length).toBe(0);
  expect(await everywhere(request)).toEqual(all);
  const got = (await player(request, 'Coert')).slabs.find((s) => s.cert === 4711);
  for (const k of ['cardId', 'grade', 'finish', 'cert', 'studio', 'signedBy', 'sign', 'scores']) expect(got[k]).toEqual(before[k]);
  expect(got.swapped).toBeGreaterThan(0);
  await go(b, 'market-swap');
  await expect(b.locator('.mh-tile[aria-label="What happened"]')).toContainText('Gandalf', { timeout: 20000 });
  await shot(b, 'swap-live-told');
  // no coins moved
  expect((await player(request, 'Gandalf')).coins).toBe((await player(request, 'Coert')).coins);

  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  expect(a.refused).toEqual([]); expect(b.refused).toEqual([]);
});

test('put three slabs up in one go through the picker: three posts, every slab in one place, the rules take each move', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const all = await everywhere(request);
  expect(all).toHaveLength(3);
  await go(a, 'market-swap');
  await a.locator('#screen [data-mh-sell]').click();
  for (const id of ['a', 'b', 'r']) await a.locator('.tp [data-slab="' + id + '"]').click();
  await a.locator('.tp [data-act="0"]').click();
  await yes(a);
  await expect(a.locator('#toast:visible')).toHaveText('3 slabs are up for trade.', { timeout: 30000 });
  await saved(a);
  expect(await certs(request, 'Gandalf')).toEqual([]);
  expect((await docs(request, 'swapPosts')).map((p) => p.slab.cert).sort((x, y) => x - y)).toEqual([4711, 4712, 4713]);
  expect(await everywhere(request)).toEqual(all);
  expect(a.errors).toEqual([]); expect(a.refused).toEqual([]);
});

test('no, take back, take down and a second offer that loses: every slab goes home; five at once; a Traded Slab never sells', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  const m = await join(browser, 'mil@test.nl', 'Mil', [{ id: 'm1', cardId: 'kannetje-melk', cert: 901 }]);
  const all = await everywhere(request);
  const home = { Gandalf: await certs(request, 'Gandalf'), Coert: await certs(request, 'Coert'), Mil: await certs(request, 'Mil') };
  const same = async () => expect(await everywhere(request)).toEqual(all);
  const up = async (id) => { const r = await call(a, 'swapPost', id); expect(r.error).toBeUndefined(); await saved(a); return r.post.id; };
  const offer = async (page, post, ids) => {
    await call(page, 'getSwaps');
    const r = await call(page, 'swapOffer', post, ids);
    expect(r.error).toBeUndefined();
    await saved(page);
    return r.offer.id;
  };
  const isHome = (name) => expect.poll(() => certs(request, name), { timeout: 30000 }).toEqual(home[name]);

  // no thanks: five slabs at once, and they all come back by themselves
  let post = await up('a');
  let off = await offer(b, post, ['a', 'c1', 'c2', 'c3', 'c4']);
  expect((await call(b, 'swapOffer', post, ['c5'])).error).toContain('already');
  expect((await call(a, 'swapDecline', off)).declined).toBe(true);
  await isHome('Coert');
  await same();

  // take back
  off = await offer(b, post, ['c1']);
  expect((await call(b, 'swapWithdraw', off)).back).toBe(true);
  await saved(b);
  await isHome('Coert');
  await same();

  // the owner takes the slab down: the offer on it goes home too
  await offer(b, post, ['c2']);
  expect((await call(a, 'swapUnpost', post)).back).toBe(true);
  await saved(a);
  await isHome('Coert');
  await isHome('Gandalf');
  await same();

  // two offers, one wins: the other comes home. The winner gets the Traded Slab, signature, No. and all.
  post = await up('r');
  await offer(m, post, ['m1']);
  off = await offer(b, post, ['a', 'c1', 'c2', 'c3', 'c4']);
  await expect.poll(async () => (await call(a, 'getSwaps')).mine[0].offers.length, { timeout: 20000 }).toBe(2);
  expect((await call(a, 'swapAccept', off)).error).toBeUndefined();
  await saved(a);
  await expect.poll(() => certs(request, 'Coert'), { timeout: 30000 }).toEqual([806, 4713]);
  await isHome('Mil');
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length).toBe(0);
  expect(await certs(request, 'Gandalf')).toEqual([801, 802, 803, 804, 805, 4711, 4712]);
  await same();
  const ruil = (await player(request, 'Coert')).slabs.find((s) => s.cert === 4713);
  expect(ruil).toMatchObject({ topper: { no: 3 }, signedBy: 'obby', ruil: { week: 2971 } });
  await expect.poll(() => b.evaluate(() => MosjesSave.me().slabs.some((s) => s.cert === 4713))).toBe(true);
  expect((await call(b, 'quickSell', ruil.id)).error).toBeTruthy();
  const forSale = await call(b, 'listForPlayers', ruil.id, 500, 3);   // players may buy it (Gandalf, 1 Jan 2027)
  expect(forSale.error).toBeUndefined();
  await saved(b);
  expect((await call(b, 'cancelListing', forSale.listing.id)).error).toBeUndefined();
  await saved(b);

  // yes and "take back" at the same moment: exactly one wins, nothing doubles
  post = await up('b');
  off = await offer(m, post, ['m1']);
  await expect.poll(async () => (await call(a, 'getSwaps')).mine[0].offers.length, { timeout: 20000 }).toBe(1);
  const [x, y] = await Promise.all([call(a, 'swapAccept', off), call(m, 'swapWithdraw', off)]);
  expect([x, y].filter((r) => r.error)).toHaveLength(1);
  await saved(a); await saved(m);
  if (!x.error) await expect.poll(() => certs(request, 'Mil'), { timeout: 30000 }).toEqual([4712]);
  await expect.poll(async () => (await everywhere(request)).length, { timeout: 30000 }).toBe(all.length);
  await same();

  for (const p of [a, b, m]) expect(p.errors).toEqual([]);
});

test('written by hand, the database refuses to copy, keep or take a slab', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  await call(a, 'getWeeklyDeals');
  const up = await call(a, 'swapPost', 'a');
  await saved(a);
  await call(b, 'getSwaps');
  const off = await call(b, 'swapOffer', up.post.id, ['a']);
  await saved(b);
  expect(off.error).toBeUndefined();
  const all = await everywhere(request);

  const tries = await b.evaluate(async ([postId, offerId]) => {
    const A = MosjesSave.cloud.api(), fs = A.fs, ref = (path) => fs.doc(A.db, path), uid = A.uid();
    const meRef = ref('players/' + uid), me = (await fs.getDoc(meRef)).data();
    const post = (await fs.getDoc(ref('swapPosts/' + postId))).data(), offer = (await fs.getDoc(ref('swapOffers/' + offerId))).data();
    const write = (fn) => { const w = fs.writeBatch(A.db); fn(w); return w.commit().then(() => 'ALLOWED', (e) => e.code); };
    const keep = me.slabs[0], board = { owner: uid, ownerName: 'Coert', at: 1, status: 'open' };
    return {
      upButKept: await write((w) => w.set(ref('swapPosts/x1'), Object.assign({ slab: keep }, board))),
      upMadeUp: await write((w) => w.set(ref('swapPosts/x2'), Object.assign({ slab: Object.assign({}, keep, { cert: 1, grade: 10 }) }, board))),
      upBetterThanSaved: await write((w) => {
        w.set(ref('swapPosts/x3'), Object.assign({ slab: Object.assign({}, keep, { grade: 10 }) }, board));
        w.update(meRef, { slabs: me.slabs.slice(1) });
      }),
      takeTheirs: await write((w) => { w.delete(ref('swapPosts/' + postId)); w.update(meRef, { slabs: me.slabs.concat(post.slab) }); }),
      yesForThem: await write((w) => {
        w.update(ref('swapOffers/' + offerId), { status: 'accepted' });
        w.update(ref('swapPosts/' + postId), { status: 'done', offer: offerId });
        w.delete(ref('swapPosts/' + postId));
      }),
      backTwice: await write((w) => { w.delete(ref('swapOffers/' + offerId)); w.update(meRef, { slabs: me.slabs.concat(offer.slabs, offer.slabs) }); }),
      backBetter: await write((w) => {
        w.delete(ref('swapOffers/' + offerId));
        w.update(meRef, { slabs: me.slabs.concat(offer.slabs.map((s) => Object.assign({}, s, { grade: 10 }))) });
      }),
      dropped: await write((w) => w.delete(ref('swapOffers/' + offerId))),
      changed: await write((w) => w.update(ref('swapOffers/' + offerId), { slabs: [] })),
      // last: if it goes through, the writes above would be judged against another save
      backButKeepOffer: await write((w) => w.update(meRef, { slabs: me.slabs.concat(offer.slabs) }))
    };
  }, [up.post.id, off.offer.id]);
  /* 'upButKept' etc. must all be refused. A save can still be written on its own (the game trusts a player's own save,
     as for buying and selling): that is not a swap rule, so backButKeepOffer is only reported. */
  const { backButKeepOffer, ...rest } = tries;
  expect(rest).toEqual(Object.fromEntries(Object.keys(rest).map((k) => [k, 'permission-denied'])));
  test.info().annotations.push({ type: 'own-save', description: backButKeepOffer });
  if (backButKeepOffer !== 'ALLOWED') expect(await everywhere(request)).toEqual(all);
});

test('a hand-made entry with a card that does not exist is left off: the tab keeps working and runs nothing', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  await call(a, 'getWeeklyDeals');
  const junk = '<img src=x onerror="window.__pwned=1">';
  await plant(request, 'swapPosts/junk', { owner: 'someone', ownerName: junk.slice(0, 20), at: 2, status: 'open', slab: { id: 'j', cardId: junk, grade: 9, cert: 5 } });
  /* A real card with a date that breaks sorting, and a slab with a trap inside. */
  const trap = { toString: 'x', valueOf: 'x' };
  await plant(request, 'swapPosts/baddate', { owner: 'someone', ownerName: 'Eve', at: trap, status: 'open', slab: { id: 'k', cardId: 'kannetje-melk', grade: 9, cert: 6 } });
  await plant(request, 'swapPosts/badslab', { owner: 'someone', ownerName: 'Eve', at: 3, status: 'open', slab: { id: 'l', cardId: 'kannetje-melk', grade: 9, cert: 7, topper: trap } });
  const real = await call(a, 'swapPost', 'a');
  await saved(a);
  await go(b, 'market-swap');
  await expect(b.locator('.mh-ln [data-offer]')).toHaveCount(1, { timeout: 20000 });
  await expect(b.locator('.mh-ln [data-offer]')).toHaveAttribute('data-offer', real.post.id);
  expect(await b.evaluate(() => window.__pwned || 0)).toBe(0);
  expect(b.errors).toEqual([]);

  /* An offer with a broken grade report is never shown to the owner; a good one beside it is. */
  const owner = await a.evaluate(() => MosjesSave.cloud.uid());
  const offered = (scores) => ({ post: real.post.id, owner, ownerName: 'Gandalf', from: 'eve', fromName: 'Eve', at: 4, status: 'open',
    want: { cardId: 'kannetje-melk', grade: 9, finish: 'holo' }, slabs: [{ id: 'z', cardId: 'kannetje-melk', grade: 9, cert: 8, scores }] });
  await plant(request, 'swapOffers/' + real.post.id + '_eve', offered({ centering: junk, corners: 9, surface: 9, print: 9 }));
  expect((await call(b, 'swapOffer', real.post.id, ['a'])).error).toBeUndefined();
  await go(a, 'market-swap');
  await expect(a.locator('.sw-offer h2')).toHaveText(['Coert makes you an offer'], { timeout: 20000 });
  expect(a.errors).toEqual([]);
});

test('coins on top, online: held on the board, moved by the game with the slabs, and no write may lose or print them', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  for (const p of [a, b]) { await p.evaluate(() => MosjesSave.changeMe((s) => { s.coins = 3000; })); await saved(p); }
  const coins = async (name) => (await player(request, name)).coins;
  await call(a, 'getWeeklyDeals');
  const all = await everywhere(request);

  // Gandalf puts a slab up with 500 coins, through the screens
  await a.evaluate(() => MosjesSlabs.open('a'));
  await a.locator('#screen [data-do=swap]').click();
  await a.locator('.mk-confirm [data-swap-coins]').fill('500');
  await yes(a);
  await expect(a.locator('#toast:visible')).toHaveText('It is up for trade.', { timeout: 20000 });
  await saved(a);
  expect(await coins('Gandalf')).toBe(2500);
  const [post] = await docs(request, 'swapPosts');
  expect(post.coins).toBe(500);

  // Coert offers five slabs and 900 coins (the biggest write the rules get)
  await call(b, 'getSwaps');
  const id = (await b.evaluate(() => MarketService.getSwaps())).posts[0].id;
  const off = await call(b, 'swapOffer', id, ['a', 'c1', 'c2', 'c3', 'c4'], 900);
  expect(off.error).toBeUndefined();
  await saved(b);
  expect(await coins('Coert')).toBe(2100);

  // written by hand: a yes that leaves the coins behind (an old tab), and posts that do not pay their coins
  const hand = await a.evaluate(async ([postId, offerId]) => {
    const A = MosjesSave.cloud.api(), fs = A.fs, ref = (path) => fs.doc(A.db, path), uid = A.uid();
    const meRef = ref('players/' + uid), me = (await fs.getDoc(meRef)).data();
    const post = (await fs.getDoc(ref('swapPosts/' + postId))).data(), offer = (await fs.getDoc(ref('swapOffers/' + offerId))).data();
    const write = (fn) => { const w = fs.writeBatch(A.db); fn(w); return w.commit().then(() => 'ALLOWED', (e) => e.code); };
    const got = offer.slabs.map((s) => Object.assign({}, s, { at: 2, swapped: 2 }));
    const free = me.slabs[0];
    return {
      yesWithoutCoins: await write((w) => {
        w.update(ref('swapOffers/' + offerId), { status: 'accepted' });
        w.update(ref('swapPosts/' + postId), { status: 'done', offer: offerId });
        w.update(meRef, { slabs: me.slabs.concat(got) });
      }),
      takeDownWithoutCoins: await write((w) => { w.delete(ref('swapPosts/' + postId)); w.update(meRef, { slabs: me.slabs.concat(post.slab) }); }),
      coinsNotPaid: await write((w) => {
        w.set(ref('swapPosts/y1'), { owner: uid, ownerName: 'Gandalf', slab: free, at: 1, status: 'open', coins: 100 });
        w.update(meRef, { slabs: me.slabs.slice(1) });
      }),
      lessThanNothing: await write((w) => {
        w.set(ref('swapPosts/y2'), { owner: uid, ownerName: 'Gandalf', slab: free, at: 1, status: 'open', coins: -100 });
        w.update(meRef, { slabs: me.slabs.slice(1), coins: me.coins + 100 });
      })
    };
  }, [id, off.offer.id]);
  expect(hand).toEqual(Object.fromEntries(Object.keys(hand).map((k) => [k, 'permission-denied'])));
  expect(await everywhere(request)).toEqual(all);
  a.refused.length = 0;

  // the real yes, through the screens; Coert's game collects the slab and the 500 coins
  await go(a, 'market-swap');
  await a.locator('[data-yes]').click({ timeout: 20000 });
  await expect(a.locator('.mk-confirm')).toContainText('900 coins');
  await yes(a);
  await expect(a.locator('.mh-tile[aria-label="What happened"]')).toContainText('900 coins', { timeout: 20000 });
  await saved(a);
  expect(await coins('Gandalf')).toBe(3400);
  await b.goto(URL);
  await expect.poll(() => coins('Coert'), { timeout: 30000 }).toBe(2600);
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length).toBe(0);
  expect(await everywhere(request)).toEqual(all);

  // a no sends the coins home, and taking a slab down returns yours
  const up = await call(a, 'swapPost', 'c1', 250);
  expect(up.error).toBeUndefined();
  await saved(a);
  await call(b, 'getSwaps');
  const off2 = await call(b, 'swapOffer', up.post.id, ['c5'], 100);
  expect(off2.error).toBeUndefined();
  await saved(b);
  expect([await coins('Gandalf'), await coins('Coert')]).toEqual([3150, 2500]);
  await expect.poll(async () => (await call(a, 'swapDecline', off2.offer.id)).declined, { timeout: 20000 }).toBe(true);
  await expect.poll(() => coins('Coert'), { timeout: 30000 }).toBe(2600);
  expect((await call(a, 'swapUnpost', up.post.id)).back).toBe(true);
  await saved(a);
  expect(await coins('Gandalf')).toBe(3400);
  expect((await call(a, 'swapPost', 'c1', 100000)).error).toBe('You do not have that many coins.');
  expect(await everywhere(request)).toEqual(all);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});

/* Raw cards (20 Dec 2026): a loose copy goes up and into an offer; the rules let it leave a save exactly once and arrive
   exactly as it left. */
const copies = async (request, name, cardId) => (((await player(request, name)).copies || {})[cardId] || []).map((c) => c.uid).sort();
const giveRaw = (page, list) => page.evaluate((l) => MosjesSave.changeMe((p) => l.forEach(([id, finish, uid]) =>
  MosjesCopies.put(p, id, { finish, scores: { centering: 9, corners: 9, surface: 8, print: 9, v: 2 }, got: 1, uid }))), list);

test('raw cards: one up, a raw card and a slab offered for it, swapped; the rules take every move', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  await giveRaw(a, [['ming-natural', 'holo', 'g-holo']]); await saved(a);
  await giveRaw(b, [['binti-sharp-tongue', 'wavey', 'c-wavey']]); await saved(b);
  const mine = ((await player(request, 'Gandalf')).copies['ming-natural'] || []).find((c) => c.uid === 'g-holo');

  await go(a, 'market-swap');
  await a.locator('#screen [data-mh-sell]').click();
  await a.locator('.tp [data-israw="1"]').click();
  await a.locator('.tp [data-raw="ming-natural_holo"]').click();
  await a.locator('.tp [data-act="0"]').click();
  await yes(a);
  await expect(a.locator('#toast:visible')).toHaveText('It is up for trade.', { timeout: 20000 });
  await saved(a);
  expect(await copies(request, 'Gandalf', 'ming-natural')).not.toContain('g-holo');   // a starting Ming of his own stays
  expect((await docs(request, 'swapPosts')).map((p) => p.card && p.card.copy.uid)).toEqual(['g-holo']);

  await go(b, 'market-swap');
  await expect(b.locator('#screen .mh-ln:has([data-offer])')).toContainText('raw card', { timeout: 20000 });
  await b.locator('#screen [data-offer]').click();
  await b.locator('.tp [data-israw="1"]').click();
  await b.locator('.tp [data-raw="binti-sharp-tongue_wavey"]').click();
  await b.locator('.tp [data-israw=""]').click();
  await b.locator('.tp [data-slab=c1]').click();
  await b.locator('.tp .tp-acts .primary').click();
  await expect(b.locator('#toast:visible')).toContainText('Offer sent', { timeout: 20000 });
  await saved(b);
  expect(await copies(request, 'Coert', 'binti-sharp-tongue')).not.toContain('c-wavey');
  await b.goto('about:blank');

  await go(a, 'market-swap');
  await expect(a.locator('.sw-offer')).toContainText('Raw card', { timeout: 20000 });
  await a.locator('[data-yes]').click();
  await yes(a);
  await expect(a.locator('.mh-tile[aria-label="What happened"]')).toContainText('Coert', { timeout: 20000 });
  await saved(a);
  expect(await copies(request, 'Gandalf', 'binti-sharp-tongue')).toContain('c-wavey');
  expect(await certs(request, 'Gandalf')).toEqual([802, 4711, 4712, 4713]);

  await b.goto(URL);
  await expect.poll(async () => copies(request, 'Coert', 'ming-natural'), { timeout: 30000 }).toContain('g-holo');
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length).toBe(0);
  expect((await player(request, 'Coert')).copies['ming-natural'].find((c) => c.uid === 'g-holo')).toEqual(mine);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  expect(a.refused).toEqual([]); expect(b.refused).toEqual([]);
});

// A slab that is up, in an offer on another post (21 Dec 2026): the yes takes it off its own post in the same write (the
// real rules check it), the offers on that post go home, its coins come home, and every slab stays in one place.
test('a slab that is up goes into an offer: on the yes its own post closes, its offers go home, every slab in one place', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  const m = await join(browser, 'mil@test.nl', 'Mil', [{ id: 'm1', cardId: 'kannetje-melk', cert: 901 }]);
  const all = await everywhere(request);
  const coins = (await player(request, 'Coert')).coins;
  const ok = (r) => { expect(r.error).toBeUndefined(); return r; };
  const target = ok(await call(a, 'swapPost', 'b')).post.id;
  await saved(a);
  const own = ok(await call(b, 'swapPost', 'c1', 40)).post.id;   // Coert's own post, 40 coins on it
  await saved(b);
  await call(m, 'getSwaps');
  ok(await call(m, 'swapOffer', own, ['m1']));
  await saved(m);
  await call(b, 'getSwaps');
  const off = ok(await call(b, 'swapOffer', target, ['post|' + own, 'c2'])).offer;
  await saved(b);
  expect(off.postIds).toEqual([own]);
  expect(await everywhere(request)).toEqual(all);

  // Gandalf says yes through the screen
  await go(a, 'market-swap');
  await expect(a.locator('.sw-offer')).toContainText('Coert makes you an offer', { timeout: 20000 });
  await a.locator('[data-yes]').click();
  await yes(a);
  await expect(a.locator('.mh-tile[aria-label="What happened"]')).toContainText('Coert', { timeout: 20000 });
  await saved(a);
  expect(await certs(request, 'Gandalf')).toEqual([802, 803, 4711, 4713]);   // c1 from Coert's own post, c2 from the offer
  const left = (await docs(request, 'swapPosts')).find((p) => p._id === own);   // closed by this offer, or already cleared by Coert's open tab
  if (left) expect(left).toMatchObject({ status: 'done', offer: off.id });

  // everyone's game settles: Coert collects b and his own post goes (40 coins home), Mil's offer comes home
  await b.goto(URL);
  await expect.poll(async () => certs(request, 'Coert'), { timeout: 30000 }).toEqual([801, 804, 805, 806, 4712]);
  await m.goto(URL);
  await expect.poll(async () => certs(request, 'Mil'), { timeout: 30000 }).toEqual([901]);
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length, { timeout: 30000 }).toBe(0);
  expect((await player(request, 'Coert')).coins).toBe(coins);
  expect(await everywhere(request)).toEqual(all);
  for (const p of [a, b, m]) { expect(p.errors).toEqual([]); expect(p.refused).toEqual([]); }
});
