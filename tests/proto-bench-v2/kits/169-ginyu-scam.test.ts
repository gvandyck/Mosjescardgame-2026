// Bench v2: Ginyu Scam (Gandalf, 28 Dec 2026, built 2 Jan 2027; a wink to Captain Ginyu's body change). Cost 2: put 30 damage on
// your Active, then switch all damage on it with all damage on their Active. Nobody is Knocked Out by it: 10 HP stays.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, pass, deck, log } from '../sets-load.mjs';

const ID = 'ginyu-scam';
/* Strongman against Bulldozer: the HP comes from the deck, so a balance change doesn't break this. */
const ME = 'jeffrey-strongman', THEM = 'alyssa-bulldozer';
const field = (mine: number, theirs: number, p0: any = {}, p1: any = {}) =>
  board({ active: mos(ME, ['P', 'P', 'P', 'P'], mine), hand: [ID], ...p0 }, { active: mos(THEM, ['P', 'P', 'P'], theirs), ...p1 });
const pay = (s: any) => s.players[0].active.energy.slice(0, 2).map((e: any) => e.uid);
const scam = (s: any) => { let n = play(s, ID, { pay: pay(s) }); while (n.queue[0] && ['respond', 'react'].includes(n.queue[0].type)) n = pass(n); return n; };
const dmg = (s: any) => [s.players[0].active.damage, s.players[1].active.damage];
const info = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]);

describe('Ginyu Scam', () => {
  it('the card: a Trick, cost 2, with its picture', () => {
    const d = deck.cards.find((c: any) => c.id === ID);
    expect(d).toMatchObject({ kind: 'piecie', subtype: 'Trick', cost: 2, name: 'Ginyu Scam' });
    expect(d.flavour).toBeUndefined();
  });
  it('30 on your Active, then all damage trades places', () => {
    const s = scam(field(60, 20));
    expect(dmg(s)).toEqual([20, 90]);
    expect(s.players[0].active.energy).toHaveLength(2);
    expect(s.players[0].discard.map((c: any) => c.id)).toContain(ID);
    expect(log(s)).toMatch(/Ginyu Scam/);
  });
  it('a fresh opponent: yours is fresh, theirs has it all', () => {
    expect(dmg(scam(field(40, 0)))).toEqual([0, 70]);
  });
  it('the 30 can’t Knock Out your own Mosje: it stays at 10 HP, and that is what trades', () => {
    const top = E.def(ME).hp, s = scam(field(top - 20, 0));
    expect(dmg(s)).toEqual([0, Math.min(top - 10, E.def(THEM).hp - 10)]);
    expect(s.players[0].ko).toHaveLength(0);
  });
  it('a small Mosje that gets more damage than its HP stays at 10 HP, on both sides', () => {
    const small = 'youri-speedrunner', hp = E.def(small).hp;
    expect(E.def(ME).hp).toBeGreaterThan(hp);
    const a = scam(field(E.def(ME).hp - 40, 0, {}, { active: mos(small, ['D']) }));
    expect(E.hpLeft(a.players[1].active)).toBe(10);
    const b = scam(field(0, E.def(THEM).hp - 10, { active: mos(small, ['D', 'D']) }));
    expect(E.hpLeft(b.players[0].active)).toBe(10);
    expect([a, b].map((s) => s.players.map((p: any) => p.ko.length))).toEqual([[0, 0], [0, 0]]);
  });
  it('that Active can’t attack this turn, and the reason names the card', () => {
    const s = scam(field(60, 20));
    E.attackInfo(s, 0).forEach((x: any) => expect(x).toMatchObject({ ok: false, reason: 'Ginyu Scam: can’t attack this turn' }));
  });
  it('the turn after that it attacks again', () => {
    let s = scam(field(60, 20));
    for (let i = 0; i < 2; i++) { s = E.apply(s, { type: 'endTurn' }); while (s.queue.length) s = pass(s); }
    expect(s.current).toBe(0);
    expect(E.attackInfo(s, 0).some((x: any) => x.ok)).toBe(true);
  });
  it('Afblijven! on their side, or a Toploader on their Coert, stops it, and it says why', () => {
    const off = field(60, 0); off.players[1].handsOffUntil = off.turn;
    expect(info(off)).toMatchObject({ ok: false, reason: 'Afblijven!: their Mosjes can’t be touched' });
    const own = field(60, 0); own.players[0].handsOffUntil = own.turn;
    expect(info(own).ok).toBe(false);
    const top = field(60, 0, {}, { active: mos('coert-tech-savant', ['D'], 0, ['toploader']) });
    expect(info(top)).toMatchObject({ ok: false, reason: 'Toploader: no damage from your Piecies' });
  });
  it('Jensen! cancels it: nothing moves, and the Active isn’t locked', () => {
    let s = field(60, 20, {}, { hand: ['jensen'] });
    s = E.apply(play(s, ID, { pay: pay(s) }), { type: 'respond', use: 'jensen', pay: [s.players[1].active.energy[0].uid] });
    while (s.queue.length) s = pass(s);
    expect(dmg(s)).toEqual([60, 20]);
    expect(E.attackInfo(s, 0).every((x: any) => !/Ginyu/.test(x.reason))).toBe(true);
  });
  it('the bot plays it when it turns the fight around, and not for nothing', () => {
    const hurt = field(E.def(ME).hp - 30, 0);
    expect(B.piecieMove(hurt, 0)).toMatchObject({ type: 'play', uid: hurt.players[0].hand[0].uid });
    expect(B.piecieMove(field(0, 60), 0)).toBeNull();
  });
});
