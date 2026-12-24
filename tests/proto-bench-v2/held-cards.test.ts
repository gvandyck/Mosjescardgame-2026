// Bench v2 js/app/held.js online: which of your things the Market holds, from its live copy (js/market/fire-mirror.js).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const file = path.resolve(__dirname, '../../prototypes/bench-v2/js/app/held.js');
function online(over: any) {
  let changed = () => {};
  const F: any = Object.assign({ uid: 'me', swapPosts: [], swapOut: [], myListings: [], onChange: (fn: any) => { changed = fn; } }, over);
  const g: any = { MosjesFire: F, MosjesSave: { mode: 'cloud', cloud: { uid: () => 'me' }, me: () => ({ name: 'Coert' }) } };
  g.window = g;
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), g);
  return { F, has: (id: string) => g.MosjesHeld.of({}, id).map((x: any) => x.why), H: g.MosjesHeld, arrive: () => changed() };
}
const slab = { id: 's', cardId: 'protector', grade: 8, finish: 'holo' };

describe('online: what the Market holds for you', () => {
  it('your open post counts; a finished one and somebody else\'s do not', () => {
    expect(online({ swapPosts: [{ owner: 'me', slab, status: 'open' }] }).has('protector')).toEqual(['trade']);
    expect(online({ swapPosts: [{ owner: 'me', slab, status: 'done' }] }).has('protector')).toEqual([]);
    expect(online({ swapPosts: [{ owner: 'you', slab, status: 'open' }] }).has('protector')).toEqual([]);
  });
  it('your offer counts while open or on its way home, not once accepted', () => {
    const at = (status: string) => online({ swapOut: [{ from: 'me', slabs: [slab], status }] }).has('protector');
    expect([at('open'), at('declined'), at('accepted')]).toEqual([['trade'], ['trade'], []]);
  });
  it('a loose card for sale counts until it is sold', () => {
    const at = (status: string) => online({ myListings: [{ seller: 'me', card: { cardId: 'protector', copy: { finish: 'holo' } }, status }] }).has('protector');
    expect([at('open'), at('sold')]).toEqual([['sale'], []]);
  });
  it('nothing for another account, and the screen hears it once when it comes in', () => {
    expect(online({ uid: 'you', swapPosts: [{ owner: 'you', slab }] }).has('protector')).toEqual([]);
    const x = online({}); let n = 0;
    x.H.follow(() => { n++; });
    x.H.load();
    x.F.swapPosts = [{ owner: 'me', slab, status: 'open' }];
    x.arrive(); x.arrive();
    expect(n).toBe(1);
  });
});
