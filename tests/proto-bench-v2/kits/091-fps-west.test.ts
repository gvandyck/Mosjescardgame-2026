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

describe('Minimap: scout (Gandalf, 1 Jan 2027: "love this!")', () => {
  const DECK = ['gym', 'energy-digital', 'koksmes'];
  const at = (on: string, active = 'fps-west', deck = DECK) => board(
    { active: mos(active, ['D'], 0, on === active ? ['minimap'] : []), bench: [mos('fps-coert', [], 0, on === 'fps-coert' ? ['minimap'] : [])], deck }, { active: mos('jeffrey-strongman') });
  const map = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'minimap');
  const use = (s: any) => E.apply(s, { type: 'ability', key: 'minimap', uid: map(s).uid });
  const deck = (s: any) => s.players[0].deck.map((c: any) => c.id);
  it('a free tool for FPS Coert or FPS West, nobody else', () => {
    const s = board({ active: mos('ming-natural'), bench: [mos('fps-coert'), mos('fps-west'), mos('coert-kasteluck')], hand: ['minimap'], deck: DECK }, { active: mos('jeffrey-strongman') });
    const info = E.playInfo(s, 0, s.players[0].hand[0]);
    expect(info.targets).toEqual([s.players[0].bench[0].uid, s.players[0].bench[1].uid]);
    const t = play(s, 'minimap', { target: info.targets[0] });
    expect(t.players[0].bench[0].tools.map((x: any) => x.id)).toEqual(['minimap']);
    expect(map(t).ok).toBe(true);
  });
  it('shows only the top card; pick it and it goes to the bottom', () => {
    const s = use(at('fps-west'));
    expect(s.queue[0]).toMatchObject({ kind: 'minimap', optional: true });
    expect(s.queue[0].options).toEqual([s.players[0].deck[0].uid]);
    const t = choose(s, s.queue[0].options[0]);
    expect(deck(t)).toEqual(['energy-digital', 'koksmes', 'gym']);
    expect(log(t)).toMatch(/Minimap: .* puts it on the bottom/);
  });
  it('or leave it, also from de Bank', () => {
    expect(deck(choose(use(at('fps-coert', 'jeffrey-strongman')), null))).toEqual(DECK);
  });
  it('once each turn, also with two Minimaps, and back next turn', () => {
    const t = choose(use(at('fps-west')), null); t.players[0].bench[0].tools.push({ uid: 'x2', id: 'minimap' });
    expect(E.abilities(t, 0).filter((a: any) => a.key === 'minimap')).toHaveLength(1);
    expect(map(t).reason).toBe('Already used this turn');
    t.turn += 2; expect(map(t).ok).toBe(true);
  });
  it('off with an empty deck, and gone without the tool', () => {
    expect(map(at('fps-west', 'fps-west', [])).reason).toBe('Your deck is empty');
    expect(map(at('nobody'))).toBeUndefined();
  });
  it('the bot uses it and answers', () => {
    const s = at('fps-west');
    expect(B.next(s, 0)).toMatchObject({ type: 'ability', key: 'minimap' });
    expect(B.next(use(s), 0)).toMatchObject({ type: 'choose' });
  });
});
