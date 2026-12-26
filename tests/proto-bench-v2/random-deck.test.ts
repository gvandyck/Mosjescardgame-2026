// Bench v2: the random deck (Gandalf, 2 Dec): random but playable, built like the starter decks, the same for the same seed.
// Same vm loader as engine.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/random-deck.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js', 'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js', 'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js',
  'js/engine/effects.js', 'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const E = ctx.MosjesEngine, B = ctx.MosjesBot, deck = ctx.MOSJES_DECK;
E.setDeck(deck);

const def = (id: string) => deck.cards.find((c: any) => c.id === id);
function count(list: any, test: (c: any) => boolean) {
  return Object.keys(list.cards).filter((id) => test(def(id))).reduce((n, id) => n + list.cards[id], 0);
}

describe('random deck', () => {
  it('is 30 cards: 6 Mosjes (4 + 2 of two types), 8 + 3 Basic Energy of those types, 2 Special, 7 Piecies, 2 Snelle, 2 Places', () => {
    for (let i = 0; i < 200; i++) {
      const d = E.randomDeck('t' + i);
      const [main, second] = d.types;
      expect(main).not.toBe(second);
      expect(count(d, () => true)).toBe(30);
      expect(count(d, (c) => c.kind === 'mosje' && c.type === main)).toBe(4);
      expect(count(d, (c) => c.kind === 'mosje' && c.type === second)).toBe(2);
      expect(count(d, (c) => c.energy === 'basic' && c.type === main)).toBe(8);
      expect(count(d, (c) => c.energy === 'basic' && c.type === second)).toBe(3);
      expect(count(d, (c) => c.energy === 'special')).toBe(2);
      expect(count(d, (c) => c.kind === 'piecie')).toBe(7);
      expect(count(d, (c) => c.kind === 'snelle')).toBe(2);
      expect(count(d, (c) => c.kind === 'place')).toBe(2);
      Object.keys(d.cards).forEach((id) => {
        expect(def(id), id).toBeTruthy();
        if (def(id).energy !== 'basic') expect(d.cards[id]).toBeLessThanOrEqual(def(id).limit || 2);
      });
    }
  });

  it('is the same for the same seed and different for other seeds', () => {
    expect(E.randomDeck('abc')).toEqual(E.randomDeck('abc'));
    const lists = new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(E.randomDeck('s' + i).cards)));
    expect(lists.size).toBeGreaterThan(15);
  });

  it('a game with decks ["random", "random"] gives each side its own deck, and replays from the seed', () => {
    const a = E.newGame({ seed: 'r1', decks: ['random', 'random'] });
    const b = E.newGame({ seed: 'r1', decks: ['random', 'random'] });
    const all = (s: any, p: number) => { const pl = s.players[p]; return [...pl.deck, ...pl.hand].map((c: any) => c.id).sort(); };
    expect(all(a, 0)).toHaveLength(30);
    expect(all(a, 0)).not.toEqual(all(a, 1));
    expect(all(a, 0)).toEqual(all(b, 0));
    expect(a.players[0].deckId).toBe('random');
    expect(a.log.some((l: any) => / plays a random deck: \w+ \+ \w+\./.test(l.text))).toBe(true);
  });

  it('60 bot games with random decks finish without errors', () => {
    let finished = 0;
    for (let g = 0; g < 60; g++) {
      let s = E.newGame({ seed: 'rnd' + g, decks: ['random', 'random'], turnLimit: 40 });
      for (let i = 0; i < 6000 && s.phase !== 'over'; i++) s = E.apply(s, B.next(s, E.actor(s)));
      if (s.phase === 'over') finished++;
    }
    expect(finished).toBe(60);
  });
});
