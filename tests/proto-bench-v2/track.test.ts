// Bench v2 "Track" (Gandalf, 7 Dec 2026): which copies for sale match what a player tracks. The game's badge and the
// push sender both use js/market/track-match.js. Rules: cloud/track-rules.cloud.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx: any = vm.createContext({});
ctx.window = ctx;
vm.runInContext(fs.readFileSync('prototypes/bench-v2/js/market/track-match.js', 'utf8'), ctx);
const M = ctx.MosjesTrackMatch;
const NOW = 1000;
const market = {
  stock: [{ id: 'a', cardId: 'gym', finish: 'holo', grade: 9 }, { id: 'mine', cardId: 'gym', grade: 8 },
    { id: 'gone', cardId: 'gym', grade: 10, takeAt: 900 }, { id: 'old', cardId: 'gym', finish: 'vissa', grade: 10 }],
  listings: [{ id: 'l1', seller: 'me', status: 'open', ends: 2000, slab: { cardId: 'gym', grade: 9 } },
    { id: 'l2', seller: 'friend', status: 'open', ends: 2000, slab: { cardId: 'gym', grade: 7, finish: 'confetti' } },
    { id: 'l3', seller: 'friend', status: 'sold', ends: 2000, slab: { cardId: 'gym', grade: 7 } },
    { id: 'l4', seller: 'friend', status: 'open', ends: 999, slab: { cardId: 'gym', grade: 7 } }],   // an old end time: listings no longer end (849c0d3a), so it still shows
  deals: [{ id: 'd1', cardId: 'gym', finish: 'normal', grade: 9, ends: 2000, soldTo: null }, { id: 'd2', cardId: 'gym', grade: 9, ends: 2000, soldTo: 'x' }],
  loose: [{ cardId: 'gym', finish: 'holo', list: [{ uid: 'c1', scores: { print: 3 } }, { uid: 'c2' }] }],
  soldBy: (id: string) => (id === 'mine' ? 'me' : undefined)
};
const keys = (track: object, mine: string[] = []) =>
  Array.from(M.forPlayer({ cards: { gym: track }, mine }, M.items(market, NOW), 'me').gym || [], (x: any) => x.key).sort();
const ALL = { slabs: true, loose: true, off: [] };

describe('what is for sale', () => {
  it('shelf, friends’ listings, Daily Deals and loose copies; never your own sale, nothing sold, ended or taken', () => {
    expect(keys(ALL, ['c2'])).toEqual(['c:c1', 'd:d1', 'l:l2', 'l:l4', 's:a', 's:old']);
  });
  it('a loose copy never carries a grade or a score', () => {
    const loose = M.items(market, NOW).filter((x: any) => x.kind === 'loose');
    expect(loose).toHaveLength(2);
    loose.forEach((x: any) => { expect(x.grade).toBeUndefined(); expect(x.scores).toBeUndefined(); });
  });
});
describe('the player’s choice', () => {
  it('slabs only, loose only, and versions switched off', () => {
    expect(keys({ slabs: true, loose: false, off: [] })).toEqual(['d:d1', 'l:l2', 'l:l4', 's:a', 's:old']);
    expect(keys({ slabs: false, loose: true, off: [] })).toEqual(['c:c1', 'c:c2']);
    expect(keys({ slabs: true, loose: true, off: ['holo'] })).toEqual(['d:d1', 'l:l2', 'l:l4', 's:old']);
    expect(keys({ slabs: true, loose: false, off: ['normal', 'holo', 'confetti'] })).toEqual(['s:old']);   // old name of Wavey
  });
  it('a new version is on by itself, and untracked cards say nothing', () => {
    expect(M.wants(ALL, { kind: 'slab', finish: 'dubbel' })).toBe(true);
    expect(M.forPlayer({ cards: {} }, M.items(market, NOW), 'me')).toEqual({});
  });
});
describe('the Weekend Trader and Trade offers', () => {
  const extra = {
    stock: [{ id: 'w-me_2535_0-0', cardId: 'gym', grade: 9 }, { id: 'w-friend_2535_0-1', cardId: 'gym', grade: 9 }],
    visit: { week: 2536, done: [1], requests: [{ prize: 'gym' }, { prize: 'gym' }] },
    offers: [{ uid: 'me', list: [{ id: 't1', get: { cardId: 'gym', grade: 9, finish: 'holo' } }] },
      { uid: 'friend', list: [{ id: 't2', get: { cardId: 'gym', grade: 9, finish: 'holo' } }] }]
  };
  const of = (track: object) => Array.from(M.forPlayer({ cards: { gym: track } }, M.items(extra, NOW), 'me').gym || [], (x: any) => x.key).sort();
  it('his prize (until you did that request), your own offers only, never a slab you handed him yourself', () => {
    expect(of(ALL)).toEqual(['o:t1', 'r:2536:0', 's:w-friend_2535_0-1']);
  });
  it('the prize is a Wavey slab, so the choices count for it too', () => {
    expect(of({ slabs: true, loose: true, off: ['wavey'] })).toEqual(['o:t1', 's:w-friend_2535_0-1']);
    expect(of({ slabs: false, loose: true, off: [] })).toEqual([]);
  });
  it('says where it is only when that is the only place', () => {
    expect(M.place([{ at: 'trader' }])).toBe('trader');
    expect(M.place([{ at: 'offer' }, {}])).toBe('market');
    expect(M.place([{}])).toBe('market');
  });
});
