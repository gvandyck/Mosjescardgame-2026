// Bench v2 Daily spin (Gandalf, 4 Dec 2026; boosted twice on 14 Dec; double wheel 23 Dec): the two wheels and their chances,
// the honest wheels, the day, the streak, the saving of both prizes, the inner prizes, the jackpot, and what is shown before BONUS.
// Then the real give() and take() on a plain player object with the real coin ledger and the real jackpot (pot.js).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ Date, Math });
ctx.globalThis = ctx;
ctx.window = ctx;
let me: any = null;                                    // the player the fake save hands out
const store: Record<string, string> = {};              // the fake localStorage (the jackpot lives there)
ctx.localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); } };
ctx.MosjesSave = { me: () => me, changeMe: (fn: any) => fn(me) };
ctx.MosjesCopies = {
  add: (p: any, id: string, finish: string) => { const c: any = { finish }; (p.copies[id] ||= []).push(c); return c; },
  scoresFor: (g: number) => ({ print: g, edges: g, corners: g, surface: g })   // a wheel card is always Mint 10 (20 Dec)
};
const DECK_CARDS = [
  { id: 'a', kind: 'mosje', name: 'Alpha' }, { id: 'b', kind: 'mosje', name: 'Beta' }, { id: 'c', kind: 'substance', name: 'Gamma' },
  { id: 'rare', kind: 'mosje', name: 'Rare', foilOnly: true }, { id: 'sub1', kind: 'substance', name: 'Sub one', substance: true, art: 'x' }
];
const DUBBEL = [{ id: 'sub1', name: 'Sub one', substance: true, art: 'x' }, { id: 'sub2', name: 'Sub two', substance: true, art: 'x' }];
ctx.MOSJES_DECK = { cards: DECK_CARDS };
ctx.MosjesStore = { weight: () => 1, dubbelCards: () => DUBBEL };
ctx.Shell = { esc: (s: string) => s };
for (const f of ['sinks-config', 'ledger', 'wheel-rules', 'pot', 'wheel-draw', 'wheel-face', 'wheel']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/' + f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
}
const W = ctx.MosjesWheelRules, Wheel = ctx.MosjesWheel, L = ctx.MosjesLedger, Pot = ctx.MosjesPot, Face = ctx.MosjesWheelFace, Draw = ctx.MosjesWheelDraw;
const player = () => ({ coins: 100, packs: {}, copies: {}, daily: {} } as any);
const inside = (v: any) => JSON.parse(JSON.stringify(v));   // out of the vm's own Object

/* A small seeded RNG (mulberry32), so the odds test is the same every run. */
function seeded(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* Which slice sits under the pointer after the wheel turned deg (the top pointer). */
const under = (deg: number, wheel: string) => { const at = ((((-deg) % 360) + 360) % 360) / 3.6; return W.segments(wheel).find((s: any) => at >= s.from && at < s.to); };
/* A roll as take() and give() see it: the outer prize, and on BONUS the inner one (with its card, if it is a card prize). */
const roll = (outer: string, inner?: string, card?: string, innerCard?: string) => ({
  at: 0, prize: W.prize(outer), card, inner: { at: 0, prize: inner ? W.innerPrize(inner) : null, card: innerCard }
});

describe('Daily spin prize table: one place for every chance', () => {
  it('the outer wheel: the chances add to 100, BONUS 8%, POT 1%', () => {
    const odds = Object.fromEntries(W.PRIZES.map((p: any) => [p.id, p.weight]));
    expect(inside(odds)).toEqual({ c150: 19, c250: 30, c500: 17, pack3: 12, pack5: 6, duure2: 3, confetti: 4, bonus: 8, pot: 1 });
    expect(W.PRIZES.reduce((a: number, p: any) => a + p.weight, 0)).toBeCloseTo(100, 9);
    expect(W.prize('bonus')).toMatchObject({ kind: 'bonus' });
    expect(W.prize('pot')).toMatchObject({ kind: 'pot' });
    expect([W.prize('c150').coins, W.prize('c250').coins, W.prize('c500').coins]).toEqual([150, 250, 500]);
    expect(W.prize('pack3')).toMatchObject({ kind: 'pack', pack: 'obby-crew', count: 3 });
    expect(W.prize('pack5')).toMatchObject({ kind: 'pack', pack: 'obby-crew', count: 5 });
    expect(W.prize('duure2')).toMatchObject({ kind: 'pack', pack: 'duure', count: 2 });
    expect(W.prize('confetti')).toMatchObject({ kind: 'card', finish: 'confetti' });
  });
  it('the inner wheel: the chances add to 100, and the prizes are as the brief says', () => {
    const odds = Object.fromEntries(W.INNER_PRIZES.map((p: any) => [p.id, p.weight]));
    expect(inside(odds)).toEqual({ duure50: 23, k50: 18, fuzzy10: 19, k100: 6, wavey10: 10, duure100: 14, pot: 10 });
    expect(W.INNER_PRIZES.reduce((a: number, p: any) => a + p.weight, 0)).toBeCloseTo(100, 9);
    expect(W.innerPrize('duure50')).toMatchObject({ kind: 'pack', pack: 'duure', count: 50 });
    expect(W.innerPrize('duure100')).toMatchObject({ kind: 'pack', pack: 'duure', count: 100 });
    expect(W.innerPrize('k50')).toMatchObject({ kind: 'coins', coins: 50000 });
    expect(W.innerPrize('k100')).toMatchObject({ kind: 'coins', coins: 100000 });
    expect(W.innerPrize('fuzzy10')).toMatchObject({ kind: 'card', finish: 'dubbel', pool: 'dubbel' });
    expect(W.innerPrize('wavey10')).toMatchObject({ kind: 'card', finish: 'wavey', pool: 'mosje' });
    expect(W.innerPrize('pot')).toMatchObject({ kind: 'pot' });
  });
  it('the jackpot, the 7th day and the averages (no POT): BONUS about 39,200 coins, a spin about 3,550', () => {
    expect([W.POT_START, W.potShare(300), W.potShare(1250), W.potShare(500), inside(W.BONUS)]).toEqual([5000, 30, 125, 50, { pack: 'duure', count: 3 }]);
    expect(W.average('inner')).toBeCloseTo(39165, 6);
    expect(W.average('outer')).toBeCloseTo(3549.7, 1);
  });
});

describe('Daily spin: both wheels are honest', () => {
  it('the slices of each prize are together exactly as wide as its chance, on both wheels', () => {
    for (const [wheel, list] of [['outer', W.PRIZES], ['inner', W.INNER_PRIZES]]) {
      const wide: Record<string, number> = {};
      for (const s of W.segments(wheel)) wide[s.id] = (wide[s.id] || 0) + s.size;
      for (const p of list) expect(wide[p.id]).toBeCloseTo(p.weight, 9);
      expect(W.segments(wheel).at(-1).to).toBeCloseTo(100, 9);
    }
  });
  it('the rolls come out at those chances, on both wheels', () => {
    const rng = seeded(42), n = 200000, seen: Record<string, number> = {}, seenIn: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const r = W.spin(rng); seen[r.prize.id] = (seen[r.prize.id] || 0) + 1; seenIn[r.inner.prize.id] = (seenIn[r.inner.prize.id] || 0) + 1; }
    for (const p of W.PRIZES) expect(Math.abs(seen[p.id] / n * 100 - p.weight)).toBeLessThan(0.4);
    for (const p of W.INNER_PRIZES) expect(Math.abs(seenIn[p.id] / n * 100 - p.weight)).toBeLessThan(0.4);
  });
  it('each wheel stops with the rolled prize under the pointer, also right on a line', () => {
    for (const wheel of ['outer', 'inner']) {
      const spots = [0, 0.999999];
      for (const s of W.segments(wheel)) spots.push(s.from / 100, (s.from + s.size / 2) / 100, s.to / 100 - 1e-7);
      for (let i = 0; i < 500; i++) spots.push(i / 500);
      for (const x of spots) {
        const r = wheel === 'outer' ? W.roll(() => x) : W.rollInner(() => x);
        expect(under(W.angle(r.at, 6, wheel), wheel).id).toBe(r.seg.id);
      }
    }
  });
  it('counts down to midnight on your own clock', () => {
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 15, 0, 0)))).toBe('9:00:00');
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 23, 59, 58)))).toBe('0:00:02');
  });
  it('the card you win is any card of the deck; a Fuzzy or Wavey card is picked at random', () => {
    const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(W.holoCard(() => 0, cards)).toBe('a');
    expect(W.holoCard(() => 0.99, cards)).toBe('c');
    const weight = (id: string) => (id === 'a' ? 8 : 1);
    expect(W.holoCard(() => 0.79, cards, weight)).toBe('a');
    expect(W.holoCard(() => 0.81, cards, weight)).toBe('b');
    expect(W.pickCard(() => 0.5, cards)).toBe(cards[1]);
  });
});

describe('Daily spin: once a day, the streak, the ledger', () => {
  it('one spin a day: locked for the rest of the day, free again the next day', () => {
    const p = player();
    expect(Wheel.give(p, roll('c150'), '2026-12-04')).toBe(true);
    expect(Wheel.give(p, roll('c500'), '2026-12-04')).toBe(false);
    expect(p.coins).toBe(250);
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-04', prize: 'c150', streak: 1 });
    expect(Wheel.give(p, roll('c250'), '2026-12-05')).toBe(true);
    expect(p.coins).toBe(500);
    expect(W.day(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(W.day(new Date(2026, 11, 5, 0, 0))).toBe('2026-12-05');
    expect([W.before('2027-01-01'), W.before('2026-03-01'), W.before('2026-03-30')]).toEqual(['2026-12-31', '2026-02-28', '2026-03-29']);
  });
  it('coins and the pot go through the ledger as "spin"; packs and cards are no coin entry', () => {
    const p = player(), day = L.day(L.now());
    Wheel.give(p, roll('pot'), '2026-12-04', 7350);
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-04', prize: 'pot', streak: 1, coins: 7350 });
    Wheel.give(p, roll('c500'), '2026-12-05');
    Wheel.give(p, roll('pack5'), '2026-12-06');
    Wheel.give(p, roll('duure2'), '2026-12-07');
    Wheel.give(p, roll('confetti', undefined, 'dj-8020'), '2026-12-08');
    expect(p.coins).toBe(100 + 7350 + 500);
    expect(inside(p.ledger.days[day])).toEqual({ in: 7850, out: 0, by: { spin: 7850 } });
    expect(inside(p.packs)).toEqual({ 'obby-crew': 5, duure: 2 });
    expect(inside(p.copies)).toEqual({ 'dj-8020': [{ finish: 'confetti', scores: { print: 10, edges: 10, corners: 10, surface: 10 } }] });
  });
  it('the 7th day in a row gives 3 free Duure packs on top; a missed day starts again', () => {
    const p = player();
    for (let d = 1; d <= 6; d++) Wheel.give(p, roll('c150'), '2026-12-0' + d);
    expect(p.daily.wheel.streak).toBe(6);
    expect(p.packs.duure).toBeUndefined();
    expect(W.lit(p.daily.wheel, '2026-12-07')).toBe(6);
    Wheel.give(p, roll('c150'), '2026-12-07');
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-07', prize: 'c150', streak: 7, bonus: true });
    expect(p.packs.duure).toBe(3);
    expect(W.lit(p.daily.wheel, '2026-12-07')).toBe(7);
    expect(W.lit(p.daily.wheel, '2026-12-08')).toBe(0);
    Wheel.give(p, roll('c150'), '2026-12-08');
    expect([p.daily.wheel.streak, W.lit(p.daily.wheel, '2026-12-08'), p.packs.duure]).toEqual([8, 1, 3]);
    for (let d = 9; d <= 14; d++) Wheel.give(p, roll('c150'), '2026-12-' + String(d).padStart(2, '0'));
    expect(p.packs.duure).toBe(6);
    Wheel.give(p, roll('c150'), '2026-12-16');   // the 15th was missed
    expect(p.daily.wheel.streak).toBe(1);
  });
  it('an extra spin from a present: after the own spin, once, and it leaves the streak and its bonus alone', () => {
    const p = player();
    p.daily = { extraSpins: 1, wheel: { day: '2026-12-15', prize: 'c150', streak: 6 } };
    expect(Wheel.give(p, roll('c150'), '2026-12-16')).toBe(true);   // the day's own spin first: day 7, the bonus
    expect([p.daily.extraSpins, p.daily.wheel.streak, p.packs.duure]).toEqual([1, 7, 3]);
    expect(Wheel.give(p, roll('c500'), '2026-12-16')).toBe(true);   // the extra one: only its prize
    expect([p.daily.extraSpins, p.daily.wheel.streak, p.packs.duure, p.coins]).toEqual([0, 7, 3, 750]);
    expect(Wheel.give(p, roll('c500'), '2026-12-16')).toBe(false);
    expect(Wheel.give(p, roll('c150'), '2026-12-17')).toBe(true);   // tomorrow goes on as day 8
    expect([p.daily.extraSpins, p.daily.wheel.streak]).toEqual([0, 8]);
  });
  it('a spin saved before the streak counts as one day', () => {
    const p = player();
    p.daily.wheel = { day: '2026-12-13', prize: 'c10' };
    Wheel.give(p, roll('c150'), '2026-12-14');
    expect(p.daily.wheel.streak).toBe(2);
  });
});

describe('Daily spin: BONUS, the inner prizes, saved at once', () => {
  it('BONUS saves the outer prize and the inner one: prize "bonus" and inner "<id>"', () => {
    const p = player();
    Wheel.give(p, roll('bonus', 'k50'), '2026-12-04');
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-04', prize: 'bonus', streak: 1, inner: 'k50' });
    expect(p.coins).toBe(50100);
    expect(inside(p.ledger.days[L.day(L.now())]).by).toEqual({ spin: 50000 });
  });
  it('every inner prize is given correctly: packs, coins, the card finish and scores, the card group', async () => {
    Wheel.rng = () => 0;   // the first card of each group
    const save = async (inner: string, card?: string) => {
      const p = player(); me = p;
      const got = await Wheel.take({ at: 0, prize: W.prize('bonus'), inner: { at: 0, prize: W.innerPrize(inner), card: undefined }, card: undefined });
      return { p, got };
    };
    let r = await save('duure50');
    expect([r.p.packs.duure, inside(r.p.daily.wheel).inner]).toEqual([50, 'duure50']);
    r = await save('duure100');
    expect(r.p.packs.duure).toBe(100);
    r = await save('k100');
    expect(r.p.coins).toBe(100100);
    // A Fuzzy 10: a random card of the Substance group, finish dubbel, all scores 10.
    const fuzzy = roll('bonus', 'fuzzy10');
    me = player();
    const f = await Wheel.take({ ...fuzzy, inner: { at: 0, prize: W.innerPrize('fuzzy10'), card: undefined } });
    expect(f.wheel).toMatchObject({ prize: 'bonus', inner: 'fuzzy10', card: 'sub1' });
    expect(inside(me.copies.sub1)).toEqual([{ finish: 'dubbel', scores: { print: 10, edges: 10, corners: 10, surface: 10 } }]);
    // A Wavey 10: a random Mosje (never a foil-only card), finish wavey, all scores 10.
    me = player();
    const w = await Wheel.take({ at: 0, prize: W.prize('bonus'), inner: { at: 0, prize: W.innerPrize('wavey10') }, card: undefined });
    expect(['a', 'b']).toContain(w.wheel.card);
    expect(inside(me.copies[w.wheel.card])[0]).toMatchObject({ finish: 'wavey', scores: { print: 10, edges: 10, corners: 10, surface: 10 } });
    expect(me.copies.rare).toBeUndefined();
    Wheel.rng = Math.random;
  });
  it('inner POT pays the shared pot once and restarts it at 5000; a failed claim changes nothing and the same roll can be tried again', async () => {
    store['mosjes.benchv2.spinpot'] = '7000';
    me = player();
    const r = roll('bonus', 'pot');
    const got = await Wheel.take(r);
    expect(got.wheel).toMatchObject({ prize: 'bonus', inner: 'pot', coins: 7000 });
    expect(me.coins).toBe(7100);
    expect(Pot.amount()).toBe(5000);
    // Another spin the same day is refused: the pot is not paid twice.
    expect(await Wheel.take(r)).toBe(null);
    expect(me.coins).toBe(7100);
    // A failed claim (no connection): nothing saved, the pot stays, the same roll tried again later.
    me = player();
    store['mosjes.benchv2.spinpot'] = '9000';
    const real = Pot.claim;
    Pot.claim = () => Promise.resolve(null);
    const failed = await Wheel.take(r);
    Pot.claim = real;
    expect(failed).toEqual({ failed: true });
    expect([me.coins, me.daily.wheel, Pot.amount()]).toEqual([100, undefined, 9000]);
    const again = await Wheel.take(r);
    expect(again.wheel).toMatchObject({ prize: 'bonus', inner: 'pot', coins: 9000 });
    expect(Pot.amount()).toBe(5000);
  });
  it('BONUS on the 7th day gives both prizes', () => {
    const p = player();
    p.daily.wheel = { day: '2026-12-09', prize: 'c150', streak: 6 };
    Wheel.give(p, roll('bonus', 'k50'), '2026-12-10');
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-10', prize: 'bonus', streak: 7, inner: 'k50', bonus: true });
    expect([p.coins, p.packs.duure]).toEqual([100 + 50000, 3]);
  });
  it('an extra spin can give BONUS: the inner prize, and the streak and its bonus are left alone', () => {
    const p = player();
    p.daily = { extraSpins: 1, wheel: { day: '2026-12-15', prize: 'c150', streak: 6 } };
    Wheel.give(p, roll('bonus', 'duure50'), '2026-12-16');   // the day's own spin: the 7th day, so 3 Duure packs on top
    expect(Wheel.give(p, roll('bonus', 'k100'), '2026-12-16')).toBe(true);   // the extra spin: BONUS again, its inner prize only
    expect([p.daily.extraSpins, p.daily.wheel.streak, p.packs.duure, p.coins]).toEqual([0, 7, 53, 100100]);
  });
  it('nothing about an inner prize is in the outer wheel before BONUS (no name in the page or the screen-reader text)', () => {
    const outer = Draw.outer(true, false) + Draw.outer(false, false) + Draw.shutter();
    for (const word of ['Fuzzy', 'Wavey', '50k', '100k', '50 Duure', '100 Duure']) expect(outer).not.toContain(word);
  });
});

describe('Daily spin: old saves and what you won', () => {
  it('an old save (one wheel, the first big wheel) reads correctly', () => {
    expect(Face.won({ day: '2026-12-04', prize: 'c250', streak: 1 })).toBe('250 coins');
    expect(Face.won({ day: '2026-12-04', prize: 'pot', streak: 1, coins: 5235 })).toBe('the jackpot: 5.235 coins');
    expect(Face.won({ day: '2026-12-04', prize: 'pack', streak: 1 })).toBe('a free Eclipse Booster');
    expect(Face.goTo({ day: '2026-12-04', prize: 'c250', streak: 1 })).toBe('');
  });
  it('the inner prizes read in words, and BONUS goes to the packs', () => {
    expect(Face.won({ day: '2026-12-04', prize: 'bonus', inner: 'duure50', streak: 1 })).toBe('50 Duure packs');
    expect(Face.won({ day: '2026-12-04', prize: 'bonus', inner: 'k100', streak: 1 })).toBe('100.000 coins');
    expect(Face.won({ day: '2026-12-04', prize: 'bonus', inner: 'wavey10', card: 'a', streak: 1 })).toBe('a Mint 10 Wavey Alpha');
    expect(Face.won({ day: '2026-12-04', prize: 'bonus', inner: 'fuzzy10', card: 'sub1', streak: 1 })).toBe('a Mint 10 Fuzzy Sub one');
    expect(Face.goTo({ day: '2026-12-04', prize: 'bonus', inner: 'duure100', streak: 1 })).toBe('packs');
    expect(Face.won({ day: '2026-12-04', prize: 'bonus', inner: 'duure100', streak: 7, bonus: true })).toBe('100 Duure packs');
  });
});
