// Bench v2: De Belt is a tool that halves attack damage (Gandalf, 26 Dec 2026: "it should shield damage by 50% while wearing,
// costs 1 energy to wear, a Gandoe can apply for free"), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, attack, handUid } from '../sets-load.mjs';

const calc = (s: any, i = 0) => E.attackInfo(s, 0)[i].calc;
const hit = (def: any) => board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: def });   // Prikje 20, Lichten Uit 90
const info = (s: any) => E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === 'de-belt'));
const wear = (s: any, target: string, pay: string[] = []) => E.apply(s, { type: 'play', uid: handUid(s, 0, 'de-belt'), target, pay });

describe('De Belt: half damage from attacks', () => {
  it('the card: a tool that costs 1, and 0 on a Gandoe', () => {
    expect(E.def('de-belt')).toMatchObject({ number: 10, cost: 1, subtype: 'Tool · Gear', text: 'Attach: this Mosje takes half damage from attacks. Costs 0 on a Gandoe.' });
  });
  it('halves an attack, and rounds up to the next 10', () => {
    const s = hit(mos('jeffrey-strongman', [], 0, ['de-belt']));
    expect(calc(s, 0).total).toBe(10);
    expect(calc(s, 1).total).toBe(50);
    expect(attack(s, 1).players[1].active.damage).toBe(50);
  });
  it('halves what is left after Weakness and the other cards', () => {
    expect(calc(hit(mos('coert-tech-savant', [], 0, ['de-belt'])), 1).total).toBe(60);              // 90 + 20 = 110
    expect(calc(hit(mos('jeffrey-strongman', [], 0, ['de-belt', 'tony'])), 1).total).toBe(40);       // 90 - 20 = 70
  });
  it('a second De Belt on the same Mosje adds nothing', () => expect(calc(hit(mos('jeffrey-strongman', [], 0, ['de-belt', 'de-belt'])), 1).total).toBe(50));
  it('a Knock Out only when the half is enough', () => {
    const hp = E.def('jeffrey-strongman').hp;
    expect(calc(hit(mos('jeffrey-strongman', [], hp - 60, ['de-belt'])), 1).ko).toBe(false);
    expect(calc(hit(mos('jeffrey-strongman', [], hp - 50, ['de-belt'])), 1).ko).toBe(true);
  });
  it('dice attacks show half of the lowest and the highest', () => {
    const s = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']) }, { active: mos('gandoe-cloude-wizard', [], 0, ['de-belt']) });
    expect(calc(s, 1).range).toEqual([0, 50]);
  });
  it('the wearer’s own attacks stay whole', () => {
    const s = board({ active: mos('gandoe-destroyer', ['P', 'P', 'P'], 0, ['de-belt']) }, { active: mos('jeffrey-strongman') });
    expect(calc(s, 1).total).toBe(90);
  });
  it('The Protector sends back only what the belt let through', () => {
    const s = hit(mos('jeffrey-strongman', [], 0, ['de-belt']));
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1, { protector: true })).toMatchObject({ total: 0, back: 50 });
  });
});

describe('De Belt: free on a Gandoe', () => {
  const start = (energy: string[]) => board({ active: mos('jeffrey-silent-gambler', energy), bench: [mos('dj-8020'), mos('gandoe-destroyer')], hand: ['de-belt'] }, { active: mos('jeffrey-strongman') });
  it('every Gandoe wears it for 0, anyone else for 1', () => {
    const s = start(['P']), [dj, big] = s.players[0].bench, me = s.players[0].active;
    expect(info(s).costs).toEqual({ [me.uid]: 1, [dj.uid]: 0, [big.uid]: 0 });
    expect(wear(s, big.uid).players[0].bench[1].tools.map((t: any) => t.id)).toEqual(['de-belt']);
    const paid = wear(s, me.uid, [me.energy[0].uid]);
    expect(paid.players[0].active.energy).toHaveLength(0);
    expect(paid.players[0].active.tools).toHaveLength(1);
  });
  it('without any Energy only a Gandoe can wear it', () => {
    const s = start([]);
    expect(info(s).targets).toEqual(s.players[0].bench.map((m: any) => m.uid));
  });
});

describe('the bot and De Belt', () => {
  it('puts it on its Gandoe right away, also with every Energy in use', () => {
    const s = board({ active: mos('gandoe-destroyer', ['P']), hand: ['de-belt'] }, { active: mos('jeffrey-strongman', ['P', 'P', 'P']) });
    expect(B.next(s, 0)).toMatchObject({ type: 'play', target: s.players[0].active.uid, pay: [] });
  });
  it('does not put a second one on the same Mosje', () => {
    const s = board({ active: mos('gandoe-destroyer', ['P'], 0, ['de-belt']), hand: ['de-belt'] }, { active: mos('jeffrey-strongman', ['P', 'P', 'P']) });
    expect(B.next(s, 0).type).not.toBe('play');
  });
  it('pays 1 for it on someone else when the attack still works', () => {
    const s = board({ active: mos('michelle-iron-tuk', ['P', 'P']), bench: [mos('jeffrey-strongman', ['P'])], hand: ['de-belt'] }, { active: mos('gandoe-destroyer', ['P', 'P', 'P']) });
    const a = B.next(s, 0);
    expect(a).toMatchObject({ type: 'play', target: s.players[0].active.uid });
    expect(a.pay).toEqual([s.players[0].bench[0].energy[0].uid]);
  });
});
