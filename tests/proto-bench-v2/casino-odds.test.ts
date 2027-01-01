// The ObbyCasino games: fair or nearly fair (Gandalf, 1 Jan 2027: "upgrade user luck to be a bit better. house may lose a bit more"), and the rules hold.
// @ts-nocheck
import { describe, it, expect } from 'vitest';
import odds from '../../prototypes/bench-v2/tools/casino/odds.cjs';
const R = globalThis.MGR;

describe('casino games give back 97 to 101 of every 100 coins (Gandalf, 1 Jan 2027)', () => {
  const fair = (back) => { expect(back).toBeGreaterThan(0.97); expect(back).toBeLessThan(1.012); };
  it('Obby Reels, and more than 1 in 3 spins wins', () => { const r = odds.reels(2e6, R.seeded(1)); fair(r.back); expect(r.over).toBeGreaterThan(0.35); });
  it('Tumble, and nearly 1 in 5 spins ends with more than the bet', () => { const r = odds.tumble(3e5, R.seeded(3)); fair(r.back); expect(r.over).toBeGreaterThan(0.18); });
  it.each(['jeffrey', 'gandoe', 'tuk'])('Knock Out with %s, played as well as possible', (f) => { const { back, table } = odds.bout(f); fair(back); expect(table[0].pot).toBeGreaterThanOrEqual(1.1); });
  it('De Schuif: a card pays 7.5 and a big coin 6 (Gandalf, 27 Dec 2026)', () => { expect(R.pusher.VALUE).toEqual({ coin: 1, big: 6, card: 7.5 }); });
  it('De Schuif: less falls off the side', () => { const r = odds.pusher(1500, R.seeded(4)); expect(r.back).toBeGreaterThan(0.93); expect(r.back).toBeLessThan(1.07); expect(r.lostSide).toBeLessThan(0.32); }, 60000);
});
describe('rules', () => {
  it('Knock Out: a Mosje hits for what was shown, less what you block', () => {
    const rng = R.seeded(12);
    for (let i = 0; i < 3000; i++) { const s = R.bout.start('tuk', rng), r = R.bout.punch(s, rng); expect(R.bout.FOES[0].hits.map((h) => h[0])).toContain(s.next); if (r.next.state === 'fight') expect(r.taken).toBe(Math.max(0, s.next - r.e.block)); }
  });
  it('Knock Out: knocked out means no pot', () => {
    const rng = R.seeded(6);
    for (let i = 0; i < 2000; i++) { let s = R.bout.start('tuk', rng); while (s.state !== 'lost' && s.state !== 'champion') s = s.state === 'won' ? R.bout.onward(s, rng) : R.bout.punch(s, rng).next; if (s.state === 'lost') expect(s.pot).toBe(0); }
  });
});

describe('card tables', () => {
  it('Roulette: every chip gives back 96 of 100, and every Mosje is on the wheel once', () => {
    odds.roulette().forEach((b) => expect(b).toBeCloseTo(0.96, 5)); expect(new Set(R.roulette.WHEEL).size).toBe(25);
  });
  it('Blackjack', () => { const r = odds.blackjack(1e6, R.seeded(7)); expect(r.back).toBeGreaterThan(0.993); expect(r.back).toBeLessThan(1.012); });
  it('Blackjack: five cards, not over 21, win at once, also after a split', () => {
    const B = R.blackjack, give = (...ranks) => () => (ranks.shift() - 0.5) / 13, s = { you: [2, 3, 4, 5], dealer: [10, 10], doubled: false, state: 'play' };
    expect(B.hit(s, give(2))).toMatchObject({ state: 'done', result: 'five', pay: 2, dealer: [10, 10] }); expect(B.hit(s, give(7))).toMatchObject({ result: 'five', pay: 2 });
    expect(B.hit(s, give(10))).toMatchObject({ result: 'bust', pay: 0 });
    let x = B.split({ you: [2, 2], dealer: [10, 6], doubled: false, state: 'play' }, give(3, 10)); x = B.hit(x, give(2)); x = B.hit(x, give(3)); x = B.hit(x, give(4)); expect(x.at).toBe(1);
    x = B.stand(x, give(4)); expect(x.hands.map((h) => [h.result, h.pay])).toEqual([['five', 2], ['lose', 0]]);
  });
  it('Blackjack: aces, naturals and a push', () => {
    const B = R.blackjack; expect(B.total([1, 13])).toEqual({ n: 21, soft: true }); expect(B.total([1, 9, 5]).n).toBe(15); expect(B.natural([1, 5, 5])).toBe(false);
    expect(B.stand({ you: [10, 9], dealer: [13, 9], state: 'play' }, () => 0)).toMatchObject({ result: 'push', pay: 1 });
  });
  it('Blackjack: a split is two hands with their own end, once, and aces get one card each', () => {
    const B = R.blackjack, give = (...ranks) => () => (ranks.shift() - 0.5) / 13, s = { you: [8, 8], dealer: [10, 7], doubled: false, state: 'play' };
    expect(B.canSplit(s)).toBe(true); expect(B.canSplit({ ...s, you: [13, 12] })).toBe(false);
    let x = B.split(s, give(3, 10)); expect(x.hands.map((h) => h.you)).toEqual([[8, 3], [8, 10]]); expect(x.at).toBe(0); expect(B.canSplit(x)).toBe(false);
    x = B.double(x, give(9)); expect(x.at).toBe(1); x = B.stand(x, give()); expect(x).toMatchObject({ state: 'done', pay: 6 }); expect(x.hands.map((h) => h.result)).toEqual(['win', 'win']); expect(B.bets(x)).toBe(3);
    x = B.split(s, give(10, 5)); x = B.hit(x, give(10)); expect(x.at).toBe(1); x = B.hit(x, give(10)); expect(x.hands.map((h) => h.result)).toEqual(['bust', 'bust']); expect(x.dealer).toHaveLength(2); expect(x.pay).toBe(0);
    x = B.split({ ...s, you: [1, 1] }, give(13, 6)); expect(x.state).toBe('done'); expect(x.hands.map((h) => [h.result, h.pay])).toEqual([['win', 2], ['push', 1]]);
  });
  it('Higher or lower: an ace or king always pays a little, and no way of playing beats the odds', () => {
    const { step, chance, SURE } = R.hilo; expect(step(1, 1)).toBe(SURE); expect(step(13, -1)).toBe(SURE); expect(SURE).toBeGreaterThan(1);
    /* v[card] = the best you can make of a pot of 1 when that card lies there: stop, or guess on. */
    let v = Array(14).fill(1);
    for (let i = 0; i < 500; i++) v = v.map((_, c) => (c ? Math.max(1, ...[1, -1].filter((d) => chance(c, d)).map((d) => { let s = 0; for (let n = 1; n < 14; n++) if (n !== c && (n > c) === (d > 0)) s += v[n]; return s / 12 * step(c, d); })) : 1));
    for (let c = 2; c < 13; c++) for (const d of [1, -1]) { let s = 0; for (let n = 1; n < 14; n++) if (n !== c && (n > c) === (d > 0)) s += v[n]; expect(s / 12 * step(c, d)).toBeLessThan(1.0001); }
  });
  it.each([1, 3, 6])('Higher or lower, taking the pot after %i', (n) => { for (const brave of n > 3 ? [false] : [false, true]) { const { back } = odds.hilo(6e5, R.seeded(8), n, brave); expect(back).toBeGreaterThan(n > 1 && brave ? 0.93 : 0.955); expect(back).toBeLessThan(1.012); } });
  it('Caribbean Stud: nearly fair, because two pair and three of a kind pay more than in a real casino', () => { const r = odds.stud(1e6, R.seeded(11)); expect(r.perBet).toBeGreaterThan(-0.02); expect(r.perBet).toBeLessThan(0.01); });
  describe('Caribbean Stud', () => {
    /* 'A0' = the ace of suit 0. */
    const h = (s) => s.split(' ').map((x) => ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(x.slice(0, -1)) + 13 * +x.slice(-1)), S = R.stud;
    const LOW_TO_HIGH = ['K0 Q1 92 73 30', 'A0 K1 92 73 30', '20 21 52 63 70', 'A0 A1 52 63 70', '20 21 32 33 70', '20 21 22 63 70', 'A0 21 32 43 50', '20 31 42 53 60', 'A0 K1 Q2 J3 100', '20 40 60 80 90', '20 21 22 33 30', '20 21 22 23 30', 'A1 21 31 41 51', 'A1 K1 Q1 J1 101'];
    it('every hand beats the one before it', () => { LOW_TO_HIGH.map((x) => S.read(h(x))).reduce((a, b) => { expect(S.compare(b, a)).toBeGreaterThan(0); return b; }); });
    it('says what you have, and which cards make it', () => { const r = S.read(h('90 91 52 63 K0')); expect(r.say).toBe('Pair of 9s'); expect(r.used).toEqual(h('90 91')); expect(S.read(h('A0 21 32 43 50')).order[0]).toBe(5); expect(S.read(h('A1 K1 Q1 J1 101')).say).toBe('Royal flush'); });
    it('Jeffrey needs an ace and a king, and every end pays what it says', () => {
      const pair = h('90 91 52 63 K0'), none = h('A0 Q1 92 73 30'), ak = h('A0 K1 92 73 30'), two = h('100 101 52 62 K2');
      expect(S.result(pair, none, false)).toEqual({ result: 'fold', pay: 0 }); expect(S.result(h('20 31 42 53 70'), none, true)).toEqual({ result: 'noplay', pay: 4 });
      expect(S.result(pair, ak, true)).toEqual({ result: 'win', pay: 6 }); expect(S.result(pair, two, true)).toEqual({ result: 'lose', pay: 0 });
      expect(S.result(h('A2 K3 90 71 32'), ak, true)).toEqual({ result: 'push', pay: 3 }); expect(S.result(h('20 40 60 80 90'), ak, true).pay).toBe(16); expect(S.result(h('20 21 32 33 70'), ak, true).pay).toBe(9);
    });
    it('the same number gives the same cards on every phone, all different', () => {
      const a = S.deal(2, R.seeded(99)), b = S.deal(9, R.seeded(99)); expect(b.hands.slice(0, 2)).toEqual(a.hands); expect(b.dealer).toEqual(a.dealer); expect(new Set([...b.dealer, ...b.hands.flat()]).size).toBe(50);
    });
  });
  it('Punto Banco: nearly fair, and a tie gives your bet back with 10% extra', () => {
    expect(R.punto.pay('punto', 'tie')).toBe(1.1); expect(R.punto.pay('banco', 'tie')).toBe(1.1);
    const r = odds.punto(1e6, R.seeded(9)); for (const k of ['punto', 'banco']) { expect(r[k]).toBeGreaterThan(0.992); expect(r[k]).toBeLessThan(1.004); } expect(r.tie).toBeGreaterThan(0.96); expect(r.tie).toBeLessThan(1.02);
  });
});
