// The card counter "3,173 / 6,100 total cards" (Gandalf, 16 Dec 2026): Store.cards() must say the same as what really stops
// buying and opening (Store.room / Store.buyRoom). On the screens: card-room.spec.js.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/finish-names.js', 'js/app/recall.js', 'js/app/sinks-config.js',
  'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/app/deck.js', 'js/app/packs-opened.js', 'js/app/owned.js', 'js/app/store.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const Store = ctx.MosjesStore, Save = ctx.MosjesSave, Copies = ctx.MosjesCopies;
const IDS = ctx.MOSJES_DECK.cards.map((c: any) => c.id), booster = Store.pack('obby-crew');
const LIMIT = Store.saveMax;

const give = (n: number) => Save.changeMe((p: any) => { for (let i = 0; i < n; i++) Copies.add(p, IDS[i % IDS.length], 'normal'); });
const packs = (n: number) => Save.changeMe((p: any) => { p.packs = n ? { 'obby-crew': n } : {}; });
/* Leave room for exactly n more cards. */
const room = (n: number) => { Store.saveMax = Store.saveSize() + n * 150 + 20; };

beforeEach(() => { Save.reset(); Save.create('Test'); Store.saveMax = LIMIT; });

describe('the card counter', () => {
  it('counts loose cards, slabs and cards at the grader', () => {
    give(40);
    Save.changeMe((p: any) => { p.slabs = [{ id: 'a', cardId: IDS[0], grade: 9 }]; p.slabVault = { grading: [{ id: 'g', slab: { id: 'b', cardId: IDS[1] } }] }; });
    expect(Store.cards().owned).toBe(42);
  });
  it('is full exactly when the Shop refuses, and has space exactly when a pack opens', () => {
    give(50);
    for (const waiting of [0, 1, 3]) {
      packs(waiting);
      for (let n = 0; n <= 30; n++) {
        room(n);
        const c = Store.cards();
        expect(c.full, waiting + ' packs, ' + n + ' free').toBe(Store.buyRoom(booster) === 0);
        expect(c.open > 0).toBe(Store.room(booster) > 0);
        expect(Math.floor(c.open / 5)).toBe(Store.room(booster));
        expect(Math.floor(c.left / 5)).toBe(Store.buyRoom(booster));
        expect(c.max - c.owned).toBe(c.open);
      }
    }
  });
  it('really buying: the last pack that fits makes it full', () => {
    give(50); room(12);
    Save.changeMe((p: any) => { p.coins = 5000; });
    room(12);
    expect(Store.cards().full).toBe(false);
    expect(Store.buy('obby-crew', 2).ok).toBe(true);
    expect(Store.cards().full).toBe(true);
    expect(Store.buy('obby-crew', 1).error).toBe('Your unopened packs need the last space: sell some cards');
    expect(Store.cards().open).toBeGreaterThan(0);   // the two packs themselves still fit
    expect(Store.open('obby-crew')).not.toBe(null);
  });
  it('a save past the limit (cards bought from players) reads full, never negative', () => {
    give(50); Store.saveMax = 100;
    expect(Store.cards()).toMatchObject({ owned: 50, max: 50, open: 0, left: 0, full: true });
  });
  it('the maximum stays calm: a whole hundred that opening ten packs or buying packs moves one step at most', () => {
    give(1000);
    const before = Store.cards().max;
    expect(before % 100).toBe(0);
    packs(20);
    expect(Math.abs(Store.cards().max - before)).toBeLessThanOrEqual(100);
    give(50);
    expect(Math.abs(Store.cards().max - before)).toBeLessThanOrEqual(100);
  });
  it('never promises more than fits', () => {
    for (let i = 0; i < 6; i++) {
      give(1000);
      const c = Store.cards();
      expect(c.max).toBeLessThanOrEqual(c.owned + Math.floor((Store.saveMax - Store.saveSize()) / 150));
    }
  });
  it('selling makes space, and the answer is not kept after a change', () => {
    give(60); room(0);
    expect(Store.cards().full).toBe(true);
    Save.changeMe((p: any) => { Object.keys(p.copies).slice(0, 20).forEach((id) => { p.copies[id] = []; p.collection[id] = 0; }); });
    expect(Store.cards().full).toBe(false);
  });
  it('asks for the save size once while nothing changes', () => {
    give(50);
    const same = Save.current(), was = Save.current, size = Store.saveSize;
    let n = 0;
    Save.current = () => same;                       // the online save hands back the same player until it changes
    Store.saveSize = () => { n++; return size(); };
    try { Store.cards(); Store.cards(); Store.cards(); } finally { Save.current = was; Store.saveSize = size; }
    expect(n).toBe(1);
  });
});
