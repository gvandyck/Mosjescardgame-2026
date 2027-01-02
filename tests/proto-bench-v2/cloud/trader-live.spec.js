// Bench v2 Weekend Trader online (8 Dec 2026): two friends on the Firebase emulator, through the real screens, the real
// online code (js/market/ruil-fire.js, sign-fire.js) and the real firestore.rules. The admin moves the shared clock to
// an evening he is in town; both see the same request; one trades; the weekend's autograph count is shared; what he took reaches the
// Market a week later; the day after he is gone.
// Run: npm run test:bench-cloud. On other emulator ports (when 8080 / 9099 are in use): EMU_FS=8181 EMU_AUTH=9199.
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

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.post(DOCS + '/allowlist?documentId=gandalf@test.nl', { headers: SKIP, data: { fields: { admin: { booleanValue: true } } } });
});

async function join(browser, email, name) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS_PORT) });
  });
  const page = await ctx.newPage();
  page.errors = []; page.refused = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (/permission|PERMISSION|\[ruil\]|\[sign\]/.test(m.text())) page.refused.push(m.text()); });
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  return page;
}
const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
const mine = async (request, name) => (await docs(request, 'players')).find((p) => p.name === name);

/* Slabs that fit what he asks (one more than he wants), and coins for a gold pen. */
async function stock(page, r, prefix) {
  await page.evaluate(([req, pre]) => {
    /* A sum of slabs (9 Dec): the dearest Fuzzy 10s. */
    const finish = req.upTo ? 'dubbel' : req.finishes.length > 1 ? 'holo' : req.finishes[0];
    const dear = req.upTo ? req.cards.slice().sort((a, b) => MosjesMarketPrices.value(b, 10, 'dubbel') - MosjesMarketPrices.value(a, 10, 'dubbel')) : req.cards;
    MosjesSave.changeMe((p) => {
      for (let i = 0; i <= req.count; i++) {
        p.slabs.push({ id: pre + i, cardId: dear[i % dear.length], grade: 10, finish, holo: finish !== 'normal', at: 1 + i, cert: 10 + i,
          scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });
      }
      p.coins = 400000;
    });
  }, [r, prefix]);
  await saved(page);
}
/* The admin's dev button: the shared clock, for everyone. to = 'friday' | 'later' (+8 days) | 'monday'. Waits until this
   game has heard of the new time, so the next jump starts from it. */
async function clock(page, to) {
  await page.evaluate(async (where) => {
    const M = MarketService, h = MosjesRuil.hours(M.now());
    const by = where === 'later' ? 8 * 86400e3 : where === 'friday' ? (h.open ? 0 : h.opensAt - M.now() + 3600e3) : h.closesAt - M.now() + 3 * 3600e3;
    const target = M.now() + by;
    if (by) await M.dev.jump(by);
    for (let i = 0; i < 200 && M.now() < target - 60e3; i++) await new Promise((r) => setTimeout(r, 50));
    if (M.now() < target - 60e3) throw new Error('the clock did not move');
  }, to);
}
const synced = (page) => expect.poll(() => page.evaluate(() => MosjesRuil.hours(MarketService.now()).open), { timeout: 20000 }).toBe(true);

test('a weekend at the Trader, online: trade, shared autograph count, his slabs on the shelf a week later', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf');
  const b = await join(browser, 'coert@test.nl', 'Coert');
  await a.evaluate(() => MarketService.getWeeklyDeals());   // the market world exists
  await clock(a, 'friday');
  await b.evaluate(() => MarketService.getWeeklyDeals());
  await synced(b);

  const visit = await a.evaluate(() => MarketService.ruilVisit());
  expect(visit.error).toBeUndefined();
  expect(visit.open).toBe(true);
  const r = visit.requests[0];
  expect((await b.evaluate(() => MarketService.ruilVisit())).requests).toEqual(visit.requests);
  expect(await docs(request, 'ruilVisits')).toHaveLength(1);

  // Gandalf trades, through the screens
  await stock(a, r, 'ga');
  await a.evaluate(() => Shell.go('trader'));
  await expect(a.locator('.tr-ask h2')).toHaveText(r.label);
  await a.locator('[data-pick]').click();
  await expect(a.locator('.tr-pk').first()).toBeVisible();
  for (const id of (await a.locator('.tr-tick').evaluateAll((l) => l.map((x) => x.dataset.slab))).slice(0, r.count)) await a.locator('.tr-tick[data-slab="' + id + '"]').click();
  const given = await a.locator('.tr-pk.on .tr-tick').evaluateAll((l) => l.map((x) => x.dataset.slab));
  await a.locator('[data-next]').click();
  await a.locator('[data-give]').click();
  await expect(a.locator('.tr-won .mk')).toHaveAttribute('aria-label', 'Signed by Obby House', { timeout: 20000 });
  if (SHOTS) await a.screenshot({ path: SHOTS + '/live-traded.png' });
  await saved(a);
  let ga = await mine(request, 'Gandalf');
  expect(ga.slabs.filter((s) => given.includes(s.id))).toEqual([]);
  expect(ga.slabs.filter((s) => s.ruil)).toHaveLength(1);
  expect((await docs(request, 'ruilTrades'))).toHaveLength(1);
  expect((await docs(request, 'weekendHold'))[0].slabs).toHaveLength(r.count);

  // once per weekend, also for a stale tab that asks again
  await stock(a, r, 'gb');
  const again = await a.evaluate(([n]) => MarketService.ruilTrade(0, Array.from({ length: n }, (_, i) => 'gb' + i)), [r.count]);
  expect(again.error).toContain('already');
  await a.evaluate(() => Shell.go('trader'));
  await expect(a.locator('.tr-who')).toContainText('Done for this weekend');

  // autographs: gold by Gandalf, silver by Coert, one shared count
  await a.locator('[data-sign]').click();
  await a.locator('[data-ink=gold]').click();
  const signedId = await a.locator('.tr-pk.on').getAttribute('data-slab');
  await a.locator('[data-next]').click();
  await a.locator('[data-write]').click();
  await expect(a.locator('.tr-mid .tr-note')).toHaveText('4 of 5 left this weekend.', { timeout: 20000 });
  await saved(a);
  ga = await mine(request, 'Gandalf');
  expect(ga.coins).toBe(250000);
  expect(ga.slabs.find((s) => s.id === signedId)).toMatchObject({ signedBy: 'player', sign: { name: 'Gandalf', ink: 'gold' } });

  await stock(b, r, 'co');
  await b.evaluate(() => Shell.go('trader'));
  await expect(b.locator('.tr-auto')).toContainText('4 of 5 left');
  await b.locator('[data-sign]').click();
  await b.locator('[data-next]').click();
  await b.locator('[data-write]').click();
  await expect(b.locator('.tr-mid .tr-note')).toHaveText('3 of 5 left this weekend.', { timeout: 20000 });
  await saved(b);
  expect((await mine(request, 'Coert')).coins).toBe(300000);
  expect((await docs(request, 'signWeeks'))[0].n).toBe(2);

  // the real rules are on: an autograph nobody paid for, and a prize without handing anything in, are refused
  const cheats = await b.evaluate(async ([week, prize]) => {
    const A = MosjesSave.cloud.api(), ref = (path) => A.fs.doc(A.db, path), no = (job) => job.then(() => 'allowed', (e) => e.code);
    return [await no(A.fs.setDoc(ref('signWeeks/' + week), { n: 3, by: A.uid() })),
      await no(A.fs.setDoc(ref('ruilTrades/' + A.uid() + '_' + week + '_0'), { uid: A.uid(), week, slot: 0, give: [], got: { cardId: prize }, at: 1 }))];
  }, [visit.week, r.prize]);
  expect(cheats).toEqual(['permission-denied', 'permission-denied']);
  b.refused.length = 0;   // the browser logs those two refusals itself

  // a week later what he took is on the shelf, once
  await clock(a, 'later');
  await a.evaluate(() => Shell.go('market'));
  await expect.poll(async () => (await docs(request, 'weekendHold')).length, { timeout: 30000 }).toBe(0);
  expect((await docs(request, 'stock')).filter((s) => s._id.startsWith('w-'))).toHaveLength(r.count);

  // the day after: he is gone, and sells nothing
  await clock(a, 'monday');
  await a.evaluate(() => Shell.go('trader'));
  await expect(a.locator('.tr-who')).toContainText('He is not in town', { timeout: 20000 });
  expect((await a.evaluate(() => MarketService.signSlab('gb0', 'silver'))).error).toContain('not in town');
  expect((await a.evaluate(() => MarketService.ruilTrade(0, ['gb0']))).error).toContain('not in town');

  expect(a.errors).toEqual([]);
  expect(b.errors).toEqual([]);
  expect(a.refused).toEqual([]);
  expect(b.refused).toEqual([]);
});

// Gandalf, 26 Dec 2026: everyone gets 1 free signature as a present. Online with the real rules: no coins, and the count
// all players share stays as it is; the next signature is a paid one again.
test('the free signature: given once at sign-in in a present, spent at the Trader, the weekend count untouched', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Friend');
  await a.evaluate(() => MarketService.getWeeklyDeals());
  await clock(a, 'friday');
  const r = (await a.evaluate(() => MarketService.ruilVisit())).requests[0];
  await stock(a, r, 'fr');
  await a.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; p.createdAt = Date.UTC(2026, 11, 17); }));   // after the older presents
  await saved(a);
  await a.reload();
  const pop = a.locator('.gift-pop');
  await pop.getByRole('button', { name: 'Open', exact: true }).click({ timeout: 30000 });
  await expect(pop.locator('h2')).toHaveText('1 free signature');
  await saved(a);
  expect((await mine(request, 'Friend')).stats.freeSigns).toBe(1);
  await pop.getByRole('button', { name: 'Sign a slab' }).click();
  await expect(a.locator('[data-next]')).toHaveText('Sign for free', { timeout: 20000 });
  const id = await a.locator('.tr-pk.on').getAttribute('data-slab');
  await a.locator('[data-ink=gold]').click();
  await a.locator('[data-next]').click();
  await a.locator('[data-write]').click();
  await expect(a.locator('.tr-mid .tr-note')).toHaveText('5 of 5 left this weekend.', { timeout: 20000 });
  await saved(a);
  let me = await mine(request, 'Friend');
  expect([me.coins, me.stats.freeSigns]).toEqual([100000, 0]);
  expect(me.slabs.find((s) => s.id === id)).toMatchObject({ signedBy: 'player', sign: { ink: 'gold' } });
  expect(await docs(request, 'signWeeks')).toEqual([]);
  const other = me.slabs.find((s) => !s.signedBy).id;
  expect((await a.evaluate((x) => MarketService.signSlab(x, 'silver'), other)).left).toBe(4);
  await saved(a);
  me = await mine(request, 'Friend');
  expect(me.coins).toBe(0);
  // and off again, for free (Gandalf, 26 Dec): the slab is bare in the save, the weekend count stays
  expect((await a.evaluate((x) => MarketService.unsignSlab(x, MosjesSigning.signedAt(MosjesSave.me().slabs.find((s) => s.id === x))), other)).error).toBeUndefined();
  await saved(a);
  me = await mine(request, 'Friend');
  const bare = me.slabs.find((s) => s.id === other);
  expect([bare.signedBy, bare.sign, me.coins, (await docs(request, 'signWeeks'))[0].n]).toEqual([undefined, undefined, 0, 1]);
  await a.reload();
  await expect(a.locator('body')).toHaveAttribute('data-route', /./, { timeout: 30000 });
  await a.waitForTimeout(1500);
  await expect(pop).toHaveCount(0);   // never a second time
  expect(a.errors).toEqual([]);
  expect(a.refused).toEqual([]);
});

// Whatever is in the database (until the rules close it to players, any signed-in player can write it first), the game
// never runs it. Planted past the rules, so it holds with the live rules and the stricter ones.
test('a request with a script in it is never run, and autographs still work', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf');
  await a.evaluate(() => MarketService.getWeeklyDeals());
  await clock(a, 'friday');
  const [week, card] = await a.evaluate(() => [MosjesRuil.hours(MarketService.now()).week, MosjesMarketPrices.cards()[0].id]);
  await plant(request, 'ruilVisits/' + week, { week, requests: [{ kind: 'finish', label: '1 slab', minGrade: 1, minValue: 0,
    count: '<img src=x onerror="window.__ran=1">', finishes: ['normal'], cards: [card], prize: card }] });

  await a.evaluate(() => Shell.go('trader'));
  await expect(a.locator('.tr-auto')).toBeVisible({ timeout: 20000 });
  await a.waitForTimeout(1000);
  expect(await a.evaluate(() => window.__ran)).toBeUndefined();
  await expect(a.locator('.tr-broken')).toContainText('Something is wrong');
  await expect(a.locator('[data-pick]')).toHaveCount(0);
  expect((await a.evaluate(() => MarketService.ruilTrade(0, ['x']))).error).toBeTruthy();
  await a.evaluate(() => Shell.go('trader-pick'));
  await expect(a).toHaveURL(/#trader$/);
  expect(await a.evaluate(() => window.__ran)).toBeUndefined();
  expect(a.errors).toEqual([]);
});

// Gandalf, 9 Dec 2026: the Traded Slab is a 10, so it gets a "No." like any 10: the first of a card No. 1, the second No. 2, kept on
// the card's Wavey list (toppers/{card}_vissa, 2 Jan 2027), claimed in the same write as the trade, with the real rules.
test('the Traded Slab gets a No. online: No. 1, then No. 2, on the Wavey list, both in the saves', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf');
  const b = await join(browser, 'coert@test.nl', 'Coert');
  await a.evaluate(() => MarketService.getWeeklyDeals());
  await clock(a, 'friday');
  await b.evaluate(() => MarketService.getWeeklyDeals());
  await synced(b);
  const r = (await a.evaluate(() => MarketService.ruilVisit())).requests[0];
  const trade = async (page, pre) => {
    await stock(page, r, pre);
    const got = await page.evaluate(([n, p]) => MarketService.ruilTrade(0, Array.from({ length: n }, (_, i) => p + i)), [r.count, pre]);
    expect(got.error).toBeUndefined();
    await saved(page);
    return got.slab;
  };
  const peek = () => a.evaluate((id) => MarketService.nextNo({ cardId: id, grade: 10, finish: 'wavey', ruil: { week: 0, at: 0 } }), r.prize);
  expect(await peek()).toEqual({ no: 1 });   // the "You get" preview: nothing claimed by looking
  expect(await peek()).toEqual({ no: 1 });
  const first = await trade(a, 'ga'), second = await trade(b, 'gb');
  expect(await peek()).toEqual({ no: 3 });
  expect([first.topper && first.topper.no, second.topper && second.topper.no]).toEqual([1, 2]);
  expect(first.cert).not.toBe(second.cert);
  expect((await mine(request, 'Gandalf')).slabs.find((s) => s.ruil).topper.no).toBe(1);
  expect((await mine(request, 'Coert')).slabs.find((s) => s.ruil).topper.no).toBe(2);
  const lists = await docs(request, 'toppers');
  expect(lists.find((d) => d._id === r.prize + '_vissa').list).toEqual([first.id, second.id]);
  expect(lists.find((d) => d._id === r.prize + '_ruil_vissa')).toBeUndefined();   // no list of its own any more
  expect(a.refused).toEqual([]);
  expect(b.refused).toEqual([]);
});

// Gandalf, 2 Jan 2027: a Traded Slab No. 1 from before is THE Wavey No. 1, so a pack gives No. 2. The old list is copied
// over one entry per write, as the rules ask; a broken old number goes on the shared list too.
test('numbers given to Traded Slabs before the lists were joined are taken', async ({ browser, request }) => {
  await plant(request, 'toppers/fps-coert_ruil_vissa', { finish: 'vissa', list: ['old1', 'old2'] });
  await plant(request, 'toppers/gym_ruil_vissa', { finish: 'vissa', list: ['old3'] });
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf');
  const wavey = { id: 'mine1', cardId: 'fps-coert', grade: 10, finish: 'wavey' };
  expect(await a.evaluate((s) => MarketService.nextNo(s), wavey)).toEqual({ no: 3 });
  expect(await a.evaluate((s) => MarketService.claimTopper(s), wavey)).toEqual({ no: 3 });
  expect(await a.evaluate((s) => MarketService.claimTopper(s), wavey)).toEqual({ no: 3 });   // asked twice: the same
  await a.evaluate(() => MarketService.breakNo({ cardId: 'gym', grade: 9.5, finish: 'wavey', ruil: { week: 1, at: 1 } }, 1));
  const lists = await docs(request, 'toppers'), of = (id) => lists.find((d) => d._id === id).list;
  expect(of('fps-coert_vissa')).toEqual(['old1', 'old2', 'mine1']);
  expect(of('gym_vissa')).toEqual(['old3']);
  expect((await docs(request, 'market')).find((d) => d._id === 'broken').nos).toEqual({ gym_vissa: [1] });
  expect(a.refused).toEqual([]);
});

// Gandalf, 1 Jan 2027: five slabs with a No. 1 came to 158.123 on the screen and the trade was refused for 140.185 (local: trader-no.spec.js).
test('Daggoe counts the No. of a slab online too: what quote() adds up is enough for the trade', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf');
  await a.evaluate(() => MarketService.getWeeklyDeals());
  await clock(a, 'friday');
  await a.evaluate(() => MarketService.ruilVisit());
  const plain = await a.evaluate(() => {
    const F = MosjesFire, all = MosjesMarketPrices.cards().map((c) => ({ id: c.id, v: F.sellOf(F.view(), c.id, 10, 'wavey', F.now()) })).sort((x, y) => y.v - x.v);
    const sum = (i) => all.slice(i, i + 5).reduce((t, x) => t + x.v, 0), at = all.findIndex((_, i) => sum(i) < 145000);
    MosjesSave.changeMe((p) => { p.slabs = all.slice(at, at + 5).map((x, i) => ({ id: 'low' + i, cardId: x.id, grade: 10, finish: 'wavey', holo: true, at: 1000 + i, cert: 950 + i,
      topper: { no: 1, of: 1 }, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } })); });
    return sum(at);
  });
  await saved(a);
  expect(plain).toBeLessThan(150000);
  const ids = [0, 1, 2, 3, 4].map((i) => 'low' + i);
  const shown = await a.evaluate(async (l) => (await Promise.all(l.map((id) => MarketService.quote(id)))).reduce((t, q) => t + q.sell, 0), ids);
  expect(shown).toBeGreaterThanOrEqual(150000);
  const got = await a.evaluate((l) => MarketService.ruilTrade(0, l), ids);
  expect(got.error).toBeUndefined();
  await saved(a);
  expect((await mine(request, 'Gandalf')).slabs.map((s) => !!s.ruil)).toEqual([true]);
  expect(a.refused).toEqual([]);
});

// Gandalf, 1 Jan 2027: "players should be able to swap/trade/sell daggoe cards. the market doesnt want it". With the real rules:
// Gandalf lists his Traded Slab, Coert buys it, the coins go across and the slab keeps its No., autograph and mark.
test('a player sells his Traded Slab to another player, never to the Market', async ({ browser, request }) => {
  const a = await join(browser, 'gandalf@test.nl', 'Gandalf'), b = await join(browser, 'coert@test.nl', 'Coert');
  await a.evaluate(() => { MosjesSave.changeMe((p) => { p.coins = 1000; p.slabs = [{ id: 'dag', cardId: 'fps-coert', grade: 10, finish: 'wavey', holo: true, at: 1, cert: 77, topper: { no: 1, of: 1 },
    scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, ruil: { week: 2974, at: 1 }, signedBy: 'obby', sign: { x: .5, y: .5, r: 0, at: 1 } }]; }); });
  await b.evaluate(() => { MosjesSave.changeMe((p) => { p.coins = 900000; }); });
  await saved(a); await saved(b);
  expect((await a.evaluate(() => MarketService.quickSell('dag'))).error).toContain('does not buy');
  const l = await a.evaluate(() => MarketService.listForPlayers('dag', 750000));
  expect(l.error).toBeUndefined();
  await saved(a);
  await expect.poll(() => b.evaluate(async () => (await MarketService.getBoard({})).players.length), { timeout: 20000 }).toBe(1);
  const got = await b.evaluate((id) => MarketService.buyListing(id), l.listing.id);
  expect(got.error).toBeUndefined();
  await saved(b);
  const his = await mine(request, 'Coert');
  expect(his.coins).toBe(150000);
  expect(his.slabs.find((s) => s.cardId === 'fps-coert')).toMatchObject({ cert: 77, topper: { no: 1 }, signedBy: 'obby', ruil: { week: 2974 } });
  const paid = await a.evaluate((id) => MosjesFire.collect(id), l.listing.id);   // his game does this by itself after the 2 minutes of undo
  expect(paid.coins).toBe(750000);
  await saved(a);
  const me = await mine(request, 'Gandalf');
  expect(me.coins).toBe(751000);
  expect(me.slabs).toEqual([]);
  expect(a.refused.concat(b.refused)).toEqual([]);
});
