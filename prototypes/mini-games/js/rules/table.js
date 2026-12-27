/* Dikke Sp*n together: the friends at your table, played by the computer (a try-out, nobody is online). Pure: what they put down.
   Coert goes for single Mosjes and now and then for Te Hard Gaan; Michelle takes a type with one or two Mosjes next to it. */
(function (G) {
  'use strict';
  const T = G.MGR.roulette, START = 5000;
  const any = (list, rng) => list[Math.floor(rng() * list.length)];
  const mosje = (rng) => { const t = any(T.TYPES, rng); return t + '-' + Math.floor(rng() * T.MOSJES[t].length); };
  const FRIENDS = [
    { id: 'coert', name: 'Coert', chips: (rng) => [mosje(rng), mosje(rng), ...(rng() < 0.5 ? [mosje(rng)] : []), ...(rng() < 0.25 ? [T.ZERO] : [])] },
    { id: 'michelle', name: 'Michelle', chips: (rng) => { const t = any(T.TYPES, rng); return [t, ...(rng() < 0.6 ? [t] : []), mosje(rng), ...(rng() < 0.4 ? [mosje(rng)] : [])]; } }
  ];
  /* The spots a friend puts a chip of `price` on, one after the other, as long as the coins last. */
  const chips = (friend, coins, price, rng) => friend.chips(rng).slice(0, Math.floor(coins / price));
  const bets = (list) => list.reduce((b, id) => ({ ...b, [id]: (b[id] || 0) + 1 }), {});
  G.MGR.table = { START, FRIENDS, chips, bets };
})(typeof window === 'undefined' ? globalThis : window);
