// Bench v2: the sets plan, batches 3 and 4 (Gandalf, 9 Dec 2026), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, play, attack, respond, choose, withDice, handUid, pass, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const at = (id: string) => ({ place: { uid: 'pl', id, owner: 1 } });
const dmg = (s: any) => E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total;

describe('Batch 3', () => {
  it('Zwoele Ming Power (the Piecie): a Place from the deck into the hand', () => {
    let s = board({ active: mos('ming-natural'), hand: ['zwoele-ming-power'], deck: ['energy-creative', 'gym', 'koksmes'] }, { active: JEFF() });
    s = play(s, 'zwoele-ming-power');
    expect(s.queue[0].options).toHaveLength(1);
    s = choose(s, s.queue[0].options[0]);
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['gym']);
  });
  it('Obby keuken: a Ronald takes 30 less damage from attacks (18 Dec: was 10)', () => {
    const big = (s: any) => E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total;   // Deadlift 60
    expect(big(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('ronald-master-chef') }, at('obby-keuken')))).toBe(30);
    expect(big(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('alyssa-bulldozer') }, at('obby-keuken')))).toBe(60);
  });
  it('Grip-schoenen: a West’s retreat costs 1 less', () => {
    const s = board({ active: mos('coert-kasteluck', []), bench: [JEFF()] }, { active: JEFF() });
    expect(E.retreatCost(mos('martin-precision-driver', [], 0, ['grip-schoenen']))).toBe(0);
    expect(E.retreatCost(mos('fps-west', [], 0, ['grip-schoenen']))).toBe(0);
    expect(E.retreatCost(s.players[0].active)).toBe(2);
  });
  it('De Daken: attacks by a West do +30 (18 Dec: was +10)', () => {
    expect(dmg(board({ active: mos('martin-senor-west', ['P', 'P', 'P']) }, { active: JEFF() }, at('de-daken')))).toBe(0);   // Siësta: no damage
    const s = board({ active: mos('parkour-west', ['P']) }, { active: JEFF() }, at('de-daken'));
    expect(dmg(s)).toBe(40);
    expect(dmg(board({ active: mos('gandoe-destroyer', ['P']) }, { active: JEFF() }, at('de-daken')))).toBe(20);
  });
  it('Racestuur: a West’s attacks do +30 (18 Dec: was +10)', () => {
    expect(dmg(board({ active: mos('martin-precision-driver', ['D'], 0, ['racestuur']) }, { active: JEFF() }))).toBe(50);
  });
  it('Track Highscore: with a West in play, draw 1', () => {
    let s = board({ active: mos('fps-west'), hand: ['track-highscore'] }, { active: JEFF() });
    s = play(s, 'track-highscore');
    expect(s.players[0].hand).toHaveLength(1);
  });
  it('Circuit Zandvoort: a West retreats for free once per turn; others pay', () => {
    let s = board({ active: mos('martin-precision-driver'), bench: [mos('parkour-west')] }, { active: JEFF() }, at('circuit-zandvoort'));
    expect(E.retreatInfo(s, 0)).toMatchObject({ ok: true, cost: 0, circuit: true });
    s = E.apply(s, { type: 'retreat', target: s.players[0].bench[0].uid });
    expect(s.players[0].active.id).toBe('parkour-west');
    expect(log(s)).toMatch(/free at Circuit Zandvoort/);
    const other = board({ active: mos('jeffrey-strongman'), bench: [mos('parkour-west')] }, { active: JEFF() }, at('circuit-zandvoort'));
    expect(E.retreatInfo(other, 0).ok).toBe(false);
  });
  it('Youri’s Beta: when the Youri moves up from de Bank: draw 1 (retreat and after a Knock Out)', () => {
    let s = board({ active: mos('jeffrey-maple'), bench: [mos('youri-speedrunner', [], 0, ['youris-beta'])] }, { active: JEFF() });
    s.players[0].active.energy = [{ uid: 'e1', id: 'energy-digital' }, { uid: 'e2', id: 'energy-digital' }];
    s = E.apply(s, { type: 'retreat', target: s.players[0].bench[0].uid });
    expect(s.players[0].hand).toHaveLength(1);
    let k = board({ active: mos('jeffrey-strongman', ['P']) }, { active: mos('ming-natural', [], 70), bench: [mos('youri-speedrunner', [], 0, ['youris-beta'])] });
    k = attack(k, 0);
    expect(k.queue[0]).toMatchObject({ type: 'promote', player: 1 });
    const before = k.players[1].hand.length;
    k = E.apply(k, { type: 'promote', uid: k.players[1].bench[0].uid });
    expect(k.players[1].hand.length).toBe(before + 2);   // Youri's Beta + the turn draw
  });
  it('Youri’s Woonkamer: a Youri that moved up this turn does +30 (18 Dec: was +10)', () => {
    const s = board({ active: mos('youri-speedrunner', ['D']) }, { active: JEFF() }, at('youris-woonkamer'));
    expect(dmg(s)).toBe(20);
    s.players[0].active.movedUp = true;
    expect(dmg(s)).toBe(20 + 30 + 30);   // World Record Run +30 for moving up, Woonkamer +30
  });
  it('Perron: at the start of each player’s turn their Active heals 30 (18 Dec)', () => {
    let s = board({ active: JEFF() }, { active: mos('ming-natural', [], 60) }, at('perron'));
    s = E.apply(s, { type: 'endTurn' });
    expect(s.players[1].active.damage).toBe(30);
  });
});

describe('Batch 4', () => {
  it('ChestPress: a Cless gets +20 HP', () => {
    expect(E.maxHp(mos('cless-teacher', [], 0, ['chestpress']))).toBe(110);
  });
  it('Kanji Flashcards: your opponent plays a Piecie, you have a Cless: draw 1 (the Piecie still works)', () => {
    let s = board({ active: JEFF(), hand: ['super-saiyan-mos'] }, { active: mos('cless-grinder'), hand: ['kanji-flashcards'] });
    s.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }];
    s = play(s, 'super-saiyan-mos');
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'piecie', player: 1, options: ['kanji-flashcards'] });
    s = respond(s, 'kanji-flashcards');
    expect(s.players[1].hand).toHaveLength(1);
    expect(s.players[0].active.boosts).toEqual([['Super Saiyan Mos', 90]]);
    const none = board({ active: JEFF(), hand: ['super-saiyan-mos'] }, { active: mos('ming-natural'), hand: ['kanji-flashcards'] });
    none.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }];
    expect(play(none, 'super-saiyan-mos').queue).toHaveLength(0);
  });
  it('Homeschool: with a Cless, look at the top card; it may go to the bottom', () => {
    let s = board({ active: mos('cless-grinder'), deck: ['gym', 'energy-physical', 'koksmes'] }, { active: JEFF() }, at('homeschool'));
    const ab = E.abilities(s, 0).find((a: any) => a.key === 'homeschool');
    s = E.apply(s, { type: 'ability', uid: ab.uid, key: 'homeschool' });
    s = choose(s, s.queue[0].options[0]);
    expect(s.players[0].deck.map((c: any) => c.id)).toEqual(['energy-physical', 'koksmes', 'gym']);
    expect(E.abilities(s, 0).find((a: any) => a.key === 'homeschool').ok).toBe(false);
  });
  it('Tezloezoe: once per turn, a Basic Energy from the discard pile onto the Coert', () => {
    let s = board({ active: mos('fps-coert', [], 0, ['tezloezoe']), discard: ['gym', 'energy-digital'] }, { active: JEFF() });
    const ab = E.abilities(s, 0).find((a: any) => a.key === 'tezloezoe');
    s = E.apply(s, { type: 'ability', uid: ab.uid, key: 'tezloezoe' });
    expect(s.players[0].active.energy.map((e: any) => e.id)).toEqual(['energy-digital']);
    expect(s.players[0].attached).toBe(false);   // not your Energy of the turn
    expect(E.abilities(s, 0).find((a: any) => a.key === 'tezloezoe').ok).toBe(false);
  });
  it('Toploader: your opponent’s Piecies can’t put damage on that Coert; your own still can, and attacks still hit', () => {
    let s = board({ active: JEFF(), hand: ['straffoe', 'kleine-taks'] }, { active: mos('coert-kasteluck', [], 0, ['toploader']), bench: [mos('flightsim-coert', [], 0, ['toploader'])] });
    s.players[0].active.energy = [{ uid: 'e1', id: 'energy-physical' }];
    s = play(s, 'straffoe');
    expect(s.players[1].active.damage).toBe(0);
    expect(s.players[0].active.damage).toBe(10);
    s = play(s, 'kleine-taks', { target: s.players[1].bench[0].uid });
    expect(s.players[1].bench[0].damage).toBe(0);
    let own = board({ active: mos('coert-kasteluck', [], 0, ['toploader']), hand: ['straffoe'] }, { active: JEFF() });
    own = play(own, 'straffoe');
    expect(own.players[0].active.damage).toBe(10);
  });
  it('Pre-order Market: a tool onto a Coert: that player draws 1', () => {
    let s = board({ active: mos('fps-coert', ['D']), hand: ['mings-daggoe'] }, { active: JEFF() }, at('pre-order-market'));
    s = play(s, 'mings-daggoe', { target: s.players[0].active.uid });
    expect(s.players[0].hand).toHaveLength(1);
    let t = board({ active: mos('ming-natural', ['C']), hand: ['mings-daggoe'] }, { active: JEFF() }, at('pre-order-market'));
    t = play(t, 'mings-daggoe', { target: t.players[0].active.uid });
    expect(t.players[0].hand).toHaveLength(0);
  });
  it('Boosterpackkie: draw 1, then a 5–6 draws 1 more', () => {
    const go = (d: number) => { const s = board({ active: mos('coert-tech-savant'), hand: ['boosterpackkie'] }, { active: JEFF() }); return withDice([d], () => play(s, 'boosterpackkie')).players[0].hand.length; };
    expect(go(5)).toBe(2);
    expect(go(4)).toBe(1);
  });
  it('Señor West’s Sombrero: a West takes 30 less damage from attacks (18 Dec: was 10)', () => {
    const s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('parkour-west', [], 0, ['senor-wests-sombrero']) });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(30);   // Deadlift 60 − 30
  });
  it('Those Eyelashes Tho...: with a West in play, cancel their Snelle (their Jensen! is cancelled, your Piecie works)', () => {
    let s = board({ active: mos('martin-senor-west', ['P', 'P']), hand: ['super-saiyan-mos', 'those-eyelashes-tho'] }, { active: mos('ming-natural', ['C']), hand: ['jensen'] });
    s = play(s, 'super-saiyan-mos', { pay: [s.players[0].active.energy[0].uid] });
    s = respond(s, 'jensen');
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'snelle', player: 0, options: ['those-eyelashes-tho'] });
    s = respond(s, 'those-eyelashes-tho');
    expect(s.players[0].active.boosts).toEqual([['Super Saiyan Mos', 90]]);
    expect(log(s)).toMatch(/Those Eyelashes Tho\.\.\.: Jensen! is cancelled/);
    let n = board({ active: mos('ming-natural', ['C', 'C']), hand: ['super-saiyan-mos', 'those-eyelashes-tho'] }, { active: mos('ming-natural', ['C']), hand: ['jensen'] });
    n = respond(play(n, 'super-saiyan-mos', { pay: [n.players[0].active.energy[0].uid] }), 'jensen');
    expect(n.queue).toHaveLength(0);   // no West: not offered, the Jensen! works
    expect(n.players[0].active.boosts).toEqual([]);
  });
  it('Gekke Vogels: a Jisca retreats for 0 (a Pet)', () => {
    const m = mos('jisca-maestro', [], 0, ['gekke-vogels']);
    expect(E.retreatCost(m)).toBe(0);
    expect(E.isPet(m.tools[0])).toBe(true);
    expect(E.toolFits(m, { uid: 'x', id: 'katten-vogels' })).toBe(false);
  });
  it('a passed counter lets the first Snelle work', () => {
    let s = board({ active: mos('martin-senor-west', ['P', 'P']), hand: ['super-saiyan-mos', 'those-eyelashes-tho'] }, { active: mos('ming-natural', ['C']), hand: ['jensen'] });
    s = respond(play(s, 'super-saiyan-mos', { pay: [s.players[0].active.energy[0].uid] }), 'jensen');
    s = pass(s);
    expect(s.players[0].active.boosts).toEqual([]);
  });
});
