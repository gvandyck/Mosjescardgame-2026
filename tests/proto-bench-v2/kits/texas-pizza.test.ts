// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

/* Gandalf, 24 Dec: "your mosje takes 1 turn off from attacking", "Heal 90 - fully heal your mosje if Coert or Gandoe". */
describe('Texas Pizza: 90, all damage from a Coert or a Gandoe, and no attack this turn', () => {
  const eat = (id: string, damage: number, tools: string[] = []) => {
    const s = board({ active: mos(id, ['P', 'P', 'P', 'D', 'D'], damage, tools), bench: [mos('alyssa-bulldozer')], hand: ['texas-pizza'] }, { active: mos('jeffrey-strongman') });
    return play(s, 'texas-pizza', { target: s.players[0].active.uid });
  };
  it('90 on most; everything on a Coert or a Gandoe (DJ 80/20 too)', () => {
    expect(eat('jeffrey-strongman', 110).players[0].active.damage).toBe(20);
    ['coert-tech-savant', 'gandoe-destroyer', 'dj-8020'].forEach((id) => expect(eat(id, 130, ['dumbbells', 'dumbbells']).players[0].active.damage, id).toBe(0));
    expect(E.def('texas-pizza').text).toBe("Remove 90 damage from one of your Mosjes. If it is a Coert or a Gandoe, remove all damage from it instead. It can't attack this turn.");
  });
  it('who ate can’t attack this turn, and can again on the next one', () => {
    let s = eat('gandoe-destroyer', 50);
    expect(E.attackInfo(s, 0).map((x: any) => x.reason)).toEqual(['Texas Pizza: can’t attack this turn', 'Texas Pizza: can’t attack this turn']);
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);
  });
  it('eaten on de Bank: the Active still attacks, but the eater can’t after moving up', () => {
    let s = board({ active: mos('youri-speedrunner', ['D']), bench: [mos('gandoe-destroyer', ['P', 'P', 'P'], 60)], hand: ['texas-pizza'] }, { active: mos('jeffrey-strongman') });
    s = play(s, 'texas-pizza', { target: s.players[0].bench[0].uid });
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);
    s = E.apply(s, { type: 'retreat', target: s.players[0].bench[0].uid, pay: [] });
    expect(E.attackInfo(s, 0)[0].ok).toBe(false);
  });
  it('it does not end a Tikker, and an energy drink does not help who ate', () => {
    let s = board({ active: mos('gandoe-destroyer', ['P'], 100), hand: ['tikker', 'texas-pizza', 'rebouleh'], }, { active: mos('jeffrey-strongman') });
    s.players[0].active.damage = 100; s.players[0].active.tiredOn = s.turn + 2;
    s = play(s, 'texas-pizza', { target: s.players[0].active.uid });
    expect(s.players[0].active.tiredOn).toBe(s.turn + 2);
    expect(E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === 'rebouleh')).ok).toBe(false);
  });
  it('the bot feeds a hurt Mosje on de Bank, and does not give up its attack for a small heal', () => {
    const go = (active: any, bench: any[]) => { let s = board({ active, bench, hand: ['texas-pizza'] }, { active: mos('jeffrey-strongman'), bench: [mos('ming-natural')] }); const did: string[] = []; for (let i = 0; i < 12 && s.current === 0 && s.phase !== 'over'; i++) { const a = B.next(s, 0) || { type: 'endTurn' }; did.push(a.type); s = E.apply(s, a); } return { s, did }; };
    const bank = go(mos('gandoe-destroyer', ['P', 'P', 'P', 'P']), [mos('coert-tech-savant', [], 80)]);
    expect([bank.did.includes('play'), bank.did.includes('attack')]).toEqual([true, true]);
    expect(go(mos('gandoe-destroyer', ['P', 'P', 'P', 'P'], 60), []).did).not.toContain('play');
  });
});
describe('Protein Shake', () => {
  it('only for a Physical Mosje, as the card says', () => {
    const s = board({ active: mos('coert-tech-savant', [], 50), bench: [mos('gandoe-destroyer', [], 50)], hand: ['protein-shake'] }, { active: mos('jeffrey-strongman') });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
  });
});
