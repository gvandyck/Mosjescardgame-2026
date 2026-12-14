// Bench v2 friend matches: what a finished one pays (js/app/live/live-pay.js).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ctx: any = vm.createContext({});
ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../../prototypes/bench-v2/js/app/live/live-pay.js'), 'utf8'), ctx);
const P = ctx.MosjesLivePay;
const game = (key: string, o = {}) => ({ key, friend: 'san', turn: 9, gaveUp: false, ...o });

describe('friend match pay', () => {
  it('the amounts Gandalf said yes to', () => {
    expect([P.COINS.win, P.COINS.loss, P.WIN_PACKS, P.PER_FRIEND, P.EARLY_TURN]).toEqual([500, 150, 1, 3, 6]);
  });
  it('the first three a day with one friend pay, the fourth doesn’t, another friend does, a new day starts again', () => {
    let live: any;
    const kinds = ['a', 'b', 'c', 'd'].map((k) => { const s = P.settle(live, game(k), 'mon'); live = s.live; return s.kind + ' ' + s.left; });
    expect(kinds).toEqual(['paid 2', 'paid 1', 'paid 0', 'limit 0']);
    expect(P.settle(live, game('e', { friend: 'tom' }), 'mon').kind).toBe('paid');
    expect(P.settle(live, game('f'), 'tue').kind).toBe('paid');
  });
  it('matches that ended before rewards existed stay unpaid', () => {
    expect(P.tooOld({ updatedAt: Date.UTC(2026, 11, 14, 19, 0) })).toBe(true);
    expect(P.tooOld({ updatedAt: Date.UTC(2026, 11, 14, 21, 0) })).toBe(false);
    expect(P.tooOld({ updatedAt: null })).toBe(false);   // your own move, not yet stamped
  });
  it('one match is settled once, also on a later day', () => {
    const first = P.settle(undefined, game('a'), 'mon');
    expect(P.settle(first.live, game('a'), 'mon').kind).toBe('done');
    expect(P.settle(first.live, game('a'), 'tue').kind).toBe('done');
    expect(P.settled(first.live, 'a')).toBe(true);
  });
  it('given up before turn 6: counts for nothing and uses none of the three; from turn 6 it pays', () => {
    const early = P.settle(undefined, game('a', { gaveUp: true, turn: 5 }), 'mon');
    expect([early.kind, early.live.n.san || 0]).toEqual(['early', 0]);
    expect(P.settle(undefined, game('b', { gaveUp: true, turn: 6 }), 'mon').kind).toBe('paid');
    expect(P.settle(undefined, game('c', { gaveUp: false, turn: 3 }), 'mon').kind).toBe('paid');   // a real quick win
  });
  it('the list of settled matches stays short', () => {
    let live: any;
    for (let i = 0; i < 260; i++) live = P.settle(live, game('m' + i), 'mon').live;
    expect(live.done.length).toBe(200);
    expect(live.done[199]).toBe('m259');
  });
});
