// Bench v2: Ginyu Scam (Gandalf, 28 Dec 2026; a Snelle since 2 Jan 2027: "maybe make ginyu a snelle?"). After your Active takes
// damage from an attack: all damage on it trades places with all damage on the attacker. Nobody is Knocked Out by it: 10 HP stays.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, pass, deck, log } from '../sets-load.mjs';

const ID = 'ginyu-scam';
/* They (player 1) attack with Strongman, the card is in player 0's hand. HP and damage come from the deck, so a balance change doesn't break this. */
const ME = 'alyssa-bulldozer', FOE = 'jeffrey-strongman';
const field = (mine: number, theirs: number, p0: any = {}, p1: any = {}) =>
  board({ active: mos(ME, ['P', 'P', 'P'], mine), hand: [ID], ...p0 }, { active: mos(FOE, ['P', 'P', 'P', 'P'], theirs), ...p1 }, { current: 1 });
const hit = (s: any) => E.apply(s, { type: 'attack', index: 0 });
const offered = (s: any) => s.queue[0]?.type === 'react' && s.queue[0].options.includes(ID);
const pay = (s: any) => s.players[0].active.energy.slice(0, 1).map((e: any) => e.uid);
const scam = (s: any) => E.apply(s, { type: 'respond', use: ID, pay: pay(s) });
const dmg = (s: any) => [s.players[0].active.damage, s.players[1].active.damage];

describe('Ginyu Scam', () => {
  it('the card: a Snelle, cost 1, 1 per deck', () => {
    const d = deck.cards.find((c: any) => c.id === ID);
    expect(d).toMatchObject({ kind: 'snelle', cost: 1, limit: 1, name: 'Ginyu Scam' });
    expect(d.subtype).toBeUndefined();
    expect(d.flavour).toBeUndefined();
  });
  it('after the attack lands, all damage trades places', () => {
    const h = hit(field(40, 10)), took = h.players[0].active.damage;
    expect(took).toBeGreaterThan(40);
    expect(offered(h)).toBe(true);
    expect(h.queue[0].kind).toBe('damaged');
    const s = scam(h);
    expect(dmg(s)).toEqual([10, took]);
    expect(s.players[0].active.energy).toHaveLength(2);
    expect(s.players[0].discard.map((c: any) => c.id)).toContain(ID);
    expect(log(s)).toMatch(/Ginyu Scam/);
    expect(s.current).toBe(0);                 // their turn is over, yours starts
  });
  it('the attacker stays at 10 HP when it would get more than it can take', () => {
    const small = 'youri-speedrunner', big = E.def(ME).hp;
    const s = scam(hit(field(big - 70, 0, {}, { active: mos(small, ['D', 'D', 'D']) })));
    expect(E.hpLeft(s.players[1].active)).toBe(Math.max(10, E.def(small).hp - (big - 70 + E.def(small).attacks[0].damage)));
    expect(s.players.map((p: any) => p.ko.length)).toEqual([0, 0]);
    expect(E.ginyu({ ...mos(ME), damage: big - 10 }, { ...mos(small), damage: 0 })).toEqual({ mine: 0, theirs: E.def(small).hp - 10 });
  });
  it('not offered when there is nothing to gain, or when your Active is Knocked Out', () => {
    expect(offered(hit(field(0, 130)))).toBe(false);
    expect(offered(hit(field(E.def(ME).hp - 10, 0)))).toBe(false);
  });
  it('not offered without Energy, or on your own turn', () => {
    expect(offered(hit(field(40, 0, { active: mos(ME, [], 40) })))).toBe(false);
    const own = field(40, 0); own.current = 0;
    expect(E.playInfo(own, 0, own.players[0].hand[0]).ok).toBe(false);
  });
  it('their Afblijven! stops it, your own doesn’t', () => {
    const off = field(40, 0); off.players[1].handsOffUntil = off.turn;
    expect(offered(hit(off))).toBe(false);
    const own = field(40, 0); own.players[0].handsOffUntil = own.turn;
    expect(offered(hit(own))).toBe(true);
  });
  it('Those Eyelashes Tho... cancels it: nothing moves', () => {
    let s = hit(field(40, 10, {}, { bench: [mos('parkour-west')], hand: ['those-eyelashes-tho'] }));
    const before = dmg(s);
    s = scam(s);
    s = E.apply(s, { type: 'respond', use: 'those-eyelashes-tho', pay: [s.players[1].active.energy[0].uid] });
    expect(dmg(s)).toEqual(before);
  });
  it('the bot plays it when it turns the fight around, and not for a little', () => {
    const big = hit(field(60, 0));
    expect(B.answer(big, 0)).toMatchObject({ type: 'respond', use: ID });
    expect(B.answer(hit(field(20, 20)), 0)).toMatchObject({ type: 'respond', use: false });
  });
});
