// Gandalf, 26 Dec 2026. The playmat Het Podium: "remove it" (the Place card stays). Saves that have it are not changed.
// And the square pictures of the Place playmats: "these images cuts dont make sense ... present better part of the image".
import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'module';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

const require = createRequire(__filename);
const CTX = { level: 99, now: Date.UTC(2026, 11, 26, 12) };
const src = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let g: any, S: any;
beforeEach(() => { ({ g } = load()); g.MosjesPics = { matReady: (id: string) => id.startsWith('mat-') }; S = g.MosjesFlexShop; });

describe('the playmat Het Podium is out of the game', () => {
  it('is not in the shop, and its picture is gone', () => {
    expect(S.item('mat-podium')).toBe(null);
    expect(S.items('mat')).toHaveLength(32);
    expect(src('js/app/pics.js')).not.toContain('mat-podium');
  });
  it('a player who wore it is back to no playmat, letter and banner; the save stays as it was', () => {
    const p = player({ coins: 500 });
    p.flex = { own: { 'mat-podium': 1 }, wear: { mat: 'mat-podium', pic: 'pic-mat-podium' } };
    p.stats = { banner: 'mat-podium' };
    const before = JSON.stringify(p);
    expect(S.worn(p)).toMatchObject({ mat: '', pic: '' });
    expect(S.bannerMat(p)).toBe('');
    expect(S.matPics(p)).toEqual([]);
    expect(S.equip(p, 'mat', 'mat-podium')).toBe(false);
    expect(JSON.stringify(p)).toBe(before);
  });
  it('a rented one ends on its day, without paying again', () => {
    const p = player({ coins: 9000 });
    p.flex = { rent: { 'mat-podium': { due: CTX.now, auto: true } } };
    expect(g.MosjesRent.settle(p, CTX.now, S.rentPrice).lost).toEqual(['mat-podium']);
    expect(p.coins).toBe(9000);
  });
});

describe('level 13 gives 500 coins in its place', () => {
  const run = (given: any) => {
    const w: any = { MosjesFlexShop: { has: () => true }, MosjesLevelRules: { progress: () => ({ level: 13 }) } };
    ['js/app/sinks-config.js', 'js/app/level-track-config.js', 'js/app/level-reward.js'].forEach((f) => new Function('window', src(f))(w));
    let coins = 0;
    w.MosjesLedger = { change: (_p: any, n: number, _r: string, x: any) => { if (x.level === 13) coins += n; } };
    const p = { xp: { total: 1, given } };
    const due = w.MosjesLevelReward.due(p).coins.filter((c: any) => c.level === 13).length;
    w.MosjesLevelReward.pay(p); w.MosjesLevelReward.pay(p);
    return { due, coins };
  };
  it('once, to a player who reaches it now', () => expect(run({})).toEqual({ due: 1, coins: 500 }));
  it('not to a player who already got the playmat there', () => expect(run({ 'mat:mat-podium': 1 })).toEqual({ due: 0, coins: 0 }));
});

describe('the square of a Place playmat shows the place', () => {
  const { SQUARES } = require('../../prototypes/bench-v2/tools/make-mat-icons.cjs');
  it.each(['daken', 'zandvoort', 'punto-banco', 'keuken', 'youri', 'gym', 'cockpit', 'silverstone', 'arcade', 'woonkamer', 'bank'])(
    '%s is cut from the whole Place picture, not from the thin strip', (id) => {
      const file = SQUARES['mat-' + id][3];
      expect(file).toBeTruthy();
      expect(fs.existsSync(path.join(ROOT, '../../assets/place-art', file))).toBe(true);
    });
  it('every playmat has a square, and no square is left without a playmat', () => {
    expect(Object.keys(SQUARES).sort()).toEqual(S.items('mat').map((x: any) => x.id).sort());
  });
});
