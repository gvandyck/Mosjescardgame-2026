// Bench v2: Lichten Aan! (Gandalf, 2 Jan 2027: "i want to work on a card 'sword of revealing lights' like yugioh ... can be a Top tier card";
// "like it" on 3 turns without attacks). You see their hand, and their Mosjes can't attack during their next 3 turns.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, pass, choose, deck, log } from '../sets-load.mjs';

const ID = 'lichten-aan', ME = 'alyssa-bulldozer', FOE = 'jeffrey-strongman';
const field = (p0: any = {}, p1: any = {}) => board({ active: mos(ME, ['P', 'P', 'P']), hand: [ID], ...p0 },
  { active: mos(FOE, ['P', 'P', 'P', 'P']), bench: [mos(ME, ['P', 'P', 'P'])], hand: ['gym', 'mouse'], ...p1 });
const on = (p0?: any, p1?: any) => { let s = play(field(p0, p1), ID); if (s.queue[0]?.kind === ID) s = choose(s, null); return s; };
const end = (s: any) => E.apply(s, { type: 'endTurn' });
const can = (s: any, p: number) => E.attackInfo(s, p).some((x: any) => x.ok);

describe('Lichten Aan!', () => {
  it('the card: a free Trick, 1 per deck, Top Tier like The Protector (only as a foil, from boosters and boxes)', () => {
    const d = deck.cards.find((c: any) => c.id === ID), protector = deck.cards.find((c: any) => c.id === 'protector');
    expect(d).toMatchObject({ number: 170, kind: 'piecie', subtype: 'Trick', cost: 0, limit: 1, foilOnly: true, noPrize: true, name: 'Lichten Aan!' });
    expect(Array.from(d.foils)).toEqual(Array.from(protector.foils).filter((f) => f !== 'coderegen'));   // the Elite foil is only for The Protector and 1337 (Gandalf, 31 Dec)
    expect(d.flavour).toBeUndefined();
  });
  it('shows you their hand', () => {
    const s = play(field(), ID);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: ID, player: 0, from: 'oppHand', optional: true });
    expect(s.queue[0].show).toHaveLength(2);
    expect(choose(s, null).queue).toHaveLength(0);
  });
  it('an empty hand: nothing to show, the lights still go on', () => {
    const s = on({}, { hand: [] });
    expect(s.queue).toHaveLength(0);
    expect(can(end(s), 1)).toBe(false);
  });
  it('they can’t attack during their next 3 turns, and can again in the 4th; you can all the time', () => {
    let s = on();
    expect(can(s, 0)).toBe(true);
    for (let i = 3; i > 0; i--) {
      expect(E.lightsLeft(s, 1)).toBe(i);
      s = end(s); expect(s.current).toBe(1);
      expect(can(s, 1)).toBe(false);
      expect(E.attackInfo(s, 1)[0].reason).toBe('Lichten Aan!: can’t attack this turn');
      expect(() => E.apply(s, { type: 'attack', index: 0 })).toThrow();
      s = end(s); expect(s.current).toBe(0);
      expect(can(s, 0)).toBe(true);
    }
    expect(E.lightsLeft(s, 1)).toBe(0);
    expect(can(end(s), 1)).toBe(true);
  });
  it('a retreat doesn’t help: it is on the player, not on one Mosje', () => {
    let s = end(on());
    const up = s.players[1].bench[0].uid;
    s = E.apply(s, { type: 'retreat', target: up, pay: s.players[1].active.energy.slice(0, E.retreatCost(s.players[1].active)).map((e: any) => e.uid) });
    expect(s.players[1].active.uid).toBe(up);
    expect(can(s, 1)).toBe(false);
  });
  it('stays in play while the lights are on, then goes to your discard pile', () => {
    let s = on();
    const has = () => s.players[0].discard.some((c: any) => c.id === ID);
    for (let i = 0; i < 5; i++) { expect(has()).toBe(false); s = end(s); }
    s = end(s);
    expect(has()).toBe(true);
    expect(s.lasting).toHaveLength(0);
    expect(log(s)).toMatch(/Lichten Aan! ends/);
  });
  it('not a second one while yours is still on; theirs may be on at the same time', () => {
    const s = on({ hand: [ID, ID] });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).ok).toBe(false);
    let t = end(on({}, { hand: [ID] }));
    t = play(t, ID);
    while (t.queue[0]?.type === 'choose') t = choose(t, null);
    expect(can(end(t), 0)).toBe(false);
  });
  it('Jensen! cancels it', () => {
    const s0 = play(field({}, { hand: ['jensen'] }), ID);
    expect(s0.queue[0]).toMatchObject({ type: 'react', kind: 'piecie' });
    const s = E.apply(s0, { type: 'respond', use: 'jensen', pay: [s0.players[1].active.energy[0].uid] });
    expect(can(end(s), 1)).toBe(true);
    expect(s.players[0].discard.map((c: any) => c.id)).toContain(ID);
  });
  it('the bot plays it against a real threat, not against an empty board, and knows it is safe then', () => {
    const s = field();
    expect(B.threat(s, 0, s.players[0].active)).toBeGreaterThan(0);
    expect(B.piecieMove(s, 0)).toMatchObject({ type: 'play', uid: s.players[0].hand[0].uid });
    expect(B.piecieMove(field({}, { active: mos(FOE), bench: [] }), 0)).toBeNull();
    const lit = on();
    expect(B.threat(lit, 0, lit.players[0].active)).toBe(0);
    expect(B.next(play(field(), ID), 0)).toMatchObject({ type: 'choose', uid: null });
  });
});
