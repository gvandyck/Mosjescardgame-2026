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
  ['app/sinks-config.js', 'app/ledger.js', 'app/casino/wallet.js', 'app/casino/table-rules.js'].forEach((f) => vm.runInContext(readFileSync(B + f, 'utf8'), ctx));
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
  it('strange chips from another phone are left out', () => {
    expect({ ...ctx.MosjesCasinoRules.clean({ zero: 20, 'physical-7': 5, creative: 10, 'digital-8': 5, constructor: 5, physical: -5, digital: 1.5, x: '<img>' }) }).toEqual({ zero: 20, 'physical-7': 5, creative: 10 });
  });
});
