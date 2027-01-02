// Bench v2, Dubbele Dosis (Gandalf, 2 Jan 2027: "double any substance effect (pay like normal - so twice)"), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, respond, withDice, handUid, log } from '../sets-load.mjs';

const ME = (damage = 0, tools: string[] = []) => mos('jeffrey-strongman', ['P', 'P', 'P', 'P', 'P', 'P'], damage, tools);
const FOE = () => mos('coert-tech-savant', ['D', 'D']);
/* Player 0 has played Dubbele Dosis; hand = what is left. */
const dosed = (hand: string[], me: any = ME(), p0: any = {}, p1: any = {}) => {
  const s = board({ active: me, hand: ['dubbele-dosis', ...hand], ...p0 }, { active: FOE(), ...p1 });
  return play(s, 'dubbele-dosis', { pay: [s.players[0].active.energy[0].uid] });
};
const uids = (s: any, ...ids: string[]) => ids.map((id) => handUid(s, 0, id));
const pays = (s: any, n: number) => s.players[0].active.energy.slice(0, n).map((e: any) => e.uid);
const me = (s: any) => s.players[0].active;
const info = (s: any, id: string) => E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === id));

describe('Dubbele Dosis: your next Substance works twice, and you pay its full cost twice', () => {
  it('says so, costs 1, and one can wait at a time', () => {
    expect(E.def('dubbele-dosis')).toMatchObject({ cost: 1, text: 'Your next Substance works twice. Pay its full cost twice.' });
    const s = dosed(['dubbele-dosis']);
    expect(s.players[0].dose).toBe(true);
    expect(info(s, 'dubbele-dosis')).toMatchObject({ ok: false, reason: 'Dubbele Dosis is already waiting for a Substance' });
  });

  it('Pot of Weed: discard 2 cards, draw 6', () => {
    let s = dosed(['pot-of-weed', 'gym', 'jensen'], ME(), { deck: Array(8).fill('energy-creative') });
    expect(info(s, 'pot-of-weed')).toMatchObject({ ok: true, cost: 0, discard: 2 });
    expect(() => play(s, 'pot-of-weed', { toss: uids(s, 'gym') })).toThrow('Pick 2 cards');
    s = play(s, 'pot-of-weed', { toss: uids(s, 'gym', 'jensen') });
    expect(s.players[0].hand).toHaveLength(6);
    expect(log(s)).toMatch(/Dubbele Dosis: Pot of Weed works again/);
    expect(s.players[0].dose).toBe(false);
    expect(info(dosed(['pot-of-weed', 'gym']), 'pot-of-weed').reason).toBe('Needs 2 other cards in your hand to discard');
  });
  it('Affoe: 2 Energy, 40 damage off; Warm Kannetje Melk: 4 Energy, 60 damage', () => {
    let s = dosed(['affoe', 'warm-kannetje-melk'], ME(100));
    expect([info(s, 'affoe').cost, info(s, 'warm-kannetje-melk').cost]).toEqual([2, 4]);
    expect(() => play(s, 'affoe', { target: me(s).uid, pay: pays(s, 1) })).toThrow('Pay exactly 2 Energy');
    const a = play(s, 'affoe', { target: me(s).uid, pay: pays(s, 2) });
    expect([me(a).damage, me(a).energy.length]).toEqual([60, 3]);
    s = play(s, 'warm-kannetje-melk', { pay: pays(s, 4) });
    expect(s.players[1].active.damage).toBe(60);
    expect(s.players[1].active.oleOn).toBe(s.turn + 1);
  });
  it('Sloepoe +120 and 40 damage later; Te Hard Gaan +80 and 20 damage; Tikker', () => {
    const s = dosed(['sleutelpuntje', 'te-hard-gaan', 'tikker'], mos('jeffrey-strongman', ['P', 'P'], 50, ['dumbbells']));
    const sum = (x: any) => me(x).boosts.reduce((n: number, b: any) => n + b[1], 0);
    const a = play(s, 'sleutelpuntje'), b = play(s, 'te-hard-gaan');
    expect([sum(a), me(a).endDamage]).toEqual([120, 40]);
    expect([sum(b), me(b).damage]).toEqual([80, 70]);
    expect(sum(play(a, 'te-hard-gaan'))).toBe(160);   // only the first Substance is doubled
    const t = play(s, 'tikker', { target: me(s).uid });   // one Tikker already heals it all: nothing left for the second time
    expect([me(t).damage, me(t).tiredOn]).toEqual([0, t.turn + 2]);
    expect(log(t)).toMatch(/Tikker can’t work a second time/);
  });
  it('Kan het?! rolls twice', () => {
    const s = dosed(['kan-het'], ME(60));
    expect(me(withDice([1, 1], () => play(s, 'kan-het', { target: me(s).uid }))).damage).toBe(80);
  });
  it('Redbouleh and Blikje Monsteros: three attacks', () => {
    const two = (id: string) => {
      let s = dosed([id], ME(), {}, { active: mos('coert-tech-savant', [], -900) });
      s = play(s, id);
      for (const left of [0, 0, 1]) { s = attack(s, 0); expect(s.current).toBe(left); }
      return s;
    };
    expect(two('rebouleh').players[0].active.crashOn).toBe(5);
    expect(two('blikje-monsteros').players[0].active.damage).toBe(40);
    let n = board({ active: ME(), hand: ['rebouleh'] }, { active: mos('coert-tech-savant', [], -900) });   // without it: two, as always
    n = attack(attack(play(n, 'rebouleh'), 0), 0);
    expect(n.current).toBe(1);
  });
  it('Larry, Grammetje and Stripje: every number twice, all 3 turns, and the card forgets it afterwards', () => {
    const next = (id: string, die: number, hurt = 100) => {
      let s = dosed([id], ME(hurt), { deck: Array(20).fill('energy-creative') });
      s = play(s, id, { target: me(s).uid });
      return withDice([die], () => E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' }));
    };
    expect(me(next('larry-zegeltje', 3)).damage).toBe(40);
    const five = next('larry-zegeltje', 5);
    expect([me(five).damage, five.players[0].hand.length]).toEqual([0, 3]);   // the turn's own draw + 2
    expect(me(next('grammetje-pieter', 4)).damage).toBe(20);
    let s = next('stripje-bennies', 1, 0);
    expect([me(s).damage, s.players[0].hand.length]).toEqual([20, 5]);
    for (let i = 0; i < 4; i++) s = E.apply(s, { type: 'endTurn' });
    const c = s.players[0].discard.find((x: any) => x.id === 'stripje-bennies');
    expect(c).toBeTruthy(); expect(c.x2).toBeUndefined();
  });
  it('Malibu Cola: 2 Energy for +60; free on The Strongman', () => {
    let s = dosed(['malibu-cola'], mos('alyssa-bulldozer', ['P', 'P', 'P', 'P', 'P'], 20), { bench: [mos('jeffrey-strongman')] });
    expect(info(s, 'malibu-cola').costs).toEqual({ [me(s).uid]: 2, [s.players[0].bench[0].uid]: 0 });
    s = play(s, 'malibu-cola', { target: me(s).uid, pay: pays(s, 2) });
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0].calc.parts).toContainEqual(['Malibu Cola', 60]);
  });
  it('the Energies: Fles Fireman +120, Coert’s Bong −80, Turblow counts as 4', () => {
    const on = (who: string, id: string) => {
      const s = dosed([id], mos(who, ['P', 'P', 'P']));
      return E.apply(s, { type: 'attach', uid: handUid(s, 0, id), target: me(s).uid });
    };
    const f = on('ronald-master-chef', 'fles-fireman');
    expect(me(f).boosts).toEqual([['Fles Fireman', 120]]);
    expect(f.players[0].dose).toBe(false);
    expect(E.energyOn(me(on('aad-master-key', 'turblow')))).toBe(6);
    const b = E.apply(on('coert-tech-savant', 'coerts-bong'), { type: 'endTurn' });
    expect(E.calcAttack(b, b.players[1].active, me(b), 0).parts).toContainEqual(["Coert's Bong", -80]);
  });
  it('waits for the opponent’s turn: Ff Haaltje Nemen draws 4', () => {
    let s = dosed(['ff-haaltje-nemen'], ME(110), { bench: [mos('ming-natural')], deck: Array(8).fill('energy-creative') }, { active: mos('jeffrey-strongman', ['P', 'P', 'P']) });
    s = attack(E.apply(s, { type: 'endTurn' }), 0);
    s = respond(s, 'ff-haaltje-nemen');
    expect(s.players[0].hand).toHaveLength(4);
  });
  it('not for Kannetje Melk or a card that is no Substance; a cancelled Substance uses it up', () => {
    let s = dosed(['super-saiyan-mos', 'kannetje-melk', 'te-hard-gaan'], ME(100));
    expect(info(s, 'super-saiyan-mos').cost).toBe(1);
    s = E.apply(s, { type: 'attach', uid: handUid(s, 0, 'kannetje-melk'), target: me(s).uid });
    expect([me(s).damage, s.players[0].dose]).toEqual([60, true]);
    s.players[1].hand = [{ uid: 'j', id: 'jensen' }];
    s = E.apply(play(s, 'te-hard-gaan'), { type: 'respond', use: 'jensen', pay: [s.players[1].active.energy[0].uid] });
    expect([me(s).boosts.length, s.players[0].dose]).toEqual([0, false]);
    expect(s.players[0].discard.find((c: any) => c.id === 'te-hard-gaan').x2).toBeUndefined();
  });
  it('with Dubbele Temmings on top: three times', () => {
    let s = dosed(['te-hard-gaan']);
    s.players[0].hand.push({ uid: 'dt', id: 'dubbele-temminks' });
    s = play(s, 'te-hard-gaan');
    s = respond(s, 'dubbele-temminks', { pay: pays(s, 2) });
    expect(me(s).boosts).toHaveLength(3);
  });
  it('the dice of an attack are normal dice again', () => {
    const s = dosed([], mos('gandoe-cloude-wizard', ['D', 'D', 'D', 'D']));
    expect(E.attackInfo(s, 0)[1].calc.range[0]).toBeLessThan(E.attackInfo(s, 0)[1].calc.range[1]);
  });

  it('the bot plays it when a doubled boost makes the Knock Out, and then that boost', () => {
    const hp = E.def('coert-tech-savant').hp, hit = (s: any) => Math.max(...E.attackInfo(s, 0).map((x: any) => (x.ok && x.calc.total) || 0));
    const base = hit(board({ active: ME() }, { active: FOE() }));
    const foe = FOE(); foe.damage = hp - base - 100;   // 100 short: Sloepoe is 60, doubled 120
    let s = board({ active: ME(), hand: ['dubbele-dosis', 'sleutelpuntje'] }, { active: foe, bench: [FOE()] });
    const names: string[] = [];
    for (let i = 0; i < 3; i++) { const a = B.next(s, 0); names.push(a.type === 'play' ? s.players[0].hand.find((c: any) => c.id && c.uid === a.uid).id : a.type); s = E.apply(s, a); }
    expect(names).toEqual(['dubbele-dosis', 'sleutelpuntje', 'attack']);
    expect(s.players[0].ko).toHaveLength(1);
  });
  it('the bot keeps it when it has no Substance', () => {
    const s = board({ active: ME(), hand: ['dubbele-dosis', 'super-saiyan-mos'] }, { active: FOE() });
    const a = B.next(s, 0);
    expect(a.type === 'play' && a.uid === handUid(s, 0, 'dubbele-dosis')).toBe(false);
  });
});
