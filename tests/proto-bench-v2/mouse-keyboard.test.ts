// Bench v2: Mouse and Keyboard are a chain (Gandalf, 29 Dec 2026: "i want them to work a bit like straffoe baffoe etc").
// Mouse draws 1 and fetches a Keyboard; Keyboard finds a Digital Mosje. Both free. Through the real engine and the real bot.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, choose, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const ids = (zone: any[]) => zone.map((c: any) => c.id);
const start = (hand: string[], deck: string[]) => board({ active: JEFF(), hand, deck }, { active: JEFF() });

describe('Mouse and Keyboard: the cards', () => {
  it('two free Gear Piecies, each with its own text', () => {
    expect(E.def('mouse')).toMatchObject({ kind: 'piecie', subtype: 'Gear', cost: 0, number: 40, text: 'Draw 1. Search your deck for a Keyboard, show it and put it into your hand. Shuffle your deck.' });
    expect(E.def('keyboard')).toMatchObject({ kind: 'piecie', subtype: 'Gear', cost: 0, number: 5, text: 'Search your deck for a Digital Mosje, show it and put it into your hand. Shuffle your deck.' });
  });
});

describe('the Gamekamer starter deck', () => {
  it('shows the chain: 1 Mouse and 1 Keyboard (Bong Hit Demolition made room), still 30 cards', () => {
    const cards = E.deckList('gamekamer').cards;
    expect([cards.mouse, cards.keyboard, cards['bong-hit-demolition']]).toEqual([1, 1, undefined]);
    expect(Object.values(cards).reduce((a: number, b: any) => a + b, 0)).toBe(30);
  });
});

describe('Mouse: draw 1, fetch a Keyboard', () => {
  it('draws the top card, then you pick a Keyboard (a Digital Mosje is no choice)', () => {
    let s = play(start(['mouse'], ['gym', 'cless-grinder', 'keyboard', 'koksmes']), 'mouse');
    expect(ids(s.players[0].hand)).toEqual(['gym']);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'mouse' });
    expect(s.queue[0].options).toHaveLength(1);
    s = choose(s, s.queue[0].options[0]);
    expect(ids(s.players[0].hand)).toEqual(['gym', 'keyboard']);
    expect(ids(s.players[0].deck).sort()).toEqual(['cless-grinder', 'koksmes']);
    expect(ids(s.players[0].discard)).toEqual(['mouse']);
    expect(log(s)).toMatch(/Mouse finds Keyboard/);
  });
  it('no Keyboard in the deck: it still draws 1, and nothing is asked', () => {
    const s = play(start(['mouse'], ['gym', 'cless-grinder']), 'mouse');
    expect(ids(s.players[0].hand)).toEqual(['gym']);
    expect(s.queue).toHaveLength(0);
    expect(log(s)).toMatch(/Mouse: no Keyboard in the deck/);
  });
  it('the drawn card is the last card or the only Keyboard: no choice left', () => {
    const s = play(start(['mouse'], ['keyboard']), 'mouse');
    expect([ids(s.players[0].hand), s.players[0].deck.length, s.queue.length]).toEqual([['keyboard'], 0, 0]);
  });
  it('an empty deck: you can’t play it', () => {
    const s = start(['mouse'], []);
    expect(E.playInfo(s, 0, s.players[0].hand[0])).toMatchObject({ ok: false, reason: 'Your deck is empty' });
  });
});

describe('Keyboard: fetch a Digital Mosje', () => {
  it('the whole chain in one turn: Mouse, Keyboard, Digital Mosje', () => {
    let s = play(start(['mouse'], ['gym', 'cless-grinder', 'keyboard', 'parkour-west']), 'mouse');
    s = play(choose(s, s.queue[0].options[0]), 'keyboard');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'keyboard' });
    expect(s.queue[0].options).toHaveLength(1);   // only the Digital Mosje
    s = choose(s, s.queue[0].options[0]);
    expect(ids(s.players[0].hand)).toEqual(['gym', 'cless-grinder']);
    expect(log(s)).toMatch(/Keyboard finds/);
  });
});

describe('the bot', () => {
  it('plays Mouse also with a full Bank, and takes the Keyboard', () => {
    let s = start(['mouse'], ['gym', 'keyboard', 'koksmes', 'koksmes', 'koksmes']);
    s.players[0].bench = [JEFF(), JEFF(), JEFF()];
    const a = B.piecieMove(s, 0, null);
    expect(a).toMatchObject({ type: 'play', uid: s.players[0].hand[0].uid });
    s = E.apply(s, a);
    s = E.apply(s, B.next(s, 0));
    expect(ids(s.players[0].hand)).toContain('keyboard');
  });
  it('keeps the last cards of its deck', () => {
    expect(B.piecieMove(start(['mouse'], ['gym', 'keyboard']), 0, null)).toBeNull();
  });
});
