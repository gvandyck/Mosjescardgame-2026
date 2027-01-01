/* Higher or lower: guess the next card. A right guess grows your pot by the real chance, so a brave guess pays more.
   The same card again changes nothing. Take the pot whenever you like. */
(function (G) {
  'use strict';
  const R = G.MGR, TOP = 200, SURE = 1.1;
  const chance = (rank, dir) => (dir > 0 ? 13 - rank : rank - 1) / 12;          // without the ties
  /* On an ace or a king you can't be wrong, and it still pays a little (Gandalf, 27 Dec 2026). EDGE = what landing there is worth,
     with the chance that the next one is an ace or king again. Guesses that can land there pay that much less, so nobody
     can beat the odds. The house keeps nothing but the rounding (Gandalf, 1 Jan 2027: more luck; it was 2% per guess). */
  const EDGE = (SURE - 1) / (1 - SURE / 12);
  /* How much one right guess multiplies the pot; 0 = can't happen. Of the cards that make it right, one is an ace or a king. */
  const step = (rank, dir) => { const p = chance(rank, dir); return !p ? 0 : p === 1 ? SURE : Math.max(1, Math.floor(1 / (p * (1 + EDGE / (12 * p))) * 100) / 100); };
  const start = (rng) => ({ card: 2 + Math.floor(rng() * 11), pot: 1, right: 0, state: 'play' });      // never starts on an ace or king
  function guess(s, dir, rng) {
    const card = R.ranks.draw(rng);
    if (card === s.card) return { ...s, result: 'same' };
    if ((card > s.card) !== (dir > 0)) return { ...s, card, pot: 0, state: 'lost', result: 'wrong' };
    const pot = Math.min(TOP, Math.round(s.pot * step(s.card, dir) * 100) / 100);
    return { card, pot, right: s.right + 1, state: pot >= TOP ? 'top' : 'play', result: 'right' };
  }
  R.hilo = { TOP, SURE, chance, step, start, guess };
})(typeof window === 'undefined' ? globalThis : window);
