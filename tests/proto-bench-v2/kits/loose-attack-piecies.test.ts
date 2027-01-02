// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

const text = (id: string) => E.def(id).text;
const mine = (hand: string[], energy = ['P', 'P']) => ({ active: mos('alyssa-bulldozer', energy), hand });
const pay = (s: any, n: number) => s.players[0].active.energy.slice(0, n).map((e: any) => e.uid);
const info = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]);

describe('Harde Didde: 20 HP or less left (2 Jan 2027; was 60)', () => {
  it('20 is in, 30 is not', () => {
    const s = board(mine(['harde-didde']), { active: mos('jeffrey-strongman', [], 100), bench: [mos('gandoe-destroyer', [], E.def('gandoe-destroyer').hp - 30)] });   // 20 and 30 HP left
    expect(info(s).targets).toEqual([s.players[1].active.uid]);
    expect(play(s, 'harde-didde', { target: s.players[1].active.uid, pay: pay(s, 1) }).players[0].ko).toHaveLength(1);
    expect(text('harde-didde')).toBe('Target 1 opponent Mosje with 20 HP or less left. It is Knocked Out.');
  });
});
describe('Kleine Taks: free, 30 on any of their Mosjes', () => {
  it('the Active too, also with nobody on their Bank', () => {
    const s = board(mine(['kleine-taks']), { active: mos('jeffrey-strongman') });
    expect(play(s, 'kleine-taks', { target: s.players[1].active.uid }).players[1].active.damage).toBe(30);
    expect(text('kleine-taks')).toBe("Put 30 damage on one of your opponent's Mosjes.");
  });
  it('Zo is Natuur: only the Active', () => {
    const s = board(mine(['kleine-taks']), { active: mos('jeffrey-strongman'), bench: [mos('ming-natural')] }, { place: { uid: 'z', id: 'zo-is-natuur', owner: 1 } });
    expect(info(s).targets).toEqual([s.players[1].active.uid]);
  });
  it('the bot does not spend it on an Active its attack Knocks Out anyway', () => {
    const s = board(mine(['kleine-taks'], ['P', 'P', 'P', 'P']), { active: mos('jeffrey-strongman', [], 100), bench: [mos('ming-natural', [], 40)] });
    expect(B.piecieMove(s, 0)).toMatchObject({ target: s.players[1].bench[0].uid });
  });
});
describe('Dikke Taks: 50 on each', () => {
  it('50, 50 and draw 1', () => {
    const s = board(mine(['dikke-taks', 'gym']), { active: mos('jeffrey-strongman'), bench: [mos('ming-natural')] });
    const t = play(s, 'dikke-taks', { pay: pay(s, 1) });
    expect([t.players[1].active.damage, t.players[1].bench[0].damage, t.players[0].hand.length]).toEqual([50, 50, 1]);
    expect(text('dikke-taks')).toBe("Discard 1 card from your hand to play this. Put 50 damage on each of your opponent's Mosjes. Draw 1.");
  });
});
describe('Pot of Weed: draw 3', () => {
  it('draws 3', () => {
    const s = board(mine(['pot-of-weed', 'gym']), { active: mos('jeffrey-strongman') });
    expect(play(s, 'pot-of-weed').players[0].hand).toHaveLength(3);
    expect(text('pot-of-weed')).toBe('Discard 1 card from your hand to play this. Draw 3.');
  });
});
