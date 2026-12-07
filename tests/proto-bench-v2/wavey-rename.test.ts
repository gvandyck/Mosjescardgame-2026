// The foil "Vissa" is called "Wavey" (handoff section 3, 7 Dec 2026). Players already own copies and slabs under the old
// name: they are carried over wherever a save or a market record is read, and nothing is deleted or reset.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.join(__dirname, '../../prototypes/bench-v2');
const ctx: any = { window: null, console };
ctx.window = ctx.globalThis = ctx;
vm.createContext(ctx);
['js/market/config.js', 'js/app/finish-names.js', 'js/app/copies.js', 'js/market/supply.js', 'js/market/toppers.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const N = ctx.MosjesFinishNames, C = ctx.MosjesCopies;
const plain = (o: any) => JSON.parse(JSON.stringify(o));

const oldPlayer = () => ({
  name: 'vissa', coins: 812,   // somebody may be called that: a name is not a finish
  collection: { 'michelle-iron-tuk': 2 },
  copies: { 'michelle-iron-tuk': [{ uid: 'a', finish: 'vissa', scores: { v: 3 } }, { uid: 'b', finish: 'holo' }] },
  slabs: [{ id: 's1', cardId: 'michelle-iron-tuk', grade: 10, finish: 'vissa', topper: { no: 1, of: 1 }, listing: 'l1' }],
  slabVault: { featured: 's1', grading: [{ id: 'g1', slab: { id: 's2', cardId: 'alyssa-bulldozer', grade: 9.5, finish: 'vissa' } }] }
});

describe('an old save', () => {
  it('reads as Wavey everywhere, with every copy, slab, number and coin still there', () => {
    const p = oldPlayer();
    expect(N.upgrade(p)).toBe(true);
    const want = JSON.parse(JSON.stringify(oldPlayer()));
    want.copies['michelle-iron-tuk'][0].finish = 'wavey';
    want.slabs[0].finish = 'wavey';
    want.slabVault.grading[0].slab.finish = 'wavey';
    expect(p).toEqual(want);
    expect(N.upgrade(p)).toBe(false);   // a second time changes nothing
  });

  it('carries over market records too: a listed slab, a sale, a trade offer', () => {
    const world = {
      listings: [{ id: 'l1', slab: { id: 's1', finish: 'vissa' }, price: 900 }],
      sales: [{ kind: 'quick', finish: 'vissa', price: 100 }],
      offers: { p1: { list: [{ askFinish: 'vissa', get: { finish: 'vissa' } }] } },
      toppers: { 'michelle-iron-tuk_vissa': ['s1'] }
    };
    N.upgrade(world);
    expect(world.listings[0].slab.finish).toBe('wavey');
    expect(world.sales[0].finish).toBe('wavey');
    expect(world.offers.p1.list[0]).toEqual({ askFinish: 'wavey', get: { finish: 'wavey' } });
    expect(world.toppers).toEqual({ 'michelle-iron-tuk_vissa': ['s1'] });   // the numbers stay where they were given out
  });

  it('admin tuning that still uses the old name keeps working', () => {
    expect(plain(N.keys({ finish: { vissa: 20, holo: 2 }, toppers: { vissa: 1 } }))).toEqual({ finish: { wavey: 20, holo: 2 }, toppers: { wavey: 1 } });
  });
});

describe('Wavey is the same foil as before', () => {
  it('is called Wavey, is still the top foil and still secret under both names', () => {
    expect(plain(C.FINISHES)).toEqual(['normal', 'holo', 'confetti', 'wavey']);
    expect(C.secret('wavey')).toBe(true);
    expect(C.secret('vissa')).toBe(true);
    expect(C.secret('confetti')).toBe(false);
    expect(ctx.MosjesMarketConfig.finish.wavey).toBe(15);
    expect(ctx.MosjesMarketConfig.finishMinGrade.wavey).toBe(9.5);
  });

  it('a 1/1 given out under the old name stays taken: no second 1/1', () => {
    const T = ctx.MosjesToppers, slab = { id: 's9', cardId: 'michelle-iron-tuk', grade: 10, finish: 'wavey' };
    expect(T.max(slab)).toBe(1);
    expect(T.key(slab)).toBe('michelle-iron-tuk_vissa');
    expect(T.stored(slab.finish)).toBe('vissa');
    expect(T.key({ cardId: 'x', finish: 'confetti' })).toBe('x_confetti');
  });

  it('counts of players who have not opened the new version yet still count', () => {
    expect(plain(ctx.MosjesSupply.merge([{ 'x|vissa': 2 }, { 'x|wavey': 1, 'x|holo': 1 }]))).toEqual({ 'x|wavey': 3, 'x|holo': 1 });
  });
});
