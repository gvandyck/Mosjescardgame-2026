// Gandalf, 7 Dec 2026: "i dont want players to cheat the market anymore ... close loopholes pls". What a friend could write to
// the shared database from the browser console, past the game's own buttons: each of these must be refused by firestore.rules.
// The last test shows what rules can NOT stop (it needs a server): your own coins are yours to write.
// Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const OWNER = { Authorization: 'Bearer owner' };
const SLAB = (id, cardId, grade) => ({ id, cardId, grade, finish: 'normal', holo: false, at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });
const num = (n) => ({ integerValue: String(n) });
const range = (n) => ({ arrayValue: { values: [num(n), num(n)] } });

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/config/market', { headers: OWNER,
    data: { fields: { npcs: { mapValue: { fields: { boosterEveryDays: num(1e9), takeHours: { mapValue: { fields: { big: range(1000), other: range(1000) } } } } } } } } });
});

async function join(browser, email, name, slabs) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  const page = await ctx.newPage();
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.evaluate((list) => MosjesSave.changeMe((p) => { list.forEach((s) => p.slabs.push(s)); }), slabs);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  await page.evaluate(() => MarketService.getStock());   // the shared world exists
  await page.evaluate(() => {
    /* The cheater's toolbox: several writes at once, straight to the database. Resolves 'allowed' or the refusal code. */
    window.cheat = async (fn) => {
      const F = MosjesFire, fs = F.fs(), uid = F.uid;
      try {
        await fs.runTransaction(F.api().db, async (tx) => {
          const ws = await tx.get(F.ref('market/world')), ps = await tx.get(F.ref('players/' + uid));
          fn(tx, { F, uid, w: ws.data(), p: ps.data() });
        });
        return 'allowed';
      } catch (e) { return e.code || e.message; }
    };
  });
  return page;
}
const DENIED = 'permission-denied';

test('nobody can put a made-up trader slab on the shelf', async ({ browser }) => {
  const cheat = await join(browser, 'eve@test.nl', 'Eve', []);
  const r = await cheat.evaluate(async () => {
    const slab = { cardId: 'michelle-iron-tuk', grade: 9.5, finish: 'confetti', holo: true, at: 1, cert: 1 };
    const trader = { owner: 'bot:npc-finn', ownerName: 'Trader Finn', markup: 1.3 };
    return {
      cheap: await window.cheat((tx, c) => tx.set(c.F.ref('stock/x1'), Object.assign({}, slab, trader, { markup: 0.001 }))),
      free: await window.cheat((tx, c) => tx.set(c.F.ref('stock/x2'), Object.assign({}, slab, trader))),
      stranger: await window.cheat((tx, c) => tx.set(c.F.ref('stock/x3'), Object.assign({}, slab, { owner: 'bot:me', ownerName: 'Me', markup: 1 })))
    };
  });
  expect(r).toEqual({ cheap: DENIED, free: DENIED, stranger: DENIED });
});

test('a trader booster: one slab per trader per day, never more, never from the past or the future', async ({ browser }) => {
  const cheat = await join(browser, 'eve@test.nl', 'Eve', []);
  const r = await cheat.evaluate(async () => {
    const day = Math.round(Date.parse(MosjesMarketTime.dayKey(Date.now())) / 86400000);
    const slab = (d) => ({ cardId: 'michelle-iron-tuk', grade: 9, finish: 'normal', holo: false, at: 1, cert: 1, owner: 'bot:npc-finn', ownerName: 'Trader Finn', markup: 1.3, pday: d });
    const pull = (id, d) => window.cheat((tx, c) => { tx.set(c.F.ref('stock/' + id), slab(d)); tx.set(c.F.ref('market/npcPacks'), { days: { 'bot:npc-finn': d } }, { merge: true }); });
    return {
      first: await pull('n-bot:npc-finn-' + day, day),                 // the booster itself: any browser plays the traders
      secondSameDay: await pull('n-bot:npc-finn-' + day + '-b', day),
      future: await pull('n-bot:npc-finn-' + (day + 30), day + 30),
      rewind: await window.cheat((tx, c) => tx.set(c.F.ref('market/npcPacks'), { days: { 'bot:npc-finn': day - 5 } }))
    };
  });
  expect(r).toEqual({ first: 'allowed', secondSameDay: DENIED, future: DENIED, rewind: DENIED });
});

test('nobody can make a trader buy a listing (free coins for the seller)', async ({ browser }) => {
  const cheat = await join(browser, 'eve@test.nl', 'Eve', [SLAB('se1', 'michelle-iron-tuk', 8)]);
  const r = await cheat.evaluate(async () => {
    const l = (await MarketService.listForPlayers('se1', 100, 1)).listing;
    await window.cheat((tx, c) => tx.set(c.F.ref('market/world'), Object.assign({}, c.w, { npcs: { day: c.w.dayKey, coins: { 'bot:npc-max': 1e6 }, packed: {} } })));
    return window.cheat((tx, c) => {
      tx.update(c.F.ref('listings/' + l.id), { status: 'sold', buyer: 'bot:npc-max', buyerName: 'Trader Max', soldAt: Date.now() });
      tx.set(c.F.ref('sales/L' + l.id), { t: Date.now(), kind: 'listing', price: 100, buyer: 'bot:npc-max', seller: c.uid, ref: l.id });
      const w = JSON.parse(JSON.stringify(c.w)); w.npcs.coins['bot:npc-max'] -= 100;
      tx.set(c.F.ref('market/world'), w);
    });
  });
  expect(r).toBe(DENIED);
});

test('nobody can sweep a slab off the shelf, or take it for 1 coin', async ({ browser }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna', [SLAB('sa1', 'michelle-iron-tuk', 10)]);
  expect((await anna.evaluate(() => MarketService.quickSell('sa1'))).error).toBeUndefined();
  const cheat = await join(browser, 'eve@test.nl', 'Eve', []);
  await expect.poll(() => cheat.evaluate(() => MosjesFire.stock.length)).toBe(1);
  const r = await cheat.evaluate(async () => {
    const id = MosjesFire.stock[0].id;
    const gone = (c, tx, sale) => { tx.delete(c.F.ref('stock/' + id)); tx.set(c.F.ref('sales/S' + id), Object.assign({ t: Date.now(), kind: 'market', ref: id }, sale)); };
    return {
      asATrader: await window.cheat((tx, c) => gone(c, tx, { price: 0, buyer: 'bot:npc-max', seller: 'market' })),
      forOneCoin: await window.cheat((tx, c) => { gone(c, tx, { price: 900, buyer: c.uid, seller: 'market' }); tx.set(c.F.ref('players/' + c.uid), Object.assign({}, c.p, { coins: c.p.coins - 1 })); })
    };
  });
  expect(r).toEqual({ asATrader: DENIED, forOneCoin: DENIED });
});

for (const finish of ['vissa']) test('an old tab can not put a Wavey on the shelf or a listing under its first name ("' + finish + '")', async ({ browser }) => {
  const cheat = await join(browser, 'eve@test.nl', 'Eve', []);
  const r = await cheat.evaluate(async (finish) => {
    const slab = { cardId: 'michelle-iron-tuk', grade: 10, finish, holo: true, at: 1, cert: 1 };
    return {
      shelf: await window.cheat((tx, c) => { tx.set(c.F.ref('stock/v1'), slab); tx.set(c.F.ref('sales/Qv1'), { t: 1, kind: 'quick', price: 1, seller: c.uid, buyer: 'market', ref: 'v1' }); }),
      listing: await window.cheat((tx, c) => tx.set(c.F.ref('listings/v2'), { slab, seller: c.uid, sellerName: 'Eve', price: 50, at: 1, ends: Date.now() + 1e6, status: 'open' }))
    };
  }, finish);
  expect(r).toEqual({ shelf: DENIED, listing: DENIED });
});

test('still open, needs a server: your own coins are yours to write', async ({ browser }) => {
  const cheat = await join(browser, 'eve@test.nl', 'Eve', []);
  expect(await cheat.evaluate(() => window.cheat((tx, c) => tx.set(c.F.ref('players/' + c.uid), Object.assign({}, c.p, { coins: 1000000 }))))).toBe('allowed');
});
