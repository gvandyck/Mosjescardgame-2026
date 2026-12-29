// Bench v2 card data (5 Dec 2026): js/deck.js is generated from data/deck.json (tools/make-deck-js.cjs).
// The new Basic Energy art once went into js/deck.js only, and a regenerate wiped it. Now both must say the same.
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const BENCH = resolve(__dirname, '../../prototypes/bench-v2');
const source = JSON.parse(readFileSync(resolve(BENCH, 'data/deck.json'), 'utf8'));
const g: any = {};
new Function('globalThis', readFileSync(resolve(BENCH, 'js/deck.js'), 'utf8'))(g);

describe('Bench card data', () => {
  it('js/deck.js is exactly data/deck.json with its Alt Arts written out (edit the json, then run make-deck-js)', () => {
    expect(g.MOSJES_DECK).toEqual(createRequire(import.meta.url)(resolve(BENCH, 'tools/with-alts.cjs'))(source));
  });
  it('the three Basic Energy cards keep their full art', () => {
    for (const t of ['physical', 'digital', 'creative']) {
      const c = source.cards.find((x: any) => x.id === 'energy-' + t);
      expect(c.art).toBe('assets/energy-art/' + t + '.jpg');
    }
  });
  it('every picture a card names is in assets/ (the hosting build copies only those)', () => {
    const gone = source.cards.filter((c: any) => c.art && !existsSync(resolve(BENCH, '../..', c.art))).map((c: any) => c.id);
    expect(gone).toEqual([]);
  });
});
