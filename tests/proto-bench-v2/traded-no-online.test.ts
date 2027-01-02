// Gandalf, 2 Jan 2027: a Traded Slab is numbered with the card's Wavey 10s, so a traded No. 1 is never pulled from a pack again.
// The online code (js/market/fire-grade.js, low-no-fire.js) on a small stand-in for Firestore that refuses what
// firestore.rules refuse: a toppers list grows by exactly one entry per write. With the real rules: cloud/trader-live.spec.js.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
let db: Record<string, any>, reads: number, ctx: any, M: any, F: any;

function write(at: string, data: any) {
  if (at.startsWith('toppers/')) {
    const old = (db[at] && db[at].list) || [];
    if (data.list.length !== old.length + 1 || old.some((x: string, i: number) => data.list[i] !== x)) throw Object.assign(new Error('refused ' + at), { code: 'permission-denied' });
  }
  if (at === 'market/broken' && (!db['toppers/' + data.last.key] || data.last.no > db['toppers/' + data.last.key].list.length)) throw Object.assign(new Error('refused ' + at), { code: 'permission-denied' });
  db[at] = structuredClone(data);
}
const snap = (at: string) => { reads++; const d = structuredClone(db[at]); return { exists: () => !!d, data: () => d }; };

beforeEach(() => {
  db = {}; reads = 0;
  const store: Record<string, string> = {};
  const api = {
    getDoc: async (ref: string) => snap(ref),
    runTransaction: async (_db: any, run: any) => {
      const writes: [string, any][] = [], r = await run({
        get: async (ref: string) => { if (writes.length) throw new Error('a read after a write'); return snap(ref); },
        set: (ref: string, d: any) => { writes.push([ref, d]); }
      });
      writes.forEach(([a, d]) => write(a, d));
      return r;
    }
  };
  F = { ref: (p: string) => p, fs: () => api, api: () => ({ db: {} }), start: async () => {}, changed: () => {} };
  M = {};
  ctx = vm.createContext({ console: { warn() {}, log() {} }, Date, Math, JSON, setTimeout, navigator: { onLine: true }, addEventListener() {}, MosjesFire: F, FirestoreMarketService: M,
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } } });
  ctx.window = ctx; ctx.globalThis = ctx;
  ['toppers.js', 'low-no.js', 'fire-grade.js', 'low-no-fire.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/market', f), 'utf8'), ctx, { filename: f }));
});
const wavey = (id: string, more = {}) => Object.assign({ id, cardId: 'fps-coert', grade: 10, finish: 'wavey' }, more);
const RUIL = { ruil: { week: 1, at: 1 } };

describe('Traded Slabs and Wavey 10s share one row of numbers online', () => {
  it('traded first: a pack gives No. 2', async () => {
    expect(await M.claimTopper(wavey('t1', RUIL))).toEqual({ no: 1 });
    expect(await M.nextNo(wavey('x'))).toEqual({ no: 2 });
    expect(await M.claimTopper(wavey('p1'))).toEqual({ no: 2 });
    expect(Object.keys(db)).toEqual(['toppers/fps-coert_vissa']);
  });
  it('numbers from the old Traded list are taken, copied one per write', async () => {
    db['toppers/fps-coert_ruil_vissa'] = { finish: 'vissa', list: ['old1', 'old2'] };
    expect(await M.nextNo(wavey('x'))).toEqual({ no: 3 });
    expect(db['toppers/fps-coert_vissa']).toBeUndefined();   // looking claims nothing
    expect(await M.claimTopper(wavey('p1'))).toEqual({ no: 3 });
    expect(await M.claimTopper(wavey('p1'))).toEqual({ no: 3 });
    expect(db['toppers/fps-coert_vissa'].list).toEqual(['old1', 'old2', 'p1']);
  });
  it('a card that already had a pulled Wavey No. 1 goes on after the highest number', async () => {
    db['toppers/fps-coert_ruil_vissa'] = { finish: 'vissa', list: ['old1'] };
    db['toppers/fps-coert_vissa'] = { finish: 'vissa', list: ['p1', 'p2'] };
    expect(await M.claimTopper(wavey('t2', RUIL))).toEqual({ no: 3 });
  });
  it('the other foils keep their own row and cost no extra read', async () => {
    db['toppers/fps-coert_ruil_vissa'] = { finish: 'vissa', list: ['old1'] };
    expect(await M.claimTopper(wavey('h1', { finish: 'holo' }))).toEqual({ no: 1 });
    expect(reads).toBe(1);
  });
  it('an old traded No. 1 that breaks lands on the shared list', async () => {
    db['toppers/fps-coert_ruil_vissa'] = { finish: 'vissa', list: ['old1'] };
    await M.breakNo(wavey('old1', Object.assign({ grade: 9.5 }, RUIL)), 1);
    expect(db['market/broken'].nos).toEqual({ 'fps-coert_vissa': [1] });
  });
});
