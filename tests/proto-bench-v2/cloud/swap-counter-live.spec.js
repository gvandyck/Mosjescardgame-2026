// Bench v2 Swap counter offers online (Gandalf, 21 Dec 2026): real accounts on the Firebase emulator, the real online code
// (js/market/swap-fire.js, swap-counter.js) and the real firestore.rules. His Gandoe for 3 of my slabs + coins, back and
// forth, and the database refuses a counter that would copy, keep or print a slab or coins.
// Run: npm run test:bench-cloud (or emulators:exec with this file only).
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
  /* The admin's Firebase usage warning (js/app/usage-watch.js) is stale on the emulator and covers the buttons. */
  await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style'); st.textContent = '#usage-watch{display:none!important}'; document.head.appendChild(st);
  }));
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

/* Where every slab is now, by cert: saves, posts, and offers not yet in the owner's save (open, declined). */
async function everywhere(request) {
  const [players, posts, offers] = await Promise.all(['players', 'swapPosts', 'swapOffers'].map((c) => docs(request, c)));
  return [...players.flatMap((p) => p.slabs || []), ...posts.map((p) => p.slab), ...offers.filter((o) => o.status !== 'accepted').flatMap((o) => o.slabs)]
    .map((s) => s.cert).sort((a, b) => a - b);
}
const coins = async (request, name) => (await player(request, name)).coins;

const MINE = [1, 2, 3, 4].map((i) => ({ id: 'g' + i, cardId: ['kannetje-melk', 'coert-tech-savant', 'gandoe-cloude-wizard', 'ming-natural'][i - 1], cert: 100 + i, grade: 6 + i }));
const THEIRS = [{ id: 'c0', cardId: 'gandoe-destroyer', cert: 8020, grade: 10 }, { id: 'c1', cardId: 'kannetje-melk', cert: 201, grade: 5 }];

async function setUp(browser, request) {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  const up = await call(b, 'swapPost', 'c0');
  expect(up.error).toBeUndefined();
  await saved(b);
  await call(a, 'getSwaps');
  const off = await call(a, 'swapOffer', up.post.id, ['g1']);
  expect(off.error).toBeUndefined();
  await saved(a);
  return { a, b, post: up.post.id, offer: off.offer.id };
}

test('his Gandoe for 3 of my slabs + coins, online: he counters, I say yes, his game finishes it, every slab in one place', async ({ browser, request }) => {
  const { a, b, offer } = await setUp(browser, request);
  const all = await everywhere(request);
  const before = { g: await coins(request, 'Gandalf'), c: await coins(request, 'Coert') };

  // Coert counters through the screen: g1 + g2 + g3, and 300 coins from Gandalf
  await go(b, 'market-swap');
  await b.locator('#screen [data-counter]').click({ timeout: 20000 });
  await b.locator('.tp [data-slab=g2]').click();
  await b.locator('.tp [data-slab=g3]').click();
  await b.locator('.tp [data-coin]').fill('300');
  await b.locator('.tp .tp-acts .primary').click();
  await expect(b.locator('#toast:visible')).toHaveText('Counter sent to Gandalf.', { timeout: 20000 });
  expect((await docs(request, 'swapOffers'))[0]).toMatchObject({ turn: 'from', ask: { slabs: ['g1', 'g2', 'g3'], coins: 300, topUp: 0, cards: false } });
  expect(await everywhere(request)).toEqual(all);

  // Gandalf says yes; Coert's open game finishes the swap, then Gandalf's collects the Gandoe
  await go(a, 'market-swap');
  await expect(a.locator('#screen .sw-offer', { hasText: 'Coert sends a counter offer' }).locator('[data-side-of=give] .mh-and')).toContainText('300', { timeout: 20000 });
  await a.locator('#screen [data-ask-yes]').click();
  await yes(a);
  await expect(a.locator('#toast:visible')).toContainText('You said yes', { timeout: 20000 });
  await expect.poll(() => certs(request, 'Gandalf'), { timeout: 40000 }).toEqual([104, 8020]);
  await expect.poll(() => certs(request, 'Coert'), { timeout: 40000 }).toEqual([101, 102, 103, 201]);
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length, { timeout: 30000 }).toBe(0);
  expect(await everywhere(request)).toEqual(all);
  expect(await coins(request, 'Gandalf')).toBe(before.g - 300);
  expect(await coins(request, 'Coert')).toBe(before.c + 300);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  expect(a.refused).toEqual([]); expect(b.refused).toEqual([]);
});

test('back and forth online: a counter back with coins, the owner adds coins himself; hand-made writes are refused', async ({ browser, request }) => {
  const { a, b, post, offer } = await setUp(browser, request);
  const all = await everywhere(request);
  const before = { g: await coins(request, 'Gandalf'), c: await coins(request, 'Coert') };
  expect((await call(b, 'swapCounter', offer, { slabs: ['g2', 'g3'], cards: false, coins: 0, topUp: 0 })).countered).toBe(true);
  // the owner can't take the old offer while his counter waits
  expect((await call(b, 'swapAccept', offer)).error).toContain('Wait');

  // Gandalf counters back: g1 + g2, 100 coins of his
  await call(a, 'getSwaps');
  expect((await call(a, 'swapReoffer', offer, ['g1', 'g2'], 100, 0, true, false)).countered).toBe(true);
  await saved(a);
  expect(await certs(request, 'Gandalf')).toEqual([103, 104]);
  expect(await coins(request, 'Gandalf')).toBe(before.g - 100);
  expect(await everywhere(request)).toEqual(all);

  // by hand: Gandalf may not put in a slab he does not give up, a made-up one, or coins he does not pay; Coert may not
  // change Gandalf's offer, nor take a top-up he does not pay
  const hand = await a.evaluate(async (offerId) => {
    const A = MosjesSave.cloud.api(), fs = A.fs, ref = (path) => fs.doc(A.db, path), uid = A.uid();
    const meRef = ref('players/' + uid), me = (await fs.getDoc(meRef)).data(), o = (await fs.getDoc(ref('swapOffers/' + offerId))).data();
    const write = (fn) => { const w = fs.writeBatch(A.db); fn(w); return w.commit().then(() => 'ALLOWED', (e) => e.code); };
    const keep = me.slabs[0];
    return {
      slabStaysInSave: await write((w) => w.update(ref('swapOffers/' + offerId), { slabs: o.slabs.concat(keep), turn: 'owner', at: 5 })),
      madeUpSlab: await write((w) => w.update(ref('swapOffers/' + offerId), { slabs: o.slabs.concat(Object.assign({}, keep, { cert: 1, grade: 10 })), turn: 'owner', at: 5 })),
      takeBackButKeepIt: await write((w) => w.update(ref('swapOffers/' + offerId), { slabs: o.slabs.slice(1), turn: 'owner', at: 5 })),
      coinsNotPaid: await write((w) => w.update(ref('swapOffers/' + offerId), { coins: 900, turn: 'owner', at: 5 })),
      coinsNotBack: await write((w) => w.update(ref('swapOffers/' + offerId), { coins: 0, turn: 'owner', at: 5 }))
    };
  }, offer);
  expect(hand).toEqual(Object.fromEntries(Object.keys(hand).map((k) => [k, 'permission-denied'])));
  const owner = await b.evaluate(async ([offerId, postId]) => {
    const A = MosjesSave.cloud.api(), fs = A.fs, ref = (path) => fs.doc(A.db, path);
    const write = (fn) => { const w = fs.writeBatch(A.db); fn(w); return w.commit().then(() => 'ALLOWED', (e) => e.code); };
    return {
      ownerChangesTheOffer: await write((w) => w.update(ref('swapOffers/' + offerId), { slabs: [], coins: 0 })),
      ownerSetsAgreed: await write((w) => w.update(ref('swapOffers/' + offerId), { agreed: true, ask: { slabs: [] }, turn: 'from', askAt: 1 }))
    };
  }, [offer, post]);
  expect(owner.ownerChangesTheOffer).toBe('permission-denied');
  expect(owner.ownerSetsAgreed).toBe('permission-denied');
  expect(await everywhere(request)).toEqual(all);

  // Coert counters again: g2 + g3, and he adds 200 himself. Gandalf says yes: g1 and his 100 come home
  expect((await call(b, 'swapCounter', offer, { slabs: ['g2', 'g3'], cards: false, coins: 0, topUp: 200 })).countered).toBe(true);
  await expect.poll(() => a.evaluate(() => MarketService.getSwaps().then((d) => d.offers[0] && d.offers[0].turn)), { timeout: 20000 }).toBe('from');
  const r = await call(a, 'swapReoffer', offer, ['g2', 'g3'], 0, 200, true, true);
  expect(r.agreed).toBe(true);
  await expect.poll(() => certs(request, 'Gandalf'), { timeout: 40000 }).toEqual([101, 104, 8020]);
  await expect.poll(() => certs(request, 'Coert'), { timeout: 40000 }).toEqual([102, 103, 201]);
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length, { timeout: 30000 }).toBe(0);
  expect(await everywhere(request)).toEqual(all);
  expect(await coins(request, 'Gandalf')).toBe(before.g + 200);
  expect(await coins(request, 'Coert')).toBe(before.c - 200);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});

/* 21 Dec bug report ("coert just sent a counter but its not showing"): a real vault is big (75 slabs with toppers, studio
   cases, own marks). The offer carries the vault for the owner's counter: it must still go through, and the counter too. */
test('a big real-looking vault: the offer, a counter and the answer all go through and show up', async ({ browser, request }) => {
  const big = Array.from({ length: 75 }, (_, i) => ({ id: 's' + i, cardId: ['kannetje-melk', 'coert-tech-savant', 'gandoe-cloude-wizard', 'ming-natural'][i % 4],
    cert: 300 + i, grade: 10, finish: ['confetti', 'wavey', 'dubbel'][i % 3], holo: true, own: true, topper: { no: 1, of: 1 },
    scores: { centering: 10, corners: 10, surface: 10, print: 9.5, v: 3 }, studio: i % 5 ? undefined : { case: 'midnight' }, at: 1797000000000 + i }))
    .map((s) => JSON.parse(JSON.stringify(s)));
  const g = await join(browser, 'gandalf@test.nl', 'Gandalf', [{ id: 'r', cardId: 'gandoe-destroyer', cert: 8020, grade: 10 }]);
  const c = await join(browser, 'coert@test.nl', 'Coert', big);
  const up = await call(g, 'swapPost', 'r');
  expect(up.error).toBeUndefined();
  await saved(g);
  await call(c, 'getSwaps');
  const off = await call(c, 'swapOffer', up.post.id, ['s1']);
  expect(off.error).toBeUndefined();
  await saved(c);
  await go(g, 'market-swap');
  await expect(g.locator('#screen .sw-offer')).toContainText('Coert makes you an offer', { timeout: 20000 });
  const ctr = await call(g, 'swapCounter', off.offer.id, { slabs: ['s1', 's73', 's74'], cards: false, coins: 0, topUp: 0 });
  expect(ctr).toEqual({ countered: true });
  await go(c, 'market-swap');
  await expect(c.locator('#screen .sw-offer', { hasText: 'Gandalf sends a counter offer' })).toBeVisible({ timeout: 20000 });
  const back = await call(c, 'swapReoffer', off.offer.id, ['s1', 's72'], 0, 0, true, false);
  expect(back.error).toBeUndefined();
  await go(g, 'market-swap');
  await expect(g.locator('#screen .sw-offer')).toContainText('Coert makes you an offer', { timeout: 20000 });
  await expect(g.locator('#screen .sw-offer .mh-thing')).toHaveCount(3);   // every card shows, his own slab that is up too
  expect(g.errors).toEqual([]); expect(c.errors).toEqual([]);
});

/* 21 Dec, Coert's case: he owns the post, has 0 coins, and counters through the screens on an offer that carries a full
   60-slab vault (signed slabs, half grades). The counter must reach the database and show up for the one who offered. */
test('the owner with 0 coins counters through the screens on a full vault; the offerer sees it', async ({ browser, request }) => {
  const vault = Array.from({ length: 70 }, (_, i) => JSON.parse(JSON.stringify({ id: 'v' + i, cardId: ['kannetje-melk', 'coert-tech-savant', 'gandoe-cloude-wizard', 'ming-natural'][i % 4],
    cert: 500 + i, grade: i % 7 ? 10 : 9.5, finish: ['confetti', 'wavey', 'dubbel', 'holo'][i % 4], holo: true, topper: { no: 1, of: 1 },
    scores: { centering: 10, corners: i % 3 ? 10 : 9.5, surface: 10, print: 10, v: 3 }, at: 1797000000000 + i,
    sign: i % 9 ? undefined : { at: 1796840015536, name: 'Gandalf', r: -0.036, x: 0.96, y: 0.605 }, signedBy: i % 9 ? undefined : 'player' })));
  const g = await join(browser, 'gandalf@test.nl', 'Gandalf', vault);
  const c = await join(browser, 'coert@test.nl', 'Coert', [{ id: 'dj', cardId: 'gandoe-destroyer', cert: 133, grade: 10 }]);
  await c.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 0; }));
  await saved(c);
  const up = await call(c, 'swapPost', 'dj');
  expect(up.error).toBeUndefined();
  await saved(c);
  await call(g, 'getSwaps');
  const off = await call(g, 'swapOffer', up.post.id, ['v69']);
  expect(off.error).toBeUndefined();
  await saved(g);

  await go(c, 'market-swap');
  await c.locator('#screen [data-counter]').click({ timeout: 20000 });
  await c.locator('.tp [data-slab=v68]').click();
  await c.locator('.tp [data-slab=v67]').click();
  await c.locator('.tp [data-coin]').fill('500');
  await c.locator('.tp .tp-acts .primary').click();
  await expect(c.locator('#toast:visible')).toHaveText('Counter sent to Gandalf.', { timeout: 20000 });
  expect((await docs(request, 'swapOffers'))[0]).toMatchObject({ turn: 'from', ask: { slabs: ['v69', 'v68', 'v67'], coins: 500 } });
  await go(g, 'market-swap');
  await expect(g.locator('#screen .sw-offer', { hasText: 'Coert sends a counter offer' })).toBeVisible({ timeout: 20000 });
  expect(g.errors).toEqual([]); expect(c.errors).toEqual([]);
});

/* Both sides (Gandalf, 21 Dec: "pick from my collection AND theirs"): Gandalf offers g1 + g2 for Coert's Gandoe and asks
   for Coert's other slab (c1) on top. Coert says yes: c1 leaves his save on the yes, Gandalf collects the Gandoe and c1. */
test('both sides online: I ask for his post + another slab of his, he says yes, every slab in one place', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  const up = await call(b, 'swapPost', 'c0');
  expect(up.error).toBeUndefined();
  await saved(b);
  const all = await everywhere(request);
  expect((await docs(request, 'swapPosts'))[0].vault.map((s) => s.id)).toEqual(['c1']);

  // a made-up extra and too many extras are refused, by the game and by the rules
  await call(a, 'getSwaps');
  expect((await call(a, 'swapOffer', up.post.id, ['g1'], 0, ['nope'])).error).toContain('Pick from their slabs');
  const tooMany = await a.evaluate(async (postId) => {
    const A = MosjesSave.cloud.api(), fs = A.fs;
    return fs.setDoc(fs.doc(A.db, 'swapOffers/hand1'), { post: postId, from: A.uid(), more: ['a', 'b', 'c', 'd', 'e'] }).then(() => 'ALLOWED', (e) => e.code);
  }, up.post.id);
  expect(tooMany).toBe('permission-denied');

  // through the screens: You give g1 + g2, You get the Gandoe + c1
  await go(a, 'market-swap');
  await a.locator('#screen [data-offer]').click({ timeout: 20000 });
  await a.locator('.tp [data-slab=g1]').click();
  await a.locator('.tp [data-slab=g2]').click();
  await a.locator('.tp [data-side=get]').click();
  await a.locator('.tp [data-slab=c1]').click();
  await expect(a.locator('.tp .tp-acts .primary')).toHaveText('Send: 2 for 2');
  await a.locator('.tp .tp-acts .primary').click();
  await expect(a.locator('#toast:visible')).toContainText('Offer sent', { timeout: 20000 });
  expect((await docs(request, 'swapOffers'))[0].more).toEqual(['c1']);

  await go(b, 'market-swap');
  const card = b.locator('#screen .sw-offer', { hasText: 'Gandalf makes you an offer' });
  await expect(card.locator('.mh-thing')).toHaveCount(4, { timeout: 20000 });
  await b.locator('#screen [data-yes]').click();
  await yes(b);
  await expect.poll(() => certs(request, 'Coert'), { timeout: 40000 }).toEqual([101, 102]);
  await expect.poll(() => certs(request, 'Gandalf'), { timeout: 40000 }).toEqual([103, 104, 201, 8020]);
  await expect.poll(async () => (await docs(request, 'swapPosts')).length + (await docs(request, 'swapOffers')).length, { timeout: 30000 }).toBe(0);
  expect(await everywhere(request)).toEqual(all);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  expect(a.refused).toEqual([]); expect(b.refused).toEqual([]);
});

/* The owner counters with one of his own on top (ask.more); the offerer says yes; the owner's game finishes it. */
test('both sides in an online counter: he adds his own slab, I say yes, his game finishes it', async ({ browser, request }) => {
  const { a, b, offer } = await setUp(browser, request);
  const all = await everywhere(request);
  expect((await call(b, 'swapCounter', offer, { slabs: ['g1', 'g2'], cards: false, coins: 0, topUp: 0, more: ['c1'] })).countered).toBe(true);
  await go(a, 'market-swap');
  await expect(a.locator('#screen .sw-offer', { hasText: 'Coert sends a counter offer' }).locator('.mh-thing')).toHaveCount(4, { timeout: 20000 });
  await a.locator('#screen [data-ask-yes]').click();
  await yes(a);
  await expect(a.locator('#toast:visible')).toContainText('You said yes', { timeout: 20000 });
  await expect.poll(() => certs(request, 'Gandalf'), { timeout: 40000 }).toEqual([103, 104, 201, 8020]);
  await expect.poll(() => certs(request, 'Coert'), { timeout: 40000 }).toEqual([101, 102]);
  expect(await everywhere(request)).toEqual(all);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});

/* 21 Dec: Coert's DJ 80/20 was put up before the both-sides release, so it had no vault ("Coert has no other slabs").
   The owner's game fills it in once; then the offerer can ask for more. Anyone else may not write it. */
test('a post from before the release gets the owner vault from his own game', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf', MINE);
  const b = await join(browser, 'coert@test.nl', 'Coert', THEIRS);
  await b.close();
  const up = await call(a, 'swapPost', 'g1');   // a stand-in: Gandalf's own post, made old by hand
  expect(up.error).toBeUndefined();
  const path = DOCS + '/swapPosts/' + up.post.id;
  expect((await request.patch(path + '?updateMask.fieldPaths=vault', { headers: SKIP, data: { fields: {} } })).ok()).toBe(true);
  expect((await docs(request, 'swapPosts'))[0].vault).toBeUndefined();
  // the owner's open game fills it once
  await a.evaluate(() => window.MosjesFire && MosjesFire.keep ? MosjesFire.keep() : null);
  await expect.poll(async () => ((await docs(request, 'swapPosts'))[0].vault || []).map((s) => s.id).sort(), { timeout: 30000 }).toEqual(['g2', 'g3', 'g4']);
  expect(a.errors).toEqual([]); expect(a.refused).toEqual([]);
});

/* 21 Dec: a counter sent before the fix named an old slab of Coert's that was not in its slab list. Coert's open game sends
   the list again; then Gandalf sees it and Yes is on. Only the owner may write that list, and only the list. */
test('a counter slab list that misses a slab he gives is filled in by his own game', async ({ browser, request }) => {
  const { a, b, offer } = await setUp(browser, request);
  expect((await call(b, 'swapCounter', offer, { slabs: ['g1'], cards: false, coins: 0, topUp: 0, more: ['c1'] })).countered).toBe(true);
  const path = DOCS + '/swapOffers/' + offer;
  expect((await request.patch(path + '?updateMask.fieldPaths=ownerVault', { headers: SKIP, data: { fields: { ownerVault: { arrayValue: {} } } } })).ok()).toBe(true);
  await expect.poll(async () => ((await docs(request, 'swapOffers'))[0].ownerVault || []).map((s) => s.id), { timeout: 30000 }).toContain('c1');
  // Gandalf may not write it
  const denied = await a.evaluate(async (id) => {
    const A = MosjesSave.cloud.api(), fs = A.fs;
    return fs.updateDoc(fs.doc(A.db, 'swapOffers/' + id), { ownerVault: [] }).then(() => 'ALLOWED', (e) => e.code);
  }, offer);
  expect(denied).toBe('permission-denied');
  await go(a, 'market-swap');
  const card = a.locator('#screen .sw-offer', { hasText: 'Coert sends a counter offer' });
  await expect(card.locator('.mh-thing')).toHaveCount(3, { timeout: 20000 });   // g1, and his Gandoe + c1
  await expect(card.locator('[data-ask-yes]')).toBeEnabled();
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
});
