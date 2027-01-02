// Bench v2 prototype (prototypes/bench-v2): rules engine tests.
// The prototype is plain browser scripts (no build step), so we load them into a vm context.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js', 'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js', 'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js',
  'js/engine/effects.js', 'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js'];

function load() {
  const ctx: any = vm.createContext({ console, Date, Math, JSON });
  ctx.globalThis = ctx;
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  ctx.MosjesEngine.setDeck(ctx.MOSJES_DECK);
  return { E: ctx.MosjesEngine, B: ctx.MosjesBot, deck: ctx.MOSJES_DECK };
}
const { E, B, deck } = load();

let uidN = 0;
const inst = (id: string) => ({ uid: 't' + uidN++, id });
const mos = (id: string, energy: string[] = [], damage = 0) => ({ ...E.toPlay(inst(id)), energy: energy.map(inst), damage });
const EN = { P: 'energy-physical', D: 'energy-digital', C: 'energy-creative' } as const;

/* A game in player 0's main phase on turn 3, with a hand-built board. */
function board(p0: any, p1: any, extra: any = {}) {
  const s = E.newGame({ seed: 'test' });
  s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
  [p0, p1].forEach((b: any, p: number) => {
    const pl = s.players[p];
    pl.active = b.active; pl.bench = b.bench || []; pl.hand = (b.hand || []).map(inst); pl.ko = b.ko || [];
    pl.retreated = false;
  });
  Object.assign(s, extra);
  return s;
}

describe('Bench v2 deck', () => {
  it('has 82 cards, three 30-card decks, and art that exists in the repo', () => {
    expect(deck.cards.length).toBe(153);   // + Call of the Welloes (2 Jan 2027)   // + Affoe (20 Dec)   // + Firewall (19 Dec); + Boxing Gloves, De Box, Eendjes Voeren (9 Dec); + the sets plan: 7 Mosjes, 51 cards (9 Dec)
    expect(deck.decks.map((d: any) => d.id)).toEqual(['obby-crew', 'sterke-jongens', 'gamekamer']);
    deck.decks.forEach((d: any) => expect(Object.values(d.cards).reduce((n: number, x: any) => n + x, 0), d.id).toBe(30));
    deck.cards.filter((c: any) => c.art).forEach((c: any) => {
      expect(fs.existsSync(path.resolve(ROOT, '../..', c.art)), c.art).toBe(true);
    });
  });
});

describe('Energy (RULES.md §5)', () => {
  it('Special Energy only pays the any part of a cost', () => {
    expect(E.canPayAttack([inst('kannetje-melk')], ['P'])).toBe(false);
    expect(E.canPayAttack([inst(EN.P), inst('kannetje-melk')], ['P', '*'])).toBe(true);
    expect(E.canPayAttack([inst(EN.D), inst('kannetje-melk')], ['P', '*'])).toBe(false);
    expect(E.canPayAttack([inst(EN.P), inst(EN.C), inst(EN.D)], ['P', '*', '*'])).toBe(true);
  });
  it('attaches once per turn and Special Energy heals its friends only', () => {
    const s = board({ active: mos('binti-sharp-tongue', [], 100), hand: ['varkenspootjes', EN.C] }, { active: mos('jeffrey-strongman') });
    const t = s.players[0].active.uid;
    const s2 = E.apply(s, { type: 'attach', uid: s.players[0].hand[0].uid, target: t });
    expect(s2.players[0].active.damage).toBe(10);
    expect(() => E.apply(s2, { type: 'attach', uid: s2.players[0].hand[0].uid, target: t })).toThrow();
  });
  it('one Energy per Mosje per turn, but any number of Mosjes', () => {
    const bench = mos('jeffrey-strongman');
    const s = board({ active: mos('binti-sharp-tongue'), bench: [bench], hand: [EN.C, EN.P] }, { active: mos('jeffrey-strongman') });
    const t = s.players[0].active.uid;
    const card = (st: any, id: string) => st.players[0].hand.find((c: any) => c.id === id).uid;
    const s2 = E.apply(s, { type: 'attach', uid: card(s, EN.C), target: t });
    expect(() => E.apply(s2, { type: 'attach', uid: card(s2, EN.P), target: t })).toThrow();
    const s3 = E.apply(s2, { type: 'attach', uid: card(s2, EN.P), target: bench.uid });
    expect(s3.players[0].active.energy.length).toBe(1);
    expect(s3.players[0].bench[0].energy.length).toBe(1);
    expect(s3.players[0].hand.length).toBe(0);
  });
});

describe('Paying costs with attached Energy (RULES.md §6)', () => {
  it("can't play a cost-1 Piecie without attached Energy, and pays by discarding one", () => {
    const s = board({ active: mos('jeffrey-strongman'), hand: ['kleine-taks'] }, { active: mos('gandoe-cloude-wizard'), bench: [mos('youri-speedrunner')] });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).ok).toBe(false);
    s.players[0].active.energy.push(inst(EN.P));
    const target = s.players[1].bench[0].uid;
    const s2 = E.apply(s, { type: 'play', uid: s.players[0].hand[0].uid, target, pay: [] });
    expect(s2.players[0].active.energy.length).toBe(0);
    expect(s2.players[1].bench[0].damage).toBe(60);   // Kleine Taks (18 Dec: was 20)
    expect(s2.players[0].discard.map((c: any) => c.id).sort()).toEqual([EN.P, 'kleine-taks'].sort());
  });
});

describe('Damage maths (RULES.md §7)', () => {
  it('adds Gym (+30 since 18 Dec) and Weakness, then subtracts Iron Tuk', () => {
    const s = board({ active: mos('jeffrey-strongman', [EN.P]) }, { active: mos('gandoe-cloude-wizard') }, { place: { uid: 'x', id: 'gym', owner: 0 } });
    const c = E.calcAttack(s, s.players[0].active, s.players[1].active, 0);
    expect(c.total).toBe(20 + 30 + 20);
    const s2 = board({ active: mos('ronald-dr-phill-osoof', [EN.C]) }, { active: mos('michelle-iron-tuk'), bench: [mos('gandoe-cloude-wizard')] });
    expect(E.calcAttack(s2, s2.players[0].active, s2.players[1].active, 0).total).toBe(30 + 20 - 10);
  });
  it('The Protector: your Mosje takes nothing and the attacker takes that damage instead', () => {
    const s = board({ active: mos('jeffrey-strongman', [EN.P, EN.P, EN.P]) }, { active: mos('gandoe-cloude-wizard', [EN.D]), hand: ['protector'] });
    let s2 = E.apply(s, { type: 'attack', index: 1 });
    expect(s2.queue[0]).toMatchObject({ type: 'react', kind: 'attack', player: 1, options: ['protector'] });
    s2 = E.apply(s2, { type: 'respond', use: true, pay: [] });
    expect(s2.players[1].active.damage).toBe(0);
    expect(s2.players[0].active.damage).toBe(60 + 20);
    expect(s2.current).toBe(1); // attacking ended the turn
  });
});

describe('Knock Outs and winning (RULES.md §1, §7)', () => {
  it('KO goes to the attacker’s KO row, Energy to the discard, and the owner moves up', () => {
    const s = board({ active: mos('jeffrey-strongman', [EN.P]) }, { active: mos('youri-speedrunner', [EN.D], 40), bench: [mos('coert-tech-savant')] });
    const s2 = E.apply(s, { type: 'attack', index: 0 });
    expect(s2.players[0].ko.length).toBe(1);
    expect(s2.players[1].discard.some((c: any) => c.id === EN.D)).toBe(true);
    expect(s2.queue[0]).toMatchObject({ type: 'promote', player: 1 });
    const s3 = E.apply(s2, { type: 'promote', uid: s2.players[1].bench[0].uid });
    expect(s3.players[1].active.id).toBe('coert-tech-savant');
    expect(s3.current).toBe(1);
  });
  it('the third Knock Out wins', () => {
    const s = board({ active: mos('jeffrey-strongman', [EN.P]), ko: [inst('binti-sharp-tongue'), inst('alyssa-bulldozer')] },
      { active: mos('youri-speedrunner', [], 60), bench: [mos('coert-tech-savant')] });
    const s2 = E.apply(s, { type: 'attack', index: 0 });
    expect(s2.phase).toBe('over');
    expect(s2.winner).toBe(0);
  });
  it('the first player can’t attack on turn 1', () => {
    const s = board({ active: mos('jeffrey-strongman', [EN.P]) }, { active: mos('gandoe-cloude-wizard') }, { turn: 1 });
    expect(E.attackInfo(s, 0)[0].ok).toBe(false);
  });
});

describe('Whole games', () => {
  it('the same seed replays the same game, and 150 bot-vs-bot games finish without errors', () => {
    const play = (seed: string) => {
      let s = E.newGame({ seed, turnLimit: 40 });
      for (let i = 0; i < 4000 && s.phase !== 'over'; i++) s = E.apply(s, B.next(s, E.actor(s)));
      return s;
    };
    expect(JSON.stringify(play('replay').log.map((l: any) => l.text))).toBe(JSON.stringify(play('replay').log.map((l: any) => l.text)));
    for (let g = 0; g < 150; g++) expect(play('soak' + g).phase).toBe('over');
  });
});
