// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('FPS West: Flank and Minimap', () => {
  const field = (hand: string[] = []) => board({ active: mos('fps-west', ['D', 'D', 'D']), bench: [mos('fps-coert')], hand },
    { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner', [], 0, ['youris-beta']), mos('ming-natural')] });
  const info = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]);
  it('Flank: 30 on de Bank', () => {
    const s = field(), f = attack(s, 0, { target: s.players[1].bench[0].uid });
    expect(f.players[1].bench[0].damage).toBe(30);
    expect(E.def('fps-west').attacks[0].text).toBe("Also put 30 damage on one of your opponent's Mosjes on de Bank.");
  });
  it('FX.switchOpp: their Mosje moves up, a lock ends, and Youri’s Beta draws for its owner', () => {
    const s = field(); s.players[1].active.oleOn = 9;
    E.FX.switchOpp(s, 0, s.players[1].bench[0].uid, 'Test');
    expect([s.players[1].active.id, s.players[1].bench[0].oleOn, s.players[1].hand.length]).toEqual(['youri-speedrunner', -1, 1]);
  });
  it('the bot plays Night Vision for the extra card, also when they hold only 1 card', () => {
    const at = (bench: any[]) => board({ active: mos('fps-west'), bench, hand: ['night-vision'], deck: Array(8).fill('gym') }, { active: mos('jeffrey-strongman'), hand: ['gym'] });
    expect(B.piecieMove(at([mos('fps-coert')]), 0)).toMatchObject({ type: 'play' });
    expect(B.piecieMove(at([]), 0)).toBeNull();
  });
});

describe('Minimap: a free switch every 2 turns (Gandalf, 1 Jan 2027)', () => {
  const at = (on: string, active = 'fps-west', bench = ['fps-coert', 'ming-natural']) => board(
    { active: mos(active, ['D'], 0, on === active ? ['minimap'] : []), bench: bench.map((b) => mos(b, [], 0, on === b ? ['minimap'] : [])) }, { active: mos('jeffrey-strongman') });
  const map = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'minimap');
  const use = (s: any, i: number) => E.apply(s, { type: 'ability', key: 'minimap', uid: map(s).uid, target: s.players[0].bench[i].uid });
  it('a free tool for FPS Coert or FPS West, nobody else', () => {
    const s = board({ active: mos('ming-natural'), bench: [mos('fps-coert'), mos('fps-west'), mos('coert-kasteluck')], hand: ['minimap'] }, { active: mos('jeffrey-strongman') });
    const info = E.playInfo(s, 0, s.players[0].hand[0]);
    expect(info.targets).toEqual([s.players[0].bench[0].uid, s.players[0].bench[1].uid]);
    const t = play(s, 'minimap', { target: info.targets[0] });
    expect(t.players[0].bench[0].tools.map((x: any) => x.id)).toEqual(['minimap']);
    expect(map(t).ok).toBe(true);
  });
  it('the one you pick moves up, no Energy, and you can still retreat', () => {
    const s = at('fps-west'), t = use(s, 1);
    expect([t.players[0].active.id, t.players[0].bench.map((m: any) => m.id)]).toEqual(['ming-natural', ['fps-coert', 'fps-west']]);
    expect(t.players[0].bench[1].energy).toHaveLength(1);
    expect(t.players[0].retreated).toBeFalsy();
    expect(log(t)).toMatch(/Minimap: .* for free/);
  });
  it('works from de Bank, also for an Active that can’t retreat', () => {
    const s = at('fps-coert', 'jeffrey-strongman'); s.players[0].active.cantRetreatOn = s.turn;
    expect(use(s, 1).players[0].active.id).toBe('ming-natural');
  });
  it('used: off this turn and your next one, back the turn after, also with two Minimaps', () => {
    const t = use(at('fps-west'), 0); t.players[0].active.tools.push({ uid: 'x2', id: 'minimap' });
    expect(E.abilities(t, 0).filter((a: any) => a.key === 'minimap')).toHaveLength(1);
    expect(map(t).reason).toBe('Already used this turn');
    t.turn += 2; expect(map(t).reason).toBe('Used last turn: not this turn');
    t.turn += 2; expect(map(t).ok).toBe(true);
  });
  it('off with nobody on de Bank, and gone without the tool', () => {
    expect(map(at('fps-west', 'fps-west', [])).reason).toBe('Nobody on de Bank');
    expect(map(at('nobody'))).toBeUndefined();
  });
  it('the bot switches a nearly Knocked Out Active away for free, and stays when the Active is best', () => {
    const s = at('fps-west'); s.players[0].active.energy = []; s.players[0].active.damage = E.maxHp(s.players[0].active) - 10;
    s.players[1].active = mos('jeffrey-strongman', ['P', 'P', 'P']);
    expect(B.next(s, 0)).toMatchObject({ type: 'ability', key: 'minimap' });
    const g = board({ active: mos('fps-west', ['D', 'D', 'D'], 0, ['minimap']), bench: [mos('ming-natural')] }, { active: mos('jeffrey-strongman') });
    expect(B.next(g, 0)).toMatchObject({ type: 'attack' });
  });
});
