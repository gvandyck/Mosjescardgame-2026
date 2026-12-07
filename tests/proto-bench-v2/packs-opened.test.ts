// Bench v2: counting the packs opened before the count existed, from the moment inside each card's uid (Gandalf, 7 Dec 2026).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ Math });
ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/packs-opened.js'), 'utf8'), ctx, { filename: 'packs-opened.js' });
const O = ctx.MosjesPacksOpened;

const AT = Date.UTC(2026, 11, 3);
/* n cards made at moment t (the uid form of js/app/copies.js: 'c' + time in base 36 + 6 random). */
const cards = (t: number, n: number) => Array.from({ length: n }, (_, i) => ({ uid: 'c' + (t + i).toString(36) + 'abc' + String(i).padStart(3, '0') }));
const player = (...groups: any[][]) => ({ copies: { gym: groups.flat() }, starterDeck: { at: AT }, stats: {} as any });

describe('packs opened, counted from the cards', () => {
  it('counts one pack per moment: boosters, free packs and what is left of a sold one', () => {
    expect(O.fromCards(player(cards(AT + 60000, 5), cards(AT + 90000, 3), cards(AT + 120000, 1)))).toBe(3);
  });
  it('leaves out the starter deck, also when only a few of its cards are left', () => {
    expect(O.fromCards(player(cards(AT, 30)))).toBe(0);
    expect(O.fromCards(player(cards(AT, 2), cards(AT + 60000, 5)))).toBe(1);
  });
  it('a big batch of old cards that got their uid at once: what is above a starter deck, 5 to a pack', () => {
    expect(O.fromCards(player(cards(AT + 7200000, 101)))).toBe(14);
    expect(O.fromCards(player(cards(AT + 7200000, 27)))).toBe(0);
  });
  it('an empty or odd save counts 0', () => {
    expect(O.fromCards({})).toBe(0);
    expect(O.fromCards({ copies: { gym: [{}, { uid: 'x' }, null] } })).toBe(0);
  });
  it('a saved number wins over the cards, and ensure writes it only once', () => {
    const p = player(cards(AT + 60000, 5));
    expect(O.ensure(p)).toBe(true);
    expect(p.stats.packsOpened).toBe(1);
    p.copies.gym = [];
    expect(O.ensure(p)).toBe(false);
    expect(O.of(p)).toBe(1);
    expect(O.of({ stats: { packsOpened: 644 }, copies: {} })).toBe(644);
  });
});
