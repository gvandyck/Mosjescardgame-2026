// Seven card changes (Gandalf, 2 Jan 2027: "lets try it! deploy").
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, inst, board } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const hand = (n: number) => Array(n).fill('gym');

describe('Weaker', () => {
  it('Jeffrey, The Strongman holds 2 tools, still for free', () => {
    const d = E.def('jeffrey-strongman');
    expect(d.ability).toBe('Tools you attach to Jeffrey cost 0.');
    expect(E.toolFits(mos('jeffrey-strongman', [], 0, ['koksmes']), inst('boxing-gloves'))).toBe(true);
    expect(E.toolFits(mos('jeffrey-strongman', [], 0, ['koksmes', 'dumbbells']), inst('boxing-gloves'))).toBe(false);
    expect(E.toolCost(board({ active: JEFF() }, { active: JEFF() }), inst('koksmes'), JEFF())).toBe(0);
  });
  it('Youri, The Speedrunner draws from de Bank with 4 cards in hand, not with 5', () => {
    const s = (n: number) => board({ active: JEFF(), bench: [mos('youri-speedrunner')], hand: hand(n) }, { active: JEFF() });
    expect(E.abilityInfo(s(4), 0).ok).toBe(true);
    expect(E.apply(s(4), { type: 'ability' }).players[0].hand).toHaveLength(5);
    expect(E.abilityInfo(s(5), 0)).toMatchObject({ ok: false, reason: 'Only with 4 or fewer cards in your hand' });
    expect(E.def('youri-speedrunner').ability).toContain('4 or fewer cards in your hand');
  });
  it('Yoke & Pedals: +40, a Coert +60', () => {
    const plus = (id: string) => E.calcAttack(board({ active: JEFF() }, { active: JEFF() }), mos(id, [], 0, ['yoke-pedals']), JEFF(), 0).parts.find((x: any) => x[0] === 'Yoke & Pedals')[1];
    expect([plus('cless-grinder'), plus('fps-coert')]).toEqual([40, 60]);
  });
});

describe('Free', () => {
  it.each(['firewall', 'grip-schoenen', 'gekke-vogels', 'blaze-grenade'])('%s costs 0', (id) => expect(E.def(id).cost).toBe(0));
});
