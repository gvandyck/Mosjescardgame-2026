// Bench v2 coin sinks: the weekly rent (docs/coin-sinks/PLAN.md "Buy or rent"; Gandalf, 8 Dec: pay every missed week).
import { describe, it, expect, beforeEach } from 'vitest';
// @ts-ignore: plain .mjs helper
import { load, player } from './flex-load.mjs';

const NOW = Date.UTC(2026, 11, 9, 12), DAY = 24 * 3600e3, WEEK = 7 * DAY;
let g: any, log: any[], R: any, S: any;
beforeEach(() => { ({ g, log } = load()); R = g.MosjesRent; S = g.MosjesFlexShop; });
const settle = (p: any, now: number) => R.settle(p, now, S.rentPrice);

describe('weekly rent', () => {
  it('is paid up front for 7 days, with auto-renew on, as sink:rent', () => {
    const p = player({ coins: 100000 });
    expect(S.get(p, 'sleeve-confetti', { now: NOW }).ok).toBe(true);
    expect(p.coins).toBe(75000);
    expect(p.flex.rent['sleeve-confetti']).toEqual({ due: NOW + WEEK, auto: true });
    expect(log).toEqual([{ delta: -25000, reason: 'sink:rent', extra: { item: 'sleeve-confetti' } }]);
    expect(S.get(p, 'sleeve-confetti', { now: NOW }).why).toBe('owned');
  });
  it('is refused without the coins: nothing changes', () => {
    const p = player({ coins: 24999 });
    expect(S.get(p, 'sleeve-confetti', { now: NOW }).error).toBeTruthy();
    expect(p.coins).toBe(24999);
    expect(p.flex).toBeUndefined();
  });
  it('takes nothing before the due day', () => {
    const p = player({ coins: 100000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    expect(settle(p, NOW + WEEK - 1)).toEqual({ paid: [], lost: [] });
  });
  it('pays every missed week after being away', () => {
    const p = player({ coins: 200000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    const r = settle(p, NOW + 5 * WEEK + DAY);
    expect(r.paid.length).toBe(5);
    expect(r.lost).toEqual([]);
    expect(p.coins).toBe(200000 - 6 * 25000);
    expect(p.flex.rent['sleeve-confetti'].due).toBe(NOW + 6 * WEEK);
  });
  it('when the coins run out the item is gone, nothing refunded, and it stops being worn', () => {
    const p = player({ coins: 60000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    S.equip(p, 'sleeve', 'sleeve-confetti');
    const r = settle(p, NOW + 5 * WEEK);
    expect(r.paid.length).toBe(1);
    expect(r.lost).toEqual(['sleeve-confetti']);
    expect(p.coins).toBe(10000);
    expect(S.has(p, 'sleeve-confetti')).toBe(false);
    expect(S.worn(p).sleeve).toBe('');
    expect(p.flex.gone).toEqual([{ id: 'sleeve-confetti', at: NOW + 2 * WEEK, why: 'coins' }]);
    R.seen(p);
    expect(p.flex.gone).toBeUndefined();
  });
  it('with auto-renew off it ends on the due day without a charge', () => {
    const p = player({ coins: 100000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    R.setAuto(p, 'sleeve-confetti', false);
    expect(settle(p, NOW + WEEK).lost).toEqual(['sleeve-confetti']);
    expect(p.coins).toBe(75000);
    expect(p.flex.gone[0].why).toBe('off');
  });
  it('pays several rentals oldest due day first', () => {
    const p = player({ coins: 25000 + 4000 + 25000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    g.MosjesSinks.flex.items['mat-rented'] = { kind: 'mat', name: 'Rented', rent: 4000 };
    S.get(p, 'mat-rented', { level: 30, now: NOW + DAY });
    const r = settle(p, NOW + WEEK + 2 * DAY);
    expect(r.paid.map((x: any) => x.id)).toEqual(['sleeve-confetti']);   // due first, takes the last 25,000
    expect(r.lost).toEqual(['mat-rented']);
  });
  it('an item taken out of the game goes without a charge', () => {
    const p = player({ coins: 100000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    delete g.MosjesSinks.flex.items['sleeve-confetti'];
    expect(settle(p, NOW + WEEK).lost).toEqual(['sleeve-confetti']);
    expect(p.coins).toBe(75000);
  });
  it('foil frames cost 10,000 a week; one rented at the old 100,000 runs to its due day and renews at the new price', () => {
    const p = player({ coins: 10000 }), due = NOW + 3 * DAY;
    p.flex = { rent: { 'frame-holo': { due, auto: true } }, wear: { frame: 'frame-holo' } };
    ['frame-holo', 'frame-confetti', 'frame-wavey'].forEach((id) => expect(S.rentPrice(id)).toBe(10000));
    expect(settle(p, due - 1)).toEqual({ paid: [], lost: [] });
    expect(S.worn(p).frame).toBe('frame-holo');
    expect(settle(p, due)).toEqual({ paid: [{ id: 'frame-holo', price: 10000, at: due }], lost: [] });
    expect(p.coins).toBe(0);
    expect(p.flex.rent['frame-holo']).toEqual({ due: due + WEEK, auto: true });
  });
  it('status: days left, and a warning a day before when the coins are too low', () => {
    const p = player({ coins: 30000 });
    S.get(p, 'sleeve-confetti', { now: NOW });
    expect(R.status(p, NOW + 4 * DAY, S.rentPrice)[0]).toMatchObject({ days: 3, warn: false, price: 25000, auto: true });
    expect(R.status(p, NOW + 6 * DAY + 3600e3, S.rentPrice)[0].warn).toBe(true);
    p.coins = 25000;
    expect(R.status(p, NOW + 6 * DAY + 3600e3, S.rentPrice)[0].warn).toBe(false);
  });
});
