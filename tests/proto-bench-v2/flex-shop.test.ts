// Bench v2 coin sinks: Vitrine slots (phase 3), sleeves and playmats (phase 6), profile pictures (phase 8), numbered things.
import { describe, it, expect, beforeEach } from 'vitest';
// @ts-ignore: plain .mjs helper
import { load, player } from './flex-load.mjs';

const NOW = Date.UTC(2026, 11, 9, 12), WEEK = 7 * 24 * 3600e3;
const MAX = { level: 99, now: NOW };
let g: any, log: any[], S: any, N: any;
beforeEach(() => { ({ g, log } = load()); S = g.MosjesFlexShop; N = g.MosjesNumbered; });
const slabs = (n: number) => Array.from({ length: n }, (_, i) => ({ id: 's' + i, cardId: 'gym', grade: 9, v: i }));
const worth = (s: any) => s.v;

/* Everything that can be got right now, over several weeks so every "Uitgelicht" item comes by. */
function buyEverything(p: any, kinds: string[]) {
  const got: string[] = [];
  for (let w = 0; w < 4; w++) {
    kinds.forEach((kind) => S.items(kind).forEach((x: any) => {
      const before = p.coins;
      if (S.get(p, x.id, { level: 99, now: NOW + w * WEEK }).ok) got.push(x.id);
      expect(p.coins).toBeLessThanOrEqual(before);
    }));
  }
  return got;
}

describe('what you can get', () => {
  it('bought once is yours for good, with its own ledger reason', () => {
    const p = player({ coins: 10000 });
    expect(S.get(p, 'sleeve-obby', MAX).ok).toBe(true);
    expect(p.coins).toBe(7000);
    expect(log[0]).toMatchObject({ delta: -3000, reason: 'sink:sleeve' });
    expect(S.owns(p, 'sleeve-obby')).toBe(true);
    expect(S.get(p, 'sleeve-obby', MAX).why).toBe('owned');
  });
  it('unlocks by level (the level is an input)', () => {
    const p = player({ coins: 1000000 });
    expect(S.get(p, 'mat-arcade', { level: 4, now: NOW }).why).toBe('level');
    expect(S.get(p, 'mat-arcade', { now: NOW }).why).toBe('level');
    expect(S.get(p, 'mat-arcade', { level: 5, now: NOW }).ok).toBe(true);   // playmats open at level 5 (Gandalf, 22 Dec)
    expect(S.get(p, 'vitrine-6', { level: 19, now: NOW }).why).toBe('level');
  });
  it('Vitrine: 3, then 6 and 9 bought, 10 to 12 bought too (Gandalf, 26 Dec: "one time purchase")', () => {
    const p = player({ coins: 1000000 });
    expect(S.slots(p)).toBe(3);
    expect(S.get(p, 'vitrine-9', MAX).why).toBe('needs');
    S.get(p, 'vitrine-6', MAX); S.get(p, 'vitrine-9', MAX); S.get(p, 'vitrine-12', MAX);
    expect(S.slots(p)).toBe(12);
    expect(p.coins).toBe(1000000 - 25000 - 100000 - 250000);
    g.MosjesRent.settle(p, NOW + 5 * WEEK, S.rentPrice);
    expect(S.slots(p)).toBe(12);
  });
  it('Vitrine 12 rented from before: yours until the paid week ends, no new payment, and you can buy it now', () => {
    const own = { 'vitrine-6': 1, 'vitrine-9': 1 }, rent = () => ({ 'vitrine-12': { due: NOW + WEEK, auto: true } });
    const p = player({ coins: 1000000, flex: { own, rent: rent() } }), q = player({ coins: 1000000, flex: { own, rent: rent() } });
    expect(S.slots(p)).toBe(12);
    g.MosjesRent.settle(p, NOW + WEEK, S.rentPrice);
    expect([S.slots(p), p.coins]).toEqual([9, 1000000]);
    expect(S.get(q, 'vitrine-12', MAX).ok).toBe(true);
    g.MosjesRent.settle(q, NOW + WEEK, S.rentPrice);
    expect([S.slots(q), q.coins]).toEqual([12, 750000]);
  });
  it('16 slabs: 500.000, from level 69, after the 12; then nothing is left to move (Gandalf, 26 Dec)', () => {
    const p = player({ coins: 600000, flex: { own: { 'vitrine-6': 1, 'vitrine-9': 1 } } });
    expect(S.get(p, 'vitrine-16', { level: 69, now: NOW }).why).toBe('needs');
    p.flex.own['vitrine-12'] = 1;
    expect(S.get(p, 'vitrine-16', { level: 68, now: NOW }).why).toBe('level');
    expect(S.get(p, 'vitrine-16', { level: 69, now: NOW }).ok).toBe(true);
    expect([S.slots(p), p.coins]).toEqual([16, 100000]);
    expect(S.moveCase(p, true).why).toBe('same');
  });
  it('slabs 10-12 to the other side costs 5.000, only once you own them', () => {
    const p = player({ coins: 7000, flex: { own: { 'vitrine-9': 1 } } });
    expect(S.moveCase(p, true).ok).toBeUndefined();
    p.flex.own['vitrine-12'] = 1;
    expect(S.moveCase(p, false).why).toBe('same');
    expect(S.moveCase(p, true).ok).toBe(true);
    expect([S.caseRow(p), p.coins]).toEqual([true, 2000]);
    expect(S.moveCase(p, false).why).toBe('coins');
    expect([S.caseRow(p), p.coins]).toEqual([true, 2000]);
  });
  it('Uitgelicht: only in its own week, one a week, going round', () => {
    const monday = g.MosjesMarketTime.weekStart(NOW);
    const a = S.featured(monday), b = S.featured(monday + WEEK + 3600e3);
    expect([a, b].sort()).toEqual(['mat-woonkamer', 'sleeve-eclipse']);
    expect(S.featured(monday + 2 * WEEK + 3600e3)).toBe(a);
    const p = player({ coins: 1000000 });
    expect(S.get(p, b, { level: 99, now: monday }).why).toBe('week');
    expect(S.get(p, a, { level: 99, now: monday }).ok).toBe(true);
  });
  it('wear only what you have, switching is free, \'\' is the default', () => {
    const p = player({ coins: 300000 });
    expect(S.equip(p, 'pic', 'pic-stormey')).toBe(false);
    S.get(p, 'pic-stormey', MAX);
    expect(S.equip(p, 'sleeve', 'pic-stormey')).toBe(false);
    expect(S.equip(p, 'pic', 'pic-stormey')).toBe(true);
    expect(S.worn(p)).toEqual({ sleeve: '', mat: '', pic: 'pic-stormey', frame: '' });
    expect(S.equip(p, 'pic', '')).toBe(true);
    expect(S.worn(p).pic).toBe('');
    expect(p.coins).toBe(250000);
  });
  it('a foil frame is worn around your picture, not instead of it, and leaves it when the rent ends', () => {
    const p = player({ coins: 60000 });
    S.get(p, 'pic-stormey', MAX); S.get(p, 'frame-holo', MAX);
    S.equip(p, 'pic', 'pic-stormey');
    expect(S.equip(p, 'pic', 'frame-holo')).toBe(false);
    expect(S.equip(p, 'frame', 'frame-holo')).toBe(true);
    expect(S.worn(p)).toMatchObject({ pic: 'pic-stormey', frame: 'frame-holo' });
    expect(log.map((x: any) => x.reason)).toEqual(['sink:picture', 'sink:rent']);
    g.MosjesRent.settle(p, NOW + WEEK, S.rentPrice);
    expect(S.worn(p)).toMatchObject({ pic: 'pic-stormey', frame: '' });
    expect(p.flex.gone).toEqual([{ id: 'frame-holo', at: NOW + WEEK, why: 'coins' }]);
  });
});

describe('Vitrine picks', () => {
  it('shows your picks, else your most valuable, as many as you have slots', () => {
    const p = player({ coins: 1000000, slabs: slabs(8) });
    expect(g.MosjesVitrine.list(p, worth).map((s: any) => s.id)).toEqual(['s7', 's6', 's5']);
    S.get(p, 'vitrine-6', MAX);
    expect(g.MosjesVitrine.list(p, worth).length).toBe(6);
    g.MosjesVitrine.toggle(p, 's2'); g.MosjesVitrine.toggle(p, 's0');
    expect(g.MosjesVitrine.list(p, worth).map((s: any) => s.id)).toEqual(['s2', 's0']);
  });
  it('a full Vitrine swaps the last one; picks beyond your slots are kept', () => {
    const p = player({ slabs: slabs(8), slabVault: { profile: ['s0', 's1', 's2', 's3', 's4'] } });
    expect(g.MosjesVitrine.list(p, worth).length).toBe(3);
    g.MosjesVitrine.toggle(p, 's7');
    expect(p.slabVault.profile).toEqual(['s0', 's1', 's7', 's3', 's4']);
  });
  it('a place can stay empty: nothing else moves, also when a slab is gone (31 Dec)', () => {
    const p = player({ slabs: slabs(8), slabVault: { profile: ['s0', 's1', 's2'] } }), V = g.MosjesVitrine;
    const shown = () => V.list(p, worth).map((s: any) => s && s.id);
    V.toggle(p, 's1');
    expect(shown()).toEqual(['s0', null, 's2']);
    V.toggle(p, 's0', 1);   // to a place of your choice
    expect(shown()).toEqual([null, 's0', 's2']);
    V.toggle(p, 's5');      // the first empty place
    expect(shown()).toEqual(['s5', 's0', 's2']);
    V.arrange(p, ['s5', '', 's2']);
    p.slabs = p.slabs.filter((s: any) => s.id !== 's5');
    expect(shown()).toEqual([null, null, 's2']);
    V.toggle(p, 's2');
    expect(p.slabVault.profile).toEqual([]);
  });
  it('no empty place of your own: a slab that is gone closes up, as before', () => {
    const p = player({ slabs: slabs(3), slabVault: { profile: ['s0', 'gone', 's2'] } });
    expect(g.MosjesVitrine.list(p, worth).map((s: any) => s.id)).toEqual(['s0', 's2']);
  });
});

describe('numbered: De Gouden Mos and picture drops', () => {
  it('numbers in order of buying, one per player', () => {
    const a = player({ coins: 2000000 }), b = player({ coins: 1000000 });
    const first = N.claim(a, [], 'a', 'gouden-mos', NOW);
    expect(first.no).toBe(1);
    expect(N.claim(b, first.list, 'b', 'gouden-mos', NOW).no).toBe(2);
    expect(a.flex.mos).toBe(1);
    expect(N.claim(a, first.list, 'a', 'gouden-mos', NOW).error).toBeTruthy();
    expect(a.coins).toBe(1000000);
    expect(log[0]).toMatchObject({ delta: -1000000, reason: 'sink:trophy' });
  });
  it('a drop sells only in its week and only so many', () => {
    g.MosjesSinks.flex.drops.push({ id: 'pic-drop', name: 'Drop', price: 300000, max: 1, from: NOW, until: NOW + WEEK });
    const p = player({ coins: 900000 });
    expect(S.get(p, 'pic-drop', MAX).why).toBe('drop');
    expect(N.claim(p, [], 'a', 'pic-drop', NOW - 1).error).toBeTruthy();
    expect(N.claim(p, ['x'], 'a', 'pic-drop', NOW).error).toBe('Sold out.');
    expect(N.claim(p, [], 'a', 'pic-drop', NOW).no).toBe(1);
    expect(p.flex.own['pic-drop']).toEqual({ no: 1 });
    expect(S.equip(p, 'pic', 'pic-drop')).toBe(true);
  });
});

/* PLAN.md §2.3: nothing bought here sells back for more than it cost. There is no way to sell any of it: whatever you do
   with it, coins only go down, every change is a sink, and nothing you could sell appears in your save. */
describe('no coin printer', () => {
  const nothingSellable = (p: any) => { expect(p.slabs).toEqual([]); expect(p.copies).toEqual({}); expect(p.collection).toEqual({}); };
  const churn = (p: any, ids: string[]) => {
    for (let w = 1; w <= 8; w++) {
      const before = p.coins;
      ids.forEach((id) => { const kind = S.item(id).kind; S.equip(p, kind, id); S.equip(p, kind, ''); g.MosjesRent.setAuto(p, id, w % 3 !== 0); });
      g.MosjesRent.settle(p, NOW + w * WEEK, S.rentPrice);
      ids.forEach((id) => S.get(p, id, { level: 99, now: NOW + w * WEEK }));
      expect(p.coins).toBeLessThanOrEqual(before);
    }
    expect(log.every((x) => x.delta < 0 && /^sink:/.test(x.reason))).toBe(true);
    expect(p.coins).toBe(1e9 + log.reduce((t, x) => t + x.delta, 0));
  };

  it.each([['phase 3: Vitrine slots', ['vitrine']], ['phase 6: sleeves and playmats', ['sleeve', 'mat']], ['phase 8: profile pictures and frames', ['pic', 'frame']]])(
    '%s', (_name, kinds) => {
      const p = player({ coins: 1e9 });
      const got = buyEverything(p, kinds as string[]);
      expect(got.length).toBeGreaterThan(0);
      churn(p, got);
      nothingSellable(p);
    });
});
