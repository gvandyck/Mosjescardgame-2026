// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Gandoe, The Cloude Wizard: a Place from the deck', () => {
  const start = (extra: any = {}, me: any = {}) => board({ active: mos('dj-8020'), bench: [mos('gandoe-cloude-wizard', ['D'])], deck: ['energy-physical', 'arcade', 'gym', 'gym'], ...me },
    { active: mos('jeffrey-strongman') }, { place: { uid: 'pl', id: 'perron', owner: 1 }, ...extra });
  const key = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'place-from-deck');
  const press = (s: any, pay?: string[]) => E.apply(s, { type: 'ability', uid: key(s).uid, key: 'place-from-deck', pay });
  it('discard 1 Energy, pick a Place: it lands on your side, destroys theirs and the deck is shuffled', () => {
    let s = press(start());
    expect(s.players[0].bench[0].energy).toHaveLength(0);
    expect(s.queue[0].options.map((u: string) => s.players[0].deck.find((c: any) => c.uid === u).id)).toEqual(['arcade', 'gym', 'gym']);
    s = choose(s, s.queue[0].options[0]);
    expect(E.placeOf(s, 0)).toMatchObject({ id: 'arcade', owner: 0 });
    expect(s.players[1].discard.map((c: any) => c.id)).toEqual(['perron']);
    expect(s.players[0].discard.map((c: any) => c.id)).toEqual(['energy-digital']);
    expect(s.players[0].deck).toHaveLength(3);
    expect([s.current, s.flow, s.players[0].placed, key(s).ok]).toEqual([0, null, true, false]);
  });
  it('also with no Place in play', () => {
    let s = press(start({ place: null }));
    s = choose(s, s.queue[0].options[1]);
    expect(E.placeOf(s, 0).id).toBe('gym');
  });
  it('the Energy is gone too when the deck has no Place; the Place in play stays', () => {
    const s = press(start({}, { deck: ['energy-physical'] }));
    expect([s.players[0].bench[0].energy.length, E.placeOf(s, 1).id, s.flow, s.queue.length]).toEqual([0, 'perron', null, 0]);
    expect(log(s)).toMatch(/no Place in the deck/);
  });
  it('you pick which Energy; it comes off this Gandoe only', () => {
    const b = start({}, { bench: [mos('gandoe-cloude-wizard', ['D', 'P'])], active: mos('dj-8020', ['C']) }), g = b.players[0].bench[0];
    expect(key(b).pay).toEqual({ n: 1, scope: g.uid });
    expect(press(b, [g.energy[1].uid]).players[0].bench[0].energy.map((e: any) => e.id)).toEqual(['energy-digital']);
    expect(() => press(b, [b.players[0].active.energy[0].uid])).toThrow('Pay exactly 1 Energy');
  });
  it('off without Energy, after your Place for the turn, and during Shhh, popo komt!', () => {
    expect(key(start({}, { bench: [mos('gandoe-cloude-wizard')] })).reason).toBe('No Energy on Gandoe');
    const s = start(); s.players[0].placed = true;
    expect(key(s).reason).toBe('You already played a Place this turn');
    expect(key(start({ lasting: [{ uid: 'x', id: 'shhh-popo', owner: 1, until: 9 }] })).reason).toMatch(/^Shhh, popo komt!/);
  });
  it('the bot fetches De Box for its Gandoe, and saves the Energy when no Place in the deck is worth it', () => {
    const run = (deck: string[]) => B.next(start({}, { active: mos('gandoe-destroyer'), deck }), 0);
    const a = run(['gym', 'de-box', 'arcade']);
    expect(a).toMatchObject({ type: 'ability', key: 'place-from-deck' });
    const s = press(start({}, { active: mos('gandoe-destroyer'), deck: ['gym', 'de-box'] }));
    expect(s.players[0].deck.find((c: any) => c.uid === B.answer(s, 0).uid).id).toBe('de-box');
    expect(run(['energy-physical', 'arcade']).type).not.toBe('ability');
  });
  it('the card says so', () => expect(E.def('gandoe-cloude-wizard').ability).toBe("Once during your turn: you may discard 1 Energy from Gandoe. If you do, search your deck for a Place and play it, then destroy your opponent's Place. Shuffle your deck."));
});
