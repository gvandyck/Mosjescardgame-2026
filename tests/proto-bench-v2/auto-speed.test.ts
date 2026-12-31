// The Auto opener's speeds (23 Dec 2026, js/app/auto-speed.js): Now, 1.25x and 1.5x are free; 2x comes with level 30, 2.5x with
// level 40, 3x with level 50 (a speed every 10th level from 30), paid by the reward track (js/app/level-reward.js) once: its mark
// p.xp.given['speed:2x'] is the unlock, because the online save keeps xp and drops fields it doesn't know. Old saves load.
// Real browser files in a vm, like level-reward.test.ts. Playmat art is a stub here.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/level-rules.js', 'js/app/level-xp.js', 'js/app/level-track-config.js',
  'js/app/level-reward.js', 'js/app/level.js', 'js/app/auto-speed.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, location: { search: '' }, setTimeout });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesLevel: V, MosjesLevelRules: R, MosjesLevelReward: Rw, MosjesAutoSpeed: A } = ctx;

/* Stubs for the parts other chats build (art and the flex shop). */
ctx.MosjesPics = { matReady: () => true, art: (id: string) => 'assets/mat-art/' + id + '.webp' };
ctx.MosjesFlexShop = {
  has: (p: any, id: string) => !!(p.flex && p.flex.own && p.flex.own[id]),
  grant(p: any, id: string) { p.flex = p.flex || {}; p.flex.own = p.flex.own || {}; if (p.flex.own[id]) return false; p.flex.own[id] = 1; return true; }
};
/* A device store for the picked speed (localStorage in the browser). */
const store: Record<string, string> = {};
ctx.localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); } };

const FREE = ['now', '1.25x', '1.5x'];
const player = (o: any = {}): any => Object.assign({ coins: 100, packs: {}, daily: {}, stats: {}, slabs: [], copies: {}, collection: {} }, o);
const total = (level: number) => { let t = 0; for (let l = 1; l < level; l++) t += R.need(l); return t; };
const setXp = (p: any, t: number, extra: any = {}) => { p.xp = Object.assign({ total: t, road: { duelist: 0, trader: 0, collector: 0 }, rewarded: 1, seen: 1, firsts: {} }, extra); };

beforeEach(() => { Object.keys(store).forEach((k) => delete store[k]); });

describe('the six speeds', () => {
  it('the normal pace reads 1x (Gandalf, 24 Dec), but its id stays now: that is what devices have saved', () => {
    expect(A.LIST.map((s: any) => s.label)).toEqual(['1x', '1.25x', '1.5x', '2x', '2.5x', '3x']);
    store['mosjes.bench.autoSpeed'] = 'now';
    expect(A.find(A.current(player())).label).toBe('1x');
  });
  it('now, 1.25x, 1.5x, 2x, 2.5x, 3x, with the multipliers, now first', () => {
    expect(A.LIST.map((s: any) => s.id)).toEqual(['now', '1.25x', '1.5x', '2x', '2.5x', '3x']);
    expect(A.LIST.map((s: any) => s.mult)).toEqual([1, 1.25, 1.5, 2, 2.5, 3]);
  });
  it('the three big ones sit on the track at levels 30, 40 and 50; the other three are free from level 1', () => {
    expect(A.levelOf('now')).toBe(1);
    expect(A.levelOf('1.25x')).toBe(1);
    expect(A.levelOf('1.5x')).toBe(1);
    expect(A.levelOf('2x')).toBe(30);
    expect(A.levelOf('2.5x')).toBe(40);
    expect(A.levelOf('3x')).toBe(50);
    expect(A.levelOf('4x')).toBeNull();
    expect(A.levelOf('5x')).toBeNull();
    expect(A.levelOf('6x')).toBeNull();
    const t = ctx.MosjesSinks.levelTrack as any[];
    expect(t.filter((e) => e.speed).map((e) => [e.level, e.speed])).toEqual([[30, '2x'], [40, '2.5x'], [50, '3x']]);
  });
  it('the level-40 and 50 rewards: packs, and the playmat with 5 packs; the speeds ride along', () => {
    const t = ctx.MosjesSinks.levelTrack as any[];
    expect(t.find((e) => e.level === 40)).toMatchObject({ packs: 4, speed: '2.5x' });
    expect(t.find((e) => e.level === 45)).toMatchObject({ mat: 'mat-burning-sky' });
    expect(t.find((e) => e.level === 50)).toMatchObject({ mat: 'mat-overgrown-city', packs: 5, speed: '3x' });
  });
});

describe('the speeds unlock at the right levels', () => {
  it('a new player has only the free speeds', () => {
    const p = player();
    setXp(p, total(1));
    V.settle(p);
    expect(A.unlocked(p)).toEqual(['now', '1.25x', '1.5x']);
  });
  it('2x at level 30, not at 29; 2.5x at 40; 3x at 50', () => {
    const at = (level: number) => { const p = player(); setXp(p, total(level)); V.settle(p); return A.unlocked(p); };
    expect(at(29)).not.toContain('2x');
    expect(at(30)).toContain('2x');
    expect(at(39)).not.toContain('2.5x');
    expect(at(40)).toContain('2.5x');
    expect(at(49)).not.toContain('3x');
    expect(at(50)).toEqual(['now', '1.25x', '1.5x', '2x', '2.5x', '3x']);
    expect(at(70)).toEqual(['now', '1.25x', '1.5x', '2x', '2.5x', '3x']);
  });
  it('paid once: a second pass changes nothing', () => {
    const p = player();
    setXp(p, total(50) + 1);
    expect(Rw.pay(p).speeds).toEqual(['2x', '2.5x', '3x']);
    expect(Rw.pay(p).speeds).toBeUndefined();
    expect(A.unlocked(p)).toEqual([...FREE, '2x', '2.5x', '3x']);
  });
  it('a player who jumps straight to level 40 gets 2x and 2.5x in one go, not 3x', () => {
    const p = player();
    setXp(p, total(40));
    V.settle(p);
    expect(A.unlocked(p)).toEqual([...FREE, '2x', '2.5x']);
  });
  it('the speed stays unlocked after a reload of the online save, which only keeps the fields it knows', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/app/cloud/cloud-save.js'), 'utf8');
    const keys: string[] = vm.runInNewContext(src.match(/const KEYS = (\[[^\]]+\])/)![1]);
    const p = player();
    setXp(p, total(30));
    V.settle(p);
    const reloaded = JSON.parse(JSON.stringify(Object.fromEntries(keys.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]))));
    expect(A.unlocked(reloaded)).toContain('2x');
    expect(A.mult(reloaded)).toBe(1);   // picked nothing: Now
  });
});

describe('old saves load', () => {
  it('a save with no speed paid yet gives the free speeds, and Now by default', () => {
    const old = player({ xp: { total: total(12), road: { duelist: 0, trader: 0, collector: 0 }, rewarded: 12, seen: 12, firsts: {}, given: {} } });
    expect(A.unlocked(old)).toEqual(['now', '1.25x', '1.5x']);
    expect(A.current(old)).toBe('now');
    expect(A.mult(old)).toBe(1);
  });
  it('an old save at level 30 from before the speeds gets the 2x on its next pay (catch-up, once)', () => {
    const old = player({ xp: { total: total(30), road: { duelist: 0, trader: 0, collector: 0 }, rewarded: 30, seen: 30, firsts: {} } });
    V.settle(old);
    expect(A.unlocked(old)).toEqual([...FREE, '2x']);
    V.settle(old);
    expect(A.unlocked(old)).toEqual([...FREE, '2x']);
  });
  it('null save: free speeds only, no crash', () => {
    expect(A.unlocked(null)).toEqual(['now', '1.25x', '1.5x']);
    expect(A.mult(null)).toBe(1);
  });
});

describe('the pick', () => {
  it('a locked pick falls back to Now; an unlocked pick is used', () => {
    const p = player();
    setXp(p, total(10));
    V.settle(p);
    A.setChosen('2x');
    expect(A.chosen()).toBe('2x');
    expect(A.current(p)).toBe('now');
    expect(A.mult(p)).toBe(1);
    A.setChosen('1.5x');
    expect(A.current(p)).toBe('1.5x');
    expect(A.mult(p)).toBe(1.5);
  });
  it('4x and 5x are gone (Gandalf, 31 Dec: "3 is fast enough"): a player who earned and picked one runs at 3x, the save stays as it is', () => {
    const given = { 'speed:2x': 1, 'speed:2.5x': 1, 'speed:3x': 1, 'speed:4x': 1, 'speed:5x': 1 };
    const p = player({ xp: { total: total(70), given } }), before = JSON.stringify(p);
    ['4x', '5x'].forEach((id) => {
      store['mosjes.bench.autoSpeed'] = id;
      expect(A.current(p)).toBe('3x');
      expect(A.mult(p)).toBe(3);
      expect(A.current(player())).toBe('now');   // somebody else on this device, without 3x
    });
    expect(A.unlocked(p)).toEqual([...FREE, '2x', '2.5x', '3x']);
    expect(JSON.stringify(p)).toBe(before);
  });
  it('levels 60 and 70 keep their other rewards', () => {
    const t = ctx.MosjesSinks.levelTrack as any[];
    expect(Rw.label(t.find((e) => e.level === 60))).toBe('6 Duure packs');
    expect(Rw.label(t.find((e) => e.level === 70))).toBe('Air display case + 7 Duure packs');
  });
  it('an unknown id is not stored', () => {
    A.setChosen('9x');
    expect(A.chosen()).toBe('now');
  });
  it('2x works once unlocked at level 30', () => {
    const p = player();
    setXp(p, total(30));
    V.settle(p);
    A.setChosen('2x');
    expect(A.mult(p)).toBe(2);
  });
});

describe('the track text', () => {
  it('a line with several rewards reads with " + ": level 40 and 50', () => {
    const t = ctx.MosjesSinks.levelTrack as any[];
    expect(Rw.label(t.find((e) => e.level === 40))).toBe('4 Duure packs + Auto opener 2.5x');
    expect(Rw.label(t.find((e) => e.level === 50))).toBe('Overgrown City + 5 Duure packs + Auto opener 3x');
    expect(Rw.label(t.find((e) => e.level === 6))).toBe('500 coins');
  });
  it('the next line above you names the speed', () => {
    const p = player();
    setXp(p, total(39));
    expect(Rw.next(p)).toEqual({ level: 40, text: 'Level 40: 4 Duure packs + Auto opener 2.5x' });
  });
});
