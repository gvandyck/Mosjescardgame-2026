// Bench v2: a card that costs a card from your hand (Gandalf, 2 Jan 2027: "throw away 1 card from your hand to activate", because
// there is never enough Energy). First card: Dikke Jonko, 1 Energy and 1 card (was 2 Energy). deck.json "discardCost".
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, handUid, attack, log } from './sets-load.mjs';

const ids = (zone: any[]) => zone.map((c: any) => c.id);
const jonko = (hand: string[], energy = ['C']) => {
  const m = mos('ming-natural', energy, 70);
  return board({ active: m, hand, deck: ['energy-creative', 'affoe'] }, { active: mos('ming-natural') });
};
const act = (s: any, extra = {}) => ({ type: 'play', uid: handUid(s, 0, 'dikke-jonko'), target: s.players[0].active.uid, pay: [], ...extra });

describe('Dikke Jonko costs 1 Energy and 1 card from your hand', () => {
  it('the card you pick goes to the discard pile, the other stays, and the heal and the search happen', () => {
    const s = jonko(['dikke-jonko', 'gym', 'protein-shake']);
    const t = E.apply(s, act(s, { toss: [handUid(s, 0, 'gym')] }));
    expect(t.players[0].active.damage).toBe(10);
    expect(t.players[0].active.energy).toHaveLength(0);
    expect(ids(t.players[0].hand)).toEqual(['protein-shake']);
    expect(ids(t.players[0].discard)).toEqual(expect.arrayContaining(['gym', 'energy-creative']));
    expect(t.queue[0]).toMatchObject({ type: 'choose', kind: 'dikke-jonko' });
    expect(log(t)).toMatch(/discards Gym to play Dikke Jonko/);
  });
  it('playInfo says which cards can go: every other card, never Dikke Jonko itself', () => {
    const s = jonko(['dikke-jonko', 'gym', 'dikke-jonko']);
    const c = s.players[0].hand[0];
    expect(E.playInfo(s, 0, c)).toMatchObject({ ok: true, cost: 1, discard: 1, discardFrom: [s.players[0].hand[1].uid, s.players[0].hand[2].uid] });
  });
  it('no other card in hand: you can’t play it, and it says why', () => {
    const s = jonko(['dikke-jonko']);
    expect(E.playInfo(s, 0, s.players[0].hand[0])).toMatchObject({ ok: false, reason: 'Needs another card in your hand to discard' });
    expect(() => E.apply(s, act(s))).toThrow(/another card/);
  });
  it('no Energy attached: you can’t play it', () => {
    const s = jonko(['dikke-jonko', 'gym'], []);
    expect(E.playInfo(s, 0, s.players[0].hand[0])).toMatchObject({ ok: false, reason: 'Needs 1 attached Energy to discard' });
  });
  it('not picked with more than one choice, itself, or a card twice: refused, and nothing is paid', () => {
    const s = jonko(['dikke-jonko', 'gym', 'protein-shake']), gym = handUid(s, 0, 'gym');
    [undefined, [], [handUid(s, 0, 'dikke-jonko')], ['nope'], [gym, gym], [gym, handUid(s, 0, 'protein-shake')]].forEach((toss) =>
      expect(() => E.apply(s, act(s, { toss }))).toThrow('Pick 1 card from your hand to discard'));
    expect(s.players[0].active.energy).toHaveLength(1);
    expect(s.players[0].hand).toHaveLength(3);
  });
  it('one way to pay is paid by itself, like Energy', () => {
    const s = jonko(['dikke-jonko', 'gym']);
    expect(ids(E.apply(s, act(s)).players[0].discard)).toContain('gym');
  });
  it('a card without the extra cost asks for nothing', () => {
    const s = jonko(['affoe', 'gym']);
    expect(E.playInfo(s, 0, s.players[0].hand[0]).discard).toBeUndefined();
  });
});

describe('Bodyguard costs no Energy, only 1 card from your hand (Gandalf, 2 Jan 2027; was 1 Energy)', () => {
  const hit = (hand: string[]) => attack(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) },
    { active: mos('youri-speedrunner'), bench: [mos('michelle-iron-tuk')], hand }), 1);
  const use = (s: any, extra = {}) => ({ type: 'respond', use: 'bodyguard', pay: [], target: s.players[1].bench[0].uid, ...extra });
  it('the card', () => {
    expect([E.def('bodyguard').cost, E.def('bodyguard').discardCost]).toEqual([0, 1]);
    expect(E.def('bodyguard').text).toBe("Discard 1 card from your hand to play this. When an opponent's Mosje attacks: switch your Active with one of your Mosjes on de Bank. The new Active takes the attack.");
  });
  it('without any Energy in play: the picked card goes, the Mosje on de Bank takes the attack', () => {
    const s = hit(['bodyguard', 'gym', 'protein-shake']);
    expect(E.reactInfo(s).options[0]).toMatchObject({ id: 'bodyguard', cost: 0, discard: 1 });
    const t = E.apply(s, use(s, { toss: [handUid(s, 1, 'gym')] }));
    expect(t.players[1].active.id).toBe('michelle-iron-tuk');
    expect(t.players[1].active.damage).toBeGreaterThan(0);
    expect(ids(t.players[1].hand)).not.toContain('gym');
    expect(ids(t.players[1].discard)).toEqual(expect.arrayContaining(['gym', 'bodyguard']));
  });
  it('as your last card it is not offered', () => {
    expect(hit(['bodyguard']).queue.some((q: any) => q.type === 'react')).toBe(false);
  });
  it('no card picked: refused, and the question stays open', () => {
    const s = hit(['bodyguard', 'gym', 'protein-shake']);
    expect(() => E.applyTo(s, use(s))).toThrow('Pick 1 card from your hand to discard');
    expect(s.queue[0].type).toBe('react');
    expect(s.players[1].hand).toHaveLength(3);
  });
  it('the bot can play every answer it lists, and its own', () => {
    const s = hit(['bodyguard', 'gym', 'protein-shake']);
    B.moves(s, 1).concat([B.answer(s, 1)]).forEach((a: any) => expect(() => E.apply(s, a)).not.toThrow());
  });
});

describe('Thuiszorg costs no Energy, only 1 card from your hand (Gandalf, 2 Jan 2027; was 1 Energy)', () => {
  const hurt = (damage: number, hand: string[]) => attack(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) },
    { active: mos('michelle-iron-tuk', [], damage), hand }), 0);
  it('a Michelle without Energy heals 60, the picked card goes', () => {
    const s = hurt(60, ['thuiszorg', 'gym', 'protein-shake']), was = s.players[1].active.damage;
    const t = E.apply(s, { type: 'respond', use: 'thuiszorg', pay: [], toss: [handUid(s, 1, 'gym')] });
    expect(t.players[1].active.damage).toBe(was - 60);
    expect(ids(t.players[1].discard)).toEqual(expect.arrayContaining(['gym', 'thuiszorg']));
  });
  it('as your last card it is not offered', () => {
    expect(hurt(60, ['thuiszorg']).queue.some((q: any) => q.type === 'react')).toBe(false);
  });
  it('the bot keeps it for real damage, not for a scratch', () => {
    const big = hurt(60, ['thuiszorg', 'gym', 'protein-shake']), small = hurt(0, ['thuiszorg', 'gym', 'protein-shake']);
    expect(B.answer(big, 1)).toMatchObject({ use: 'thuiszorg', toss: [handUid(big, 1, 'gym')] });
    expect(B.answer(small, 1)).toMatchObject({ use: false });
  });
});

describe('the bot pays it too', () => {
  it('plays it on a hurt Mosje and gives up a card it can’t use, not its Energy', () => {
    const s = jonko(['energy-creative', 'dikke-jonko', 'roast-boekje', 'protein-shake'], ['C', 'C', 'C', 'C']);
    s.players[0].active.energyAttached = true;
    const a = B.piecieMove(s, 0);
    expect(a).toMatchObject({ type: 'play', uid: handUid(s, 0, 'dikke-jonko'), toss: [handUid(s, 0, 'roast-boekje')] });   // no Binti in play
    expect(() => E.apply(s, a)).not.toThrow();
  });
  it('every move the thinking bot lists can really be played', () => {
    const s = jonko(['dikke-jonko', 'gym', 'protein-shake', 'energy-creative']);
    const list = B.moves(s, 0).filter((a: any) => a.uid === handUid(s, 0, 'dikke-jonko'));
    expect(list.length).toBeGreaterThan(0);
    list.forEach((a: any) => expect(() => E.apply(s, a)).not.toThrow());
  });
});

describe('Three more (Gandalf, 2 Jan 2027: "lets try it! deploy")', () => {
  it.each([['pot-of-weed', 0], ['nog-niet-klaar', 1], ['dikke-taks', 1]])('%s costs %i Energy and 1 card', (id, cost) => {
    expect([E.def(id).cost, E.def(id).discardCost]).toEqual([cost, 1]);
    expect(E.def(id).text).toMatch(/^Discard 1 card from your hand to play this\. /);
  });
  it('Pot of Weed without any Energy in play: the picked card goes, 3 come', () => {
    const s = board({ active: mos('ming-natural'), hand: ['pot-of-weed', 'gym', 'protein-shake'], deck: ['affoe', 'affoe', 'affoe', 'affoe'] }, { active: mos('ming-natural') });
    const t = E.apply(s, { type: 'play', uid: handUid(s, 0, 'pot-of-weed'), pay: [], toss: [handUid(s, 0, 'gym')] });
    expect(ids(t.players[0].hand)).toEqual(['protein-shake', 'affoe', 'affoe', 'affoe']);
    expect(ids(t.players[0].discard)).toContain('gym');
  });
  it('Nog Niet Klaar as your last card is not offered: the Mosje is Knocked Out', () => {
    const s = attack(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('gandoe-destroyer', ['P', 'P'], 100), bench: [mos('ming-natural')], hand: ['nog-niet-klaar'] }), 1);
    expect(s.players[0].ko).toHaveLength(1);
  });
});
