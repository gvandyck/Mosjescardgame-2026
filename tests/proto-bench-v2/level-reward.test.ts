// The reward track (22 Dec 2026, docs/proto-bench-v2/mats-and-levels/HANDOFF.md, chat D): the new curve never takes a level away,
// every reward is paid once, catching up over several levels pays them all, a mat without art waits, and a save from before
// the change keeps its boosters. Real browser files in a vm, like level.test.ts. Mats and art are stubs here (chat B and C own them).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/level-rules.js', 'js/app/level-xp.js', 'js/app/level-track-config.js',
  'js/app/level-reward.js', 'js/app/level.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, location: { search: '' }, setTimeout });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesLedger: L, MosjesLevel: V, MosjesLevelRules: R, MosjesLevelReward: Rw } = ctx;

/* Stubs for the parts other chats build: which mats have art, and a grant that gives a mat once (chat C's real one). */
let ready = new Set<string>();
ctx.MosjesPics = { matReady: (id: string) => ready.has(id), art: (id: string) => 'assets/mat-art/' + id + '.webp' };
ctx.MosjesFlexShop = {
  has: (p: any, id: string) => !!(p.flex && p.flex.own && p.flex.own[id]),
  grant(p: any, id: string) { p.flex = p.flex || {}; p.flex.own = p.flex.own || {}; if (p.flex.own[id]) return false; p.flex.own[id] = 1; return true; }
};
const PLACE = ['mat-daken', 'mat-zandvoort', 'mat-punto-banco', 'mat-natuur', 'mat-keuken', 'mat-youri', 'mat-gym', 'mat-cockpit', 'mat-silverstone'];

const player = (o: any = {}): any => Object.assign({ coins: 100, packs: {}, daily: {}, stats: {}, slabs: [], copies: {}, collection: {} }, o);
const total = (level: number) => { let t = 0; for (let l = 1; l < level; l++) t += R.need(l); return t; };
/* The old curve (100 × level ^ 1.5 to the nearest 100), only to check that nobody loses a level. */
const oldNeed = (l: number) => Math.round((100 * Math.pow(l, 1.5)) / 100) * 100;
const oldLevel = (t: number) => { let level = 1, into = t; while (into >= oldNeed(level)) { into -= oldNeed(level); level += 1; } return level; };
const sum = (p: any, kind: 'coins' | 'packs' | 'duure') => {
  if (kind === 'coins') return p.coins - 100;
  return kind === 'packs' ? (p.packs['obby-crew'] || 0) : (p.packs.duure || 0);
};
const setXp = (p: any, t: number, extra: any = {}) => { p.xp = Object.assign({ total: t, road: { duelist: 0, trader: 0, collector: 0 }, rewarded: 1, seen: 1, firsts: {} }, extra); };

beforeEach(() => { ready = new Set(); });

describe('the track as written', () => {
  it('levels 5 to 50: a mat on every odd level, coins on the even ones to 48, Duure packs on every tenth, 24 mats in all', () => {
    const t = ctx.MosjesSinks.levelTrack as any[];
    expect(t.map((e) => e.level)).toEqual(Array.from({ length: 46 }, (_, i) => i + 5));
    expect(t.filter((e) => e.mat).length).toBe(24);
    t.forEach((e) => {
      if (e.level % 2 === 1) expect(e.mat).toBeTruthy();
      if (e.level % 2 === 0 && e.level % 10 !== 0) expect(e.coins).toBeGreaterThan(0);   // the tens give Duure packs instead
    });
    expect(t.filter((e) => e.packs).map((e) => [e.level, e.packs])).toEqual([[10, 1], [20, 2], [30, 3], [40, 4], [50, 5]]);
    expect(t.reduce((n, e) => n + (e.coins || 0), 0)).toBe(21000);
    expect(t.reduce((n, e) => n + (e.packs || 0), 0)).toBe(15);
  });
});

describe('the curve against the old one', () => {
  it('nobody loses a level: the new level is never below the old one, for every XP total', () => {
    for (let t = 0; t <= 800000; t += 137) expect(R.progress(t).level).toBeGreaterThanOrEqual(oldLevel(t));
  });
  it('the real saves (22 Dec copy): Coert 11 → 25, w3st 7 → 14, Wastum 2 → 3 (curve base 60, 27 Dec; was 28 and 15 at base 50)', () => {
    expect([14419, 4716, 242].map((t) => [oldLevel(t), R.progress(t).level])).toEqual([[11, 25], [7, 14], [2, 3]]);
  });
});

describe('every reward once', () => {
  it('reaching level 50 pays 49 boosters, 21,000 coins, 15 Duure packs and the mats with art; a second pass pays nothing', () => {
    ready = new Set(PLACE);
    const p = player();
    setXp(p, total(50) + 1);
    V.settle(p);
    expect(sum(p, 'packs')).toBe(49);
    expect(sum(p, 'coins')).toBe(21000);
    expect(sum(p, 'duure')).toBe(15);
    expect(Object.keys(p.flex.own).sort()).toEqual([...PLACE].sort());
    const again = { coins: p.coins, obby: sum(p, 'packs'), duure: sum(p, 'duure'), own: Object.keys(p.flex.own).length };
    V.settle(p);
    L.event(p, 'open-pack', {});
    expect({ coins: p.coins, obby: sum(p, 'packs'), duure: sum(p, 'duure'), own: Object.keys(p.flex.own).length }).toEqual(again);
  });
  it('coins at a level-up are in the ledger under the reason level', () => {
    const p = player();
    setXp(p, total(6) + 1);
    V.settle(p);
    expect(p.coins).toBe(100 + 500);
    const day = Object.values(p.ledger.days)[0] as any;
    expect(day.by.level).toBe(500);
  });
});

describe('catching up', () => {
  it('a player who jumps from level 1 to 22 at once gets every line of the track below 22, in one go', () => {
    ready = new Set(PLACE);
    const p = player();
    setXp(p, total(22));
    V.settle(p);
    expect(V.of(p)).toBe(22);
    expect(sum(p, 'packs')).toBe(21);                 // boosters 2 to 22
    expect(sum(p, 'coins')).toBe(500 * 6 + 1000);     // levels 6, 8, 12, 14, 16, 18 and 22
    expect(sum(p, 'duure')).toBe(3);                  // levels 10 and 20
    expect(Object.keys(p.flex.own).sort()).toEqual(['mat-daken', 'mat-keuken', 'mat-natuur', 'mat-silverstone', 'mat-youri', 'mat-zandvoort', 'mat-punto-banco', 'mat-gym', 'mat-cockpit'].sort());
  });
  it('next reward and the XP to go', () => {
    const p = player();
    setXp(p, total(6) + 10);
    expect(Rw.next(p)).toEqual({ level: 7, text: 'Level 7: Circuit Zandvoort' });
    expect(V.info(p).next.text).toBe('Level 7: Circuit Zandvoort');
    expect(R.toReach(7) - p.xp.total).toBe(R.toReach(7) - (total(6) + 10));
  });
});

describe('a mat that is not ready yet', () => {
  /* Chat B makes every reward id ready (lead, 22 Dec), so this uses a made-up id: the code path stays, the test stays. */
  const MISSING = 'mat-test-missing';
  let savedTrack: any[];
  beforeEach(() => {
    savedTrack = ctx.MosjesSinks.levelTrack;
    ctx.MosjesSinks.levelTrack = savedTrack.map((e: any) => (e.mat === 'mat-roots' ? Object.assign({}, e, { mat: MISSING, name: 'Test' }) : e));
  });
  afterEach(() => { ctx.MosjesSinks.levelTrack = savedTrack; });
  it('stays due and shows as Coming soon; it is given by itself once the art is there, and only once', () => {
    ready = new Set(PLACE);                           // the made-up mat at level 23 has no art
    const p = player();
    setXp(p, total(23) + 1);
    V.settle(p);
    expect(p.flex.own[MISSING]).toBeUndefined();
    expect(Rw.due(p).mats).toEqual([{ level: 23, mat: MISSING, ready: false }]);
    expect(V.pending(p)).toBe(false);                 // nothing to write down yet
    ready.add(MISSING);
    expect(V.pending(p)).toBe(true);                  // the next settle gives it
    V.settle(p);
    V.settle(p);
    expect(p.flex.own[MISSING]).toBe(1);
    expect(Rw.due(p).mats).toEqual([]);
  });
});

describe('a save from before this change', () => {
  it('keeps its boosters (no second booster) and gets the coins and packs of the levels it already passed', () => {
    const p = player({ packs: { 'obby-crew': 4 } });
    setXp(p, total(12) + 1, { rewarded: 12, seen: 12 });   // the old code: boosters up to 12 paid, no given
    V.settle(p);
    expect(sum(p, 'packs')).toBe(4);
    expect(sum(p, 'coins')).toBe(500 * 3);            // levels 6, 8 and 12
    expect(sum(p, 'duure')).toBe(1);                  // level 10
    expect(p.xp.given['boost:12']).toBe(1);
  });
  it('a mat you already own (bought before it became a reward) is not granted again, and counts as given', () => {
    ready = new Set(PLACE);
    const p = player({ flex: { own: { 'mat-gym': 1 } } });   // Gym was for sale: the buyer keeps it
    setXp(p, total(17) + 1);
    V.settle(p);
    expect(p.flex.own['mat-gym']).toBe(1);
    expect(p.xp.given['mat:mat-gym']).toBe(1);
    expect(Object.keys(p.flex.own).length).toBe(7);   // levels 5 to 17: seven mats, Gym among them, once each
  });
  it('while a buy holds the coins only its price goes; they come once at the next settle (24 Dec: De Gouden Mos)', () => {
    const p = player({ coins: 1000000 });
    setXp(p, total(16) - 10);
    V.settle(p);
    const before = p.coins;
    Rw.holdCoins(() => L.change(p, -1000000, 'sink:trophy'));
    expect(V.of(p)).toBe(17);
    expect(p.coins).toBe(before - 1000000);
    V.settle(p);
    V.settle(p);
    expect(p.coins).toBe(before - 1000000 + 1000);   // levels 16 and 17
  });
  it('a save with no xp yet starts at level 1 and gets nothing', () => {
    const p = player();
    V.settle(p);
    expect(V.of(p)).toBe(1);
    expect(p.coins).toBe(100);
    expect(sum(p, 'packs')).toBe(0);
  });
});
