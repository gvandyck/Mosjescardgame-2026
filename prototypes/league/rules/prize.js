/* League try-out: the champion's prize (Gandalf, 2 Jan 2027): "have that 1337 foil be handed out to a player with a random card (but it
   has to be a mosje i think)", shown before and during the season. L.prize(season number) → the card id of that season's Mosje.
   The Mosjes go in one shuffled row, so every season has another one until all have had their turn, and everybody sees the same one. */
(function (G) {
  'use strict';
  const L = G.League; let row = null;
  L.prize = (season) => {
    row = row || [...new Set(L.CLUBS.flatMap((c) => c.decks).flatMap((d) => L.mosjes(d).map((m) => m.id)))].sort((a, b) => L.roll('1337' + a, 1e9) - L.roll('1337' + b, 1e9));
    return row[(season - 1) % row.length];
  };
})(typeof window !== 'undefined' ? window : globalThis);
