// Bench v2 (Gandalf, 25 Dec 2026): Jeffrey, The Silent Gambler gets luck: the ability Shady Dice, and a real Dubbel of Niks.
// Through the real engine, dice forced.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, respond, withDice, log } from '../sets-load.mjs';

const ID = 'jeffrey-silent-gambler';
const DR = (energy: string[] = []) => mos('ronald-dr-phill-osoof', energy, -300);   // Creative: no weakness; plenty of HP
const taken = (s: any) => s.players[1].active.damage + 300;
const go = (s: any, roll: boolean, dice: number[] = [1]) => withDice(dice, () => E.apply(s, { type: 'double', roll }));

describe('Shady Dice: each 3 you roll counts as a 4', () => {
  const DJ = () => mos('dj-8020', ['C', 'C', 'C']);
  const drop = (dice: number[], bench: any[], foeBench: any[] = []) => {
    const b = board({ active: DJ(), bench }, { active: DR(), bench: foeBench });   // outside withDice: a new game rolls for who starts
    const s = withDice(dice, () => attack(b, 0));
    return E.apply(s, { type: 'reroll', die: null });   // DJ keeps his dice
  };
  it('card text', () => expect(E.def(ID).ability).toBe('Shady Dice. Each 3 you roll counts as a 4.'));
  it('from de Bank, for your whole team: 3 · 3 · 1 is 2 hits', () => {
    expect(taken(drop([3, 3, 1], [mos(ID)]))).toBe(120);
    expect(taken(drop([3, 3, 1], []))).toBe(40);
    expect(taken(drop([2, 2, 1], [mos(ID)]))).toBe(40);
  });
  it('only your own dice, not theirs', () => expect(taken(drop([3, 3, 1], [], [mos(ID)]))).toBe(40));
  it('the log says why a 3 is a hit, and only then', () => {
    expect(log(drop([3, 3, 1], [mos(ID)]))).toMatch(/3 · 3 · 1\. Shady Dice: a 3 counts as a 4\./);
    expect(log(drop([5, 2, 1], [mos(ID)]))).not.toMatch(/Shady/);
  });
  it('a die rolled again that shows a 3 counts too', () => {
    const b = board({ active: DJ(), bench: [mos(ID)] }, { active: DR() });
    let s = withDice([5, 2, 1], () => attack(b, 0));
    s = withDice([3], () => E.apply(s, { type: 'reroll', die: 1 }));
    expect(taken(s)).toBe(120);
  });
  it('Full Combo rolls on after a 3', () => {
    const combo = (bench: any[]) => { const b = board({ active: mos('chris-widestance', ['P', 'P']), bench }, { active: DR() }); return withDice([5, 3, 4, 1], () => attack(b, 0)); };
    expect(log(combo([mos(ID)]))).toMatch(/5 · 3 · 4 · 1/);
    expect(taken(combo([mos(ID)])) - taken(combo([]))).toBe(40);   // 3 hits, not 1
  });
  it('a Piecie’s die: Straffoe heals on a 3; Kan het?! still needs a 5', () => {
    const roll = (id: string, bench: any[]) => { const s = board({ active: mos('jeffrey-strongman', [], 50), bench, hand: [id] }, { active: DR() }); return withDice([3], () => play(s, id, { target: s.players[0].active.uid })).players[0].active.damage; };
    expect([roll('straffoe', []), roll('straffoe', [mos(ID)])]).toEqual([60, 10]);
    expect(roll('kan-het', [mos(ID)])).toBe(60);
  });
  it('the bot counts with it: DJ’s 120 goes from 50% to 74%', () => {
    const dmg = (bench: any[]) => { const s = board({ active: DJ(), bench }, { active: DR() }); return B.outlook(s, 0, s.players[0].active, s.players[1].active, 0).dmg; };
    expect(dmg([])).toBeCloseTo(80);
    expect(dmg([mos(ID)])).toBeCloseTo(40 + 80 * 20 / 27);
  });
});

describe('Dubbel of Niks', () => {
  const start = (me: any = {}, foe: any = {}) => attack(board({ active: mos(ID, ['C', 'C'], 0, me.tools || []), hand: me.hand || [], bench: me.bench || [] }, { active: foe.active || DR(['C']), hand: foe.hand || [] }), 1);
  it('card text: 30, same cost', () => {
    expect(E.def(ID).attacks[1]).toEqual({ name: 'Dubbel of Niks', cost: ['C', '*'], damage: 30, text: 'You may roll 1 die, up to 2 times. 4+: double this damage. 3 or lower: this attack does 0 and you stop.' });
  });
  it('asks first; stopping right away does 30 and rolls nothing', () => {
    let s = start();
    expect(s.queue[0]).toMatchObject({ type: 'double', player: 0 });
    s = go(s, false);
    expect(taken(s)).toBe(30);
    expect(s.current).toBe(1);
    expect(log(s)).not.toMatch(/die:/);
  });
  it('a hit makes it 60, and you may stop there', () => {
    let s = go(start(), true, [4]);
    expect(s.queue[0]).toMatchObject({ type: 'double' });
    s = go(s, false);
    expect(taken(s)).toBe(60);
  });
  it('two hits make it 120, then it lands by itself', () => {
    const s = go(go(start(), true, [4]), true, [6]);
    expect(s.queue).toEqual([]);
    expect(taken(s)).toBe(120);
  });
  it('a miss does 0 and stops, on the first or the second roll', () => {
    const one = go(start(), true, [1]), two = go(go(start(), true, [5]), true, [2]);
    expect([taken(one), taken(two), one.current, two.current]).toEqual([0, 0, 1, 1]);
  });
  it('his own Shady Dice: a 3 doubles', () => expect(taken(go(go(start(), true, [3]), true, [3]))).toBe(120));
  it('only the 30 doubles, boosts go on top; a miss loses them too', () => {
    const tools = ['koksmes'], plus = taken(go(start({ tools }), false)) - 30;
    expect(plus).toBeGreaterThan(0);
    expect(taken(go(go(start({ tools }), true, [4]), true, [4]))).toBe(120 + plus);
    expect(taken(go(start({ tools }), true, [1]))).toBe(0);
  });
  it('no longer discards their Energy', () => expect(go(start(), false).players[1].active.energy).toHaveLength(1));
  it('Lucky Cóin saves a miss', () => {
    let s = respond(go(start({ hand: ['lucky-coin'] }), true, [1]), 'lucky-coin');
    s = withDice([6], () => E.apply(s, { type: 'reroll', die: 0 }));
    expect(taken(go(s, false))).toBe(60);
  });
  it('Je Weet Niet turns a hit into a miss', () => {
    const s = go(start({}, { hand: ['je-weet-niet'] }), true, [6]);
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'dice', player: 1 });
    expect(taken(withDice([1], () => respond(s, 'je-weet-niet')))).toBe(0);
  });
  it('Dubbele Dosis: the first roll is a sure hit, the second is a real one', () => {
    const b = board({ active: mos(ID, ['C', 'C', 'C']), hand: ['dubbele-dosis'] }, { active: DR() });
    let s = attack(play(b, 'dubbele-dosis', { pay: [b.players[0].active.energy[2].uid] }), 1);
    s = go(s, true, [1]);
    expect(s.queue[0]).toMatchObject({ type: 'double' });
    expect(taken(go(s, true, [1]))).toBe(0);
  });
  it('the preview is 30 to 120', () => {
    const s = board({ active: mos(ID, ['C', 'C']) }, { active: DR() });
    expect(E.attackInfo(s, 0)[1].calc).toMatchObject({ total: null, range: [30, 120], ko: false });
  });
  it('nobody else, and nothing else, can answer it', () => {
    expect(() => E.apply(start(), { type: 'reroll', die: 0 })).toThrow();
    expect(() => E.apply(board({ active: mos(ID, ['C', 'C']) }, { active: DR() }), { type: 'double', roll: true })).toThrow();
  });
});

describe('the bot plays Dubbel of Niks', () => {
  const at = (left: number) => attack(board({ active: mos(ID, ['C', 'C']) }, { active: mos('ronald-dr-phill-osoof', [], E.def('ronald-dr-phill-osoof').hp - left) }), 1);
  it('takes a Knock Out it already has', () => expect(B.answer(at(30), 0)).toEqual({ type: 'double', roll: false }));
  it('rolls when doubling can Knock Out', () => expect(B.answer(at(60), 0)).toEqual({ type: 'double', roll: true }));
  it('stops at 60 when that Knocks Out', () => expect(B.answer(go(at(60), true, [5]), 0)).toEqual({ type: 'double', roll: false }));
});
