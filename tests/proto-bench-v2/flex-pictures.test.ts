// Bench v2: the 27 profile pictures (Midjourney set, 8 Dec; 2 cats, 19 Dec; pets, 26 Dec) are all in the shop at 50.000, can be bought and worn,
// have a small web picture each. What the rules allow: flex-rules-sync.test.ts.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, player } from './flex-load.mjs';

const NOW = Date.UTC(2026, 11, 9, 12), MAX = { level: 99, now: NOW };
const NAMES: Record<string, string> = { desert: 'Desert', jungle: 'Jungle', water: 'Water', cave: 'Cave', fire: 'Fire',
  lava: 'Lava', snow: 'Snow', swirl: 'Swirl', burst: 'Burst', stormey: 'Stormey',
  chagrijn: 'Chagrijn', bliksem: 'Bliksem',
  'bowie-scar': 'Bowie, battle scar', 'bowie-torn-ear': 'Bowie, torn ear', 'bowie-meow': 'Bowie, meow', 'bowie-high-five': 'Bowie, high five',
  'bowie-sofa': 'Bowie, sofa', vianna: 'Vianna poes', 'vianna-close': 'Vianna poes, close',
  daggoe: 'Daggoe', 'daggoe-wind': 'Daggoe, in the wind', kaketoe: 'Kaketoe', kaketoes: 'Kaketoes, cuddle',
  'daggoe-happy': 'Daggoe, happy', 'daggoe-tongue': 'Daggoe, tongue out', 'kaketoe-loud': 'Kaketoe, loud', 'kaketoes-loud': 'Kaketoes, loud' };
const IDS = Object.keys(NAMES).map((k) => 'pic-' + k);
const BENCH = path.resolve(__dirname, '../../prototypes/bench-v2');
let g: any, log: any[], S: any;
beforeEach(() => { ({ g, log } = load()); S = g.MosjesFlexShop; });

describe('profile pictures', () => {
  it('the shop sells exactly these 27, each at 50.000 with a short plain name', () => {
    const pics = S.items('pic').filter((x: any) => !x.drop);
    expect(pics.map((x: any) => x.id).sort()).toEqual([...IDS].sort());
    pics.forEach((x: any) => {
      expect(x.price).toBe(50000);
      expect(x.name).toBe(NAMES[x.id.slice(4)]);
    });
  });
  it.each(IDS)('%s: buy once (coin ledger), wear it, switch back to the letter', (id) => {
    const p = player({ coins: 120000 });
    expect(S.equip(p, 'pic', id)).toBe(false);                          // not yours yet
    expect(S.get(p, id, MAX).ok).toBe(true);
    expect(p.coins).toBe(70000);
    expect(log[log.length - 1]).toMatchObject({ delta: -50000, reason: 'sink:picture' });
    expect(S.get(p, id, MAX).why).toBe('owned');
    expect(p.coins).toBe(70000);                                        // no second charge
    expect(S.equip(p, 'pic', id)).toBe(true);
    expect(S.worn(p).pic).toBe(id);
    expect(S.equip(p, 'pic', '')).toBe(true);
    expect(S.worn(p).pic).toBe('');
  });
  it('cannot buy one without the coins', () => {
    const p = player({ coins: 49999 });
    expect(S.get(p, 'pic-lava', MAX).ok).toBeFalsy();
    expect(p.coins).toBe(49999);
  });
  it('each has a small web picture on disk (under 120 KB), not the 2 MB original', () => {
    IDS.forEach((id) => {
      const f = path.join(BENCH, 'img/pics', id.slice(4) + '.webp');
      expect(fs.existsSync(f), f).toBe(true);
      expect(fs.statSync(f).size).toBeLessThan(120 * 1024);
    });
  });
});
