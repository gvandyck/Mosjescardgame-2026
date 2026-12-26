// Bench v2: Thuisbezorgd (TBZ) (Gandalf, 26 Dec 2026: "paying for something being brought to you / having to pick what you want"),
// through the real engine. You order now; it arrives at the start of your next turn.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, choose, pass, respond, log } from '../sets-load.mjs';

const TBZ = 'thuisbezorgd', G = 'gandoe-destroyer';
const start = (me: any = {}, them: any = {}) => board(
  { active: mos(G, ['P', 'P']), hand: [TBZ], deck: ['energy-physical', 'koksmes', 'gym', 'dumbbells', 'energy-physical'], ...me },
  { active: mos('jeffrey-strongman'), ...them });
const energy = (s: any) => s.players[0].active.energy.map((e: any) => e.uid);
const inDeck = (s: any, id: string) => s.players[0].deck.find((c: any) => c.id === id).uid;
const ids = (cards: any[]) => cards.map((c) => c.id).sort();
const order = (s: any, a = 'koksmes', b: string | null = 'gym') => {
  let t = play(s, TBZ, { pay: energy(s) });
  t = choose(t, inDeck(t, a));
  return choose(t, b && inDeck(t, b));
};
const end = (s: any) => E.apply(s, { type: 'endTurn' });

describe('Thuisbezorgd (TBZ)', () => {
  it('the card: a Piecie for 2 Energy, #155', () => {
    expect(E.def(TBZ)).toMatchObject({ number: 155, kind: 'piecie', cost: 2, name: 'Thuisbezorgd (TBZ)',
      text: 'Search your deck for up to 2 cards and show them. Put them into your hand at the start of your next turn. Shuffle your deck.' });
  });
  it('costs 2 attached Energy, and needs a deck', () => {
    expect(E.playInfo(start(), 0, start().players[0].hand[0]).ok).toBe(true);
    const poor = start({ active: mos(G, ['P']) }), empty = start({ deck: [] });
    empty.players[0].deck = [];
    expect(E.playInfo(poor, 0, poor.players[0].hand[0]).ok).toBe(false);
    expect(E.playInfo(empty, 0, empty.players[0].hand[0]).reason).toBe('Your deck is empty');
  });
  it('the 2 cards leave the deck now, are shown, and are not in your hand yet', () => {
    const s = order(start());
    expect(s.players[0].hand).toEqual([]);
    expect(ids(s.players[0].deck)).toEqual(['dumbbells', 'energy-physical', 'energy-physical']);
    expect(ids(s.players[0].discard)).toEqual(['energy-physical', 'energy-physical', TBZ]);
    expect(log(s)).toMatch(/orders Koksmes and Gym/);
    expect([s.flow, s.queue.length]).toEqual([null, 0]);
  });
  it('they arrive at the start of your next turn, not in the opponent’s turn, on top of your draw', () => {
    const theirs = end(order(start()));
    expect(theirs.current).toBe(1);
    expect(theirs.players[0].hand).toEqual([]);
    const mine = end(theirs);
    expect(mine.players[0].hand).toHaveLength(3);
    expect(ids(mine.players[0].hand)).toEqual(expect.arrayContaining(['gym', 'koksmes']));
    expect(log(mine)).toMatch(/Thuisbezorgd \(TBZ\): Koksmes and Gym arrive/);
    expect(end(end(mine)).players[0].hand).toHaveLength(4);   // once
  });
  it('you may order only 1, and a deck of 1 card asks once', () => {
    expect(ids(end(end(order(start(), 'gym', null))).players[0].hand)).toContain('gym');
    const one = start({ deck: ['gym'] }), s = choose(play(one, TBZ, { pay: energy(one) }), inDeck(one, 'gym'));
    expect([s.flow, s.queue.length]).toEqual([null, 0]);
    expect(ids(end(end(s)).players[0].hand)).toEqual(['gym']);
  });
  it('Jensen! cancels the order: nothing leaves the deck', () => {
    const s0 = start({}, { active: mos('jeffrey-strongman', ['P', 'P']), hand: ['jensen'] });
    let s = play(s0, TBZ, { pay: energy(s0) });
    s = respond(s, 'jensen', { pay: [s.players[1].active.energy[0].uid] });
    expect(s.players[0].deck).toHaveLength(5);
    expect(ids(end(end(s)).players[0].hand)).toHaveLength(1);
  });
  it('Dubbele Temmings: a second order, all 4 arrive', () => {
    const s0 = start({ hand: [TBZ, 'dubbele-temminks'], active: mos(G, ['P', 'P', 'P', 'P']) });
    let s = play(s0, TBZ, { pay: energy(s0).slice(0, 2) });
    s = respond(s, 'dubbele-temminks');
    s = choose(s, inDeck(s, 'koksmes')); s = choose(s, inDeck(s, 'gym'));
    s = choose(s, inDeck(s, 'dumbbells')); s = choose(s, null);
    expect(ids(end(end(s)).players[0].hand)).toEqual(expect.arrayContaining(['dumbbells', 'gym', 'koksmes']));
  });
  it('the order still arrives when your Active is Knocked Out in between', () => {
    const s = order(start({ bench: [mos('dj-8020')] }));
    s.players[0].active.damage = 999;
    E.checkKOs(s);
    const up = E.apply(s, { type: 'promote', uid: s.players[0].bench[0].uid });
    expect(ids(end(end(up)).players[0].hand)).toEqual(expect.arrayContaining(['gym', 'koksmes']));
  });
  it('the bot orders with Energy it can spare, keeps the Energy its attack needs, and finishes the order', () => {
    const rich = start({ active: mos(G, ['P', 'P', 'P', 'P', 'P', 'P']) });
    let s = rich, played = false;
    for (let i = 0; i < 12 && s.current === 0 && s.phase === 'main'; i++) {
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (a.type === 'play' && s.players[0].hand.some((c: any) => c.uid === a.uid && c.id === TBZ)) played = true;
      s = E.apply(s, a);
    }
    expect(played).toBe(true);
    const tight = start({ active: mos(G, ['P', 'P', 'P']) }), a = B.next(tight, 0);
    expect(a.type).not.toBe('play');
  });
});
