// Bench v2 Auto battle (Gandalf, 3 Dec 2026): the pure rules (coins, the daily cap, the opponent list, records)
// and the engine's turn-limit tie-break (more Knock Outs wins). Same vm loader as engine.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/random-deck.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js', 'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js', 'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js',
  'js/engine/effects.js', 'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/game-rewards.js', 'js/app/autobattle-rules.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const E = ctx.MosjesEngine, B = ctx.MosjesBot, R = ctx.MosjesAutoRules;
E.setDeck(ctx.MOSJES_DECK);

function play(seed: string, decks: any[], turnLimit: number, tieBreak: string | null) {
  let s = E.newGame({ seed, decks, turnLimit, tieBreak });
  for (let i = 0; i < 20000 && s.phase !== 'over'; i++) s = E.apply(s, B.next(s, E.actor(s)) || { type: 'endTurn' });
  return s;
}

describe('Auto battle rules', () => {
  const today = '2026-12-03';
  it('pays 200 for a win and nothing for a loss or a draw', () => {
    expect(R.payout(undefined, 'win', today).coins).toBe(200);
    expect(R.payout(undefined, 'loss', today).coins).toBe(0);
    expect(R.payout(undefined, 'draw', today).coins).toBe(0);
  });
  it('only the first 10 fights of a day pay; a new day starts again', () => {
    let auto: any, total = 0;
    for (let i = 0; i < 12; i++) { const p = R.payout(auto, 'win', today); total += p.coins; auto = p.auto; if (i === 9) expect(p.left).toBe(0); }
    expect(total).toBe(2000);
    expect(auto).toEqual({ day: today, paid: 10 });
    const capped = R.payout(auto, 'win', today);
    expect(capped).toMatchObject({ coins: 0, capped: true, left: 0 });
    const tomorrow = R.payout(auto, 'win', '2026-12-04');
    expect(tomorrow).toMatchObject({ coins: 200, capped: false, left: 9, auto: { day: '2026-12-04', paid: 1 } });
    expect(R.paidLeft(undefined, today)).toBe(10);
    expect(R.paidLeft({ day: '2026-12-02', paid: 10 }, today)).toBe(10);
  });
  it('the result is seen from your deck (seat 0)', () => {
    expect([R.result(0), R.result(1), R.result(null)]).toEqual(['win', 'loss', 'draw']);
    expect([R.flip('win'), R.flip('loss'), R.flip('draw')]).toEqual(['loss', 'win', 'draw']);
  });
  it('the opponent list: friends with a deck (not you, not empty) by name, then the starter decks', () => {
    const starters = ctx.MOSJES_DECK.decks.filter((d: any) => d.starter);
    const list = R.pool([
      { key: 'u3', name: 'Zara', deckName: 'Gamekamer', cards: { 'gym': 1 }, wins: 2, losses: 1 },
      { key: 'me', name: 'Gandalf', deckName: 'Sterke Jongens', cards: { 'gym': 1 } },
      { key: 'u2', name: 'Anne', deckName: 'Sterke Jongens', cards: {} },
      { key: 'u1', name: 'Bas', deckName: 'Gamekamer', cards: { 'gym': 2, 'arcade': 1 } }
    ], starters, 'me');
    expect(list.map((d: any) => d.key)).toEqual(['u1', 'u3'].concat(starters.map((d: any) => 'starter:' + d.id)));
    expect(list[0]).toMatchObject({ kind: 'friend', size: 3, wins: 0, losses: 0 });
    expect(list[1]).toMatchObject({ wins: 2, losses: 1 });
    expect(list[2]).toMatchObject({ kind: 'starter', size: 30 });
  });
  it('a friend whose deck can’t be fought now stays in the list, after the others, with the reason (Gandalf, 24 Dec)', () => {
    expect(R.off({ gym: 2 }, 2)).toBe('');
    expect(R.off({}, 1)).toBe('Can’t play yet');
    expect(R.off({ gym: 249 }, 30)).toBe('Old deck');
    const list = R.pool([{ key: 'u1', name: 'Anne', cards: {}, off: 'Can’t play yet' }, { key: 'u2', name: 'Bas', cards: { gym: 1 }, off: '' }], [], 'me');
    expect(list.map((d: any) => d.name)).toEqual(['Bas', 'Anne']);
  });
  it('records: a win or loss adds 1, a draw nothing', () => {
    expect(R.record(undefined, 'win')).toEqual({ wins: 1, losses: 0 });
    expect(R.record({ wins: 3, losses: 2 }, 'loss')).toEqual({ wins: 3, losses: 3 });
    expect(R.record({ wins: 3, losses: 2 }, 'draw')).toEqual({ wins: 3, losses: 2 });
    expect(R.sig({ b: 1, a: 2 })).toBe(R.sig({ a: 2, b: 1 }));
  });
});

describe('turn limit tie-break (Auto battle)', () => {
  it('at the limit, more Knock Outs wins; the same number is a draw', () => {
    let decided = 0, draws = 0;
    for (let i = 0; i < 40; i++) {
      const s = play('tb' + i, ['sterke-jongens', 'gamekamer'], 4, 'ko');
      expect(s.phase).toBe('over');
      const k0 = s.players[0].ko.length, k1 = s.players[1].ko.length;
      if (/Turn limit/.test(s.reason)) {
        if (k0 === k1) { expect(s.winner).toBe(null); draws++; } else { expect(s.winner).toBe(k0 > k1 ? 0 : 1); decided++; }
      }
    }
    expect(decided).toBeGreaterThan(0);
    expect(draws + decided).toBeGreaterThan(0);
  });
  it('without tieBreak the limit stays a draw (Bot vs Bot, Vs bot unchanged)', () => {
    for (let i = 0; i < 10; i++) {
      const s = play('tb' + i, ['sterke-jongens', 'gamekamer'], 4, null);
      if (/Turn limit/.test(s.reason)) expect(s.winner).toBe(null);
    }
  });
  it('every Auto battle ends: 60 fights at 30 turns each, starter decks and random decks', () => {
    for (let i = 0; i < 60; i++) {
      const s = play('auto' + i, i % 2 ? ['sterke-jongens', 'gamekamer'] : ['random', 'random'], R.TURN_LIMIT, 'ko');
      expect(s.phase).toBe('over');
      expect(s.turn).toBeLessThanOrEqual(R.TURN_LIMIT * 2 + 1);
    }
  });
});
