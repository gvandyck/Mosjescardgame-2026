// Bench v2: the 12 profile pictures (Midjourney set, 8 Dec; 2 cats, 19 Dec) are all in the shop at 50.000, can be bought and worn,
// have a small web picture each, and the pictures the rules allow are exactly these 12.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, player } from './flex-load.mjs';

const NOW = Date.UTC(2026, 11, 9, 12), MAX = { level: 99, now: NOW };
const NAMES: Record<string, string> = { desert: 'Desert', jungle: 'Jungle', water: 'Water', cave: 'Cave', fire: 'Fire',
  lava: 'Lava', snow: 'Snow', swirl: 'Swirl', burst: 'Burst', stormey: 'Stormey',
  chagrijn: 'Chagrijn', bliksem: 'Bliksem' };
const IDS = Object.keys(NAMES).map((k) => 'pic-' + k);
const BENCH = path.resolve(__dirname, '../../prototypes/bench-v2');
let g: any, log: any[], S: any;
beforeEach(() => { ({ g, log } = load()); S = g.MosjesFlexShop; });

describe('profile pictures', () => {
  it('the shop sells exactly these 12, each at 50.000 with a short plain name', () => {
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
  it('the database rules allow exactly these ids as a worn picture', () => {
    const rules = fs.readFileSync(path.join(BENCH, 'firestore.rules'), 'utf8');
    const m = rules.match(/d\.get\('pic', ''\) in \[([^\]]*)\]/);
    expect(m).toBeTruthy();
    const ids = (m as RegExpMatchArray)[1].split(',').map((s) => s.trim().replace(/'/g, '')).filter(Boolean);
    expect(ids.sort()).toEqual([...IDS].sort());
  });
});
