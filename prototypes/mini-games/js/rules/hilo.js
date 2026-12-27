/* Higher or lower: guess the next card. A right guess grows your pot by the real chance (less 2%), so a brave guess pays more.
   The same card again changes nothing. Take the pot whenever you like. */
(function (G) {
  'use strict';
  const R = G.MGR, KEEP = 0.98, TOP = 200;
  const chance = (rank, dir) => (dir > 0 ? 13 - rank : rank - 1) / 12;          // without the ties
  /* How much one right guess multiplies the pot; 0 = can't happen. A sure thing pays nothing extra. */
  const step = (rank, dir) => { const p = chance(rank, dir); return p ? Math.max(1, Math.floor(KEEP / p * 100) / 100) : 0; };
  const start = (rng) => ({ card: 2 + Math.floor(rng() * 11), pot: 1, right: 0, state: 'play' });      // never starts on an ace or king
  function guess(s, dir, rng) {
    const card = R.ranks.draw(rng);
    if (card === s.card) return { ...s, result: 'same' };
    if ((card > s.card) !== (dir > 0)) return { ...s, card, pot: 0, state: 'lost', result: 'wrong' };
    const pot = Math.min(TOP, Math.round(s.pot * step(s.card, dir) * 100) / 100);
    return { card, pot, right: s.right + 1, state: pot >= TOP ? 'top' : 'play', result: 'right' };
  }
  R.hilo = { TOP, chance, step, start, guess };
})(typeof window === 'undefined' ? globalThis : window);
