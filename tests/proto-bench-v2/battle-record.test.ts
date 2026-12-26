// Bench v2 battle tracking (Gandalf, 9 Dec 2026): what one finished fight is written down as, and the win rates read from them.
// Real engine games in a vm (same loader as autobattle.test.ts). Rules for the database: cloud/battle-rules.cloud.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/random-deck.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js', 'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js', 'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js',
  'js/engine/effects.js', 'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js', 'js/app/battle-record.js', 'js/app/battle-stats.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const E = ctx.MosjesEngine, B = ctx.MosjesBot, BR = ctx.MosjesBattleRecord, BS = ctx.MosjesBattleStats;
E.setDeck(ctx.MOSJES_DECK);

const STARTERS = ['sterke-jongens', 'gamekamer'];
/* A whole game by the bot, with the card tracking the app does on every move. */
function fight(seed: string, decks: any[], turnLimit = 0, tieBreak: string | null = null) {
  BR.reset();
  let s = E.newGame({ seed, names: ['A', 'B'], decks, turnLimit, tieBreak });
  for (let i = 0; i < 20000 && s.phase !== 'over'; i++) {
    const actor = E.actor(s), a = B.next(s, actor) || { type: 'endTurn' }, next = E.apply(s, a);
    BR.track(s, next, a, actor);
    s = next;
  }
  return s;
}
const ctxFor = (decks: any[], o: any = {}) => ({ mode: 'watch', auto: null, decks, uid: 'u1', name: 'Sander', ...o });
const total = (t: string) => Object.values(BR.parse(t)).reduce((a: number, b: any) => a + b, 0);

describe('Battle record', () => {
  it('a finished starter-vs-starter fight becomes one small, complete record', () => {
    const s = fight('rec1', STARTERS), r = BR.build(s, ctxFor(STARTERS));
    expect(Object.keys(r).sort()).toEqual(['at', 'd0', 'd1', 'end', 'first', 'ko', 'l0', 'l1', 'mode', 'n0', 'n1', 'name', 'p0', 'p1', 'seed', 'turns', 'uid', 'v', 'winner'].sort());
    expect(r).toMatchObject({ v: 1, uid: 'u1', name: 'Sander', mode: 'watch', seed: 'rec1', l0: 'sterke-jongens', l1: 'gamekamer', n0: 'A', n1: 'B', turns: s.turn, at: s.startedAt });
    expect(total(r.d0)).toBe(30);
    expect(total(r.d1)).toBe(30);
    expect(r.ko).toEqual([s.players[0].ko.length, s.players[1].ko.length]);
    expect([0, 1]).toContain(r.winner);
    expect(['ko', 'nomosje']).toContain(r.end);
    expect(r.first).toBe(s.first);
    expect(JSON.stringify(r).length).toBeLessThan(2500);
  });
  it('knows which cards each side played: all from its own deck, and a real number of them', () => {
    const s = fight('rec2', STARTERS), r = BR.build(s, ctxFor(STARTERS));
    [0, 1].forEach((seat) => {
      const deck = BR.parse(r['d' + seat]), played = BR.parse(r['p' + seat]);
      expect(total(r['p' + seat])).toBeGreaterThan(5);
      Object.keys(played).forEach((id) => expect(deck[id]).toBeGreaterThanOrEqual(played[id]));
    });
  });
  it('a Random deck is written down as the cards it really was', () => {
    const decks = ['random', 'random'], s = fight('rec3', decks), r = BR.build(s, ctxFor(decks));
    expect(r.l0).toBe('random');
    expect(r.d0).toBe(BR.text(E.randomDeck('rec3:0').cards));
    expect(r.d1).toBe(BR.text(E.randomDeck('rec3:1').cards));
    expect(r.d0).not.toBe(r.d1);
  });
  it('your own deck (a card list) is written down as that list', () => {
    const mine = { id: 'my-deck', cards: { 'energy-physical': 10, 'energy-digital': 10, 'jeffrey-strongman': 2 } };
    const s = E.newGame({ seed: 'rec4', names: ['A', 'B'], decks: [mine, 'gamekamer'] });
    s.phase = 'over'; s.winner = 1; s.reason = 'B Knocked Out 3 Mosjes.'; s.players[1].ko = [1, 2, 3];
    const r = BR.build(s, ctxFor([mine, 'gamekamer'], { mode: 'bot' }));
    expect(r.l0).toBe('my-deck');
    expect(r.d0).toBe('energy-digital:10,energy-physical:10,jeffrey-strongman:2');
  });
  it('a turn-limit fight in Auto battle says so, with the winner by Knock Outs', () => {
    let seen = 0;
    for (let g = 0; g < 12 && !seen; g++) {
      const s = fight('lim' + g, STARTERS, 3, 'ko'), r = BR.build(s, ctxFor(STARTERS, { auto: { opp: {} } }));
      if (r.end !== 'limit') continue;
      seen++;
      expect(r.mode).toBe('auto');
      expect(r.turns).toBe(7);   // the game stops when turn 7 would start (3 each)
      if (r.winner === null) expect(r.ko[0]).toBe(r.ko[1]);
      else expect(r.ko[r.winner]).toBeGreaterThan(r.ko[1 - r.winner]);
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('a turn limit without a tie-break (Player vs Bot start screen) is a draw', () => {
    for (let g = 0; g < 12; g++) {
      const s = fight('lim2' + g, STARTERS, 2), r = BR.build(s, ctxFor(STARTERS, { mode: 'bot' }));
      if (r.end === 'limit') { expect(r.winner).toBeNull(); return; }
    }
    throw new Error('no turn-limit game found');
  });
  it('writes down nothing for hot-seat, a fight that is not over, or nobody signed in', () => {
    const s = fight('rec5', STARTERS);
    expect(BR.build(s, ctxFor(STARTERS, { mode: 'hot' }))).toBeNull();
    expect(BR.build(s, ctxFor(STARTERS, { mode: 'pvp' }))).toBeNull();
    expect(BR.build(s, ctxFor(STARTERS, { uid: null }))).toBeNull();
    expect(BR.build(Object.assign({}, s, { phase: 'main' }), ctxFor(STARTERS))).toBeNull();
    expect(BR.build(null, ctxFor(STARTERS))).toBeNull();
  });
  it('tracking junk never throws', () => {
    expect(() => { BR.track(null, null, null, 0); BR.track({}, {}, { uid: 'x' }, 0); BR.track({ players: [] }, {}, { uid: 'x' }, 1); BR.track(undefined, undefined, undefined, 5); }).not.toThrow();
  });
  it('every record from 40 games fits what the database rules allow', () => {
    for (let g = 0; g < 40; g++) {
      const decks = g % 3 === 0 ? ['random', 'random'] : STARTERS, s = fight('soak' + g, decks, 30, 'ko'), r = BR.build(s, ctxFor(decks, { auto: {} }));
      ['d0', 'd1', 'p0', 'p1'].forEach((k) => { expect(r[k]).toMatch(/^[a-z0-9:,-]*$/); expect(r[k].length).toBeLessThanOrEqual(1200); });
      expect(r.turns).toBeGreaterThanOrEqual(2);
      if (r.end === 'ko') expect(r.ko[r.winner]).toBeGreaterThanOrEqual(3);
      if (r.end === 'limit') expect(r.turns).toBe(61);
    }
  });
});

describe('Battle win rates', () => {
  const rec = (o: any) => Object.assign({ v: 1, uid: 'u', name: 'S', at: 1, mode: 'watch', n0: 'A', n1: 'B', l0: 'sterke-jongens', l1: 'gamekamer',
    d0: 'a:2,b:1', d1: 'c:2,b:1', winner: 0, end: 'ko', turns: 10, ko: [3, 1], first: 0, p0: 'a:3,b:1', p1: 'c:1' }, o);
  const starters = { 'sterke-jongens': 'Sterke Jongens', gamekamer: 'Gamekamer' };

  it('a fight counts for both decks: one wins, the other loses', () => {
    const S = BS.summarize([rec({}), rec({}), rec({ winner: 1, ko: [1, 3] })], { starters });
    const sj = S.decks.find((d: any) => d.name === 'Sterke Jongens'), gk = S.decks.find((d: any) => d.name === 'Gamekamer');
    expect(sj).toMatchObject({ games: 3, wins: 2, losses: 1, rate: 66.7 });
    expect(gk).toMatchObject({ games: 3, wins: 1, losses: 2, rate: 33.3 });
    expect(S.fights).toBe(3);
    expect(S.decks[0].name).toBe('Sterke Jongens');   // best win rate first
  });
  it('a draw is a game but not a win for either deck', () => {
    const S = BS.summarize([rec({ winner: null, end: 'limit', ko: [1, 1] })], { starters });
    S.decks.forEach((d: any) => expect(d).toMatchObject({ games: 1, wins: 0, draws: 1, rate: 0 }));
  });
  it('a card’s win rate is how often a deck holding it won; "played" is per fight it was in', () => {
    const S = BS.summarize([rec({}), rec({ winner: 1, p0: 'a:1' })], { starters });
    const a = S.cards.find((c: any) => c.id === 'a'), c = S.cards.find((x: any) => x.id === 'c'), b = S.cards.find((x: any) => x.id === 'b');
    expect(a).toMatchObject({ games: 2, wins: 1, rate: 50, played: 4, perGame: 2 });
    expect(c).toMatchObject({ games: 2, wins: 1, rate: 50, played: 2, perGame: 1 });
    expect(b.games).toBe(4);   // b is in both decks, so it is in every seat of both fights
  });
  it('can look at one kind of fight, and tells how fights ended and who goes first', () => {
    const rows = [rec({ mode: 'bot' }), rec({ mode: 'auto', winner: 1, first: 0, end: 'nomosje', turns: 20 }), rec({ mode: 'bot', winner: 0, first: 1 })];
    expect(BS.summarize(rows, { mode: 'bot' }).fights).toBe(2);
    const S = BS.summarize(rows, { starters });
    expect(S.byMode).toEqual({ bot: 2, auto: 1 });
    expect(S.byEnd).toEqual({ ko: 2, nomosje: 1 });
    expect(S.avgTurns).toBe(13.3);
    expect(S.firstWins).toBe(1);   // fight 1 only: the winner went first
    expect(S.decisive).toBe(3);
  });
  it('your own and random decks get readable names; no fights is no numbers', () => {
    const S = BS.summarize([rec({ l0: 'my-deck', n0: 'Sander', l1: 'random' })], { starters });
    expect(S.decks.map((d: any) => d.name).sort()).toEqual(['Random deck', 'Sander’s deck']);
    expect(BS.summarize([], {})).toMatchObject({ fights: 0, decks: [], cards: [], avgTurns: 0 });
    expect(BS.summarize([null, undefined as any], {}).fights).toBe(0);
  });
});
