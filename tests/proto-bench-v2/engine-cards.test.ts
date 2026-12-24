// Bench v2: the 46 cards added on 2 Dec (docs/proto-bench-v2/card-list-for-design.md), through the real engine + bot.
// Same vm loader as engine.test.ts. Every card gets at least one check that it does what its text says.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js', 'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js', 'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js',
  'js/engine/effects.js', 'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const E = ctx.MosjesEngine, B = ctx.MosjesBot, deck = ctx.MOSJES_DECK;
E.setDeck(deck);

let n = 0;
const inst = (id: string) => ({ uid: 't' + n++, id });
const EN: any = { P: 'energy-physical', D: 'energy-digital', C: 'energy-creative' };
const mos = (id: string, energy: string[] = [], damage = 0, tools: string[] = []) =>
  ({ ...E.toPlay(inst(id)), energy: energy.map((e) => inst(EN[e] || e)), damage, tools: tools.map(inst) });
function board(p0: any, p1: any, extra: any = {}) {
  const s = E.newGame({ seed: 'cards' });
  s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
  [p0, p1].forEach((b: any, p: number) => {
    const pl = s.players[p];
    pl.active = b.active; pl.bench = b.bench || []; pl.hand = (b.hand || []).map(inst); pl.ko = [];
    pl.deck = (b.deck || ['energy-physical', 'energy-physical', 'energy-physical']).map(inst); pl.discard = (b.discard || []).map(inst);
  });
  Object.assign(s, extra);
  return s;
}
const hand = (s: any, p: number, id: string) => s.players[p].hand.find((c: any) => c.id === id).uid;
const play = (s: any, id: string, extra: any = {}) => E.apply(s, { type: 'play', uid: hand(s, 0, id), pay: [], ...extra });
const attack = (s: any, index: number, extra: any = {}) => E.apply(s, { type: 'attack', index, ...extra });
const pass = (s: any) => E.apply(s, { type: 'respond', use: false });
/* Force the next dice: replace E.die for one call chain. */
function withDice(rolls: number[], fn: () => any) {
  const die = E.die; let i = 0;
  E.die = () => rolls[i++ % rolls.length];
  try { return fn(); } finally { E.die = die; }
}

describe('The card pool', () => {
  it('has all 46 new cards with a number, and a rarity in packs.json', () => {
    const packs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/packs.json'), 'utf8'));
    expect(deck.cards.filter((c: any) => c.number > 25)).toHaveLength(127);   // + Affoe (20 Dec)   // + Firewall (19 Dec);   // card numbers per set since 9 Dec: see docs/proto-bench-v2/CARD-NUMBERS.md
    deck.cards.forEach((c: any) => expect(packs.rarity[c.id], c.id).toBeTruthy());
    deck.cards.filter((c: any) => c.kind === 'piecie').forEach((c: any) => expect(E.PIECIES[c.id], c.id).toBeTruthy());
  });
  it('the two starter decks follow the deck rules (6 Mosjes, 13 Energy, 7 Piecies, 2 Snelle, 2 Places)', () => {
    deck.decks.filter((d: any) => d.starter).forEach((d: any) => {
      const count = (k: string) => Object.keys(d.cards).filter((id) => E.def(id).kind === k).reduce((s, id) => s + d.cards[id], 0);
      expect([count('mosje'), count('energy'), count('piecie'), count('snelle'), count('place')], d.id).toEqual([6, 13, 7, 2, 2]);
    });
  });
});

describe('New Mosjes', () => {
  it('Gandoe, The Destroyer: Lichten Uit 90 and discards 1 Energy from Gandoe, no cooldown (20 Dec)', () => {
    let s = board({ active: mos('gandoe-destroyer', ['P', 'P', 'P', 'P']) }, { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner')] });
    s = attack(s, 1);
    expect(s.players[1].active.damage).toBe(90);
    expect(s.players[0].active.energy).toHaveLength(3);
    expect(s.players[0].discard.some((c: any) => c.id === 'energy-physical')).toBe(true);
    s.current = 0; s.turn += 1; s.queue = [];
    expect(E.attackInfo(s, 0)[1].ok).toBe(true);   // still P P + 1: can use it again
    const t = attack(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: mos('jeffrey-strongman') }), 1);
    t.current = 0; t.turn += 1; t.queue = [];
    expect(t.players[0].active.energy).toHaveLength(2);
    expect(E.attackInfo(t, 0)[1].ok).toBe(false);   // 2 Energy left: not enough
    expect(E.attackInfo(t, 0)[0].ok).toBe(true);   // Prikje still works
  });
  it('Parkour West: Muurtje Over switches; Over Alle Daken on a 4+ blocks the next attack', () => {
    let s = board({ active: mos('parkour-west', ['P', 'P']), bench: [mos('alyssa-bulldozer')] }, { active: mos('jeffrey-strongman', ['P']) });
    const s1 = attack(s, 0);
    expect(s1.players[0].active.id).toBe('alyssa-bulldozer');
    s = withDice([5], () => attack(s, 1));
    expect(s.players[0].active.shieldOn).toBe(4);
    s = E.apply(s, { type: 'attack', index: 0 });
    expect(s.players[0].active.damage).toBe(0);
  });
  it('FPS Coert: Headshot puts 30 on a Benched Mosje; Zo is Natuur stops it', () => {
    const b = () => board({ active: mos('fps-coert', ['D', 'D']) }, { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner')] });
    expect(attack(b(), 0).players[1].bench[0].damage).toBe(30);
    expect(attack(b(), 0).players[1].active.damage).toBe(0);
    const z = b(); z.place = { uid: 'z', id: 'zo-is-natuur', owner: 1 };
    expect(attack(z, 0).players[1].bench[0].damage).toBe(0);
  });
  it('Binti: Binti Brandt does 40 and puts exactly 5 on a Benched Mosje, which counts for a later Knock Out', () => {
    const s = attack(board({ active: mos('binti-sharp-tongue', ['C', 'C']) }, { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner', [], 60)] }), 0);
    expect(s.players[1].active.damage).toBe(60);   // 40 + 20 weakness
    expect(s.players[1].bench[0].damage).toBe(65);   // 60 + 5 of 70 HP
    expect(E.hpLeft(s.players[1].bench[0])).toBe(5);
    const k = attack(board({ active: mos('binti-sharp-tongue', ['C', 'C']) }, { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner', [], 65)] }), 0);
    expect(k.players[1].bench).toHaveLength(0);   // 65 + 5 = 70: Knocked Out
    expect(k.players[0].ko).toHaveLength(1);
  });
  it('Cless, The Grinder: Hoogste Level 90; Jeffrey, The Maple: Bossen 80; both discard 1 Energy from themselves (20 Dec)', () => {
    const c = attack(board({ active: mos('cless-grinder', ['D', 'D', 'D']) }, { active: mos('jeffrey-strongman') }), 1);
    expect([c.players[1].active.damage, c.players[0].active.energy.length]).toEqual([90, 2]);
    const j = attack(board({ active: mos('jeffrey-maple', ['D', 'D', 'D', 'D']) }, { active: mos('jeffrey-strongman') }), 1);
    expect([j.players[1].active.damage, j.players[0].active.energy.length]).toEqual([80, 3]);
  });
  it('Martin: Vol Gas does 80 and discards 1 Energy from Martin', () => {
    const s = attack(board({ active: mos('martin-precision-driver', ['D', 'D', 'D']) }, { active: mos('jeffrey-strongman') }), 1);
    expect(s.players[1].active.damage).toBe(80);
    expect(s.players[0].active.energy).toHaveLength(2);
  });
  it('Flightsim Coert, Chris: draw 2; Butter Landing heals 20 on one of your Mosjes (20 Dec)', () => {
    expect(attack(board({ active: mos('flightsim-coert', ['D']) }, { active: mos('jeffrey-strongman') }), 0).players[0].hand).toHaveLength(2);
    expect(attack(board({ active: mos('chris-beatmaker', ['C']) }, { active: mos('jeffrey-strongman') }), 0).players[0].hand).toHaveLength(2);
    const s = attack(board({ active: mos('flightsim-coert', ['D', 'D', 'D'], 30) }, { active: mos('jeffrey-strongman') }), 1);
    expect(s.players[0].active.damage).toBe(10);
    const b = board({ active: mos('flightsim-coert', ['D', 'D', 'D'], 30), bench: [mos('youri-speedrunner', [], 40)] }, { active: mos('jeffrey-strongman') });
    expect(E.attackInfo(b, 0)[1].needs).toBe('ownAny');
    const t = attack(b, 1, { target: b.players[0].bench[0].uid });
    expect(t.players[0].bench[0].damage).toBe(20);   // the picked Bench Mosje heals
    expect(t.players[0].active.damage).toBe(30);     // not Coert
    const auto = attack(board({ active: mos('flightsim-coert', ['D', 'D', 'D'], 10), bench: [mos('youri-speedrunner', [], 40)] }, { active: mos('jeffrey-strongman') }), 1);
    expect(auto.players[0].bench[0].damage).toBe(20);   // no pick: the most hurt one
  });
  it('Chris: Stepchart does 20 per 4+ on 3 dice', () => {
    const b = board({ active: mos('chris-beatmaker', ['C', 'C', 'C']) }, { active: mos('jeffrey-strongman') });
    const s = withDice([4, 6, 1], () => attack(b, 1));
    expect(s.players[1].active.damage).toBe(40 + 20);   // 2 hits, + Creative beats Physical
  });
  it('Jeffrey, The Silent Gambler: Bluf shows their hand; Dubbel of Niks on a 4+ discards their Energy', () => {
    let s = attack(board({ active: mos('jeffrey-silent-gambler', ['C']) }, { active: mos('jeffrey-strongman'), hand: ['gym', 'kleine-taks'] }), 0);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'look', player: 0 });
    expect(s.queue[0].show).toHaveLength(2);
    s = E.apply(s, { type: 'choose', uid: null });
    expect(s.current).toBe(1);
    const d = withDice([4], () => attack(board({ active: mos('jeffrey-silent-gambler', ['C', 'C']) }, { active: mos('jeffrey-strongman', ['P']) }), 1));
    expect(d.players[1].active.energy).toHaveLength(0);
  });
  it('Ming: Zwoele Ming Power +20 after a Place this turn', () => {
    let s = board({ active: mos('ming-natural', ['C', 'C', 'C']), hand: ['arcade'] }, { active: mos('jeffrey-strongman') });
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(50 + 20);   // Creative beats Physical
    s = E.apply(s, { type: 'place', uid: hand(s, 0, 'arcade') });
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(50 + 20 + 20);
  });
  /* Tuk is a healing tank (Gandalf, 24 Dec): the die roll is her ability, also from de Bank; her attack is plain. */
  const TUK = 'tuk-healing-spirit';
  const cuddle = (s: any, by: any, on: any, roll: number) => withDice([roll], () => E.apply(s, { type: 'ability', uid: by.uid, target: on.uid }));
  it('Tuk: Kattenknuffel is an ability, 4+ removes 30 damage, 1–3 removes 10', () => {
    [[1, 50], [3, 50], [4, 30], [6, 30]].forEach(([roll, left]) => {
      const s = board({ active: mos(TUK), bench: [mos('youri-speedrunner', [], 60)] }, { active: mos('jeffrey-strongman') });
      const x = cuddle(s, s.players[0].active, s.players[0].bench[0], roll);
      expect(x.players[0].bench[0].damage, 'rolled ' + roll).toBe(left);
      expect(x.current).toBe(0);   // her turn goes on
      expect(x.flow).toBeNull();
    });
  });
  it('Tuk: works from de Bank and without Energy, once per turn for each Tuk, on herself too', () => {
    let s = board({ active: mos('jeffrey-strongman', [], 100), bench: [mos(TUK, [], 20), mos(TUK)] }, { active: mos('jeffrey-strongman') });
    const [t1, t2] = s.players[0].bench;
    s = cuddle(s, t1, s.players[0].active, 5);
    expect(s.players[0].active.damage).toBe(70);
    expect(() => cuddle(s, t1, s.players[0].active, 5)).toThrow('Already used this turn');
    s = cuddle(s, t2, t1, 5);
    expect(s.players[0].bench[0].damage).toBe(0);
  });
  it('Tuk: DJ 80/20 may roll her die again', () => {
    const s = board({ active: mos(TUK, [], 60), bench: [mos('dj-8020')] }, { active: mos('jeffrey-strongman') });
    const tuk = s.players[0].active;
    const x = withDice([1, 6], () => {
      const y = E.apply(s, { type: 'ability', uid: tuk.uid, target: tuk.uid });
      expect(y.queue[0]).toMatchObject({ type: 'reroll', player: 0 });
      return E.apply(y, { type: 'reroll', die: 0 });
    });
    expect(x.players[0].active.damage).toBe(30);
  });
  it('Tuk: her attack has a fixed damage and no die, and she has more HP', () => {
    const d = E.def({ id: TUK }), s = board({ active: mos(TUK, ['C', 'C'], 30) }, { active: mos('jeffrey-strongman') });
    expect([d.hp, d.retreat, d.attacks[0].damage]).toEqual([120, 0, 30]);   // Gandalf, 24 Dec
    expect(d.attacks).toHaveLength(1);
    expect(typeof d.attacks[0].damage).toBe('number');
    const x = attack(s, 0);
    expect(x.players[1].active.damage).toBe(d.attacks[0].damage + 20);   // Creative beats Physical
    expect(x.players[0].active.damage).toBe(30);
  });
  it('DJ 80/20: after a roll the owner may roll 1 die again (once per turn)', () => {
    let s = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']), bench: [mos('dj-8020')] }, { active: mos('jeffrey-strongman') });
    s = withDice([1, 1, 1, 6], () => {
      let x = attack(s, 1);
      expect(x.queue[0]).toMatchObject({ type: 'reroll', player: 0 });
      return E.apply(x, { type: 'reroll', die: 0 });
    });
    expect(s.players[1].active.damage).toBe(30);
  });
  it('Jeffrey, The Maple: Scroll Gokken does 20 damage, hit or miss, and still rolls for +30 next turn (Gandalf, 24 Dec)', () => {
    const foe = () => ({ active: mos('jeffrey-strongman') });
    const miss = withDice([2], () => attack(board({ active: mos('jeffrey-maple', ['D']) }, foe()), 0));
    expect(miss.players[1].active.damage).toBe(20);
    expect(miss.players[0].active.nextBoost).toBeNull();
    let hit = withDice([5], () => attack(board({ active: mos('jeffrey-maple', ['D', 'D', 'D']) }, foe()), 0));
    expect(hit.players[1].active.damage).toBe(20);
    hit = E.apply(hit, { type: 'endTurn' });
    expect(E.attackInfo(hit, 0).map((a: any) => a.calc.total)).toEqual([20 + 30, 80 + 30]);
  });
  it('Jeffrey, The Maple: Scroll Gokken 4+ = +30 next turn; Cless: Grinden attaches from the discard', () => {
    let s = withDice([5], () => attack(board({ active: mos('jeffrey-maple', ['D', 'D', 'D']) }, { active: mos('jeffrey-strongman') }), 0));
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(80 + 30);   // Bossen 80 (balance 2 Dec)
    const g = attack(board({ active: mos('cless-grinder', ['D']), discard: ['energy-digital'] }, { active: mos('jeffrey-strongman') }), 0);
    expect(g.players[0].active.energy).toHaveLength(2);
    expect(g.players[1].active.damage).toBe(20);   // Grinden 20 (was 30, 20 Dec)
  });
  it('Ronald, The Master Chef: Even Prepjes attaches Ronald Kip from the deck and heals', () => {
    const s = attack(board({ active: mos('ronald-master-chef', ['P'], 70), deck: ['gym', 'ronald-kip'] }, { active: mos('jeffrey-strongman') }), 0);
    expect(s.players[0].active.energy.map((e: any) => e.id)).toContain('ronald-kip');
    expect(s.players[0].active.damage).toBe(10);
  });
});

describe('New Energy and Places', () => {
  it("Coert's Bong: a Coert takes 40 less; Fles Fireman: a Ronald +60 this turn (18 Dec: both were 20)", () => {
    const s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('coert-tech-savant', ['coerts-bong']) });
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(60 + 20 - 40);
    let f = board({ active: mos('ronald-dr-phill-osoof', ['C']), hand: ['fles-fireman'] }, { active: mos('jeffrey-strongman') });
    f = E.apply(f, { type: 'attach', uid: hand(f, 0, 'fles-fireman'), target: f.players[0].active.uid });
    expect(E.attackInfo(f, 0)[0].calc.total).toBe(20 + 60 + 20);
  });
  it("#Woonkamer / Het Podium +30 by type (18 Dec: was +10); Ronnie's Kitchen +30 healing (18 Dec); Dooie Boel: no Snelle", () => {
    const w = board({ active: mos('coert-tech-savant', ['D', 'D']) }, { active: mos('binti-sharp-tongue') }, { place: { uid: 'w', id: 'woonkamer', owner: 0 } });
    expect(E.attackInfo(w, 0)[0].calc.total).toBe(50 + 30 + 20);   // Aloha 50 (balance 2 Dec)
    const pd = board({ active: mos('binti-sharp-tongue', ['C', 'C']) }, { active: mos('jeffrey-strongman') }, { place: { uid: 'h', id: 'het-podium', owner: 0 } });
    expect(E.attackInfo(pd, 0)[0].calc.total).toBe(40 + 30 + 20);   // Binti Brandt 40 (balance 2 Dec)
    let k = board({ active: mos('binti-sharp-tongue', [], 90), hand: ['kannetje-melk'] }, { active: mos('jeffrey-strongman') }, { place: { uid: 'k', id: 'ronnies-kitchen', owner: 0 } });
    k = E.apply(k, { type: 'attach', uid: hand(k, 0, 'kannetje-melk'), target: k.players[0].active.uid });
    expect(k.players[0].active.damage).toBe(30);
    const d = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('gandoe-cloude-wizard', ['D']), hand: ['protector'] }, { place: { uid: 'd', id: 'dooie-boel', owner: 0 } });
    expect(attack(d, 1).queue).toHaveLength(0);
  });
});

describe('New Piecies', () => {
  it('Protein Shake heals 90 on a Physical Mosje; Texas Pizza 60, a Coert 120 (18 Dec)', () => {
    const p = board({ active: mos('jeffrey-strongman', [], 100), hand: ['protein-shake'] }, { active: mos('jeffrey-strongman') });
    expect(play(p, 'protein-shake', { target: p.players[0].active.uid }).players[0].active.damage).toBe(10);
    const s = board({ active: mos('coert-tech-savant', [], 100), hand: ['texas-pizza'] }, { active: mos('jeffrey-strongman') });
    expect(play(s, 'texas-pizza', { target: s.players[0].active.uid }).players[0].active.damage).toBe(0);
  });
  it('Mouse finds a Digital Mosje; TemPiecie returns a Piecie from the discard', () => {
    let s = board({ active: mos('jeffrey-strongman'), hand: ['mouse'], deck: ['gym', 'cless-grinder'] }, { active: mos('jeffrey-strongman') });
    s = play(s, 'mouse');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'mouse' });
    s = E.apply(s, { type: 'choose', uid: s.queue[0].options[0] });
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['cless-grinder']);
    let t = board({ active: mos('jeffrey-strongman'), hand: ['tempiecie'], discard: ['harde-didde'] }, { active: mos('jeffrey-strongman') });
    t = play(t, 'tempiecie');
    t = E.apply(t, { type: 'choose', uid: t.queue[0].options[0] });
    expect(t.players[0].hand.map((c: any) => c.id)).toEqual(['harde-didde']);
  });
  it('Yoke & Pedals (6 Dec): only on a Digital Mosje; +60, a Coert +90 (18 Dec: was +20 / +30)', () => {
    let s = board({ active: mos('jeffrey-strongman', ['P']), hand: ['yoke-pedals'] }, { active: mos('jeffrey-strongman') });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).ok).toBe(false);   // Jeffrey is Physical: no Digital Mosje to attach to
    let d = board({ active: mos('cless-grinder', ['D', 'D', 'D', 'D']), bench: [mos('coert-tech-savant', ['D', 'D', 'D'])], hand: ['yoke-pedals', 'yoke-pedals'] }, { active: mos('jeffrey-strongman') });
    const base = E.attackInfo(d, 0)[0].calc.total;
    d = play(d, 'yoke-pedals', { target: d.players[0].active.uid, pay: [d.players[0].active.energy[3].uid] });   // cost 1
    expect(E.attackInfo(d, 0)[0].calc.total).toBe(base + 60);
    const coert = d.players[0].bench[0];
    expect(E.toolFits(coert, d.players[0].hand[0])).toBe(true);
    d.players[0].active = coert; d.players[0].bench = [];
    const without = E.attackInfo(d, 0)[0].calc.total;
    coert.tools.push(d.players[0].hand.pop());
    const info = E.attackInfo(d, 0)[0].calc;
    expect(info.total).toBe(without + 90);   // a Coert: +90
    expect(info.parts.some((x: any) => x[0] === 'Yoke & Pedals' && x[1] === 90)).toBe(true);
  });
  it('Boxing Gloves (9 Dec): in the Destroyer set; only on a Physical Mosje; +30, a Gandoe or Michelle +60 (18 Dec: was +10 / +20)', () => {
    expect(E.def('boxing-gloves')).toMatchObject({ kind: 'piecie', subtype: 'Tool · Gear', cost: 1, onlyType: 'Physical', number: 8 });
    const s = board({ active: mos('cless-grinder', ['D']), hand: ['boxing-gloves'] }, { active: mos('jeffrey-strongman') });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).ok).toBe(false);   // Cless is Digital: no Physical Mosje to attach to
    for (const [id, plus] of [['jeffrey-strongman', 30], ['gandoe-destroyer', 60], ['michelle-iron-tuk', 60]] as [string, number][]) {
      let d = board({ active: mos(id, ['P', 'P', 'P', 'P']), hand: ['boxing-gloves'] }, { active: mos('jeffrey-strongman') });
      const base = E.attackInfo(d, 0)[0].calc.total;
      d = play(d, 'boxing-gloves', { target: d.players[0].active.uid, pay: [d.players[0].active.energy[3].uid] });   // cost 1
      const info = E.attackInfo(d, 0)[0].calc;
      expect(info.total, id).toBe(base + plus);
      expect(info.parts.some((x: any) => x[0] === 'Boxing Gloves' && x[1] === plus)).toBe(true);
    }
  });
  it('De Box and Eendjes Voeren, 9 Dec: Places; attacks by a Gandoe / a Michelle do +60 (18 Dec: was +20), others nothing', () => {
    expect(E.def('de-box')).toMatchObject({ kind: 'place', number: 9 });
    expect(E.def('eendjes-voeren')).toMatchObject({ kind: 'place', number: 16 });
    for (const [place, id, plus] of [['de-box', 'gandoe-destroyer', 60], ['de-box', 'michelle-iron-tuk', 0], ['eendjes-voeren', 'michelle-iron-tuk', 60], ['eendjes-voeren', 'gandoe-destroyer', 0]] as [string, string, number][]) {
      const d = board({ active: mos(id, ['P', 'P', 'P', 'P']) }, { active: mos('jeffrey-strongman') });
      const base = E.attackInfo(d, 0)[0].calc.total;
      d.place = { id: place, uid: 'pl1', owner: 0 };
      expect(E.attackInfo(d, 0)[0].calc.total, place + ' + ' + id).toBe(base + plus);
    }
  });
  it('Tuk is Michelle (Gandalf, 9 Dec): Eendjes Voeren +60 and Bowie & Stormey 30 less work on her too', () => {
    expect(E.isFriend(mos('tuk-healing-spirit'), ['Michelle'])).toBe(true);
    const d = board({ active: mos('tuk-healing-spirit', ['C', 'C', 'C', 'C']) }, { active: mos('jeffrey-strongman') });
    d.place = { id: 'eendjes-voeren', uid: 'pl1', owner: 0 };   // Tuk's attack rolls a die, so check the part, not the total
    expect(JSON.stringify(E.attackInfo(d, 0)[0].calc)).toContain('Eendjes Voeren');
    expect(E.petReduction('bowie-stormey', mos('tuk-healing-spirit'))).toBe(30);
  });
  it('DJ 80/20 is Gandoe (Gandalf, 9 Dec): De Box and Bowie & Stormey work on him too', () => {
    expect(E.isFriend(mos('dj-8020'), ['Gandoe'])).toBe(true);
    const d = board({ active: mos('dj-8020', ['C', 'C', 'C', 'C']) }, { active: mos('jeffrey-strongman') });
    d.place = { id: 'de-box', uid: 'pl1', owner: 0 };
    expect(JSON.stringify(E.attackInfo(d, 0)[0].calc)).toContain('De Box');
    expect(E.petReduction('bowie-stormey', mos('dj-8020'))).toBe(30);
  });
  it('Martin is West (Gandalf, 9 Dec): "a West" cards count him', () => {
    expect(E.isFriend(mos('martin-precision-driver'), ['West'])).toBe(true);
  });
  it('Malibu Cola (6 Dec): a tool for any type; 19 Dec: +30 during your next 3 turns, only while the Mosje has damage on it', () => {
    expect(E.def('malibu-cola')).toMatchObject({ kind: 'piecie', cost: 1, number: 112 });   // 112 since 20 Dec (no empty numbers)
    let s = board({ active: mos('jeffrey-strongman', ['P', 'P']), hand: ['malibu-cola'] }, { active: mos('jeffrey-strongman') });
    const base = E.attackInfo(s, 0)[0].calc.total;
    s = play(s, 'malibu-cola', { target: s.players[0].active.uid, pay: [s.players[0].active.energy[1].uid] });   // cost 1
    expect(s.players[0].active.tools[0].left).toBe(3);
    s.players[0].active.damage = 20;
    expect(E.attackInfo(s, 0)[0].calc.total).toBe(base);   // not on the turn you play it
    s.players[0].active.tools[0].onTurn = s.turn;          // one of its 3 turns (substance-rework.test.ts plays them out)
    const hurt = E.attackInfo(s, 0)[0].calc;
    expect(hurt.total).toBe(base + 30);
    s.players[0].active.damage = 0;   // healed to 0: no bonus again
    expect(E.attackInfo(s, 0)[0].calc.total).toBe(base);
  });
  it('Keyboard (6 Dec): the same effect as Mouse, under its own name', () => {
    expect(E.def('keyboard')).toMatchObject({ kind: 'piecie', subtype: 'Gear', cost: 0, number: 5, text: E.def('mouse').text });
    let s = board({ active: mos('jeffrey-strongman'), hand: ['keyboard'], deck: ['gym', 'cless-grinder', 'parkour-west'] }, { active: mos('jeffrey-strongman') });
    s = play(s, 'keyboard');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'keyboard' });
    expect(s.queue[0].options).toHaveLength(1);   // only the Digital Mosje
    s = E.apply(s, { type: 'choose', uid: s.queue[0].options[0] });
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['cless-grinder']);
    expect(JSON.stringify(s.log)).toContain('Keyboard finds');
  });
  it('Super Saiyan Mos +60; Laat me chillen! −60 on their next attack (18 Dec: were +30 / −20)', () => {
    const s = play(board({ active: mos('jeffrey-strongman', ['P']), hand: ['super-saiyan-mos'] }, { active: mos('jeffrey-strongman') }), 'super-saiyan-mos');
    expect(E.attackInfo(s, 0)[0].calc.total).toBe(20 + 60);
    let c = play(board({ active: mos('jeffrey-strongman'), hand: ['laat-me-chillen'] }, { active: mos('gandoe-destroyer', ['P', 'P', 'P']) }), 'laat-me-chillen');
    c = E.apply(c, { type: 'endTurn' });
    expect(E.attackInfo(c, 1)[1].calc.total).toBe(90 - 60);   // Lichten Uit 90
  });
  it('Laat me chillen! stacks: every copy takes off 60 more (18 Dec: was 20), for one turn only', () => {
    let s = board({ active: mos('jeffrey-strongman'), hand: ['laat-me-chillen', 'laat-me-chillen', 'laat-me-chillen'] }, { active: mos('gandoe-destroyer', ['P', 'P', 'P']) });
    s = play(play(s, 'laat-me-chillen'), 'laat-me-chillen');
    expect(s.log[s.log.length - 1].text).toContain('takes 120 less damage');
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 1)[1].calc.total).toBe(0);   // Lichten Uit 90 − 120
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'play', uid: hand(s, 0, 'laat-me-chillen'), pay: [] });   // a new turn starts at 60 again
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 1)[1].calc.total).toBe(90 - 60);
  });
  it('Harde Didde Knocks Out a Mosje with 30 HP or less left', () => {
    const s = board({ active: mos('jeffrey-strongman', ['P']), hand: ['harde-didde'] }, { active: mos('youri-speedrunner', [], 40), bench: [mos('coert-tech-savant')] });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[1].active.uid]);
    const s2 = play(s, 'harde-didde', { target: s.players[1].active.uid });
    expect(s2.players[0].ko).toHaveLength(1);
  });
  it('Stookerino: they pick a card to discard; Jantje Jantje...: you pick their Piecie or Snelle', () => {
    let s = play(board({ active: mos('jeffrey-strongman'), hand: ['stookerino'] }, { active: mos('jeffrey-strongman'), hand: ['gym', 'jensen'] }), 'stookerino');
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'stookerino', player: 1 });
    s = E.apply(s, B.next(s, 1));
    expect(s.players[1].hand).toHaveLength(1);
    let j = play(board({ active: mos('jeffrey-strongman', ['P']), hand: ['jantje-jantje'] }, { active: mos('jeffrey-strongman'), hand: ['gym', 'jensen'] }), 'jantje-jantje');
    expect(j.queue[0].options).toHaveLength(1);   // only the Snelle, not the Place
    j = E.apply(j, { type: 'choose', uid: j.queue[0].options[0] });
    expect(j.players[1].hand.map((c: any) => c.id)).toEqual(['gym']);
  });
  it('Shhh, popo komt!: no Places until the end of your next turn; Slecht Gezet destroys the Place', () => {
    let s = board({ active: mos('jeffrey-strongman'), hand: ['shhh-popo'] }, { active: mos('jeffrey-strongman'), hand: ['gym', 'slecht-gezet'] }, { place: { uid: 'a', id: 'arcade', owner: 0 } });
    s = play(s, 'shhh-popo');
    s = E.apply(s, { type: 'endTurn' });
    expect(E.playInfo(s, 1, s.players[1].hand[0]).ok).toBe(false);
    expect(E.playInfo(s, 1, s.players[1].hand[1]).ok).toBe(false);
    s = E.apply(s, { type: 'endTurn' });
    s = E.apply(s, { type: 'endTurn' });   // end of the player's next turn: Shhh ends
    expect(s.lasting).toHaveLength(0);
    expect(s.players[0].discard.map((c: any) => c.id)).toContain('shhh-popo');
    s = E.apply(s, { type: 'play', uid: hand(s, 1, 'slecht-gezet'), pay: [] });
    expect(s.place).toBe(null);
  });
  it('One Place at a time (Gandalf, 24 Dec): nobody can play a Place while one is in play, theirs or your own', () => {
    [0, 1].forEach((owner) => {
      const s = board({ active: mos('jeffrey-strongman'), hand: ['gym'] }, { active: mos('jeffrey-strongman') }, { place: { uid: 'a', id: 'arcade', owner } });
      expect(E.playInfo(s, 0, s.players[0].hand[0])).toEqual({ ok: false, reason: 'Arcade is still in play. Only one Place at a time' });
      expect(() => E.apply(s, { type: 'place', uid: hand(s, 0, 'gym') })).toThrow('Only one Place at a time');
      expect(s.place.id).toBe('arcade');
    });
  });
  it('Slecht Gezet opens the Place slot again', () => {
    let s = board({ active: mos('jeffrey-strongman'), hand: ['slecht-gezet', 'gym'] }, { active: mos('jeffrey-strongman') }, { place: { uid: 'a', id: 'arcade', owner: 1 } });
    s = play(s, 'slecht-gezet');
    expect(s.players[1].discard.map((c: any) => c.id)).toEqual(['arcade']);
    s = E.apply(s, { type: 'place', uid: hand(s, 0, 'gym') });
    expect(s.place).toMatchObject({ id: 'gym', owner: 0 });
  });
  it('Tools: Koksmes +20 (a Ronald +40; 18 Dec: was +10 / +20), Hawaiishirt retreat −1 (a Coert 0), Dumbbells +20 HP, max 1 Pet', () => {
    const k = board({ active: mos('ronald-dr-phill-osoof', ['C'], 0, ['koksmes']) }, { active: mos('michelle-iron-tuk') });
    expect(E.attackInfo(k, 0)[0].calc.total).toBe(20 + 40 + 20 - 10);
    const h = board({ active: mos('coert-tech-savant', [], 0, ['hawaiishirt']), bench: [mos('youri-speedrunner')] }, { active: mos('jeffrey-strongman') });
    expect(E.retreatInfo(h, 0).cost).toBe(0);
    expect(E.maxHp(mos('youri-speedrunner', [], 0, ['dumbbells']))).toBe(90);
    const p = board({ active: mos('jeffrey-strongman', ['P'], 0, ['tony']), hand: ['katten-vogels'] }, { active: mos('jeffrey-strongman') });
    expect(E.playInfo(p, 0, p.players[0].hand[0]).ok).toBe(false);
  });
  it('Pets: 20 less, their friends 30 less (18 Dec: was 10 / 20)', () => {
    const s = board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: mos('ming-natural', [], 0, ['mings-daggoe']) });
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(90 - 30);   // Lichten Uit 90
    const v = board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: mos('michelle-iron-tuk', [], 0, ['viannapoes']) });
    expect(E.attackInfo(v, 0)[1].calc.total).toBe(90 - 20 - 10);
  });
  it('Bong Hit Demolition destroys a tool; De Belt moves one to your Mosje', () => {
    const b = board({ active: mos('jeffrey-strongman', ['P']), hand: ['bong-hit-demolition'] }, { active: mos('jeffrey-strongman', [], 0, ['koksmes']) });
    const b2 = play(b, 'bong-hit-demolition', { target: b.players[1].active.uid });
    expect(b2.players[1].active.tools).toHaveLength(0);
    expect(b2.players[1].discard.map((c: any) => c.id)).toContain('koksmes');
    const d = board({ active: mos('jeffrey-strongman', ['P', 'P']), hand: ['de-belt'] }, { active: mos('jeffrey-strongman', [], 0, ['koksmes']) });
    const d2 = play(d, 'de-belt', { target: d.players[1].active.uid });
    expect(d2.players[0].active.tools.map((t: any) => t.id)).toEqual(['koksmes']);
  });
});

describe('Rebouleh (changed 5 Dec 2026: hyper like a Red Bull)', () => {
  it('your Active attacks twice this turn, then has a sugar crash: no attacks during your next turn', () => {
    let s = play(board({ active: mos('jeffrey-strongman', ['P']), hand: ['rebouleh'] }, { active: mos('jeffrey-strongman'), bench: [mos('coert-tech-savant')] }), 'rebouleh');
    s = attack(s, 0);
    expect(s.current).toBe(0);                       // the first attack does not end the turn
    expect(s.players[1].active.damage).toBe(20);
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);     // the same attack again is fine
    s = attack(s, 0);
    expect(s.players[1].active.damage).toBe(40);
    expect(s.current).toBe(1);                       // the second attack ends the turn
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0]).toMatchObject({ ok: false, reason: expect.stringContaining('Sugar crash') });
    s = E.apply(s, { type: 'endTurn' });
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);     // the crash is over
  });
  it('no self-damage and no Energy any more; not on turn 1, not twice in one turn', () => {
    const s = play(board({ active: mos('jeffrey-strongman', ['P']), hand: ['rebouleh', 'rebouleh', 'energy-physical'] }, { active: mos('jeffrey-strongman') }), 'rebouleh');
    expect(s.players[0].active.damage).toBe(0);
    expect(s.players[0].active.energy).toHaveLength(1);
    expect(E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === 'rebouleh')).reason).toMatch(/already hyper/);
    const t1 = board({ active: mos('jeffrey-strongman', ['P']), hand: ['rebouleh'] }, { active: mos('jeffrey-strongman') }, { turn: 1 });
    expect(E.playInfo(t1, 0, t1.players[0].hand[0]).ok).toBe(false);
  });
  it('the bot plays it when it can attack, and then attacks twice', () => {
    let s = board({ active: mos('jeffrey-strongman', ['P']), hand: ['rebouleh'] }, { active: mos('jeffrey-strongman'), bench: [mos('coert-tech-savant')] });
    for (let i = 0; i < 20 && s.current === 0 && s.phase === 'main'; i++) s = E.apply(s, B.next(s, E.actor(s)));
    expect(s.players[0].discard.some((c: any) => c.id === 'rebouleh')).toBe(true);
    expect(s.players[1].active.damage).toBe(40);
  });
});

describe('Draft Mosjes of 5 Dec 2026: Aad, The Master Key and Chris, Widestance', () => {
  const choose = (s: any, uid: any) => E.apply(s, { type: 'choose', uid });
  it('Aad is weak to Digital (the type triangle), like the other Creative Mosjes', () => {
    expect(E.def('aad-master-key')).toMatchObject({ type: 'Creative', weakness: 'Digital', hp: 120 });
    const s = board({ active: mos('gandoe-cloude-wizard', ['D', 'D']) }, { active: mos('aad-master-key') });
    expect(E.attackInfo(s, 0)[0].calc.parts.map((x: any) => x[0])).toContain('weak');
  });
  it('Sleuteltje Bijmaken: a tool from the deck onto the Mosje you pick, deck shuffled', () => {
    let s = board({ active: mos('aad-master-key', ['C']), bench: [mos('jeffrey-strongman')], deck: ['energy-physical', 'dumbbells', 'energy-physical', 'koksmes'] },
      { active: mos('jeffrey-strongman') });
    s = attack(s, 0);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'sleuteltje', player: 0 });
    expect(s.queue[0].options.map((u: string) => s.players[0].deck.find((c: any) => c.uid === u).id).sort()).toEqual(['dumbbells', 'koksmes']);
    const db = s.players[0].deck.find((c: any) => c.id === 'dumbbells').uid, bench = s.players[0].bench[0].uid;
    s = choose(s, db);
    expect(s.queue[0]).toMatchObject({ kind: 'sleuteltje-mosje', options: [s.players[0].active.uid, bench] });
    s = choose(s, bench);
    expect(s.players[0].bench[0].tools.map((x: any) => x.id)).toEqual(['dumbbells']);
    expect(s.players[0].deck).toHaveLength(3);
    expect(s.current).toBe(1);
  });
  it('Sleuteltje Bijmaken with no tool in the deck just shuffles and ends the turn', () => {
    const s = attack(board({ active: mos('aad-master-key', ['C']) }, { active: mos('jeffrey-strongman') }), 0);
    expect(s.queue).toHaveLength(0);
    expect(s.current).toBe(1);
  });
  it('Op Slot: 50, +20 with a Gandoe in play; no Snelle for them until the end of your next turn', () => {
    const plain = board({ active: mos('aad-master-key', ['C', 'C', 'C']) }, { active: mos('dj-8020') });   // Creative: no weakness
    expect(E.attackInfo(plain, 0)[1].calc.total).toBe(50);
    const g = board({ active: mos('aad-master-key', ['C', 'C', 'C']), bench: [mos('gandoe-destroyer')] }, { active: mos('dj-8020') });
    expect(E.attackInfo(g, 0)[1].calc.total).toBe(70);
    let s = board({ active: mos('aad-master-key', ['C', 'C', 'C']) }, { active: mos('jeffrey-strongman', ['P']), bench: [mos('youri-speedrunner')], hand: ['protector'] });
    s = attack(s, 1);                                   // they could answer Op Slot itself with The Protector: pass
    if (s.queue.length) s = pass(s);
    expect(s.players[1].noSnelleUntil).toBe(5);
    expect(s.current).toBe(1);
    s = E.apply(s, { type: 'endTurn' });                // our next turn (5): no Snelle offered against our attack
    s = attack(s, 0);
    expect(s.queue.filter((q: any) => q.type === 'react')).toHaveLength(0);
    s = E.apply(s, { type: 'endTurn' });
    s = E.apply(s, { type: 'endTurn' });                // turn 7: the lock is over
    expect(E.offerReact(E.clone(s), 1, 'attack', {})).toBe(true);
  });
  it('Stepchart (Widestance): no dice; you put the top 3 back in the order you pick', () => {
    let s = board({ active: mos('chris-widestance', ['P']), deck: ['energy-physical', 'dumbbells', 'koksmes', 'mouse'] }, { active: mos('jeffrey-strongman') });
    const [a, b, c] = s.players[0].deck.map((x: any) => x.uid);
    s = attack(s, 0);
    expect(s.flow ? s.flow.dice : undefined).toBeUndefined();
    expect(s.queue[0]).toMatchObject({ kind: 'stepchart', options: [a, b, c] });
    s = choose(s, c);
    expect(s.queue[0]).toMatchObject({ kind: 'stepchart2', options: [a, b] });
    s = choose(s, b);
    expect(s.players[0].deck.map((x: any) => x.id)).toEqual(['koksmes', 'dumbbells', 'energy-physical', 'mouse']);
    expect(s.players[1].active.damage).toBe(0);
    expect(s.current).toBe(1);
  });
  it('Chris, The Beatmaker keeps his own Stepchart: 3 dice, 20 for each 4+', () => {
    const b = board({ active: mos('chris-beatmaker', ['C', 'C', 'C']) }, { active: mos('dj-8020') });
    const s = withDice([4, 6, 1], () => attack(b, 1));
    expect(s.players[1].active.damage).toBe(40);
  });
  it('Full Combo (6 Dec): 20, +20 for each 4+, up to 5 rolls, stop at the first 3 or lower', () => {
    const go = (dice: number[]) => { const b = board({ active: mos('chris-widestance', ['P', 'P']) }, { active: mos('jeffrey-strongman') }); return withDice(dice, () => attack(b, 1)); };
    expect(go([5, 6, 4, 2, 6]).players[1].active.damage).toBe(80);
    expect(go([3, 6]).players[1].active.damage).toBe(20);              // never nothing
    const max = go([6, 6, 6, 6, 6, 6, 6]);                              // 5 rolls at most: 20 + 5 × 20 = 120 knocks Jeffrey out
    expect(max.players[1].active).toBeNull();
    const b = board({ active: mos('chris-widestance', ['P', 'P']) }, { active: mos('jeffrey-strongman') });
    expect(E.calcAttack(b, b.players[0].active, b.players[1].active, 1, { hits: 5 }).total).toBe(120);
    expect(max.log.map((l: any) => l.text).join(' | ')).toMatch(/Full Combo dice: 6 · 6 · 6 · 6 · 6\./);
  });
  it('Full Combo with Je Weet Niet: the whole combo is rolled again', () => {
    let s = board({ active: mos('chris-widestance', ['P', 'P']) }, { active: mos('jeffrey-strongman'), hand: ['je-weet-niet'] });
    s = withDice([6, 6, 6, 1], () => attack(s, 1));
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'dice' });
    s = withDice([4, 2], () => E.apply(s, { type: 'respond', use: 'je-weet-niet', pay: [] }));
    expect(s.players[1].active.damage).toBe(40);
  });
  it('Full Combo with DJ 80/20: only the last die can be rolled again; on a 4+ the combo goes on', () => {
    let s = board({ active: mos('chris-widestance', ['P', 'P']), bench: [mos('dj-8020')] }, { active: mos('jeffrey-strongman') });
    s = withDice([5, 2], () => attack(s, 1));
    expect(s.queue[0]).toMatchObject({ type: 'reroll' });
    expect(() => E.apply(s, { type: 'reroll', die: 0 })).toThrow(/last die/);
    s = withDice([6, 4, 1], () => E.apply(s, { type: 'reroll', die: 1 }));
    expect(s.players[1].active.damage).toBe(80);       // 5, then 6 · 4 · 1: three hits, 20 + 3 × 20
  });
  it('bot games with Aad and Chris, Widestance on both sides finish without errors', () => {
    for (let seed = 0; seed < 40; seed++) {
      const deck = ['dumbbells', 'koksmes', 'energy-creative', 'energy-physical', 'hawaiishirt', 'energy-creative', 'energy-physical', 'energy-physical', 'mouse', 'energy-creative'];
      let s = board({ active: mos('aad-master-key', ['C']), bench: [mos('chris-widestance', ['P']), mos('gandoe-destroyer')], deck, hand: ['je-weet-niet'] },
        { active: mos('chris-widestance', ['P']), bench: [mos('aad-master-key'), mos('dj-8020')], deck, hand: ['protector'] }, { seed: 'aad' + seed });
      for (let i = 0; i < 400 && s.phase !== 'over'; i++) s = E.apply(s, B.next(s, E.actor(s)) || { type: 'endTurn' });
    }
  });
});

describe('New Snelle', () => {
  it('Jensen! cancels a Piecie (the cost stays paid); Jammertje Gepakt! puts a tool on the bottom of their deck', () => {
    let s = board({ active: mos('jeffrey-strongman', ['P']), hand: ['super-saiyan-mos'] }, { active: mos('jeffrey-strongman', ['P']), hand: ['jensen'] });
    s = play(s, 'super-saiyan-mos');
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'piecie', player: 1, options: ['jensen'] });
    s = E.apply(s, { type: 'respond', use: 'jensen', pay: [] });
    expect(s.players[0].active.boosts).toHaveLength(0);
    expect(s.players[0].active.energy).toHaveLength(0);
    let t = board({ active: mos('jeffrey-strongman', ['P']), hand: ['koksmes'] }, { active: mos('jeffrey-strongman', ['P']), hand: ['jammertje-gepakt'] });
    t = play(t, 'koksmes', { target: t.players[0].active.uid });
    t = E.apply(t, { type: 'respond', use: 'jammertje-gepakt', pay: [] });
    expect(t.players[0].active.tools).toHaveLength(0);
    expect(t.players[0].deck.slice(-1)[0].id).toBe('koksmes');
  });
  it('Bodyguard: a Benched Mosje jumps in and takes the attack', () => {
    let s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('youri-speedrunner', ['D']), bench: [mos('michelle-iron-tuk')], hand: ['bodyguard'] });
    s = attack(s, 1);
    s = E.apply(s, { type: 'respond', use: 'bodyguard', pay: [], target: s.players[1].bench[0].uid });
    expect(s.players[1].active.id).toBe('michelle-iron-tuk');
    expect(s.players[1].active.damage).toBe(60 - 10);
    expect(s.players[1].bench[0].damage).toBe(0);
  });
  it('Nog Niet Klaar keeps the Active in with 10 HP; Aansteker hits back for 20', () => {
    let s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('youri-speedrunner', ['D', 'D']), hand: ['nog-niet-klaar', 'aansteker'] });
    s = attack(s, 1);
    s = E.apply(s, { type: 'respond', use: 'nog-niet-klaar', pay: B.pickPayment(s, 1, 2, 'all') });
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'damaged' });
    s = E.apply(s, { type: 'respond', use: 'aansteker', pay: [] });
    expect(E.hpLeft(s.players[1].active)).toBe(10);
    expect(s.players[0].active.damage).toBe(20);
  });
  it('Je Weet Niet: the opponent rolls all dice again', () => {
    let s = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']) }, { active: mos('jeffrey-strongman'), hand: ['je-weet-niet'] });
    s = withDice([6, 6, 6, 1, 1, 1], () => {
      const x = attack(s, 1);
      expect(x.queue[0]).toMatchObject({ type: 'react', kind: 'dice', player: 1 });
      return E.apply(x, { type: 'respond', use: 'je-weet-niet', pay: [] });
    });
    expect(s.players[1].active.damage).toBe(0 + 0);   // three 1s: 0 damage (Hocus Pocus has no Weakness here: Digital vs Physical)
  });
});

describe('Whole games with the new cards', () => {
  it('Sterke Jongens vs Gamekamer: 60 bot games finish without errors', () => {
    for (let g = 0; g < 60; g++) {
      let s = E.newGame({ seed: 'starter' + g, decks: g % 2 ? ['gamekamer', 'sterke-jongens'] : ['sterke-jongens', 'gamekamer'], turnLimit: 40 });
      for (let i = 0; i < 6000 && s.phase !== 'over'; i++) s = E.apply(s, B.next(s, E.actor(s)));
      expect(s.phase, 'starter' + g).toBe('over');
    }
  });
});

describe('Substance Piecies (7 Dec 2026)', () => {
  const dmg = (s: any, p = 0) => s.players[p].active.damage;
  const on = (s: any) => s.players[0].active.uid;
  const two = (o: any = {}, opp: any = {}) => board({ active: mos('alyssa-bulldozer', [], o.damage || 0), ...o.board }, { active: mos('michelle-iron-tuk'), ...opp });

  it('have their per-set numbers (9 Dec), Substance, with art', () => {
    const ids = ['larry-zegeltje', 'pot-of-weed', 'stripje-bennies', 'tikker', 'grammetje-pieter', 'sleutelpuntje'];
    expect(ids.map((id) => E.def(id).number)).toEqual([121, 122, 123, 124, 125, 126]);   // -1 since 20 Dec (no empty numbers). 9 Dec sets plan: Substances are their own list
    ids.forEach((id) => {
      expect(E.def(id).subtype, id).toBe('Substance');
      expect(fs.existsSync(path.resolve(ROOT, '../..', E.def(id).art)), id).toBe(true);
    });
  });
  it('Larry (19 Dec): goes onto your Mosje, nothing now; it rolls at the start of your next 3 turns', () => {
    let s = two({ damage: 90, board: { hand: ['larry-zegeltje'] } });
    s = play(s, 'larry-zegeltje', { target: on(s) });
    expect([dmg(s), s.players[0].active.subs.map((c: any) => c.id + ':' + c.left), s.flow]).toEqual([90, ['larry-zegeltje:3'], null]);
  });
  it('Pot of Weed costs 1 Energy and draws 2', () => {
    const s0 = board({ active: mos('alyssa-bulldozer', ['P']), hand: ['pot-of-weed'] }, { active: mos('michelle-iron-tuk') });
    const s = play(s0, 'pot-of-weed');
    expect([s.players[0].hand.length, s.players[0].active.energy.length]).toEqual([2, 0]);
  });
  it('Stripje Bennies (19 Dec): goes onto your Mosje, nothing now', () => {
    let s = two({ board: { hand: ['stripje-bennies'] } });
    s = play(s, 'stripje-bennies', { target: on(s) });
    expect([dmg(s), s.players[0].hand.length, s.players[0].active.subs.length]).toEqual([0, 0, 1]);
  });
  it('Tikker heals 120 (18 Dec) and blocks that Mosje’s attacks during your next turn only', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P'], 50), hand: ['tikker'] }, { active: mos('michelle-iron-tuk') });
    s = play(s, 'tikker', { target: on(s) });
    expect(dmg(s)).toBe(0);
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);                        // still this turn
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0].reason).toContain('Tikker');
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);
  });
  it('Tikker does not lift a sugar crash, and needs damage', () => {
    const crashed = { ...mos('alyssa-bulldozer', ['P', 'P', 'P'], 50), crashOn: 3 };
    let s = board({ active: crashed, hand: ['tikker'] }, { active: mos('michelle-iron-tuk') });
    s = play(s, 'tikker', { target: on(s) });
    expect(E.attackInfo(s, 0)[0].ok).toBe(false);
    const healthy = two({ board: { hand: ['tikker'] } });
    expect(E.playInfo(healthy, 0, healthy.players[0].hand[0]).ok).toBe(false);
  });
  it('Grammetje Pieter (19 Dec): goes onto your Mosje, nothing now', () => {
    let s = two({ damage: 40, board: { hand: ['grammetje-pieter'] } });
    s = play(s, 'grammetje-pieter', { target: on(s) });
    expect([dmg(s), s.players[0].active.subs.length]).toEqual([40, 1]);
  });
  it('Sloepoe: +60 this turn (19 Dec: was +90), 20 damage at the end of your turn, then it is over', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P']), hand: ['sleutelpuntje'] }, { active: mos('michelle-iron-tuk') });
    const before = E.attackInfo(s, 0)[0].calc.total;
    s = play(s, 'sleutelpuntje');
    expect(E.attackInfo(s, 0)[0].calc.total).toBe(before + 60);
    expect(dmg(s)).toBe(0);
    s = E.apply(s, { type: 'endTurn' });
    expect([s.players[0].active.damage, s.players[0].active.boosts.length]).toEqual([20, 0]);
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(s.players[0].active.damage).toBe(20);
  });
  it('Sloepoe after an attack too, and a self Knock Out counts for the opponent', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P'], E.def('alyssa-bulldozer').hp - 20), bench: [mos('ming-natural')], hand: ['sleutelpuntje'] },
      { active: mos('coert-tech-savant', ['coerts-bong'], 0, ['tony', 'dumbbells']) });   // 18 Dec: shielded so the boosted Charge! doesn't Knock it Out
    s = play(s, 'sleutelpuntje');
    s = attack(s, 0);
    while (s.queue.length && s.queue[0].type === 'react') s = pass(s);
    expect(s.players[1].ko.map((c: any) => c.id)).toEqual(['alyssa-bulldozer']);
    expect(s.queue[0]).toMatchObject({ type: 'promote', player: 0 });
    s = E.apply(s, { type: 'promote', uid: s.players[0].bench[0].uid });
    expect([s.current, s.players[0].active.id, s.queue.length]).toEqual([1, 'ming-natural', 0]);
  });
  it('Sloepoe: the self Knock Out can end the game', () => {
    let s = board({ active: mos('alyssa-bulldozer', [], E.def('alyssa-bulldozer').hp - 10), hand: ['sleutelpuntje'] }, { active: mos('michelle-iron-tuk') });
    s = E.apply(play(s, 'sleutelpuntje'), { type: 'endTurn' });
    expect([s.phase, s.winner]).toEqual(['over', 1]);
  });
});

describe('The bot with the Substance Piecies', () => {
  it('plays only legal moves in 60 games with decks that hold all six', () => {
    const six = ['larry-zegeltje', 'pot-of-weed', 'stripje-bennies', 'tikker', 'grammetje-pieter', 'sleutelpuntje'];
    const cards: any = { 'alyssa-bulldozer': 2, 'michelle-iron-tuk': 2, 'gandoe-destroyer': 2, 'energy-physical': 12 };
    six.forEach((id) => { cards[id] = 2; });
    const played: any = {};
    for (let g = 0; g < 60; g++) {
      const list = { id: 'subs', cards };
      let s = E.newGame({ seed: 'subs' + g, decks: [list, list], turnLimit: 40 });
      for (let i = 0; i < 2000 && s.phase !== 'over'; i++) {
        const a = B.next(s, E.actor(s));
        if (a && a.type === 'play') { const c = s.players[s.current].hand.find((x: any) => x.uid === a.uid); played[c.id] = 1; }
        s = E.apply(s, a || { type: 'endTurn' });
      }
      expect(s.phase, 'game ' + g).toBe('over');
    }
    expect(Object.keys(played).sort()).toEqual([...six].sort());
  });
});

const MORE = ['blikje-monsteros', 'broodje-doner', 'chefs-special', 'dikke-taks', 'dubbele-dosis', 'afblijven'];
describe('Blikje Monsteros and five more (7 Dec 2026)', () => {
  const can = (s: any, p: number, id: string) => E.playInfo(s, p, s.players[p].hand.find((c: any) => c.id === id));
  const on = (s: any, p = 0) => s.players[p].active.uid;
  const answer = (s: any) => { while (s.queue.length && s.queue[0].type === 'react') s = pass(s); return s; };
  const roller = (name: string) => {
    const c = deck.cards.find((x: any) => (x.attacks || []).some((a: any) => a.name === name));
    return { id: c.id, index: c.attacks.findIndex((a: any) => a.name === name) };
  };

  it('have their per-set numbers (9 Dec) and art', () => {
    expect(MORE.map((id) => E.def(id).number)).toEqual([73, 113, 62, 114, 115, 116]);   // 20 Dec: no empty numbers
    MORE.forEach((id) => expect(fs.existsSync(path.resolve(ROOT, '../..', E.def(id).art)), id).toBe(true));
  });

  it('Blikje Monsteros: attack twice, 20 damage at the end of the turn, no sugar crash', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P']), hand: ['blikje-monsteros'] }, { active: mos('jeffrey-strongman') });
    s = play(s, 'blikje-monsteros');
    s = answer(attack(s, 0));
    expect(s.current).toBe(0);                       // the turn goes on
    const recoil = s.players[0].active.damage;       // Charge! itself
    s = answer(attack(s, 0));
    expect(s.current).toBe(1);
    expect(s.players[0].active.damage).toBe(recoil * 2 + 20);
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 0)[0].ok).toBe(true);     // not asleep
    expect(s.players[0].active.damage).toBe(recoil * 2 + 20);
  });
  it('Blikje Monsteros: a Youri draws 1; not on top of a Redbouleh', () => {
    let s = board({ active: mos('youri-speedrunner', ['P']), hand: ['blikje-monsteros', 'rebouleh'] }, { active: mos('michelle-iron-tuk') });
    s = play(s, 'blikje-monsteros');
    expect(s.players[0].hand).toHaveLength(2);       // Redbouleh + the card drawn
    expect(can(s, 0, 'rebouleh').ok).toBe(false);
  });

  it('Broodje Döner heals 120 (18 Dec), only a Mosje with 3 Energy', () => {
    const hungry = board({ active: mos('alyssa-bulldozer', ['P', 'P'], 50), hand: ['broodje-doner'] }, { active: mos('michelle-iron-tuk') });
    expect(can(hungry, 0, 'broodje-doner').ok).toBe(false);
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P'], 50), hand: ['broodje-doner'] }, { active: mos('michelle-iron-tuk') });
    s = play(s, 'broodje-doner', { target: on(s) });
    expect(s.players[0].active.damage).toBe(0);
  });

  it('Chef’s Special: 30 without a Ronald (18 Dec)', () => {
    let s = board({ active: mos('alyssa-bulldozer', [], 60), hand: ['chefs-special'] }, { active: mos('michelle-iron-tuk'), hand: ['mouse', 'mouse'] });
    s = play(s, 'chefs-special', { target: on(s) });
    expect([s.players[0].active.damage, s.queue.length, s.flow]).toEqual([30, 0, null]);
  });
  it('Chef’s Special with a Ronald: see their hand, 30 per Piecie, at least 30, at most 150 (18 Dec)', () => {
    const run = (theirs: string[]) => {
      let s = board({ active: mos('alyssa-bulldozer', [], 90), bench: [mos('ronald-master-chef')], hand: ['chefs-special'] }, { active: mos('michelle-iron-tuk'), hand: theirs });
      s = play(s, 'chefs-special', { target: on(s) });
      if (theirs.length) {
        expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'chefs', player: 0 });
        expect(s.queue[0].show).toHaveLength(theirs.length);
        s = E.apply(s, B.next(s, 0));
      }
      expect(s.flow).toBeNull();
      expect(s.players[1].hand).toHaveLength(theirs.length);
      return 90 - s.players[0].active.damage;
    };
    expect(run(['mouse', 'energy-physical', 'tikker', 'koksmes'])).toBe(90);
    expect(run(['energy-physical'])).toBe(30);
    expect(run([])).toBe(30);
    expect(run(['mouse', 'mouse', 'mouse', 'mouse', 'mouse', 'mouse', 'mouse'])).toBe(90);   // 7 × 30 caps at 150, more than any Mosje has (heal-triple.test.ts checks the cap)
  });

  it('Dikke Taks costs 2: 30 damage (18 Dec: was 10) on each of their Mosjes, draw 1', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P']), hand: ['dikke-taks'] }, { active: mos('michelle-iron-tuk'), bench: [mos('ming-natural'), mos('dj-8020')] });
    s = play(s, 'dikke-taks', { pay: s.players[0].active.energy.map((e: any) => e.uid) });
    expect(E.mosjesOf(s.players[1]).map((m: any) => m.damage)).toEqual([30, 30, 30]);
    expect([s.players[0].hand.length, s.players[0].active.energy.length]).toEqual([1, 0]);
  });
  it('Dikke Taks can Knock Out two at once', () => {
    const low = (id: string) => mos(id, [], E.def(id).hp - 10);
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P']), hand: ['dikke-taks'] }, { active: low('michelle-iron-tuk'), bench: [low('ming-natural'), mos('dj-8020')] });
    s = answer(play(s, 'dikke-taks', { pay: s.players[0].active.energy.map((e: any) => e.uid) }));
    expect(s.players[0].ko).toHaveLength(2);
    expect(s.queue[0]).toMatchObject({ type: 'promote', player: 1 });
  });

  it('Dubbele Dosis: +2 on every die of the next attack roll, then it is used up', () => {
    const w = roller('Hocus Pocus');
    const make = () => board({ active: mos(w.id, ['D', 'D', 'D']), hand: ['dubbele-dosis'], deck: ['mouse'] }, { active: mos('jeffrey-strongman') });
    const total = (s: any) => withDice([2, 2, 3], () => answer(attack(s, w.index))).players[1].active.damage;
    const plain = total(make());
    let s = make();
    s.players[0].active.energy.push(inst('energy-digital'));
    s = play(s, 'dubbele-dosis', { pay: [s.players[0].active.energy[3].uid] });
    expect(can({ ...s, players: [{ ...s.players[0], hand: [inst('dubbele-dosis')] }, s.players[1]] }, 0, 'dubbele-dosis').ok).toBe(false);
    expect(total(s)).toBe(plain + 90);
    expect(s.players[0].dosisOn).toBe(3);            // `total` worked on a copy
  });
  it('Dubbele Dosis does nothing for Full Combo, and needs a dice attack', () => {
    const c = roller('Full Combo');
    let s = board({ active: mos(c.id, ['P', 'P', 'P']), hand: ['dubbele-dosis'] }, { active: mos('jeffrey-strongman') });
    expect(can(s, 0, 'dubbele-dosis').ok).toBe(false);
    s.players[0].dosisOn = 3;
    s = withDice([3], () => answer(attack(s, c.index)));
    expect(s.players[1].active.damage).toBe(E.ATTACK_DICE['Full Combo'].base);
  });

  it('Afblijven!: nothing is put on your Mosjes, no tool destroyed or taken, until your next turn', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P'], E.def('alyssa-bulldozer').hp - 10, ['koksmes']), bench: [mos('ming-natural')], hand: ['afblijven'] },
      { active: mos('michelle-iron-tuk', ['P', 'P']), hand: ['kleine-taks', 'harde-didde', 'bong-hit-demolition', 'de-belt', 'dikke-taks'] });
    s = play(s, 'afblijven');
    s = E.apply(s, { type: 'endTurn' });
    ['kleine-taks', 'harde-didde', 'bong-hit-demolition', 'de-belt'].forEach((id) => expect(can(s, 1, id).reason, id).toContain('Afblijven!'));
    const was = E.mosjesOf(s.players[0]).map((m: any) => m.damage);
    s = E.apply(s, { type: 'play', uid: hand(s, 1, 'dikke-taks'), pay: s.players[1].active.energy.map((e: any) => e.uid) });
    expect(E.mosjesOf(s.players[0]).map((m: any) => m.damage)).toEqual(was);
    s = E.apply(s, { type: 'endTurn' });             // my next turn: over
    s = E.apply(s, { type: 'endTurn' });
    s.players[1].active.energy.push(inst('energy-physical'));   // Dikke Taks used the Energy up
    expect(can(s, 1, 'kleine-taks').ok).toBe(true);
    expect(can(s, 1, 'bong-hit-demolition').ok).toBe(true);
  });
  it('Afblijven! blocks your own damage too (Te Hard Gaan, Charge!, Sloepoe, Monsteros)', () => {
    let s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P']), hand: ['afblijven', 'te-hard-gaan', 'sleutelpuntje', 'blikje-monsteros'] },
      { active: mos('coert-tech-savant', ['coerts-bong'], 0, ['tony', 'dumbbells']) });   // 18 Dec: the bigger boosts would Knock Out a bare Jeffrey
    ['afblijven', 'te-hard-gaan', 'sleutelpuntje', 'blikje-monsteros'].forEach((id) => { s = play(s, id); });
    s = answer(attack(s, 0));                        // Charge! hits itself for 10
    expect(s.players[0].active.damage).toBe(0);
    s = E.apply(s, { type: 'endTurn' });             // Sloepoe + Monsteros: 40 would land now
    expect([s.current, s.players[0].active.damage]).toEqual([1, 0]);
    expect(s.players[1].active.damage).toBeGreaterThan(0);   // attack damage still lands
  });
});

describe('The bot with Monsteros and the five', () => {
  it('plays only legal moves in 80 games with decks that hold all six', () => {
    const cards: any = { 'jeffrey-maple': 3, 'ronald-master-chef': 1, 'youri-speedrunner': 1, 'michelle-iron-tuk': 1, 'energy-physical': 7, 'energy-digital': 8, 'koksmes': 2 };
    MORE.forEach((id) => { cards[id] = 2; });
    const played: any = {};
    for (let g = 0; g < 80; g++) {
      const list = { id: 'more', cards };
      let s = E.newGame({ seed: 'more' + g, decks: [list, list], turnLimit: 40 });
      for (let i = 0; i < 2000 && s.phase !== 'over'; i++) {
        const a = B.next(s, E.actor(s));
        if (a && a.type === 'play') { const c = s.players[s.current].hand.find((x: any) => x.uid === a.uid); played[c.id] = 1; }
        s = E.apply(s, a || { type: 'endTurn' });
      }
      expect(s.phase, 'game ' + g).toBe('over');
    }
    MORE.forEach((id) => expect(played[id], id).toBe(1));
  });
});

describe('Warm Kannetje Melk (7 Dec 2026)', () => {
  const can = (s: any, p: number) => E.playInfo(s, p, s.players[p].hand.find((c: any) => c.id === 'warm-kannetje-melk'));
  const make = (extra: any = {}) => board({ active: mos('michelle-iron-tuk', ['P', 'P']), hand: ['warm-kannetje-melk'] },
    { active: mos('jeffrey-strongman', ['P', 'P', 'P']), bench: [mos('ming-natural')], ...extra });
  const milk = (s: any) => play(s, 'warm-kannetje-melk', { pay: s.players[0].active.energy.map((e: any) => e.uid) });

  it('is number 117 with art', () => {
    expect(E.def('warm-kannetje-melk').number).toBe(117);   // 117 since 20 Dec (no empty numbers)
    expect(fs.existsSync(path.resolve(ROOT, '../..', E.def('warm-kannetje-melk').art))).toBe(true);
  });
  it('costs 2, puts 30 damage (18 Dec: was 10) on their Active and blocks its most expensive attack for their next turn only', () => {
    let s = milk(make());
    const [cheap, dear] = E.def('jeffrey-strongman').attacks;
    expect(dear.cost.length).toBeGreaterThan(cheap.cost.length);
    expect([s.players[1].active.damage, s.players[0].active.energy.length]).toEqual([30, 0]);
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 1).map((a: any) => a.ok)).toEqual([true, false]);
    expect(E.attackInfo(s, 1)[1].reason).toContain(dear.name);
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(E.attackInfo(s, 1)[1].reason || '').not.toContain('Can’t use');
  });
  it('a Mosje with one attack can’t attack, and retreating gets rid of the block', () => {
    let s = milk(make({ active: mos('alyssa-bulldozer', ['P', 'P', 'P', 'P']) }));
    s = E.apply(s, { type: 'endTurn' });
    expect(E.attackInfo(s, 1).some((a: any) => a.ok)).toBe(false);
    const r = E.retreatInfo(s, 1);
    s = E.apply(s, { type: 'retreat', target: r.targets[0], pay: s.players[1].active.energy.slice(0, r.cost).map((e: any) => e.uid) });
    expect(s.players[1].bench[0].lock).toBeNull();
  });
  it('needs 2 attached Energy', () => {
    const s = make();
    s.players[0].active.energy.pop();
    expect([E.def('warm-kannetje-melk').cost, can(s, 0).ok]).toEqual([2, false]);
  });
  it('can’t be played against Afblijven!', () => {
    const s = make();
    s.players[1].handsOffUntil = s.turn;
    expect(can(s, 0).reason).toContain('Afblijven!');
  });
  it('the bot plays it, with legal moves, in 30 games', () => {
    const cards: any = { 'alyssa-bulldozer': 2, 'jeffrey-strongman': 2, 'michelle-iron-tuk': 2, 'energy-physical': 14, 'warm-kannetje-melk': 4 };
    let played = 0;
    for (let g = 0; g < 30; g++) {
      const list = { id: 'milk', cards };
      let s = E.newGame({ seed: 'milk' + g, decks: [list, list], turnLimit: 40 });
      for (let i = 0; i < 2000 && s.phase !== 'over'; i++) {
        const a = B.next(s, E.actor(s));
        if (a && a.type === 'play' && s.players[s.current].hand.find((x: any) => x.uid === a.uid).id === 'warm-kannetje-melk') played++;
        s = E.apply(s, a || { type: 'endTurn' });
      }
      expect(s.phase, 'game ' + g).toBe('over');
    }
    expect(played).toBeGreaterThan(0);
  });
});
