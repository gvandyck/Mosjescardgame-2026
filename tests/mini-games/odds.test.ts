// The mini game prototypes: every machine gives back a bit less than it takes, and the rules hold.
// @ts-nocheck
import { describe, it, expect } from 'vitest';
import odds from '../../prototypes/mini-games/tools/odds.cjs';
const R = globalThis.MGR;

describe('mini games give back 90 to 100 of every 100 coins', () => {
  it('Obby Reels', () => { const r = odds.reels(1e6, R.seeded(1)); expect(r.back).toBeGreaterThan(0.9); expect(r.back).toBeLessThan(1); });
  it('Tumble', () => { const r = odds.tumble(2e5, R.seeded(3)); expect(r.back).toBeGreaterThan(0.9); expect(r.back).toBeLessThan(1); });
  it.each(['jeffrey', 'gandoe', 'tuk'])('Knock Out with %s, played as well as possible', (f) => { const { back } = odds.bout(f); expect(back).toBeGreaterThan(0.9); expect(back).toBeLessThan(1); });
  it('De Schuif', () => { const r = odds.pusher(1200, R.seeded(4)); expect(r.back).toBeGreaterThan(0.85); expect(r.back).toBeLessThan(1); }, 30000);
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
  it('Dikke Sp*n together: friends only use real spots and never put down more than they have', () => {
    const { table: T, roulette } = R, rng = R.seeded(21), spots = [...roulette.WHEEL, ...roulette.TYPES];
    for (const f of T.FRIENDS) for (let i = 0; i < 3000; i++) { const list = T.chips(f, 250, 100, rng); expect(list.length).toBeGreaterThan(0); expect(list.length).toBeLessThan(3); list.forEach((id) => expect(spots).toContain(id)); }
    expect(T.bets(['digital', 'digital', 'zero'])).toEqual({ digital: 2, zero: 1 });
  });
  it('Roulette: every chip gives back 96 of 100, and every Mosje is on the wheel once', () => {
    odds.roulette().forEach((b) => expect(b).toBeCloseTo(0.96, 5)); expect(new Set(R.roulette.WHEEL).size).toBe(25);
  });
  it('Blackjack', () => { const r = odds.blackjack(1e6, R.seeded(7)); expect(r.back).toBeGreaterThan(0.97); expect(r.back).toBeLessThan(1); });
  it('Blackjack: aces, naturals and a push', () => {
    const B = R.blackjack; expect(B.total([1, 13])).toEqual({ n: 21, soft: true }); expect(B.total([1, 9, 5]).n).toBe(15); expect(B.natural([1, 5, 5])).toBe(false);
    expect(B.stand({ you: [10, 9], dealer: [13, 9], state: 'play' }, () => 0)).toMatchObject({ result: 'push', pay: 1 });
  });
  it('Higher or lower: an ace or king always pays a little, and no way of playing beats the odds', () => {
    const { step, chance, SURE } = R.hilo; expect(step(1, 1)).toBe(SURE); expect(step(13, -1)).toBe(SURE); expect(SURE).toBeGreaterThan(1);
    /* v[card] = the best you can make of a pot of 1 when that card lies there: stop, or guess on. */
    let v = Array(14).fill(1);
    for (let i = 0; i < 500; i++) v = v.map((_, c) => (c ? Math.max(1, ...[1, -1].filter((d) => chance(c, d)).map((d) => { let s = 0; for (let n = 1; n < 14; n++) if (n !== c && (n > c) === (d > 0)) s += v[n]; return s / 12 * step(c, d); })) : 1));
    for (let c = 2; c < 13; c++) for (const d of [1, -1]) { let s = 0; for (let n = 1; n < 14; n++) if (n !== c && (n > c) === (d > 0)) s += v[n]; expect(s / 12 * step(c, d)).toBeLessThan(1); }
  });
  it.each([1, 3, 6])('Higher or lower, taking the pot after %i', (n) => { for (const brave of n > 3 ? [false] : [false, true]) { const { back } = odds.hilo(6e5, R.seeded(8), n, brave); expect(back).toBeGreaterThan(0.8); expect(back).toBeLessThan(1.01); } });
  it('Punto Banco gives the known chances', () => { const r = odds.punto(1e6, R.seeded(9)); expect(r.punto).toBeCloseTo(0.988, 2); expect(r.banco).toBeCloseTo(0.989, 2); expect(r.tie).toBeGreaterThan(0.92); expect(r.tie).toBeLessThan(0.98); });
});
