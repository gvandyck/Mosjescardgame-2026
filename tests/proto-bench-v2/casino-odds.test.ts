// The ObbyCasino games: real rules and honest draws, and a win pays more than in a real casino (Gandalf, 1 Jan 2027: "hard to win but IF they win they win bigger. make sure no cheating happens from the house").
// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import odds from '../../prototypes/bench-v2/tools/casino/odds.cjs';
const R = globalThis.MGR;

describe('casino games give back 97 to 101 of every 100 coins (Gandalf, 1 Jan 2027)', () => {
  const fair = (back) => { expect(back).toBeGreaterThan(0.97); expect(back).toBeLessThan(1.012); };
  it('Obby Reels', () => fair(odds.reels(2e6, R.seeded(1)).back));
  it('Tumble', () => fair(odds.tumble(4e5, R.seeded(4)).back));
  it.each(['jeffrey', 'gandoe', 'tuk'])('Knock Out with %s, played as well as possible', (f) => { fair(odds.bout(f).back); });
  it('De Schuif: a card pays 8.5 and a big coin 6.5', () => { expect(R.pusher.VALUE).toEqual({ coin: 1, big: 6.5, card: 8.5 }); });
  it('De Schuif', () => { const r = odds.pusher(1500, R.seeded(4)); expect(r.back).toBeGreaterThan(0.93); expect(r.back).toBeLessThan(1.07); }, 60000);
});
/* No house tricks: every draw is as likely as it says, and no rule ever sees your coins, your bet or how you are doing. */
describe('the house never steers a result', () => {
  /* counted[i] of n draws, each expected n * p[i]: the usual chi-square, far past anything chance does. */
  const honest = (counted, p) => { const n = counted.reduce((a, b) => a + b, 0), total = p.reduce((a, b) => a + b, 0); const x = counted.reduce((s, c, i) => s + (c - n * p[i] / total) ** 2 / (n * p[i] / total), 0), k = p.length - 1; expect(x).toBeLessThan(k + 5 * Math.sqrt(2 * k)); };
  const count = (n, size, draw) => { const c = Array(size).fill(0); for (let i = 0; i < n; i++) draw((k) => c[k]++); return c; }, even = (n) => Array(n).fill(1);
  it('every pocket of the wheel is as likely as the next, Te Hard Gaan too', () => { const g = R.seeded(31); honest(count(1e6, 25, (hit) => hit(R.roulette.spin(g))), even(25)); });
  it('every card is as likely, for you and for Jeffrey, and for Punto and Banco', () => {
    const g = R.seeded(32), you = Array(13).fill(0), him = Array(13).fill(0), p = Array(13).fill(0), b = Array(13).fill(0);
    for (let i = 0; i < 3e5; i++) { const s = R.blackjack.deal(g); s.you.forEach((c) => you[c - 1]++); s.dealer.forEach((c) => him[c - 1]++); const r = R.punto.round(g); r.punto.slice(0, 2).forEach((c) => p[c - 1]++); r.banco.slice(0, 2).forEach((c) => b[c - 1]++); }
    [you, him, p, b].forEach((c) => honest(c, even(13)));
  });
  it('Caribbean Stud: every card of the deck is as likely, in your hand and in Jeffrey’s', () => {
    const g = R.seeded(33), you = Array(52).fill(0), him = Array(52).fill(0);
    for (let i = 0; i < 1e5; i++) { const d = R.stud.deal(1, g); d.hands[0].forEach((c) => you[c]++); d.dealer.forEach((c) => him[c]++); } honest(you, even(52)); honest(him, even(52));
  });
  it('Hoger Lager: what comes next does not depend on your guess', () => {
    for (const dir of [1, -1]) { const g = R.seeded(34); honest(count(2e5, 13, (hit) => hit(R.hilo.guess({ card: 7, pot: 50, right: 5, state: 'play' }, dir, g).card - 1)), even(13)); }
  });
  it('the reels show every picture as often as its weight says, in every place', () => {
    for (const M of [R.reels, R.tumble]) { const ids = M.SYMBOLS.map((s) => s[0]), g = R.seeded(35), n = M === R.reels ? 9 : 30, c = Array.from({ length: n }, () => ids.map(() => 0)); for (let i = 0; i < 4e4; i++) { const s = M.spin(g); (s.grid || s.steps[0].grid).forEach((id, k) => c[k][ids.indexOf(id)]++); } c.forEach((x) => honest(x, M.SYMBOLS.map((s) => s[1]))); }
    const B = R.bout, g = R.seeded(36); for (const f of Object.keys(B.FIGHTERS)) { const reel = B.FIGHTERS[f].reel, s = B.start(f, g); honest(count(1e5, reel.length, (hit) => B.punch(s, g).faces.forEach((x) => hit(reel.findIndex((e) => e[0] === x)))), reel.map((e) => e[1])); }
  });
  it('the rules cannot see your coins, and the screens hand them plain chance', () => {
    const D = 'prototypes/bench-v2/js/casino/', code = (f) => readFileSync(D + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    readdirSync(D + 'rules').forEach((f) => expect(code('rules/' + f), f).not.toMatch(/MGWallet|MGHome|Mosjes[A-Z]|localStorage|Math\.random/));
    ['reels', 'bout', 'tumble', 'pusher', 'roulette', 'blackjack', 'hilo', 'punto', 'stud'].forEach((f) => expect(code('ui/' + f + '.js'), f).toMatch(/Math\.random/));
  });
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
  it('Roulette: a chip on a type gives back 96 of 100, on one pocket 98, and every Mosje is on the wheel once', () => {
    odds.roulette().forEach((b, i) => expect(b).toBeCloseTo(i < 3 ? 0.96 : 0.98, 5)); expect(new Set(R.roulette.WHEEL).size).toBe(25);
  });
  it('Blackjack', () => { const r = odds.blackjack(1e6, R.seeded(7)); expect(r.back).toBeGreaterThan(0.99); expect(r.back).toBeLessThan(1.012); });
  it('Blackjack: aces, naturals and a push; five cards are nothing special', () => {
    const B = R.blackjack; expect(B.hit({ you: [2, 3, 4, 5], dealer: [10, 10], state: 'play' }, () => 0.1).state).toBe('play');
    expect(B.deal(((l) => () => (l.shift() - 0.5) / 13)([1, 13, 10, 9]))).toMatchObject({ result: 'blackjack', pay: 2.75 }); expect(B.total([1, 13])).toEqual({ n: 21, soft: true }); expect(B.total([1, 9, 5]).n).toBe(15); expect(B.natural([1, 5, 5])).toBe(false);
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
  it('Caribbean Stud: nearly fair, because three of a kind and better pay more than in a real casino', () => { const r = odds.stud(1e6, R.seeded(11)); expect(r.perBet).toBeGreaterThan(-0.02); expect(r.perBet).toBeLessThan(0.01); });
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
      expect(S.result(h('A2 K3 90 71 32'), ak, true)).toEqual({ result: 'push', pay: 3 }); expect(S.result(h('20 40 60 80 90'), ak, true).pay).toBe(20); expect(S.result(h('20 21 32 33 70'), ak, true).pay).toBe(8);
    });
    it('the same number gives the same cards on every phone, all different', () => {
      const a = S.deal(2, R.seeded(99)), b = S.deal(9, R.seeded(99)); expect(b.hands.slice(0, 2)).toEqual(a.hands); expect(b.dealer).toEqual(a.dealer); expect(new Set([...b.dealer, ...b.hands.flat()]).size).toBe(50);
    });
  });
  it('Punto Banco: nearly fair, and a tie gives your bet back', () => {
    expect(R.punto.pay('punto', 'tie')).toBe(1); expect(R.punto.pay('banco', 'tie')).toBe(1);
    const r = odds.punto(1e6, R.seeded(9)); for (const k of ['punto', 'banco']) { expect(r[k]).toBeGreaterThan(0.992); expect(r[k]).toBeLessThan(1.004); } expect(r.tie).toBeGreaterThan(0.96); expect(r.tie).toBeLessThan(1.02);
  });
});
