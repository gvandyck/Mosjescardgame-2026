// Bench v2: the sets plan, batches 1 and 2 (Gandalf, 9 Dec 2026), through the real engine. Each card does what its text says,
// and a set card does nothing for anyone but its friend.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, respond, choose, withDice, handUid, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');   // Physical, 120 HP: no weakness against Physical or Digital attackers
const atkIndex = (id: string, name: string) => E.def(id).attacks.findIndex((a: any) => a.name === name);

describe('Batch 1', () => {
  it('Draaitafels: a Gandoe’s attack dice, roll 1 again once per turn', () => {
    let s = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D'], 0, ['draaitafels']) }, { active: JEFF() });
    s = withDice([1, 1, 1], () => attack(s, atkIndex('gandoe-cloude-wizard', 'Hocus Pocus')));
    expect(s.queue[0]).toMatchObject({ type: 'reroll', player: 0, src: 'draaitafels' });
    s = withDice([6], () => E.apply(s, { type: 'reroll', die: 0 }));
    expect(s.players[1].active.damage).toBe(20);
    expect(log(s)).toMatch(/Draaitafels rolls the 1 again: 6/);
  });
  it('Draaitafels: not for a Piecie’s dice', () => {
    let s = board({ active: mos('gandoe-cloude-wizard', ['D'], 50, ['draaitafels']), hand: ['kan-het'] }, { active: JEFF() });
    s = withDice([1], () => play(s, 'kan-het', { target: s.players[0].active.uid }));
    expect(s.queue.some((q: any) => q.src === 'draaitafels')).toBe(false);
  });
  it('MagicPrompt: a tool from the deck into the hand, deck shuffled', () => {
    let s = board({ active: mos('dj-8020'), hand: ['magicprompt'], deck: ['energy-physical', 'koksmes', 'energy-creative'] }, { active: JEFF() });
    s = play(s, 'magicprompt');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'magicprompt' });
    s = choose(s, s.queue[0].options[0]);
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['koksmes']);
    expect(s.players[0].deck).toHaveLength(2);
  });
  it('Shadowboxen: a Gandoe’s attacks +30 while attached (18 Dec: was +10)', () => {
    const s = board({ active: mos('gandoe-destroyer', ['P', 'shadowboxen']) }, { active: JEFF() });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total).toBe(50);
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
  it('Turblow: attach to an Aad: a tool from the deck onto him', () => {
    let s = board({ active: mos('aad-master-key'), hand: ['turblow'], deck: ['koksmes', 'energy-physical'] }, { active: JEFF() });
    s = E.apply(s, { type: 'attach', uid: handUid(s, 0, 'turblow'), target: s.players[0].active.uid });
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'turblow' });
    s = choose(s, s.queue[0].options[0]);
    expect(s.players[0].active.tools.map((t: any) => t.id)).toEqual(['koksmes']);
    expect(s.players[0].active.energy.map((e: any) => e.id)).toEqual(['turblow']);
  });
  it('Turblow can’t go onto anyone but an Aad', () => {
    const s = board({ active: mos('ronald-master-chef'), hand: ['turblow'] }, { active: JEFF() });
    expect(() => E.apply(s, { type: 'attach', uid: handUid(s, 0, 'turblow'), target: s.players[0].active.uid })).toThrow();
  });
  it('Terras Aad: a tool attached to an Aad costs 1 less; others pay full', () => {
    const s = board({ active: mos('aad-master-key'), bench: [mos('ronald-master-chef')], hand: ['koksmes'] }, { active: JEFF() }, { place: { uid: 'pl', id: 'terras-aad', owner: 1 } });
    const info = E.playInfo(s, 0, s.players[0].hand[0]);
    expect(info.ok).toBe(true);
    expect(info.targets).toEqual([s.players[0].active.uid]);   // no Energy: only the Aad can get it
    const s2 = play(s, 'koksmes', { target: s.players[0].active.uid });
    expect(s2.players[0].active.tools.map((t: any) => t.id)).toEqual(['koksmes']);
    const none = board({ active: mos('aad-master-key'), hand: ['koksmes'] }, { active: JEFF() });
    expect(E.playInfo(none, 0, none.players[0].hand[0]).ok).toBe(false);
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
  it('Roast-boekje: the opponent discards 1 random card', () => {
    let s = board({ active: mos('binti-sharp-tongue', ['C']), hand: ['roast-boekje'] }, { active: JEFF(), hand: ['gym', 'jensen', 'koksmes'] });
    s = play(s, 'roast-boekje');
    expect(s.players[1].hand).toHaveLength(2);
    expect(s.players[1].discard).toHaveLength(1);
  });
});

describe('Batch 2', () => {
  it('Perfect stepchart: a Chris retreats for 0', () => {
    const s = board({ active: mos('chris-beatmaker', ['perfect-stepchart']), bench: [JEFF()] }, { active: JEFF() });
    expect(E.retreatInfo(s, 0)).toMatchObject({ ok: true, cost: 0 });
  });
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
  it('Late Night clicks: attach to a Cless: draw 1', () => {
    let s = board({ active: mos('azn-cless-wild-card'), hand: ['late-night-clicks'] }, { active: JEFF() });
    s = E.apply(s, { type: 'attach', uid: handUid(s, 0, 'late-night-clicks'), target: s.players[0].active.uid });
    expect(s.players[0].hand).toHaveLength(1);
  });
  it('Night Vision: look at the opponent’s hand (nothing else happens)', () => {
    let s = board({ active: mos('flightsim-coert'), hand: ['night-vision'] }, { active: JEFF(), hand: ['gym', 'jensen'] });
    s = play(s, 'night-vision');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'night-vision', from: 'oppHand' });
    expect(s.queue[0].show).toHaveLength(2);
    s = choose(s, null);
    expect(s.players[1].hand).toHaveLength(2);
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
    s = withDice([1], () => attack(s, 1));
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'ownDice', player: 0, options: ['lucky-coin'] });
    s = respond(s, 'lucky-coin');
    expect(s.queue[0]).toMatchObject({ type: 'reroll', src: 'lucky-coin' });
    s = withDice([6], () => E.apply(s, { type: 'reroll', die: 0 }));
    expect(s.players[1].active.energy).toEqual([]);
    expect(log(s)).toMatch(/Lucky Cóin rolls the 1 again: 6/);
    const g = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']), hand: ['lucky-coin'] }, { active: JEFF() });
    const g2 = withDice([1, 1, 1], () => attack(g, 1));
    expect(g2.queue.length).toBe(0);
  });
  it('Autoclicker: a Jeffrey that did not attack: draw 1 at the end of your turn', () => {
    let s = board({ active: mos('jeffrey-maple', [], 0, ['autoclicker']) }, { active: JEFF() });
    s = E.apply(s, { type: 'endTurn' });
    expect(s.players[0].hand).toHaveLength(1);
    let t = board({ active: mos('jeffrey-maple', ['D', 'D', 'D'], 0, ['autoclicker']) }, { active: JEFF() });
    t = attack(t, 1);
    expect(t.players[0].hand).toHaveLength(0);
  });
  it('Silverstone: a Chris, Cless, West, Gandoe or Ronald does +30 (18 Dec: was +10); others don’t', () => {
    const place = { place: { uid: 'pl', id: 'silverstone', owner: 1 } };
    const calc = (id: string, en: string[]) => { const s = board({ active: mos(id, en) }, { active: JEFF() }, place); return E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total; };
    expect(calc('gandoe-destroyer', ['P'])).toBe(50);
    expect(calc('parkour-west', ['P'])).toBe(40);
    expect(calc('cless-grinder', ['D'])).toBe(50);   // Grinden 20 (20 Dec: was 30) + 30
    expect(calc('azn-cless-wild-card', ['P'])).toBe(50);
    expect(calc('jeffrey-strongman', ['P'])).toBe(20);
  });
  it('Silverstone: a Ronald does +30 too (Gandalf, 18 Dec: "he was there a lot too")', () => {
    const at = (pl: object) => { const s = board({ active: mos('ronald-master-chef', ['P', 'P', 'P']) }, { active: JEFF() }, pl); return E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total; };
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
