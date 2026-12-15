// Bench v2: the win record on Home and the Profile = own games + Auto battles (Gandalf, 15 Dec 2026: "Count everything").
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ Math });
ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/win-record.js'), 'utf8'), ctx, { filename: 'win-record.js' });
const R = ctx.MosjesWinRecord;
const of = (stats?: any) => ({ ...R.of({ stats }) });

describe('win record', () => {
  it('adds own games and Auto battles: 0-1 and 29-13 is 29 wins · 14 losses', () => {
    const r = of({ games: 1, wins: 0, losses: 1, auto: { wins: 29, losses: 13, draws: 2 } });
    expect(r).toEqual({ games: 45, wins: 29, losses: 14 });
    expect(R.text(r)).toBe('29 wins · 14 losses');
  });
  it('friend matches are already in the own games: never counted twice', () => {
    expect(of({ games: 3, wins: 2, losses: 1, live: { wins: 2, losses: 0, draws: 0 } })).toEqual({ games: 3, wins: 2, losses: 1 });
  });
  it('an older save without Auto battles, and an empty one', () => {
    expect(R.text(of({ games: 2, wins: 1, losses: 1 }))).toBe('1 win · 1 loss');
    expect(of()).toEqual({ games: 0, wins: 0, losses: 0 });
    expect({ ...R.of(null) }).toEqual({ games: 0, wins: 0, losses: 0 });
  });
  it('"No games played yet" only when both are empty', () => {
    expect(R.text(of({ games: 0, wins: 0, losses: 0, auto: { wins: 0, losses: 0, draws: 0 } }))).toBe('No games played yet');
    expect(R.text(of({ games: 0, wins: 0, losses: 0, auto: { wins: 0, losses: 1, draws: 0 } }))).toBe('0 wins · 1 loss');
    expect(R.text(of({ games: 0, wins: 0, losses: 0, auto: { wins: 0, losses: 0, draws: 1 } }))).toBe('0 wins · 0 losses');
  });
  it('leaves the save alone', () => {
    const p = { stats: { games: 1, wins: 0, losses: 1, auto: { wins: 29, losses: 13, draws: 0 } } }, was = JSON.stringify(p);
    R.of(p);
    expect(JSON.stringify(p)).toBe(was);
  });
});
