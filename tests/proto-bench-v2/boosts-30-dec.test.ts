// Bench v2 (Gandalf, 30 Dec 2026): stronger Mosjes that stand alone and still underperform: Parkour West, Gandoe (The Cloude Wizard),
// FPS Coert and DJ 80/20. Through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, attack, withDice } from './sets-load.mjs';

const JEFF = (energy: string[] = [], damage = 0) => mos('jeffrey-strongman', energy, damage);
const ab = (s: any, key: string, n = 0) => E.abilities(s, 0).filter((a: any) => a.key === key)[n];
const press = (s: any, key: string, n = 0) => { const a = ab(s, key, n); return E.apply(s, { type: 'ability', uid: a.uid, key, pay: [E.findMos(s, a.uid).mos.energy[0].uid] }); };
const end = (s: any) => E.apply(s, { type: 'endTurn' });
const REST = 'Used last turn: not this turn';

describe('Parkour West', () => {
  const west = (n = 1) => board({ active: JEFF(['P']), bench: Array.from({ length: n }, () => mos('parkour-west', ['P', 'P'])) }, { active: JEFF(['P', 'P', 'P']) });
  it('100 HP, Muurtje Over 50', () => {
    expect(E.def('parkour-west').hp).toBe(100);
    expect(attack(board({ active: mos('parkour-west', ['P', 'P']) }, { active: JEFF() }), 0).players[1].active.damage).toBe(50);
  });
  it('Over Alle Daken always works, without a die', () => {
    const s = withDice([1], () => press(west(), 'alle-daken'));
    expect(s.queue).toHaveLength(0);
    expect(attack(end(s), 1).players[0].active.damage).toBe(0);
  });
  it('not during your next turn, also not with a second Parkour West; the turn after it works again', () => {
    let s = end(end(press(west(2), 'alle-daken')));
    expect([0, 1].map((n) => ab(s, 'alle-daken', n)).map((a: any) => [a.ok, a.reason])).toEqual([[false, REST], [false, REST]]);
    s = end(end(s));
    expect(ab(s, 'alle-daken').ok).toBe(true);
  });
  it('the bot does not save Energy for it while it rests', () => {
    const s = west(); s.players[0].bench[0].energy = [];
    expect(B.wantsPay(s, 0, s.players[0].bench[0])).toBe(true);
    s.players[0].dakenRest = s.turn + 2;
    expect(B.wantsPay(s, 0, s.players[0].bench[0])).toBe(false);
  });
});

describe('Gandoe, The Cloude Wizard', () => {
  const s = () => board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']) }, { active: JEFF() });
  it('120 HP (2 Jan: 30 more than before), Vibe Coded 50, Hocus Pocus 40 for each 4+', () => {
    expect(E.def('gandoe-cloude-wizard').hp).toBe(120);
    expect(attack(s(), 0).players[1].active.damage).toBe(50);
    expect(withDice([4, 6, 1], () => attack(s(), 1)).players[1].active.damage).toBe(80);
  });
});

describe('FPS Coert', () => {
  it('Headshot 50, 70 with a West in play', () => {
    const go = (active: any) => press(board({ active, bench: [mos('fps-coert', ['D'])] }, { active: JEFF() }), 'headshot').players[1].active.damage;
    expect([go(JEFF()), go(mos('parkour-west'))]).toEqual([50, 70]);
  });
});

describe('DJ 80/20', () => {
  it('110 HP, Drop de Beat 40 or 120', () => {
    expect(E.def('dj-8020').hp).toBe(110);
    const s = board({ active: mos('dj-8020', ['C', 'C', 'C']) }, { active: mos('coert-tech-savant') });
    const c = (hits: number) => E.calcAttack(s, s.players[0].active, s.players[1].active, 0, { hits }).total;
    expect([c(1), c(2)]).toEqual([40, 120]);
  });
});

it('the card texts say it', () => {
  const t = (id: string) => JSON.stringify([E.def(id).ability, E.def(id).attacks.map((a: any) => [a.damage, a.text])]);
  expect(t('parkour-west')).toContain("your Active takes no damage from attacks during your opponent's next turn. You can't use Over Alle Daken during your next turn.");
  expect(t('parkour-west')).not.toMatch(/roll/);
  expect(t('gandoe-cloude-wizard')).toContain('"40×","Roll 3 dice. 40 damage for each 4+."');
  expect(t('fps-coert')).toContain("put 50 damage on your opponent's Active. With a West in play: 70 instead.");
  expect(t('dj-8020')).toContain('"40/120","Roll 3 dice. If 2 or more are 4+: 120 damage. Otherwise 40."');
});
