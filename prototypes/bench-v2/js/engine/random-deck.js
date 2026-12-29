/* Bench v2 engine: a random but playable 30-card deck from all cards in the pool (Gandalf, 2 Dec).
   Built like the starter decks (docs/proto-bench-v2/starter-decks.md): 2 types, 6 Mosjes (4 + 2),
   13 Energy (8 + 3 Basic of those types, 2 Special), 7 Piecies, 2 Snelle, 2 Places. Every card once,
   so every deck limit holds. Pure: the same seed text always gives the same deck (replays, debug reports). */
(function (E) {
  'use strict';
  const TYPES = ['Physical', 'Digital', 'Creative'];
  const BASIC = { Physical: 'energy-physical', Digital: 'energy-digital', Creative: 'energy-creative' };

  E.randomDeck = function (seedText) {
    const r = { rng: E.seedFrom('random-deck:' + seedText) };
    const pool = (test) => E.deck.cards.filter((c) => !c.foilOnly && !c.altOf && test(c)).map((c) => c.id);
    const take = (ids, n) => E.shuffle(r, ids.slice()).slice(0, n);
    const [main, second] = E.shuffle(r, TYPES.slice());
    const cards = {};
    const add = (ids) => ids.forEach((id) => { cards[id] = (cards[id] || 0) + 1; });
    add(take(pool((c) => c.kind === 'mosje' && c.type === main), 4));
    add(take(pool((c) => c.kind === 'mosje' && c.type === second), 2));
    cards[BASIC[main]] = 8;
    cards[BASIC[second]] = 3;
    add(take(pool((c) => c.kind === 'energy' && c.energy === 'special'), 2));
    add(take(pool((c) => c.kind === 'piecie'), 7));
    add(take(pool((c) => c.kind === 'snelle'), 2));
    add(take(pool((c) => c.kind === 'place'), 2));
    return { id: 'random', name: 'Random deck', starter: false, types: [main, second], cards };
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
