// Bench v2 playmats from the level track (docs/proto-bench-v2/mats-and-levels/HANDOFF.md, chat C): grant, reward mats,
// the ready check (MosjesPics.matReady), what a friend sees, the Gym refund and Ronnie's Kitchen rent that ends.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

const NOW = Date.UTC(2026, 11, 22, 12), WEEK = 7 * 24 * 3600e3;
const MAX = { level: 99, now: NOW };
let g: any, log: any[], S: any;

beforeEach(() => {
  ({ g, log } = load());
  S = g.MosjesFlexShop;
  // Every real mat id is ready (chat B, 22 Dec: Place art as fallback). A made-up id stands in for a mat with no art yet.
  g.MosjesPics = { matReady: (id: string) => id !== 'mat-test-missing' };
  g.MosjesSinks.flex.items['mat-test-missing'] = { kind: 'mat', name: 'No art yet', minLevel: 5, reward: true };
});

/* What a friend's game gets from your save: the same flex-share.js the game runs, with a local save stub. */
function shareFor(me: any) {
  g.MosjesSave = { mode: 'local', profiles: () => [], defaults: () => ({}), current: () => null, me: () => me };
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/flex-share.js'), 'utf8'), g, { filename: 'flex-share.js' });
  return g.MosjesFlexShare;
}

describe('grant: a reward playmat, free, once', () => {
  it('grant twice gives one mat, and no coins or ledger line move', () => {
    const p = player({ coins: 5000 });
    expect(S.grant(p, 'mat-daken')).toBe(true);
    expect(S.grant(p, 'mat-daken')).toBe(false);
    expect(S.owns(p, 'mat-daken')).toBe(true);
    expect(p.flex.own).toEqual({ 'mat-daken': 1 });
    expect(p.coins).toBe(5000);
    expect(log).toEqual([]);
  });
  it('grant refuses an id that is not an item', () => {
    const p = player({ coins: 0 });
    expect(S.grant(p, 'mat-does-not-exist')).toBe(false);
    expect(p.flex).toBeUndefined();
  });
});

describe('reward playmats are not for sale', () => {
  it('a reward mat cannot be bought, at any level, and nothing changes', () => {
    const p = player({ coins: 1000000 });
    ['mat-daken', 'mat-gym', 'mat-keuken', 'mat-overgrown-city'].forEach((id) => {
      const r = S.get(p, id, MAX);
      expect(r.ok).toBeUndefined();
      expect(r.why).toBe('reward');
    });
    expect(p.coins).toBe(1000000);
    expect(log).toEqual([]);
    expect(S.owns(p, 'mat-gym')).toBe(false);
  });
  it('the 29 reward mats have a level and no price or rent; the four shop mats keep theirs', () => {
    const reward = S.items('mat').filter((x: any) => x.reward && x.id !== 'mat-test-missing');
    expect(reward.length).toBe(29);
    reward.forEach((x: any) => {
      expect(x.price).toBeUndefined();
      expect(x.rent).toBeUndefined();
      expect(x.minLevel).toBeGreaterThanOrEqual(5);
    });
    const shop = S.items('mat').filter((x: any) => !x.reward).map((x: any) => x.id).sort();
    expect(shop).toEqual(['mat-arcade', 'mat-bank', 'mat-podium', 'mat-woonkamer']);
    expect(S.item('mat-arcade').price).toBe(20000);
    expect(S.item('mat-podium').rent).toBe(4000);
  });
  it('Looks shows a reward as "Level N" until you have it', () => {
    const p = player({ coins: 0 });
    const x = S.state(p, 'mat-gym', { level: 16, now: NOW });
    expect(x.blocked).toBe('reward');
    expect(x.minLevel).toBe(17);
    expect(S.state(p, 'mat-gym', { level: 99, now: NOW }).blocked).toBe('reward');
    S.grant(p, 'mat-gym');
    expect(S.state(p, 'mat-gym', MAX).owned).toBe(true);
  });
});

describe('a playmat that is not ready cannot be worn', () => {
  it('equip and worn wait for the art (MosjesPics.matReady)', () => {
    const p = player({ coins: 0 });
    S.grant(p, 'mat-test-missing');
    expect(S.state(p, 'mat-test-missing', MAX).ready).toBe(false);
    expect(S.equip(p, 'mat', 'mat-test-missing')).toBe(false);
    expect(S.worn(p).mat).toBe('');
    g.MosjesPics = { matReady: () => true };
    expect(S.state(p, 'mat-test-missing', MAX).ready).toBe(true);
    expect(S.equip(p, 'mat', 'mat-test-missing')).toBe(true);
    expect(S.worn(p).mat).toBe('mat-test-missing');
  });
  it('a real playmat is ready and can be worn', () => {
    const p = player({ coins: 0 });
    S.grant(p, 'mat-daken');
    expect(S.state(p, 'mat-daken', MAX).ready).toBe(true);
    expect(S.equip(p, 'mat', 'mat-daken')).toBe(true);
  });
  it('a mat worn before its art went missing shows as no mat', () => {
    const p = player({ coins: 0 });
    S.grant(p, 'mat-test-missing');
    g.MosjesPics = { matReady: () => true };
    S.equip(p, 'mat', 'mat-test-missing');
    g.MosjesPics = { matReady: () => false };
    expect(S.worn(p).mat).toBe('');
  });
});

describe('a friend sees your playmat', () => {
  it('the share carries the playmat you wear, once it is ready', () => {
    const p = player({ coins: 0 });
    S.grant(p, 'mat-daken');
    S.equip(p, 'mat', 'mat-daken');
    const share = shareFor(p);
    expect(share.summary(p).mat).toBe('mat-daken');
    g.MosjesPics = { matReady: (id: string) => id !== 'mat-daken' };
    expect(share.summary(p).mat).toBe('');
  });
});

describe('Gym: coins back at level 17', () => {
  it('whoever bought Gym gets its 10.000 back once, at level 17', () => {
    const p = player({ coins: 0, flex: { own: { 'mat-gym': 1 } } });
    expect(S.refundsDue(p, 16)).toEqual([]);
    expect(S.refund(p, 16)).toEqual([]);
    expect(p.coins).toBe(0);
    expect(S.refund(p, 17)).toEqual([{ id: 'mat-gym', coins: 10000 }]);
    expect(p.coins).toBe(10000);
    expect(log).toEqual([{ delta: 10000, reason: 'sink:playmat', extra: { item: 'mat-gym', refund: true } }]);
    expect(S.refund(p, 20)).toEqual([]);
    expect(p.coins).toBe(10000);
    expect(p.flex.refunded).toEqual({ 'mat-gym': true });
  });
  it('a Gym you were given with your level has no refund', () => {
    const p = player({ coins: 0 });
    S.grant(p, 'mat-gym');
    expect(S.refundsDue(p, 30)).toEqual([]);
    expect(S.refund(p, 30)).toEqual([]);
    expect(p.coins).toBe(0);
  });
  it('someone who never had Gym gets nothing', () => {
    const p = player({ coins: 0 });
    expect(S.refund(p, 40)).toEqual([]);
    expect(p.coins).toBe(0);
  });
});

describe("Ronnie's Kitchen: a renter keeps it until the paid week ends", () => {
  it('no new rent, and the rent stops at the end of the paid week, nothing charged', () => {
    const p = player({ coins: 0, flex: { own: {}, rent: { 'mat-keuken': { due: NOW + WEEK, auto: true } } } });
    expect(S.has(p, 'mat-keuken')).toBe(true);
    expect(S.rented(p, 'mat-keuken')).toBe(true);
    expect(g.MosjesRent.settle(p, NOW + WEEK - 1, S.rentPrice).lost).toEqual([]);
    expect(S.has(p, 'mat-keuken')).toBe(true);
    const out = g.MosjesRent.settle(p, NOW + WEEK, S.rentPrice);
    expect(out.paid).toEqual([]);
    expect(out.lost).toEqual(['mat-keuken']);
    expect(S.has(p, 'mat-keuken')).toBe(false);
    expect(p.coins).toBe(0);
    expect(log).toEqual([]);
    expect(p.flex.gone).toEqual([{ id: 'mat-keuken', at: NOW + WEEK, why: 'removed' }]);
  });
  it('a new rent of the Kitchen is refused', () => {
    const p = player({ coins: 1000000 });
    expect(S.get(p, 'mat-keuken', MAX).why).toBe('reward');
    expect(S.has(p, 'mat-keuken')).toBe(false);
  });
});

describe('playmats open at level 5', () => {
  it('a shop playmat needs level 5', () => {
    const p = player({ coins: 1000000 });
    expect(S.get(p, 'mat-bank', { level: 4, now: NOW }).why).toBe('level');
    expect(S.get(p, 'mat-bank', { level: 5, now: NOW }).ok).toBe(true);
    expect(g.MosjesSinks.level.unlocks.playmats).toBe(5);
    expect(S.item('mat-arcade').minLevel).toBe(5);
  });
});
