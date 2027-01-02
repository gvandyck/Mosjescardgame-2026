// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Ming, The Natural: a Place over the Place in play', () => {
  const start = (extra: any = {}, me: any = {}) => board({ active: mos('ming-natural', ['C', 'C', 'C']), hand: ['arcade', 'gym'], ...me }, { active: mos('dj-8020') },
    { place: { uid: 'pl', id: 'perron', owner: 1 }, ...extra });
  const put = (s: any, id: string) => E.apply(s, { type: 'place', uid: handUid(s, 0, id) });
  const info = (s: any, id = 'arcade') => E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === id));
  it('destroys the old Place first: it goes to its owner, and counts as your Place for his attack', () => {
    const s = put(start(), 'arcade');
    expect(s.place).toMatchObject({ id: 'arcade', owner: 0 });
    expect(s.players[1].discard.map((c: any) => c.id)).toEqual(['perron']);
    expect(s.players[0].discard).toHaveLength(0);
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(90);
    expect(log(s)).toMatch(/Perron is destroyed[^]*plays the Place Arcade/);
  });
  it('your own Place too', () => {
    const s = put(start({ place: { uid: 'pl', id: 'perron', owner: 0 } }), 'gym');
    expect(s.players[0].discard.map((c: any) => c.id)).toEqual(['perron']);
  });
  it('once per turn', () => expect(info(put(start(), 'arcade'), 'gym').ok).toBe(false));
  it('not after a Place you already played this turn', () => {
    const s = put(start({ place: null }), 'arcade');
    expect(info(s, 'gym').reason).toBe('You already played a Place this turn');
  });
  it('not from de Bank, and not during Shhh, popo komt!', () => {
    expect(info(start({}, { active: mos('dj-8020'), bench: [mos('ming-natural')] })).reason).toBe('Perron is your opponent’s. You can only replace your own Place');
    expect(info(start({ lasting: [{ uid: 'x', id: 'shhh-popo', owner: 1, until: 9 }] })).ok).toBe(false);
  });
  it('heals Alyssa, Fissa Fissa! like any Place you play', () => {
    const s = put(start({}, { bench: [mos('alyssa-fissa-fissa', [], 50)] }), 'arcade');
    expect(s.players[0].bench[0].damage).toBe(20);
  });
  it('the bot replaces their Place when its own is better, and keeps a better one', () => {
    const place = (id: string, own: string) => {
      const s = start({ place: { uid: 'pl', id, owner: 0 } }, { hand: [own], active: mos('ming-natural', ['C']) });
      s.players[1].active = mos('jeffrey-strongman');   // Physical: the Gym helps them
      return B.next(s, 0).type;
    };   // 1 Energy: no +40 for a Place to earn
    expect(place('gym', 'het-podium')).toBe('place');
    expect(place('het-podium', 'arcade')).not.toBe('place');
  });
  it('the card says so', () => expect(E.def('ming-natural').ability).toBe('Once during your turn, while Ming is your Active: you may play a Place while a Place is in play. Destroy that Place first.'));
});
