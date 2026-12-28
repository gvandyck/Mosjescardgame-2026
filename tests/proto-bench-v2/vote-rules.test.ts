// Nice or Ice (28 Dec 2026, js/app/vote/vote-rules.js): the week closes on Sunday 20:00 in Amsterdam, winter and summer, and the
// count that makes the most beautiful and the ugliest card. The real browser files in a vm, like auto-speed.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl });
ctx.window = ctx; ctx.globalThis = ctx;
['js/market/time.js', 'js/app/vote/vote-rules.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const R = ctx.MosjesVoteRules;
const at = (iso: string) => Date.parse(iso);
const plain = (x: any) => JSON.parse(JSON.stringify(x));

describe('Nice or Ice: the week', () => {
  it('turns over on Sunday 20:00 Dutch time', () => {
    const before = at('2027-01-03T18:59:59Z'), after = at('2027-01-03T19:00:00Z');
    expect(R.round(after)).toBe(R.round(before) + 1);
    expect(R.closesAt(before)).toBe(after);
    expect(R.closesAt(after)).toBe(at('2027-01-10T19:00:00Z'));
    expect(R.round(at('2026-12-28T19:35:00Z'))).toBe(R.round(before));
  });
  it('also in summer, and in the weeks the clock changes', () => {
    for (const iso of ['2027-07-04T18:00:00Z', '2027-03-28T18:00:00Z', '2027-10-31T19:00:00Z']) {
      expect(R.round(at(iso)), iso).toBe(R.round(at(iso) - 1000) + 1);
      expect(R.closesAt(at(iso) - 1000), iso).toBe(at(iso));
    }
  });
});

describe('Nice or Ice: the count', () => {
  const known = ['a', 'b', 'c', 'd'];
  it('adds the players up; unknown cards, doubles and broken records do nothing', () => {
    const t = R.tally([{ nice: ['a', 'a', 'b'], ice: ['c'] }, { nice: ['a', 'zzz'], ice: ['c', 'b', 'a'] }, null, { nice: 'x' }, { nice: [], ice: [] }], known);
    expect(plain(t)).toEqual({ voters: 2, cards: { a: [2, 0], b: [1, 1], c: [0, 2] } });
  });
  it('ranks by nice minus ice; equal cards share a place; a card nobody likes more than not is no winner', () => {
    const t = { voters: 3, cards: { a: [3, 0], b: [3, 0], c: [2, 1], d: [0, 3] } };
    expect(R.rank(t, known, 'nice').map((x: any) => [x.id, x.place])).toEqual(expect.arrayContaining([['a', 1], ['b', 1], ['c', 3]]));
    expect(R.rank(t, known, 'nice')).toHaveLength(3);
    expect(R.rank(t, known, 'ice').map((x: any) => x.id)).toEqual(['d']);
    expect(R.rank(t, ['c'], 'nice')[0]).toMatchObject({ id: 'c', place: 1, votes: 2, of: 3 });
  });
});
