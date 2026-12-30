// The ObbyCasino in the game: your coins (wallet.js) and the shared Dikke Sp*n table (table-rules.js).
// @ts-nocheck
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const B = 'prototypes/bench-v2/js/';
let ctx: any, p: any, saves: number;
beforeEach(() => {
  vi.useFakeTimers(); saves = 0; p = { name: 'Speler', coins: 500 };
  ctx = vm.createContext({ console, setTimeout, clearTimeout, Date, MosjesSave: { current: () => p, changeMe(fn) { saves++; fn(p); } } });
  ['app/sinks-config.js', 'app/ledger.js', 'app/trophy-count.js', 'app/casino/wallet.js', 'app/casino/table-rules.js'].forEach((f) => vm.runInContext(readFileSync(B + f, 'utf8'), ctx));
});
describe('your coins in the casino', () => {
  it('a bet and its win are one save, through the ledger', () => {
    const W = ctx.MosjesCasinoWallet;
    expect(W.add(-100)).toBe(true); expect(W.coins()).toBe(400); W.add(240); expect(W.coins()).toBe(640); expect(p.coins).toBe(500);
    vi.advanceTimersByTime(W.WAIT);
    expect(p.coins).toBe(640); expect(saves).toBe(1); expect(ctx.MosjesLedger.sum(p.ledger, 1).by).toEqual({ casino: 140 });
  });
  it('you never bet what you do not have, and never go below zero', () => {
    const W = ctx.MosjesCasinoWallet;
    expect(W.add(-501)).toBe(false); expect(W.add(-500)).toBe(true); expect(W.add(-1)).toBe(false);
    p.coins = 200; W.flush(); expect(p.coins).toBe(0);                           // 300 went somewhere else meanwhile
  });
  it('leaving saves at once, and nothing is saved twice', () => {
    const W = ctx.MosjesCasinoWallet; W.add(50); W.flush(); W.flush(); vi.advanceTimersByTime(5000); expect(p.coins).toBe(550); expect(saves).toBe(1);
  });
});
describe('what you won and lost, for the trophies (Gandalf, 29 Dec 2026)', () => {
  it('counts finished rounds, wins and losses apart, in the same save as the coins', () => {
    const W = ctx.MosjesCasinoWallet;
    W.add(-100); W.add(240); W.result(140); W.add(-60); W.result(-60); W.flush();
    expect(p.stats.casino).toEqual({ won: 140, lost: 60 }); expect(p.coins).toBe(580); expect(saves).toBe(1);
    W.result(-50); W.flush(); expect(p.stats.casino).toEqual({ won: 140, lost: 110 });   // the bet itself was saved before
  });
  it('starts from the days before: a day you went home with more is won, with less is lost', () => {
    const W = ctx.MosjesCasinoWallet, L = ctx.MosjesLedger, day = (n) => L.day(Date.now() - n * 864e5);
    p.ledger = { days: { [day(2)]: { in: 900, out: 0, by: { casino: 900 } }, [day(1)]: { in: 0, out: 300, by: { casino: -300, pack: -10 } } } };
    W.add(-20); W.result(-20); W.flush();
    expect(p.stats.casino).toEqual({ won: 900, lost: 320 });
  });
});
describe('your results per game (Gandalf, 30 Dec 2026)', () => {
  it('counts rounds, wins, losses and plus or minus per game; coins back is a round without a winner', () => {
    const W = ctx.MosjesCasinoWallet;
    W.add(120); W.result(140, 'blackjack'); W.result(-60, 'blackjack'); W.result(0, 'blackjack'); W.result(-20, 'reels'); W.flush();
    expect(saves).toBe(1);
    expect(p.stats.casino).toEqual({ won: 140, lost: 80, games: { blackjack: { rounds: 3, wins: 1, losses: 1, net: 80 }, reels: { rounds: 1, wins: 0, losses: 1, net: -20 } } });
    W.result(500, 'reels'); W.flush();
    expect(p.stats.casino.games.reels).toEqual({ rounds: 2, wins: 1, losses: 1, net: 480 }); expect(p.stats.casino.games.blackjack.rounds).toBe(3);
  });
  it('gives the results at once, also what is not saved yet, and keeps the older trophy totals', () => {
    const W = ctx.MosjesCasinoWallet; p.stats = { casino: { won: 900, lost: 300 } };
    expect(W.results()).toEqual({}); W.result(0, 'punto');
    expect(W.results()).toEqual({ punto: { rounds: 1, wins: 0, losses: 0, net: 0 } }); expect(p.stats.casino).toMatchObject({ won: 900, lost: 300 });
  });
});
describe('the shared table', () => {
  const now = 1e9, seat = (o = {}) => ({ name: 'A', bets: { zero: 20 }, n: 3, ready: false, readyAt: 0, at: now, ...o });
  const t = (seats) => ({ n: 3, at: 0, seats });
  it('turns when everybody is ready, or 25 seconds after the first', () => {
    const R = ctx.MosjesCasinoRules;
    expect(R.due(t({ a: seat(), b: seat() }), now)).toBe(null);
    expect(R.due(t({ a: seat({ ready: true, readyAt: now }), b: seat({ ready: true, readyAt: now }) }), now)).toBe(0);
    expect(R.due(t({ a: seat({ ready: true, readyAt: now - 5000 }), b: seat() }), now)).toBe(R.WAIT - 5000);
    expect(R.due(t({ a: seat({ ready: true, readyAt: now - 60000 }), b: seat() }), now)).toBe(0);
  });
  it('somebody who walked away, or is ready for an older round, does not count', () => {
    const R = ctx.MosjesCasinoRules;
    expect(R.due(t({ a: seat({ ready: true, readyAt: now }), b: seat({ at: now - R.STALE - 1 }) }), now)).toBe(0);
    expect(R.due(t({ a: seat({ ready: true, n: 2 }) }), now)).toBe(null);
  });
  it('one phone turns the wheel, the next one is the backup', () => {
    const R = ctx.MosjesCasinoRules, x = t({ b: seat({ ready: true }), a: seat({ ready: true }), c: seat() });
    expect(R.turn(x, now, 'a')).toBe(0); expect(R.turn(x, now, 'b')).toBe(R.BACKUP); expect(R.turn(x, now, 'c')).toBe(null);
  });
  describe('Caribbean Stud', () => {
    const hand = (o = {}) => seat({ bets: { did: 1 }, n: 3, ...o }), was = (o = {}) => seat({ bets: { ante: 20 }, n: 2, ready: true, ...o });
    const g = (seats, o = {}) => ({ n: 3, at: 7, spunAt: now - 10000, last: { a: was(), b: was(), z: seat({ n: 2 }) }, seats, ...o }), next = { bets: { ante: 20, did: 1 }, ready: true, readyAt: now };
    it('only who was ready gets cards, and never more than 9', () => {
      const R = ctx.MosjesCasinoRules; expect(R.dealt(g({}), 'stud').map((s) => s.uid)).toEqual(['a', 'b']);
      expect(R.dealt(g({}, { last: Object.fromEntries('abcdefghijkl'.split('').map((u) => [u, was()])) }), 'stud')).toHaveLength(9);
    });
    it('the next deal waits until everybody in this hand chose, left, or ran out of time', () => {
      const R = ctx.MosjesCasinoRules, due = (seats, o) => R.due(g(seats, o), now, 'stud');
      expect(due({ a: hand(next), b: hand({ bets: {} }) })).toBe(25000);
      expect(due({ a: hand(next), b: hand(next) })).toBe(0); expect(due({ a: hand(next) })).toBe(0);
      expect(due({ c: hand({ ...next, bets: { ante: 20 } }), b: hand({ bets: {} }) }, { spunAt: now })).toBe(R.CHOOSE + 5000);
      expect(due({ a: hand(next), b: was({ ready: false, bets: { ante: 20, did: 2 }, at: now }) }, { spunAt: now })).toBe(R.CHOOSE + 5000);   // b's choice is of the hand before
    });
    it('the wheel never waits for a choice', () => { expect(ctx.MosjesCasinoRules.hold(g({ a: hand({ bets: {} }) }), now)).toBe(0); });
  });
  it('strange chips from another phone are left out', () => {
    expect({ ...ctx.MosjesCasinoRules.clean({ zero: 20, 'physical-7': 5, creative: 10, 'digital-8': 5, constructor: 5, physical: -5, digital: 1.5, x: '<img>' }) }).toEqual({ zero: 20, 'physical-7': 5, creative: 10 });
  });
});
