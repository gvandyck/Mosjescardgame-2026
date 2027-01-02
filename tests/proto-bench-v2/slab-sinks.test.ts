// Coin sinks, phases 2, 4 and 5 (docs/coin-sinks/PLAN.md): Slab Studio, Weekend Trader, autographs. Logic only.
// Loads the real browser files into a vm, like market-loops.test.ts, with the real coin ledger and player level.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/save.js', 'js/app/copies.js',
  'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/level-rules.js', 'js/app/level-xp.js', 'js/app/level-track-config.js', 'js/app/level-reward.js', 'js/app/level.js',
  'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/bargain.js',
  'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js',
  'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js', 'js/market/service.js',
  'js/app/profile-worth.js', 'js/app/slab-look.js', 'js/app/obby-name.js', 'js/app/slab-extras.js', 'js/app/studio.js', 'js/app/signing.js', 'js/app/ruil.js',
  'js/market/sign-local.js', 'js/market/ruil-local.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesSave: Save, MosjesMarketWorld: W, MosjesMarketPrices: Pr, MosjesMarketTime: T, MosjesCopies: Cp, MosjesStudio: Studio,
  MosjesRuil: Ruil, MosjesSlabExtras: Extras, MosjesSupply: Supply, MosjesWorth: Worth, MosjesSinks: Sinks } = ctx;
const M = ctx.MarketService;

/* What the real ledger recorded: coin changes (book) and the Weekend Trader's trades (events). */
let book: { delta: number; reason: string }[] = [], events: any[] = [];
ctx.MosjesLedger.on((_p: any, ev: any) => {
  if (ev.coins) book.push({ delta: ev.coins, reason: ev.kind });
  if (ev.kind === 'ruil-trade') events.push(ev);
});
/* Put the player on level n: the XP the real curve needs for it. */
const setLevel = (n: number) => {
  let total = 0;
  while (ctx.MosjesLevelRules.progress(total).level < n) total += ctx.MosjesLevelRules.progress(total).need - ctx.MosjesLevelRules.progress(total).into;
  /* Every reward up to n counts as paid already, so only this test's own coin changes show. */
  const given: Record<string, number> = {};
  for (let L = 2; L <= n; L++) given['boost:' + L] = 1;
  ctx.MosjesSinks.levelTrack.forEach((e: any) => { if (e.level <= n) { if (e.coins) given['coins:' + e.level] = 1; if (e.packs) given['packs:' + e.level] = 1; if (e.mat) given['mat:' + e.mat] = 1; } });
  Save.changeMe((p: any) => { p.xp = { total, road: { duelist: 0, trader: 0, collector: 0 }, rewarded: n, seen: n, firsts: {}, given }; });
};
const HOUR = 3600e3;
const WED = Date.UTC(2026, 11, 2, 11, 0, 0);          // Wednesday 12:00 in Amsterdam
const IN = Date.UTC(2026, 11, 12, 13, 0, 0);         // Saturday 12 Dec 14:00: he is in town (all weekend since 20 Dec)
let clock = WED;
function rng(seed = 1) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  clock = WED; book = []; events = [];
  W.realNow = () => clock; W.rng = rng(7); W.reset(); Save.reset();
  Studio.rng = () => 0.99;   // no swap damage unless a test asks for it
  Save.create('Gandoe');
  coins(100000);
  setLevel(99);
});

const me = () => Save.me();
const coins = (n: number) => Save.changeMe((p: any) => { p.coins = n; });
const slab = (id: string) => me().slabs.find((s: any) => s.id === id);
let made = 0;
const give = (o: any) => {
  const s = Object.assign({ id: 'g' + (++made), at: 1, cert: made, finish: 'normal', scores: Cp.scoresFor(o.grade || 10, Math.random), grade: 10, cardId: 'gym' }, o);
  Save.changeMe((p: any) => { p.slabs.push(s); });
  return s.id as string;
};
const rules = () => fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');

describe('Slab Studio', () => {
  it('charges per change, also back to Clear, as sink:studio', () => {
    const id = give({});
    expect(Studio.buy(id, { case: 'red' }).price).toBe(500);
    expect(Studio.buy(id, { case: 'frost' }).price).toBe(500);
    expect(slab(id).studio).toEqual({ case: 'frost' });
    expect(Studio.buy(id, { case: 'frost' }).error).toMatch(/already/);
    expect(Studio.buy(id, { case: 'clear' }).price).toBe(500);
    expect(slab(id).studio).toBeUndefined();
    expect(me().coins).toBe(100000 - 1500);
    expect(book.every((x) => x.reason === 'sink:studio')).toBe(true);
  });
  it('sells a case colour for a Wavey 10 too (Gandalf, 8 Dec)', () => {
    const id = give({ finish: 'wavey' });
    expect(Studio.buy(id, { case: 'red' }).price).toBe(500);
    expect(slab(id).studio).toEqual({ case: 'red' });
  });
  it('changes nothing when you can not pay, the slab is listed or the level is too low', async () => {
    const id = give({});
    coins(499);
    expect(Studio.buy(id, { case: 'midnight' }).error).toMatch(/500 coins/);
    expect(slab(id).studio).toBeUndefined();
    expect(me().coins).toBe(499);
    setLevel(4);
    expect(Studio.buy(id, { case: 'red' }).error).toMatch(/level 5/);
    setLevel(99); coins(100000);
    await M.listForPlayers(id, 100, 1);
    expect(Studio.buy(id, { case: 'red' }).error).toMatch(/listed/);
  });
  it('stays with the slab through the shop, a buy and a friend listing', async () => {
    const id = give({ cardId: 'gym', grade: 9 });
    Studio.buy(id, { case: 'midnight' });
    await M.quickSell(id);
    const onShelf = (await M.getStock()).stock.find((x: any) => x.studio);
    expect(onShelf.studio).toEqual({ case: 'midnight' });
    const seller = me().id;
    Save.create('Coert');
    coins(100000);
    setLevel(99);
    const got = (await M.buy(onShelf.id)).slab;
    expect(slab(got.id).studio).toEqual({ case: 'midnight' });
    Save.changeMe((p: any) => { p.slabs.forEach((s: any) => delete s.undo); });
    const l = (await M.listForPlayers(got.id, 200, 1)).listing;
    expect(l.slab.studio.case).toBe('midnight');
    Save.use(seller);
    const back = (await M.buyListing(l.id)).slab;
    expect(back.studio).toEqual({ case: 'midnight' });
  });
  it('no coin printer: the slab sells for the same, so the price paid is gone', async () => {
    const plain = give({ cardId: 'gym' }), fancy = give({ cardId: 'gym' });
    Studio.buy(fancy, { case: 'red' });
    expect((await M.quote(fancy)).sell).toBe((await M.quote(plain)).sell);
    const sell = (await M.quote(fancy)).sell, before = me().coins;
    expect((await M.quickSell(fancy)).coins).toBe(sell);
    expect(me().coins).toBe(before + sell);
    const shelf = (await M.getStock()).stock.find((x: any) => x.studio);
    expect(shelf.price).toBeGreaterThan(sell);
  });
  it('Spiegelgoud (id gold) costs 4x (2,000), the way back costs the normal 500 (Gandalf, 20 Dec)', () => {
    expect(Sinks.studio.case.names.gold).toBe('Spiegelgoud');
    expect([Studio.price('gold'), Studio.price('red'), Studio.price('clear')]).toEqual([2000, 500, 500]);
    const id = give({});
    expect(Studio.plan(me(), id, { case: 'gold' }).price).toBe(2000);
    expect(Studio.buy(id, { case: 'gold' }).price).toBe(2000);
    expect(slab(id).studio).toEqual({ case: 'gold' });
    expect(ctx.MosjesSlabLook.caseCls(slab(id))).toBe(' cs cs-gold');
    expect(Studio.buy(id, { case: 'frost' }).price).toBe(500);
    expect(Studio.buy(id, { case: 'clear' }).price).toBe(500);
    expect(me().coins).toBe(100000 - 3000);
    coins(1999);
    expect(Studio.buy(id, { case: 'gold' }).error).toMatch(/2000 coins/);
    setLevel(4); coins(100000);
    expect(Studio.buy(id, { case: 'gold' }).error).toMatch(/level 5/);
  });
  it('gold is looks only: it sells for the same', async () => {
    const plain = give({ cardId: 'gym' }), gold = give({ cardId: 'gym' });
    Studio.buy(gold, { case: 'gold' });
    expect((await M.quote(gold)).sell).toBe((await M.quote(plain)).sell);
    expect(Extras.copy(slab(gold), {})).toEqual({ studio: { case: 'gold' } });
  });
  it('a bought slab you customised can not be undone', async () => {
    const id = give({ cardId: 'gym' });
    await M.quickSell(id);
    const bought = (await M.buy((await M.getStock()).stock.find((x: any) => x.cardId === 'gym').id)).slab;
    Studio.buy(bought.id, { case: 'red' });
    expect((await M.undoBuy(bought.id)).error).toBeTruthy();
  });
  it('cleans values from outside', () => {
    expect(Extras.copy({ studio: { case: '"><img>', foil: 'silver', names: ['A'] }, signedBy: 'coert', ruil: null }, {})).toEqual({});
    const signed = { signedBy: 'player', sign: { x: 5, y: 0.5, r: 'x', name: '  A   B  ' + 'x'.repeat(99) } };
    expect(Extras.copy(signed, {})).toEqual({ signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0, at: 0, name: ('A B ' + 'x'.repeat(99)).slice(0, 20) } });
  });
});

describe('Slab Studio: the damage risk (Gandalf, 8 Dec)', () => {
  const gradeOfSlab = (id: string) => [slab(id).grade, Cp.gradeOf(slab(id).scores)];
  const number = async (id: string) => {
    const no = (await M.claimTopper(slab(id))).no;
    Save.changeMe((p: any) => { p.slabs.find((s: any) => s.id === id).topper = ctx.MosjesToppers.stamp(no); });
    return no;
  };

  it('is 5%, told before you pay, also when you go back to Clear', () => {
    const id = give({});
    expect(Studio.plan(me(), id, { case: 'red' }).risk).toEqual({ chance: 0.05, from: 10, to: 9.5, no: 0 });
    Studio.rng = () => 0.05;   // just outside the 5%
    expect(Studio.buy(id, { case: 'red' }).damaged).toBeNull();
    expect(slab(id).grade).toBe(10);
    Studio.rng = () => 0.0499;
    expect(Studio.buy(id, { case: 'clear' }).damaged).toEqual({ chance: 0.05, from: 10, to: 9.5, no: 0 });
    expect(gradeOfSlab(id)).toEqual([9.5, 9.5]);
    expect(slab(id).studio).toBeUndefined();
    expect(me().coins).toBe(100000 - 1000);
  });
  it('hurts only the corners or the surface, and nothing else', () => {
    const id = give({ grade: 8, scores: { centering: 8, corners: 9, surface: 10, print: 8.5, v: 3 } });
    Studio.rng = () => 0;
    Studio.buy(id, { case: 'frost' });
    expect(slab(id).scores).toEqual({ centering: 8, corners: 9, surface: 7.5, print: 8.5, v: 3 });
    expect(gradeOfSlab(id)).toEqual([7.5, 7.5]);
  });
  it('takes the "No." from a damaged 10, and that number is never given out again', async () => {
    const a = give({ cardId: 'gym' }), b = give({ cardId: 'gym' });
    expect([await number(a), await number(b)]).toEqual([1, 2]);
    expect(Studio.plan(me(), a, { case: 'red' }).risk.no).toBe(1);
    Studio.rng = () => 0;
    expect(Studio.buy(a, { case: 'red' }).damaged.no).toBe(1);
    expect(slab(a).topper).toBeUndefined();
    expect(ctx.MosjesToppers.numbered(slab(a))).toBe(false);
    expect(await number(give({ cardId: 'gym' }))).toBe(3);
  });
  it('drops a Wavey or Dubbel zien 9.5 to 9, and nothing raises it again', () => {
    for (const finish of ['wavey', 'dubbel']) {
      const id = give({ finish, grade: 9.5 });
      Studio.rng = () => 0;
      Studio.buy(id, { case: 'midnight' });
      Save.changeMe((p: any) => { Cp.upgradeAll(p); });
      expect(gradeOfSlab(id)).toEqual([9, 9]);
    }
  });
  it('also fits slabs from before half grades and slabs without scores', () => {
    const old = give({ grade: 9.5, scores: { centering: 9, corners: 10, surface: 10, print: 10, v: 2 } });
    const bare = give({ grade: 7, scores: undefined });
    Studio.rng = () => 0;
    Studio.buy(old, { case: 'red' });
    Studio.buy(bare, { case: 'red' });
    expect(gradeOfSlab(old)).toEqual([9, 9]);
    expect(gradeOfSlab(bare)).toEqual([6.5, 6.5]);
  });
  it('keeps an autograph on the slab, and a grade 1 can not get worse', () => {
    const signed = give({ grade: 8, signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0, at: 1, name: 'Gandoe' } }), poor = give({ grade: 1 });
    Studio.rng = () => 0;
    Studio.buy(signed, { case: 'red' });
    expect(slab(signed)).toMatchObject({ grade: 7.5, signedBy: 'player', sign: { name: 'Gandoe' } });
    expect(Studio.plan(me(), poor, { case: 'red' }).risk).toBeNull();
    expect(Studio.buy(poor, { case: 'red' }).damaged).toBeNull();
    expect(slab(poor).grade).toBe(1);
  });
  it('draws only the known case colours', () => {
    const L = ctx.MosjesSlabLook;
    expect(L.caseCls({ studio: { case: 'frost' } })).toBe(' cs cs-frost');
    expect(L.caseCls({ studio: { case: 'clear' } })).toBe('');
    expect(L.caseCls({ studio: { case: '"><img>' } })).toBe('');
    expect(L.caseCls({})).toBe('');
  });
});

describe('Autographs at the Weekend Trader', () => {
  beforeEach(() => { clock = IN; coins(1000000); });
  it('writes your name for 100000, once, on any slab you own', async () => {
    const id = give({ grade: 8 });
    expect(await M.signInfo(id)).toMatchObject({ open: true, left: 5, price: 100000, blocked: null });
    expect((await M.signSlab(id)).price).toBe(100000);
    expect(slab(id)).toMatchObject({ signedBy: 'player', sign: { name: 'Gandoe' } });
    expect(slab(id).sign.x).toBeGreaterThanOrEqual(0);
    expect(Math.abs(slab(id).sign.r)).toBeLessThanOrEqual(1);
    expect((await M.signSlab(id)).error).toMatch(/already signed/);
    expect(me().coins).toBe(900000);
    expect(book).toEqual([{ delta: -100000, reason: 'sink:signature' }]);
  });
  it('a signature can be taken off again for free, also his; everything else of the slab stays (Gandalf, 26 Dec)', async () => {
    const id = give({ grade: 8 }), his = give({ signedBy: 'obby', sign: { x: 0.5, y: 0.5, r: 0, at: 77 }, ruil: { week: 1, at: 77 } }), listed = give({ signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0, at: 5, name: 'A' }, listing: 'l1' });
    const bare = JSON.stringify(slab(id));
    expect((await M.unsignSlab(id, 0)).error).toMatch(/not signed/);
    await M.signSlab(id);
    const at = slab(id).sign.at, coinsBefore = me().coins;
    book.length = 0;
    expect((await M.unsignSlab(id, at - 1)).error).toMatch(/changed/);   // another tab signed it again meanwhile
    expect((await M.unsignSlab(id, at)).slab.id).toBe(id);
    expect(JSON.stringify(slab(id))).toBe(bare);
    expect(me().coins).toBe(coinsBefore);
    expect(book).toEqual([]);
    expect((await M.signInfo(id)).left).toBe(4);              // the one you used stays used
    await M.unsignSlab(his, 77);
    expect(slab(his)).toMatchObject({ ruil: { week: 1 } });   // still a Traded Slab
    expect(slab(his).signedBy).toBeUndefined();
    expect((await M.unsignSlab(listed, 5)).error).toMatch(/Cancel the listing/);
    expect((await M.unsignSlab('nope', 0)).error).toMatch(/not in your vault/);
  });
  it('a free signature from a present (Gandalf, 26 Dec): any pen, once, no coins, and it takes none of the five a weekend', async () => {
    const a = give({}), b = give({});
    Save.changeMe((p: any) => { p.stats = Object.assign({}, p.stats, { freeSigns: 1 }); p.coins = 5; });
    book.length = 0;
    expect(await M.signInfo(a)).toMatchObject({ left: 5, free: 1 });
    expect((await M.signSlab(a, 'pink')).error).toMatch(/pens/);
    expect(me().stats.freeSigns).toBe(1);                     // a refused one is not used up
    expect(await M.signSlab(a, 'gold')).toMatchObject({ price: 0, left: 5 });
    expect(slab(a).sign.ink).toBe('gold');
    expect(me()).toMatchObject({ coins: 5, stats: { freeSigns: 0 } });
    expect(book).toEqual([]);
    expect((await M.signSlab(b)).error).toMatch(/You need 100000/);   // the next one costs coins again
  });
  it('a free signature still works when the five of the weekend are gone', async () => {
    for (let i = 0; i < 5; i++) await M.signSlab(give({}));
    const id = give({});
    expect((await M.signSlab(id)).error).toMatch(/No signatures left/);
    Save.changeMe((p: any) => { p.stats = Object.assign({}, p.stats, { freeSigns: 1 }); });
    expect(await M.signSlab(id)).toMatchObject({ price: 0, left: 0 });
    expect((await M.signSlab(give({}))).error).toMatch(/No signatures left/);
  });
  it('the ObbyHouse autograph is Daggoe’s alone: no name that says Obby can be signed, whatever the spelling (Gandalf, 9 Dec)', async () => {
    const O = ctx.MosjesObbyName;
    const bad = ['Obby', 'obby house', 'The Obby House', 'ObbyHouse', 'OBBY', 'o b b y', 'O.b.b.y', 'Ob-by', '0bby', 'Obbbby', 'öbby', 'Óbby', 'ＯＢＢＹ',
      'оbby', 'Obby_House', 'Daggoe Van Obby', 'Big Obby', 'Obbyhuis', 'obby​house', '  Obby   House  ', '08by',
      'TheObbyHouse', 'theobbyhouse', 'the obbyhouse', 'BigObby', 'Big-Obby', 'Big Ob by', '!Obby!', '@Obby', '*Obby*', '1 Obby'];
    for (const n of bad) expect(O.is(n), n).toBe(true);
    const fine = ['Gandalf', 'Gandoe', 'Bobby', 'Robby', 'Toby', 'Obi', 'Coert', 'Daggoe', 'Michelle', 'House', 'Ob', '', 'Bobby 420', 'Hobby', 'Lobby', 'Rob By', 'McCoert', 'GANDALF!'];
    for (const n of fine) expect(O.is(n), n).toBe(false);
    const id = give({ grade: 8 });
    for (const n of ['Obby House', 'obby', '0bby', 'Daggoe van Obby']) {
      Save.changeMe((p: any) => { p.name = n; });
      expect((await M.signInfo(id)).blocked, n).toMatch(/can not be signed/);
      expect((await M.signSlab(id)).error, n).toMatch(/can not be signed/);
    }
    expect(slab(id).signedBy).toBeUndefined();
    expect(me().coins).toBe(1000000);                       // nothing was paid
    // a made-up one written into a saved game by hand is not drawn as an autograph either
    const fake = { cardId: 'kannetje-melk', signedBy: 'player', sign: { x: .5, y: .5, r: 0, at: 1, name: 'Obby House' } };
    expect(Extras.read(fake).signedBy).toBeNull();
    expect(Extras.copy(fake, {}).signedBy).toBeUndefined();
    expect(Extras.read({ signedBy: 'player', sign: { x: .5, y: .5, r: 0, at: 1, name: 'Gandalf' } }).signedBy).toBe('player');
    expect(Extras.read({ signedBy: 'obby', sign: { x: .5, y: .5, r: 0, at: 1 } }).signedBy).toBe('obby');   // his own still counts
    Save.changeMe((p: any) => { p.name = 'Gandoe'; });
  });
  const look = (o: any = {}) => Object.assign({ text: 'Voor Coert!', font: 'brush', x: 0.3, y: 0.71234, was: 0 }, o);
  it('your own text, in the hand you pick, where you put it (Gandalf, 26 Dec)', async () => {
    const id = give({});
    expect((await M.signSlab(id, 'gold', look({ text: '  Voor   Coert! ' }))).price).toBe(150000);
    expect(slab(id).sign).toEqual({ x: 0.3, y: 0.712, at: clock, name: 'Voor Coert!', font: 'brush', ink: 'gold' });
    const shared = Extras.copy(slab(id), {}).sign;
    expect(shared).toEqual(slab(id).sign);                    // friends see the same
    expect(Object.keys(shared).length).toBeLessThanOrEqual(6);   // firestore.rules validExtras: sg.size() <= 6
    expect(rules()).toContain('sg.size() <= 6');
    expect(Extras.read({ signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0.2, at: 1, name: 'A', font: 'comic' } }).sign).toEqual({ x: 0.5, y: 0.5, r: 0.2, at: 1, name: 'A' });
  });
  it('any size from 50 to 200 percent, still in 6 keys (Gandalf, 26 Dec)', async () => {
    const size = async (n: any) => { const id = give({}); await M.signSlab(id, 'gold', look({ size: n })); return slab(id); };
    const big = await size(150);
    expect(big.sign.font).toBe('brush:150');
    expect(Extras.copy(big, {}).sign).toEqual(big.sign);
    expect(Object.keys(big.sign).length).toBe(6);
    expect(Extras.hand('brush:150')).toEqual({ font: 'brush', size: 150 });
    expect((await size(9000)).sign.font).toBe('brush:200');
    expect((await size(100)).sign.font).toBe('brush');
    for (const bad of ['brush:999', 'brush:10', 'comic:100', 'brush:1e2', 7]) expect(Extras.hand(bad), String(bad)).toBeNull();
  });
  it('a text that says Obby House, no text or an unknown hand is refused and costs nothing', async () => {
    const id = give({});
    for (const text of ['The Obby House', 'TheObbyHouse', 'ObbyHouse', 'Obby', 'tHe oBBy hoUSe']) expect((await M.signSlab(id, 'silver', look({ text }))).error, text).toMatch(/can not be signed/);
    expect((await M.signSlab(id, 'silver', look({ text: '   ' }))).error).toMatch(/need a name/);
    expect((await M.signSlab(id, 'silver', look({ font: 'constructor' }))).error).toMatch(/hands/);
    expect(slab(id).signedBy).toBeUndefined();
    expect(me().coins).toBe(1000000);
    Save.changeMe((p: any) => { p.name = 'Obby'; });             // it is about the text, not about who writes it
    expect((await M.signSlab(id, 'silver', look())).price).toBe(100000);
    Save.changeMe((p: any) => { p.name = 'Gandoe'; });
  });
  it('a signed slab can be signed again for the full price; a repeated request never pays twice (Gandalf, 26 Dec)', async () => {
    const id = give({}), his = give({ signedBy: 'obby', sign: { x: 0.5, y: 0.5, r: 0, at: 77 }, ruil: { week: 1, at: 77 } });
    await M.signSlab(id, 'gold', look());
    const first = slab(id).sign.at;
    clock += 1000;
    expect((await M.signSlab(id, 'silver', look({ text: 'Again', was: 0 }))).error).toMatch(/already signed/);
    expect((await M.signSlab(id, 'silver', look({ text: 'Again', was: first }))).price).toBe(100000);
    expect(slab(id).sign).toMatchObject({ name: 'Again', at: clock });
    expect(slab(id).sign.ink).toBeUndefined();                // silver now
    expect((await M.signSlab(id, 'silver', look({ text: 'Again', was: first }))).error).toMatch(/already signed/);
    expect((await M.signSlab(his, 'silver', look({ was: 77 }))).left).toBe(2);   // it counts for the five a weekend
    expect(slab(his)).toMatchObject({ signedBy: 'player', ruil: { week: 1 } });   // still a Traded Slab
    expect(me().coins).toBe(1000000 - 150000 - 100000 - 100000);
  });
  it('gold costs 150000 and stays on the slab; no other pen exists (Gandalf, 8 Dec)', async () => {
    const id = give({}), other = give({});
    expect((await M.signInfo(id)).prices).toEqual({ silver: 100000, gold: 150000 });
    expect((await M.signSlab(id, 'pink')).error).toMatch(/pens/);
    expect((await M.signSlab(id, 'gold')).price).toBe(150000);
    expect(slab(id).sign.ink).toBe('gold');
    expect(Extras.copy(slab(id), {}).sign.ink).toBe('gold');
    expect((await M.signSlab(other, 'silver')).price).toBe(100000);
    expect(slab(other).sign.ink).toBeUndefined();
    expect(me().coins).toBe(750000);
    coins(149999);
    expect((await M.signSlab(give({}), 'gold')).error).toMatch(/150000 coins/);
  });
  it('only while he is in town', async () => {
    clock = WED;
    const id = give({});
    expect((await M.signInfo(id)).open).toBe(false);
    expect((await M.signSlab(id)).error).toMatch(/not in town/);
    expect(me().coins).toBe(1000000);
  });
  it('five a visit for all players together, again the next visit', async () => {
    for (let i = 0; i < 3; i++) await M.signSlab(give({}));
    Save.create('Coert');
    coins(1000000);
    setLevel(99);
    for (let i = 0; i < 2; i++) await M.signSlab(give({}));
    const sixth = give({});
    expect((await M.signInfo(sixth)).left).toBe(0);
    expect((await M.signSlab(sixth)).error).toMatch(/left this weekend/);
    expect(me().coins).toBe(800000);
    clock += 24 * HOUR;                                     // Sunday: still the same five
    expect((await M.signInfo(sixth)).left).toBe(0);
    clock = Ruil.hours(Ruil.hours(clock).closesAt).arrivesAt;   // the next weekend
    expect((await M.signSlab(sixth)).left).toBe(4);
  });
  it('needs the coins, not a level', async () => {
    const id = give({});
    setLevel(1); coins(99999);
    expect((await M.signSlab(id)).error).toMatch(/100000 coins/);
    expect(slab(id).signedBy).toBeUndefined();
    expect((await M.signInfo(id)).left).toBe(5);
    coins(100000);
    expect((await M.signSlab(id)).slab.sign.name).toBe('Gandoe');
  });
  it('no coin printer: sells for the same, can be sold, and your name stays on it', async () => {
    const plain = give({ cardId: 'protector', finish: 'holo' }), signed = give({ cardId: 'protector', finish: 'holo' });
    await M.signSlab(signed);
    const sell = (await M.quote(signed)).sell, before = me().coins;
    expect(sell).toBe((await M.quote(plain)).sell);
    await M.quickSell(signed);
    expect(me().coins).toBe(before + sell);
    expect((await M.getStock()).stock.find((x: any) => x.signedBy === 'player').sign.name).toBe('Gandoe');
  });
  it('the rules repeat the same numbers', () => {
    expect(rules()).toContain('coinsAfter() <= coinsBefore() - ' + Sinks.sign.prices.silver);
    expect(rules()).toContain('request.resource.data.n <= ' + Sinks.sign.perWeek);
    expect(rules()).toContain('marketNow() + ' + Sinks.ruil.holdDays * 24 * HOUR + ' - 300000');
  });
});

/* Slabs that satisfy a request: its dearest card, grade 10. */
const handIn = (r: any) => {
  if (r.upTo) {   // slabs worth the sum together: the dearest Fuzzy 10s, as few as it takes (an Alt Art is never Fuzzy; a Top Tier one is worth millions)
    const cardId = r.cards.filter((id: string) => !/-alt$/.test(id) && !Pr.isTopTier(id)).sort((a: string, b: string) => Pr.value(b, 10, 'dubbel') - Pr.value(a, 10, 'dubbel'))[0];
    const n = Math.min(r.count, Math.ceil(r.minValue / Pr.value(cardId, 10, 'dubbel')));
    return Array.from({ length: n }, () => give({ cardId, finish: 'dubbel' }));
  }
  const finish = r.finishes.includes('normal') ? 'normal' : r.finishes[0];
  const cardId = r.cards.slice().sort((a: string, b: string) => Pr.value(b, 10, finish) - Pr.value(a, 10, finish))[0];
  return Array.from({ length: r.count }, () => give({ cardId, finish }));
};

describe('Weekend Trader', () => {
  it('is in town the whole weekend, Friday 18:30 to Sunday 23:59, Amsterdam (Gandalf, 20 Dec)', () => {
    const at = (d: number, h: number, m = 0) => Ruil.hours(Date.UTC(2026, 11, d, h - 1, m)).open;   // December: Amsterdam = UTC+1
    // Fri 11 Dec .. Mon 14 Dec, then Wed 16 and the next Friday
    expect([at(10, 20), at(11, 17, 59), at(11, 18, 46), at(12, 3), at(12, 14), at(13, 12), at(13, 23, 59), at(14, 0), at(14, 9), at(16, 19), at(18, 18, 46)])
      .toEqual([false, false, true, true, true, true, true, false, false, false, true]);   // he is there from 18:46 at the latest
    const thu = Date.UTC(2026, 11, 10, 11);
    expect(Ruil.hours(thu).opensAt).toBe(Date.UTC(2026, 11, 11, 17, 30));
    expect(Ruil.hours(thu).closesAt).toBe(Date.UTC(2026, 11, 13, 23));   // Monday 00:00
    expect(Ruil.hours(Date.UTC(2026, 11, 13, 12)).week).toBe(Ruil.hours(Date.UTC(2026, 11, 11, 20)).week);   // one visit, one week
    expect(Ruil.when(thu)).toBe('Friday');
    expect(Ruil.when(Date.UTC(2026, 11, 11, 8))).toBe('today');
    const h0 = Ruil.hours(thu);
    expect([Ruil.hours(h0.opensAt - 1).late, Ruil.hours(h0.opensAt).late, Ruil.hours(h0.arrivesAt - 1).late, Ruil.hours(h0.arrivesAt).late]).toEqual([false, true, true, false]);   // "he is running a bit late" only in between
    expect(Ruil.told(thu)).toBe('18:30');   // only the told time is shown, never the delay
    expect(Ruil.hours(Date.UTC(2026, 11, 14, 11)).opensAt).toBe(Date.UTC(2026, 11, 18, 17, 30));   // Monday: back on Friday
    // summer time too: a June weekend closes at Monday 00:00 Amsterdam
    const june = Ruil.hours(Date.UTC(2027, 5, 9, 10));
    const local = (ms: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
    expect([local(june.opensAt), local(june.closesAt), local(june.closesAt - 60000)]).toEqual(['Fri 18:30', 'Mon 00:00', 'Sun 23:59']);
    expect([Ruil.hours(june.closesAt - 60000).open, Ruil.hours(june.closesAt).open]).toEqual([true, false]);
  });
  it('says 18:30 but comes 1 second to 15 minutes later, a different time each week, the same for everyone (Gandalf, 9 Dec)', () => {
    const late = new Set<number>();
    for (let w = 2971; w < 3171; w++) {
      const base = Date.UTC(2026, 11, 7) + (w - 2971) * 7 * 86400e3 + 12 * HOUR;   // midday on Monday of that week
      const h = Ruil.hours(base), d = h.arrivesAt - h.opensAt;
      expect(d).toBeGreaterThanOrEqual(1000);
      expect(d).toBeLessThanOrEqual(15 * 60 * 1000);
      expect(Ruil.hours(h.opensAt).open).toBe(false);                      // at the told time he is not there yet
      expect(Ruil.hours(h.arrivesAt - 1).open).toBe(false);
      expect(Ruil.hours(h.arrivesAt).open).toBe(true);
      expect(Ruil.hours(h.opensAt + 15 * 60 * 1000).open).toBe(true);
      late.add(d);
    }
    expect(late.size).toBeGreaterThan(100);                                // not one fixed delay
    expect(Ruil.hours(Date.UTC(2026, 11, 11, 11)).arrivesAt - Date.UTC(2026, 11, 11, 17, 30)).toBe(Ruil.hours(Date.UTC(2026, 11, 8, 11)).arrivesAt - Date.UTC(2026, 11, 11, 17, 30));
  });
  it('the rules let him in whenever the game does, and at most an hour or so around the weekend', () => {
    const src = rules().match(/function (weekAt|ruilOpenAt)\(ms(, w)?\) \{ return [^}]+\}/g)!;
    expect(src).toHaveLength(2);
    const [, openAt] = new Function('int', src.join('\n') + '; return [weekAt, ruilOpenAt];')(Math.trunc) as ((...a: number[]) => any)[];
    const inRules = (ms: number, w: number) => openAt(ms + HOUR, w) || openAt(ms + 2 * HOUR, w);   // firestore.rules ruilOpen
    const local = (ms: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
    for (let ms = Date.UTC(2026, 11, 7); ms < Date.UTC(2028, 11, 7); ms += 15 * 60e3) {
      const h = Ruil.hours(ms);
      if (h.open) expect(inRules(ms, h.week), local(ms)).toBe(true);                   // never "not in town" while the game says he is
      if (inRules(ms, h.week) || inRules(ms, h.week - 1)) expect(local(ms), String(ms)).toMatch(/^(Fri (1[7-9]|2\d)|Sat|Sun|Mon 00)/);
    }
  });
  it('asks one thing a weekend, the same for everyone, and any card but The Protector and 1337 can be the prize', () => {
    const kinds = new Set<string>(), prizes = new Set<string>();
    for (let week = 2900; week < 4900; week++) {
      const v = Ruil.visit(week);
      expect(v).toEqual(Ruil.visit(week));
      expect(v.requests).toHaveLength(1);
      const r = v.requests[0];
      expect(r.cards.length).toBeGreaterThan(0);
      kinds.add(r.kind); prizes.add(r.prize);
    }
    expect(Array.from(kinds)).toEqual(['value']);   // one kind of ask now: slabs worth 150.000 together (Gandalf, 9 Dec)
    expect(prizes.size).toBeGreaterThan(10);
    expect(prizes.has('protector')).toBe(false); expect(prizes.has('elites')).toBe(false);   // only from boosters and boxes (Gandalf, 31 Dec 2026)
    expect(Array.from(prizes).some((id) => /-alt$/.test(id))).toBe(false);   // Alt Arts come only out of their own booster
  });
  it('checks what the database says he asks (any player can write it): all of it as it should be, or nothing', () => {
    for (let week = 2900; week < 3000; week++) expect(Ruil.clean(Ruil.visit(week).requests)).toEqual(Ruil.visit(week).requests);
    const good = Ruil.visit(2971).requests[0], bad = (change: any) => Ruil.clean([Object.assign({}, good, change)]);
    for (const change of [{ count: '<img src=x onerror=alert(1)>' }, { count: 6 }, { count: 1.5 }, { minGrade: '<b>' }, { minValue: '5' },
      { label: 5 }, { label: 'x'.repeat(200) }, { prize: 'nobody' }, { cards: [5] }, { cards: [] }, { cards: 'all' }, { finishes: [] }, { finishes: [''] },
      { kind: undefined }, { kind: { toString: 1 } }]) {
      expect(bad(change), JSON.stringify(change)).toBeNull();
    }
    for (const list of ['x', [], [null], [good, good, good, good], undefined]) expect(Ruil.clean(list)).toBeNull();
    expect(Ruil.clean([Object.assign({ html: '<b>' }, good)])[0]).not.toHaveProperty('html');
    // a card or finish added after this tab was loaded does not make his request "broken"
    expect(bad({ cards: good.cards.concat('a-card-from-next-week'), finishes: good.finishes.concat('sparkle') })).not.toBeNull();
  });
  it('shows nothing and takes nothing while he is away', async () => {
    expect((await M.ruilVisit()).requests).toEqual([]);
    expect((await M.ruilTrade(0, [])).error).toMatch(/not in town/);
  });
  it('takes the slabs and gives the prize as a signed Wavey 10, once a weekend', async () => {
    clock = IN;
    const r = (await M.ruilVisit()).requests[0], ids = handIn(r), keep = give({ cardId: 'gym' }), before = me().coins;
    const got = (await M.ruilTrade(0, ids)).slab;
    expect(got).toMatchObject({ cardId: r.prize, grade: 10, finish: 'wavey', signedBy: 'obby' });
    expect(Extras.read(got).sign).not.toHaveProperty('name');
    expect(got.ruil.week).toBe(Ruil.hours(clock).week);
    expect(me().slabs.map((s: any) => s.id).sort()).toEqual([keep, got.id].sort());
    expect(me().coins).toBe(before);
    expect(events.map((x) => x.request)).toEqual([got.ruil.week + '-0']);
    expect(me().xp.road.trader).toBe(Sinks.level.xp.ruil);
    expect((await M.ruilVisit()).done).toEqual([0]);
    expect((await M.ruilTrade(0, handIn(r))).error).toMatch(/already did/);
    expect(Ruil.owned(me())).toEqual([r.prize]);
    clock += 7 * 24 * HOUR;
    expect((await M.ruilVisit()).done).toEqual([]);
  });
  it('puts what he took on the Market a week later, once, with everything still on it', async () => {
    clock = IN;
    const r = (await M.ruilVisit()).requests[0], ids = handIn(r);
    Save.changeMe((p: any) => { p.slabs.forEach((s: any) => { s.studio = { case: 'red' }; s.paid = 5; }); });
    const certs = ids.map((id) => slab(id).cert).sort();
    await M.ruilTrade(0, ids);
    const taken = async () => (await M.getStock()).stock.filter((x: any) => x.id.startsWith('w-'));
    clock += 6 * 24 * HOUR;
    expect(await taken()).toEqual([]);
    clock += 24 * HOUR + 1000;
    const back = await taken();
    expect(back.map((x: any) => x.cert).sort()).toEqual(certs);
    expect(back.every((x: any) => x.studio.case === 'red' && !('paid' in x))).toBe(true);
    expect(await taken()).toHaveLength(ids.length);
    coins(1000000);
    expect((await M.buy(back[0].id)).slab.cert).toBe(back[0].cert);
    expect(await taken()).toHaveLength(ids.length - 1);
  });
  it('every kind of request can be filled, and only with what he asks', () => {
    const seen = new Set<string>();
    for (let week = 2900; seen.size < 1; week++) {
      const r = Ruil.visit(week).requests[0];
      if (seen.has(r.kind)) continue;
      seen.add(r.kind);
      const ids = handIn(r), sellOf = () => 100000;
      expect(Ruil.check(me(), r, ids, sellOf).slabs).toHaveLength(ids.length);
      expect(Ruil.check(me(), r, ids, () => 1).error).toMatch(/at least/);
      expect(Ruil.check(me(), r, r.upTo ? [] : ids.slice(1), sellOf).error).toBeTruthy();
      if (r.upTo) {   // any number from 1 to count works, one more than count does not, and what they sell for is what counts
        expect(Ruil.check(me(), r, ids.slice(1), () => 150000).slabs).toHaveLength(ids.length - 1);   // fewer is fine when they are worth enough
        expect(Ruil.check(me(), r, ids.concat('x'), sellOf).error).toBeTruthy();
        expect(Ruil.check(me(), r, ids.slice(0, 2), () => 74999).error).toMatch(/at least/);
        expect(Ruil.check(me(), r, ids.slice(0, 2), () => 75000).slabs).toHaveLength(2);
      }
      if (r.count > 1) expect(Ruil.check(me(), r, ids.map(() => ids[0]), sellOf).error).toBeTruthy();
      const s = slab(ids[0]);
      expect(Ruil.fits({ ...s, listing: 'l1' }, r)).toBe(false);
      expect(Ruil.fits({ ...s, ruil: { week: 1 } }, r)).toBe(false);
      if (r.minGrade > 1) expect(Ruil.fits({ ...s, grade: r.minGrade - 0.5 }, r)).toBe(false);
      if (r.finishes.length === 1) expect(Ruil.fits({ ...s, finish: 'wavey' }, r)).toBe(false);
    }
  });
  it('no coin printer: the Market never buys a Traded Slab, trades for it, or counts it as worth or as supply', async () => {
    clock = IN;
    const r = (await M.ruilVisit()).requests[0];
    const got = (await M.ruilTrade(0, handIn(r))).slab, before = me().coins;
    expect((await M.quickSell(got.id)).error).toMatch(/does not buy/);
    expect((await M.quote(got.id)).error).toMatch(/does not buy/);
    expect((await M.getTradeOffers()).offers).toEqual([]);
    expect(Worth.slab(got)).toBe(0);
    expect(Supply.countsOfSlabs([got])).toEqual({});
    expect(me().coins).toBe(before);
    expect((await M.listForPlayers(got.id, 100)).listing.slab.ruil).toBeTruthy();   // players may buy it (Gandalf, 1 Jan 2027)
    expect(me().coins).toBe(before);
  });
  it('no coin printer: a slab you just bought and handed in can not be undone', async () => {
    clock = IN;
    const ask = Sinks.ruil.requests[0], was = ask.minValue;
    ask.minValue = 1000;                                   // only for this test: any grade 10 slab will do
    try {
      const r = (await M.ruilVisit()).requests[0], ids = handIn(r);
      for (const id of ids) await M.quickSell(id);
      const bought: string[] = [];
      for (const x of (await M.getStock()).stock.filter((y: any) => r.cards.includes(y.cardId) && y.grade === 10)) {
        if (bought.length < 1 && Ruil.fits(x, r)) bought.push((await M.buy(x.id)).slab.id);
      }
      expect(bought).toHaveLength(1);
      const before = me().coins;
      expect((await M.ruilTrade(0, bought)).slab).toBeTruthy();
      for (const id of bought) expect((await M.undoBuy(id)).error).toBeTruthy();
      expect(me().coins).toBe(before);
    } finally { ask.minValue = was; }
  });
  it('the rules repeat the same opening time', () => {
    expect(rules()).toContain('>= ' + (Sinks.ruil.day * 24 + Math.floor(Sinks.ruil.openHour)) * HOUR);   // the rules open Friday 18:00, 30 min before the game: the game is the stricter one
  });
});
