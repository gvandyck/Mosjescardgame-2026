// Bench v2: Call of the Welloes (Gandalf, 2 Jan 2027: "return a mosje from welloe pile and attach this card to it - destroy both
// cards when either card gets destroyed", a wink to Call of the Haunted). A tool, cost 2: one of your Knocked Out Mosjes comes back
// from your opponent's Knock Out row onto your Bank, fresh, with this card on it. The two are linked.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, inst, play, pass, choose, deck, log } from './sets-load.mjs';

const ids = (zone: any[]) => zone.map((c: any) => c.id);
const fallen = (id = 'youri-speedrunner') => { const c = inst(id); return { uid: c.uid, id: c.id, finish: undefined }; };
function start(p0: any = {}, p1: any = {}) {
  const s = board({ active: mos('ming-natural', ['C', 'C']), hand: ['call-of-the-welloes'], ...p0 },
    { active: mos('gandoe-destroyer', ['P']), hand: ['bong-hit-demolition'], ...p1 });
  s.players[1].ko = [fallen()];
  return s;
}
/* Play it, nobody answers, pick the Mosje. */
function called(p0: any = {}, p1: any = {}) {
  let s = play(start(p0, p1), 'call-of-the-welloes');
  while (s.queue[0] && s.queue[0].type === 'respond') s = pass(s);
  expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'call-of-the-welloes', player: 0 });
  return choose(s, s.queue[0].options[0]);
}

describe('Call of the Welloes', () => {
  it('the card: a tool that costs 2', () => {
    const d = deck.cards.find((c: any) => c.id === 'call-of-the-welloes');
    expect(d).toMatchObject({ kind: 'piecie', cost: 2, name: 'Call of the Welloes' });
    expect(E.isTool(d)).toBe(true);
    expect(d.flavour).toBeUndefined();
  });
  it('your Knocked Out Mosje comes back onto your Bank, fresh, with the card on it; they lose that Knock Out', () => {
    const s = called();
    const back = s.players[0].bench[0];
    expect(back).toMatchObject({ id: 'youri-speedrunner', damage: 0 });
    expect(back.energy).toHaveLength(0);
    expect(ids(back.tools)).toEqual(['call-of-the-welloes']);
    expect(s.players[1].ko).toHaveLength(0);
    expect(s.players[0].active.energy).toHaveLength(0);
    expect(ids(s.players[0].discard)).not.toContain('call-of-the-welloes');
    expect(log(s)).toMatch(/Call of the Welloes: Youri.*comes back/);
  });
  it('no Knocked Out Mosje of yours, or a full Bank: you can’t play it, and it says why', () => {
    const none = start(); none.players[1].ko = [];
    expect(E.playInfo(none, 0, none.players[0].hand[0])).toMatchObject({ ok: false, reason: 'None of your Mosjes is Knocked Out' });
    const full = start({ bench: [mos('tuk-healing-spirit'), mos('tuk-healing-spirit'), mos('tuk-healing-spirit')] });
    expect(E.playInfo(full, 0, full.players[0].hand[0])).toMatchObject({ ok: false, reason: 'De Bank is full' });
  });
  it('the card is destroyed (Bong Hit Demolition): the Mosje is Knocked Out again', () => {
    let s = E.apply(called(), { type: 'endTurn' });
    while (s.queue.length) s = pass(s);
    expect(s.current).toBe(1);
    const back = s.players[0].bench[0];
    s = play(s, 'bong-hit-demolition', { target: back.uid, toolUid: back.tools[0].uid });
    while (s.queue[0] && s.queue[0].type === 'respond') s = pass(s);
    expect(s.players[0].bench).toHaveLength(0);
    expect(ids(s.players[1].ko)).toEqual(['youri-speedrunner']);
    expect(ids(s.players[0].discard)).toContain('call-of-the-welloes');
    expect(log(s)).toMatch(/Call of the Welloes is gone/);
  });
  it('the Mosje is Knocked Out: the card goes to the discard pile with it', () => {
    const s = called();
    s.players[0].bench[0].damage = 999;
    E.checkKOs(s);
    expect(s.players[0].bench).toHaveLength(0);
    expect(ids(s.players[0].discard)).toContain('call-of-the-welloes');
    expect(ids(s.players[1].ko)).toEqual(['youri-speedrunner']);
  });
  it('De Belt can’t take it: it fits no other Mosje', () => {
    const s = called();
    const card = s.players[0].bench[0].tools[0];
    expect(E.toolFits(s.players[1].active, card)).toBe(false);
    expect(E.toolFits(s.players[0].active, card)).toBe(false);
  });
});
