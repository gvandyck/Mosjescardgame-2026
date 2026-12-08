// Bench v2 game rewards (Gandalf, 7 Dec 2026): 200 coins a win, a free booster for 3-0, 5 boosters on the 3rd win of a day.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ctx: any = vm.createContext({ Date, Math });
ctx.globalThis = ctx;
['sinks-config', 'ledger', 'game-rewards'].forEach((f) => vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../../prototypes/bench-v2/js/app/' + f + '.js'), 'utf8'), ctx));
const R = ctx.MosjesRewards;
const today = '2026-12-07';
const player = (): any => ({ coins: 0, packs: {}, daily: {} });
const game = (winner: number | null, mine: number, theirs: number) => ({ winner, players: [{ ko: Array(mine).fill(1) }, { ko: Array(theirs).fill(1) }] });

describe('Game rewards', () => {
  it('a win pays 200 coins; a loss or a draw pays nothing and doesn’t count', () => {
    const p = player();
    expect(R.give(p, 'loss', false, today)).toEqual({ coins: 0, packs: 0, perfect: false, challenge: false });
    expect(R.give(p, 'draw', false, today).coins).toBe(0);
    expect(p).toEqual({ coins: 0, packs: {}, daily: {} });
    expect(R.give(p, 'win', false, today).coins).toBe(200);
    expect(p).toMatchObject({ coins: 200, packs: {}, daily: { challenge: { day: today, wins: 1 } } });
  });
  it('3-0 is: you took 3 Knock Outs and they none', () => {
    expect(R.perfect(game(0, 3, 0))).toBe(true);
    expect(R.perfect(game(0, 3, 1))).toBe(false);
    expect(R.perfect(game(0, 1, 0))).toBe(false);   // they ran out of Mosjes
    expect(R.perfect(game(1, 0, 3))).toBe(false);
  });
  it('every 3-0 win gives 1 booster', () => {
    const p = player();
    p.daily.challenge = { day: today, wins: 3 };
    R.give(p, 'win', true, today);
    R.give(p, 'win', true, today);
    expect(p.packs).toEqual({ 'obby-crew': 2 });
  });
  it('the 3rd win of a day gives 5 boosters, once; a new day starts again', () => {
    const p = player();
    p.packs['obby-crew'] = 1;
    const got = ['win', 'loss', 'win', 'win', 'win'].map((r) => R.give(p, r, false, today).packs);
    expect(got).toEqual([0, 0, 0, 5, 0]);
    expect(p.packs['obby-crew']).toBe(6);
    expect(R.wins(p.daily.challenge, today)).toBe(3);
    expect(R.wins(p.daily.challenge, '2026-12-08')).toBe(0);
    R.give(p, 'win', false, '2026-12-08');
    expect(p.daily.challenge).toEqual({ day: '2026-12-08', wins: 1 });
  });
  it('a 3-0 as 3rd win gives 6 boosters', () => {
    const p = player();
    p.daily.challenge = { day: today, wins: 2 };
    expect(R.give(p, 'win', true, today)).toEqual({ coins: 200, packs: 6, perfect: true, challenge: true });
  });
});
