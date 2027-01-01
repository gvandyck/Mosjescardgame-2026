// Bench v2: the sets plan, batches 1 and 2 (Gandalf, 9 Dec 2026), through the real engine. Each card does what its text says,
// and a set card does nothing for anyone but its friend.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, respond, choose, withDice, handUid, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');   // Physical, 120 HP: no weakness against Physical or Digital attackers
const atkIndex = (id: string, name: string) => E.def(id).attacks.findIndex((a: any) => a.name === name);

describe('Batch 1', () => {
  it('Shadowboxen (1 Jan 2027, stamina): his attacks cost 1 Energy less and do 10 less damage', () => {
    const field = (energy: string[], id = 'gandoe-destroyer') => board({ active: mos(id, energy) }, { active: JEFF() });
    const ok = (energy: string[], id?: string) => E.attackInfo(field(energy, id), 0).map((x: any) => x.ok);
    expect(ok(['shadowboxen'])).toEqual([true, false]);            // Prikje for nothing extra
    expect(ok(['P', 'shadowboxen'])).toEqual([true, true]);        // Lichten Uit (P P and 1 any) one Energy sooner
    expect(ok(['P', 'D'])).toEqual([true, false]);
    expect(ok(['shadowboxen', 'shadowboxen'])).toEqual([true, false]);   // two of them still take off 1
    expect(ok(['D', 'shadowboxen'], 'gandoe-cloude-wizard')).toEqual([true, true]);
    const total = (energy: string[], i: number) => { const s = field(energy); return E.calcAttack(s, s.players[0].active, s.players[1].active, i).total; };
    expect([total(['P', 'shadowboxen'], 0), total(['P', 'shadowboxen'], 1)]).toEqual([total(['P'], 0) - 10, total(['P'], 1) - 10]);
  });
  it('Knijpkat: a Michelle heals 30 at the end of your turn (18 Dec)', () => {
    let s = board({ active: mos('tuk-healing-spirit', [], 60, ['knijpkat']) }, { active: JEFF() });
    s = E.apply(s, { type: 'endTurn' });
    expect(s.players[0].active.damage).toBe(30);
  });
  it('Thuiszorg: after a Michelle takes attack damage, remove 60 from her (18 Dec); not for anyone else', () => {
    const turn = (active: any) => board({ active, hand: ['thuiszorg'] }, { active: mos('jeffrey-strongman', ['P']) }, { current: 1 });
    let s = attack(turn(mos('michelle-iron-tuk', ['P'])), 0);   // Opdrukken 20 − Iron Tuk 10 = 10
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'damaged', options: ['thuiszorg'] });
    s = respond(s, 'thuiszorg');
    expect(s.players[0].active.damage).toBe(0);
    s = attack(turn(mos('gandoe-destroyer', ['P'])), 0);
    expect(s.queue.length).toBe(0);
    expect(s.players[0].active.damage).toBe(20);
  });
  it('Turblow can’t go onto anyone but an Aad', () => {
    const s = board({ active: mos('ronald-master-chef'), hand: ['turblow'] }, { active: JEFF() });
    expect(() => E.apply(s, { type: 'attach', uid: handUid(s, 0, 'turblow'), target: s.players[0].active.uid })).toThrow();
  });
  it('Rugbybal: when an Alyssa attacks, 30 damage (18 Dec: was 10) on 1 of their Mosjes on de Bank', () => {
    const s = board({ active: mos('alyssa-bulldozer', ['P', 'P'], 0, ['rugbybal']) }, { active: JEFF(), bench: [mos('youri-speedrunner'), mos('binti-sharp-tongue')] });
    expect(E.attackInfo(s, 0)[0].needs).toBe('oppBench');
    const t = s.players[1].bench[1].uid, s2 = attack(s, 0, { target: t });
    expect(s2.players[1].bench.find((m: any) => m.uid === t).damage).toBe(30);
    expect(s2.players[1].active.damage).toBe(40);
  });
  it('Rugby Training: an Alyssa takes 30 less damage from attacks (18 Dec: was 10); others don’t', () => {
    const place = { place: { uid: 'pl', id: 'rugby-training', owner: 1 } };
    const s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('alyssa-fissa-fissa') }, place);
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(30);   // Deadlift 60 − 30
    const t = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('gandoe-destroyer') }, place);
    expect(E.calcAttack(t, t.players[0].active, t.players[1].active, 1).total).toBe(60);
  });
});

describe('Batch 2', () => {
  it('Dancepad: once during your turn, while the Chris is Active: draw 1; not from de Bank', () => {
    let s = board({ active: mos('chris-widestance', [], 0, ['dancepad']) }, { active: JEFF() });
    const ab = E.abilities(s, 0).find((a: any) => a.key === 'dancepad');
    expect(ab.ok).toBe(true);
    s = E.apply(s, { type: 'ability', uid: ab.uid, key: 'dancepad' });
    expect(s.players[0].hand).toHaveLength(1);
    expect(E.abilities(s, 0).find((a: any) => a.key === 'dancepad').ok).toBe(false);
    const bench = board({ active: JEFF(), bench: [mos('chris-widestance', [], 0, ['dancepad'])] }, { active: JEFF() });
    expect(E.abilities(bench, 0).some((a: any) => a.key === 'dancepad')).toBe(false);
  });
  it('Night Vision: look at the opponent’s hand (nothing else happens)', () => {
    let s = board({ active: mos('fps-west'), hand: ['night-vision'], deck: ['gym', 'gym'] }, { active: JEFF(), hand: ['gym', 'jensen'] });
    s = play(s, 'night-vision');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'night-vision', from: 'oppHand' });
    expect(s.queue[0].show).toHaveLength(2);
    s = choose(s, null);
    expect(s.players[1].hand).toHaveLength(2);
  });
  it('Night Vision (30 Dec, FPS West\'s own): needs FPS West; with FPS Coert in play too you draw 1', () => {
    const at = (active: string, bench: any[] = []) => board({ active: mos(active), bench, hand: ['night-vision'], deck: ['gym', 'gym'] }, { active: JEFF(), hand: ['gym'] });
    const info = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]);
    expect([info(at('fps-west')).ok, info(at('jeffrey-strongman', [mos('fps-west')])).ok]).toEqual([true, true]);
    for (const id of ['fps-coert', 'parkour-west']) expect(info(at(id))).toMatchObject({ ok: false, reason: 'Play only with FPS West in play' });
    expect(play(at('fps-west'), 'night-vision').players[0].hand).toHaveLength(0);
    expect(play(at('fps-west', [mos('fps-coert')]), 'night-vision').players[0].hand).toHaveLength(1);
  });
  it('De Cockpit: a Coert takes 30 less damage from attacks (18 Dec: was 10)', () => {
    const s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('coert-kasteluck') }, { place: { uid: 'pl', id: 'de-cockpit', owner: 1 } });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(30);   // Deadlift 60 − 30
  });
  it('Jeffrey’s Plates: +60 (18 Dec: was +20), but not during the turn it goes on', () => {
    let s = board({ active: mos('jeffrey-maple', ['D'], 0), hand: ['jeffreys-plates'] }, { active: JEFF() });
    s = play(s, 'jeffreys-plates', { target: s.players[0].active.uid, pay: [s.players[0].active.energy[0].uid] });
    expect(E.attackInfo(s, 0).every((x: any) => !x.ok)).toBe(true);
    s.turn += 2;
    s.players[0].active.energy.push({ uid: 'x1', id: 'energy-digital' }, { uid: 'x2', id: 'energy-digital' }, { uid: 'x3', id: 'energy-digital' });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(140);
    expect(E.attackInfo(s, 0)[1].ok).toBe(true);
  });
  it('Punto Banco: with a Jeffrey, once per turn: discard 1, draw 1; not without a Jeffrey', () => {
    const place = { place: { uid: 'pl', id: 'punto-banco', owner: 1 } };
    let s = board({ active: mos('jeffrey-silent-gambler'), hand: ['gym', 'koksmes'] }, { active: JEFF() }, place);
    const ab = E.abilities(s, 0).find((a: any) => a.key === 'punto-banco');
    s = E.apply(s, { type: 'ability', uid: ab.uid, key: 'punto-banco' });
    s = choose(s, handUid(s, 0, 'gym'));
    expect(s.players[0].hand.map((c: any) => c.id).sort()).toEqual(['energy-physical', 'koksmes']);
    expect(E.abilities(s, 0).find((a: any) => a.key === 'punto-banco').ok).toBe(false);
    const none = board({ active: mos('gandoe-destroyer'), hand: ['gym'] }, { active: JEFF() }, place);
    expect(E.abilities(none, 0).some((a: any) => a.key === 'punto-banco')).toBe(false);
  });
  it('Lucky Cóin: a Jeffrey’s attack dice: roll 1 again; not for anyone else', () => {
    let s = board({ active: mos('jeffrey-silent-gambler', ['C', 'C']), hand: ['lucky-coin'] }, { active: mos('ronald-dr-phill-osoof') });
    s = withDice([1], () => E.apply(attack(s, 1), { type: 'double', roll: true }));   // Dubbel of Niks asks first (25 Dec)
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'ownDice', player: 0, options: ['lucky-coin'] });
    s = respond(s, 'lucky-coin');
    expect(s.queue[0]).toMatchObject({ type: 'reroll', src: 'lucky-coin' });
    s = withDice([6], () => E.apply(s, { type: 'reroll', die: 0 }));
    expect(s.queue[0]).toMatchObject({ type: 'double' });   // saved: 60 now, and one more roll if you like
    expect(log(s)).toMatch(/Lucky Cóin rolls the 1 again: 6/);
    const g = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']), hand: ['lucky-coin'] }, { active: JEFF() });
    const g2 = withDice([1, 1, 1], () => attack(g, 1));
    expect(g2.queue.length).toBe(0);
  });
  it('Silverstone: a Chris, Cless, West, Gandoe or Ronald does +30 (18 Dec: was +10); others don’t', () => {
    const place = { place: { uid: 'pl', id: 'silverstone', owner: 1 } };
    const calc = (id: string, en: string[]) => { const s = board({ active: mos(id, en) }, { active: JEFF() }, place); return E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total; };
    expect(calc('gandoe-destroyer', ['P'])).toBe(50);
    expect(calc('parkour-west', ['P', 'P'])).toBe(80);
    expect(calc('cless-grinder', ['D'])).toBe(50);   // Grinden 20 (20 Dec: was 30) + 30
    expect(calc('azn-cless-wild-card', ['P'])).toBe(50);
    expect(calc('jeffrey-strongman', ['P'])).toBe(20);
  });
  it('Silverstone: a Ronald does +30 too (Gandalf, 18 Dec: "he was there a lot too")', () => {
    const at = (pl: object) => { const s = board({ active: mos('ronald-master-chef', ['P', 'P', 'P']) }, { active: JEFF() }, pl); return E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total; };
    expect(at({ place: { uid: 'pl', id: 'silverstone', owner: 1 } }) - at({})).toBe(30);
  });
});

describe('The bot plays the set cards', () => {
  it('attaches friend-only Special Energy only to that friend', () => {
    const s = board({ active: mos('jeffrey-strongman'), bench: [mos('gandoe-destroyer')], hand: ['shadowboxen'] }, { active: JEFF() });
    expect(B.next(s, 0)).toMatchObject({ type: 'attach', target: s.players[0].bench[0].uid });
    const none = board({ active: mos('jeffrey-strongman'), hand: ['shadowboxen'] }, { active: JEFF() });
    expect(B.next(none, 0).type).not.toBe('attach');
  });
});
