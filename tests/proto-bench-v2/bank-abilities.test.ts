// Bench v2: low-damage Mosjes work from de Bank, and a Digital and a Creative tank (Gandalf, 25 Dec 2026), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, log } from './sets-load.mjs';

const JEFF = (energy: string[] = [], damage = 0) => mos('jeffrey-strongman', energy, damage);
const ab = (s: any, key: string) => E.abilities(s, 0).find((a: any) => a.key === key);
const press = (s: any, key: string, extra = {}) => E.apply(s, { type: 'ability', uid: ab(s, key).uid, key, ...extra });
const onBank = (id: string, energy = ['P'], them: any = { active: JEFF() }, me: any = {}) => board({ active: JEFF(), bench: [mos(id, energy)], ...me }, them);
const ids = (cards: any[]) => cards.map((c) => c.id);
const round = (s: any) => E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });

describe('every paid Bank ability', () => {
  const PAID: [string, string][] = [['coert-kasteluck', 'pakje-openen'], ['flightsim-coert', 'checklist'], ['fps-coert', 'headshot'], ['binti-sharp-tongue', 'binti-brandt'], ['parkour-west', 'alle-daken']];
  it.each(PAID)('%s: only on de Bank, for any 1 Energy on him or her, once per turn', (id, key) => {
    expect(ab(onBank(id, []), key).reason).toMatch(/^No Energy on /);
    expect(ab(board({ active: mos(id, ['P']) }, { active: JEFF() }), key).reason).toBe('Only on de Bank');
    ['P', 'D', 'C', 'kannetje-melk'].forEach((e) => {
const start = onBank(id, [e, e]);
      let s = press(start, key, { pay: [start.players[0].bench[0].energy[0].uid] });
      expect(s.players[0].discard).toHaveLength(1);
      while (s.queue.length) s = choose(s, s.queue[0].options[0]);
      expect(s.players[0].bench[0].energy).toHaveLength(1);
      expect(ab(s, key)).toMatchObject({ ok: false, reason: 'Already used this turn' });
      expect([s.current, s.flow]).toEqual([0, null]);
    });
  });
});

describe('Coert, KasteLuck', () => {
  const five = ['gym', 'koksmes', 'jensen', 'mouse', 'boxing-gloves', 'energy-physical'];
  it('Pakje Openen: 3 of the top 5 (29 Dec 2026, was 2), the rest on the bottom, not shown to them', () => {
    let s = press(onBank('coert-kasteluck', ['P'], undefined, { deck: five }), 'pakje-openen');
    expect(s.queue[0]).toMatchObject({ kind: 'pakje-openen', player: 0, from: 'deck' });
    expect(s.queue[0].options).toHaveLength(5);
    s = choose(s, s.queue[0].options[1]);
    expect(s.queue[0].options).toHaveLength(4);
    s = choose(s, s.queue[0].options[3]);
    expect(s.queue[0]).toMatchObject({ kind: 'pakje-openen3' });
    s = choose(s, s.queue[0].options[0]);
    expect(ids(s.players[0].hand)).toEqual(['koksmes', 'boxing-gloves', 'gym']);
    expect(ids(s.players[0].deck)).toEqual(['energy-physical', 'jensen', 'mouse']);
    expect(log(s)).not.toMatch(/Koksmes/);
  });
  it('a small deck: takes what is there', () => {
    const s = press(onBank('coert-kasteluck', ['P'], undefined, { deck: ['gym'] }), 'pakje-openen');
    const t = s.queue.length ? choose(s, s.queue[0].options[0]) : s;
    expect([ids(t.players[0].hand), t.players[0].deck.length, t.flow]).toEqual([['gym'], 0, null]);
  });
  it('not during your next turn, and again the turn after', () => {
    let s = onBank('coert-kasteluck', ['P', 'P', 'P'], undefined, { deck: Array(20).fill('gym') });
    s = press(s, 'pakje-openen', { pay: [s.players[0].bench[0].energy[0].uid] });
    for (let i = 0; i < 3; i++) s = choose(s, s.queue[0].options[0]);
    s = round(s);
    expect(ab(s, 'pakje-openen')).toMatchObject({ ok: false, reason: 'Used last turn: not this turn' });
    expect(ab(round(s), 'pakje-openen').ok).toBe(true);
  });
  it('one plain attack, no Lucky Pull ability any more', () => {
    const d = E.def('coert-kasteluck');
    expect(d.attacks).toEqual([{ name: 'Lucky Pull', cost: ['P', '*'], damage: 60 }]);
    expect([d.hp, d.ability.split('.')[0]]).toEqual([100, 'Pakje Openen']);
  });
});

describe('Boosterpekkie and Tezloezoe', () => {
  it('Boosterpekkie, 1 Energy: +30 for each Mosje or Special Energy in the top 3, no draw', () => {
    let s = board({ active: JEFF(['P', 'P', 'P']), bench: [mos('coert-kasteluck', ['P'])], hand: ['boosterpackkie'], deck: ['youri-speedrunner', 'coerts-bong', 'gym', 'mouse'] }, { active: JEFF() });
    s = play(s, 'boosterpackkie', { pay: [s.players[0].bench[0].energy[0].uid] });
    expect([s.players[0].hand.length, ids(s.players[0].deck)]).toEqual([0, ['mouse', 'youri-speedrunner', 'coerts-bong', 'gym']]);
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(120);
    expect(log(s)).toMatch(/2× \+30/);
    expect(E.def('boosterpackkie').cost).toBe(1);
  });
  it('Tezloezoe: 2 Basic Energy back when it goes on, and no button after that', () => {
    let s = board({ active: mos('coert-tech-savant', ['D']), hand: ['tezloezoe'], discard: ['energy-digital', 'kannetje-melk', 'energy-physical'] }, { active: JEFF() });
    s = play(s, 'tezloezoe', { target: s.players[0].active.uid, pay: [s.players[0].active.energy[0].uid] });
    expect(s.players[0].active.energy).toHaveLength(2);
    expect(ab(s, 'tezloezoe')).toBe(undefined);
  });
});

describe('the Digital tank: Coert, The Hawaiian Tech Savant', () => {
  it('140 HP, retreat 2, 20 damage and an Energy for de Bank', () => {
    expect(E.def('coert-tech-savant')).toMatchObject({ hp: 140, retreat: 2 });
    const s = attack(board({ active: mos('coert-tech-savant', ['D', 'D']), bench: [mos('fps-coert')], discard: ['energy-digital'] }, { active: JEFF() }), 0);
    expect([s.players[1].active.damage, s.players[0].bench[0].energy.length]).toEqual([20, 1]);
  });
  it('Aloha Tech Support: 20 more for each Energy above the 2 it costs (Gandalf, 26 Dec 2026)', () => {
    const hit = (energy: string[]) => attack(board({ active: mos('coert-tech-savant', energy) }, { active: mos('coert-kasteluck') }), 0).players[1].active?.damage;
    expect([hit(['D', 'D']), hit(['D', 'D', 'P']), hit(['D', 'D', 'P', 'C'])]).toEqual([20, 40, 60]);
    expect(hit(['D', 'turblow'])).toBe(40);   // Turblow counts as 2
    const s = board({ active: mos('coert-tech-savant', ['D', 'D', 'D']) }, { active: JEFF() });
    expect(E.mathLine(E.calcAttack(s, s.players[0].active, s.players[1].active, 0))).toContain('extra Energy 20');
  });
  it('the bot puts a third Energy on him instead of keeping it in hand', () => {
    const s = board({ active: mos('coert-tech-savant', ['D', 'D']), hand: ['energy-digital'] }, { active: JEFF() });
    expect(B.next(s, 0)).toMatchObject({ type: 'attach' });
    expect(B.energyValue(s.players[0].active, mos('coert-tech-savant', ['D', 'D', 'D']).energy)).toBe(40);
  });
  it('FPS Coert, Headshot from de Bank: 50 on their Active, 70 with a West, and it can Knock Out', () => {
    expect(press(onBank('fps-coert'), 'headshot').players[1].active.damage).toBe(50);
    const west = board({ active: mos('parkour-west'), bench: [mos('fps-coert', ['D'])] }, { active: JEFF([], 80), bench: [mos('ming-natural')] });
    const s = press(west, 'headshot');
    expect(s.players[0].ko).toHaveLength(1);
    expect(s.queue[0]).toMatchObject({ type: 'promote', player: 1 });
    expect(E.def('fps-coert').attacks.map((a: any) => a.name)).toEqual(['Rush B']);
  });
});

describe('the Creative tank: Ronald, Dr. Phil-osoof', () => {
  const phil = (where: 'active' | 'bench') => (where === 'active' ? { active: mos('ronald-dr-phill-osoof'), bench: [mos('ming-natural')] } : { active: JEFF(), bench: [mos('ronald-dr-phill-osoof'), mos('ming-natural')] });
  it('140 HP, retreat 2, both attacks 30 (2 Jan 2027; was 20), Ongevraagd Advies for 2 and no retreat', () => {
    expect(E.def('ronald-dr-phill-osoof')).toMatchObject({ hp: 140, retreat: 2 });
    expect(attack(board({ active: mos('ronald-dr-phill-osoof', ['C']) }, { active: mos('ming-natural') }), 0).players[1].active.damage).toBe(30);
    const s = attack(board({ active: mos('ronald-dr-phill-osoof', ['C', 'C']) }, { active: mos('ming-natural', ['C', 'C']), bench: [JEFF()] }), 1);
    expect(s.players[1].active.damage).toBe(30);
    expect(E.retreatInfo(s, 1).reason).toMatch(/can’t retreat/);
  });
  it('as the Active, his Bank takes no damage from their attacks, abilities or Piecies', () => {
    const flank = (where: any) => attack(board({ active: mos('fps-west', ['D', 'D']) }, phil(where)), 0).players[1].bench[0].damage;
    expect([flank('active'), flank('bench')]).toEqual([0, 30]);
    let s = board({ active: JEFF(['P']), hand: ['kleine-taks'] }, phil('active'));
    const active = s.players[1].active.uid;
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([active]);
    s = board({ active: JEFF(), bench: [mos('binti-sharp-tongue', ['C'])] }, phil('active'));
    expect(ab(s, 'binti-brandt').targets).toEqual([s.players[1].active.uid]);
  });
  it('their own damage on their own Bank still counts', () => {
    const s = board({ ...phil('active') }, { active: JEFF() });
    expect(E.putDamage(s, s.players[0].bench[0], 10, 0)).toBe(10);
    expect(E.putDamage(s, s.players[0].bench[0], 10, 1)).toBe(0);
  });
  it('Binti Brandt from de Bank: 40 on any of their Mosjes', () => {
    const s = board({ active: JEFF(), bench: [mos('binti-sharp-tongue', ['C'])] }, { active: JEFF(), bench: [mos('ming-natural')] });
    const t = press(s, 'binti-brandt', { target: s.players[1].bench[0].uid });
    expect([t.players[1].active.damage, t.players[1].bench[0].damage]).toEqual([0, 40]);
    expect(E.def('binti-sharp-tongue').attacks).toEqual([{ name: 'Scherpe Tong', cost: ['C', '*'], damage: 40 }]);
  });
});

describe('Parkour West, Señor West, Flightsim Coert', () => {
  it('Over Alle Daken: your Active takes no damage during their next turn, whatever the dice (30 Dec 2026)', () => {
    const go = (die: number) => withDice([die], () => { let s = onBank('parkour-west', ['P'], { active: JEFF(['P']) }); s = E.apply(press(s, 'alle-daken'), { type: 'endTurn' }); return attack(s, 0).players[0].active.damage; });
    expect([go(4), go(3)]).toEqual([0, 0]);
  });
  it('¡Olé!: free, once during the game, also with a second Señor West', () => {
    let s = board({ active: JEFF(), bench: [mos('martin-senor-west'), mos('martin-senor-west')] }, { active: JEFF(['P', 'P', 'P']) });
    s = press(s, 'ole');
    expect(E.abilities(s, 0).filter((a: any) => a.key === 'ole').map((a: any) => a.ok)).toEqual([false, false]);
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 1).every((x: any) => /¡Olé!/.test(x.reason))).toBe(true);
    s = round(E.apply(s, { type: 'endTurn' }));
    expect(ab(s, 'ole')).toMatchObject({ ok: false, reason: 'Already used this game' });
  });
  it('Sombrero: 30 less damage, and 20 off a West at the end of your turn', () => {
    const s = E.apply(board({ active: JEFF(), bench: [mos('martin-senor-west', [], 50, ['senor-wests-sombrero'])] }, { active: JEFF() }), { type: 'endTurn' });
    expect(s.players[0].bench[0].damage).toBe(30);
  });
  it('Checklist: 1 Energy, draw 2', () => {
    expect(press(onBank('flightsim-coert'), 'checklist').players[0].hand).toHaveLength(2);
  });
});

describe('the bot uses them', () => {
  const next = (s: any) => B.next(s, 0);
  it('Headshot and Binti Brandt for a Knock Out', () => {
    expect(next(onBank('fps-coert', ['D'], { active: JEFF([], 100), bench: [mos('ming-natural')] }))).toMatchObject({ type: 'ability', key: 'headshot' });
    const s = onBank('binti-sharp-tongue', ['C'], { active: JEFF(), bench: [mos('ming-natural', [], 60)] });
    expect(next(s)).toMatchObject({ key: 'binti-brandt', target: s.players[1].bench[0].uid });
  });
  it('¡Olé! waits until their Active is dangerous', () => {
    const at = (energy: string[], hurt: number) => next(board({ active: JEFF([], hurt), bench: [mos('martin-senor-west')] }, { active: mos('gandoe-destroyer', energy) }));
    expect(at([], 0).key).not.toBe('ole');
    expect(at(['P', 'P', 'P'], 60)).toMatchObject({ key: 'ole' });
  });
});
