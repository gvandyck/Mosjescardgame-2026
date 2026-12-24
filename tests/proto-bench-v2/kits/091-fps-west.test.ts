// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('FPS West: Flank and Minimap', () => {
  const field = (hand: string[] = []) => board({ active: mos('fps-west', ['D', 'D', 'D']), bench: [mos('fps-coert')], hand },
    { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner', [], 0, ['youris-beta']), mos('ming-natural')] });
  const info = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]);
  it('Flank: 20 on de Bank', () => {
    const s = field(), f = attack(s, 0, { target: s.players[1].bench[0].uid });
    expect(f.players[1].bench[0].damage).toBe(20);
    expect(E.def('fps-west').attacks[0].text).toBe("Also put 20 damage on one of your opponent's Mosjes on de Bank.");
  });
  it('Minimap: the Mosje you pick on their Bank becomes their Active', () => {
    let s = field(['minimap']);
    expect(info(s)).toMatchObject({ ok: true, targetSide: 'opp', targets: s.players[1].bench.map((m: any) => m.uid) });
    s.players[1].active.oleOn = 9;
    s = play(s, 'minimap', { target: s.players[1].bench[1].uid });
    expect([s.players[1].active.id, s.players[1].bench.map((m: any) => m.id)]).toEqual(['ming-natural', ['youri-speedrunner', 'jeffrey-strongman']]);
    expect(s.players[1].bench[1].oleOn).toBe(-1);   // leaving the Active spot ends a lock
    expect(s.players[1].hand).toHaveLength(0);
    expect(log(s)).toMatch(/Minimap: .*Ming.* becomes the Active/);
  });
  it('a Youri with Youri’s Beta that is pulled up draws 1 for its owner', () => {
    const s = field(['minimap']);
    expect(play(s, 'minimap', { target: s.players[1].bench[0].uid }).players[1].hand).toHaveLength(1);
  });
  it('off with nobody on their Bank, with Afblijven! and without a West and a Coert', () => {
    const empty = field(['minimap']); empty.players[1].bench = [];
    expect(info(empty).reason).toBe('Your opponent has no Mosjes on de Bank');
    const safe = field(['minimap']); safe.players[1].handsOffUntil = safe.turn;
    expect(info(safe).reason).toMatch(/Afblijven!/);
    const alone = field(['minimap']); alone.players[0].bench = [];
    expect(info(alone).reason).toBe('Play only with a West and a Coert in play');
  });
  it('the bot pulls up a Mosje it can Knock Out, and leaves an Active it Knocks Out anyway', () => {
    const s = field(['minimap']); s.players[1].bench[0] = mos('gandoe-destroyer'); s.players[1].bench[1].damage = 20;   // Ming is weak to Digital: Knocked Out, Gandoe is not
    expect(B.piecieMove(s, 0)).toMatchObject({ type: 'play', target: s.players[1].bench[1].uid });
    s.players[1].active.damage = E.maxHp(s.players[1].active) - 90;   // Rush A 60 + 30 (Coert): exactly enough
    expect(B.piecieMove(s, 0)).toBeNull();
  });
});
