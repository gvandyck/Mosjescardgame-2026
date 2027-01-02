// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const beat = (energy: string[] = [], specials: string[] = []) => { const m = mos('chris-beatmaker', energy); specials.forEach((id, i) => m.energy.push({ uid: 'sp' + i, id })); return m; };
describe('Stepchart: 4 dice, 20 for each 4+ (2 Jan 2027; was 3 dice, 30 each)', () => {
  const text = () => E.def('chris-beatmaker').attacks[0];
  it('the card says so', () => expect([text().damage, text().text]).toEqual(['20×', 'Roll 4 dice. 20 damage for each 4+.']));
  it('1 hit = 20', () => expect(withDice([6, 1, 2, 3], () => attack(board({ active: beat(['C', 'C', 'C']) }, { active: mos('ming-natural') }), 0)).players[1].active.damage).toBe(20));
  it('3 hits = 60', () => expect(withDice([4, 6, 1, 5], () => attack(board({ active: beat(['C', 'C', 'C']) }, { active: mos('ming-natural') }), 0)).players[1].active.damage).toBe(60));
});
describe('Perfect stepchart: every die 4+ = +60', () => {
  const go = (dice: number[], id = 'chris-beatmaker', index = 0) => {
    const m = id === 'chris-beatmaker' ? beat(['C', 'C', 'C'], ['perfect-stepchart']) : mos(id, ['P', 'P', 'P']);
    if (id !== 'chris-beatmaker') m.energy.push({ uid: 'sp0', id: 'perfect-stepchart' });
    const b = board({ active: m }, { active: mos(m.id === 'chris-beatmaker' ? 'ming-natural' : 'jeffrey-strongman', [], -200) });   // no weakness
    return withDice(dice, () => attack(b, index)).players[1].active.damage + 200;
  };
  it('4 of 4 = 80 + 60; 3 of 4 = 60', () => expect([go([4, 5, 6, 4]), go([4, 5, 6, 1])]).toEqual([140, 60]));
  it('Full Combo: only with 5 in a row', () => {
    const i = E.def('chris-widestance').attacks.findIndex((a: any) => a.name === 'Full Combo');
    expect([go([4, 4, 4, 4, 4], 'chris-widestance', i), go([4, 4, 4, 4, 1], 'chris-widestance', i)]).toEqual([180, 100]);
  });
  it('the preview shows it; retreat is not free any more; text', () => {
    const s = board({ active: beat(['C', 'C', 'C'], ['perfect-stepchart']), bench: [JEFF()] }, { active: mos('ming-natural') });
    expect(E.attackInfo(s, 0)[0].calc.range).toEqual([0, 140]);
    expect(E.retreatCost(s.players[0].active)).toBe(1);
    expect(E.def('perfect-stepchart').text).toBe('Attach only to a Chris. While this is attached to him: if every die in his attack roll is 4+, that attack does +60.');
  });
});
describe('Dikke Beat Maken is an ability', () => {
  const start = (deck = ['mouse', 'keyboard']) => board({ active: JEFF(), bench: [beat()], deck }, { active: JEFF() });
  const key = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'dikke-beat-maken');
  const go = (s: any, die: number) => withDice([die], () => E.apply(s, { type: 'ability', uid: key(s).uid, key: 'dikke-beat-maken' }));
  it('4+ draws 1, 3 draws nothing; from de Bank, once per turn, still your turn', () => {
    const hit = go(start(), 4), miss = go(start(), 3);
    expect([hit.players[0].hand.length, miss.players[0].hand.length]).toEqual([1, 0]);
    expect([hit.current, hit.flow, key(hit).ok, key(miss).ok]).toEqual([0, null, false, false]);
  });
  it('off with an empty deck; the card has one attack left', () => {
    expect(key(start([]))).toMatchObject({ ok: false, reason: 'Your deck is empty' });
    expect(E.def('chris-beatmaker').ability).toBe('Dikke Beat Maken. Once during your turn: roll 1 die. 4+: draw 1.');
    expect(E.def('chris-beatmaker').attacks.map((a: any) => a.name)).toEqual(['Stepchart']);
  });
});
