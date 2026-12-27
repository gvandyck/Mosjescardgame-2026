/* Mini games: weighted pick. list = [[value, weight], ...]. Every game's chances go through here. */
(function (G) {
  'use strict';
  G.MGR = G.MGR || {};
  G.MGR.pick = (list, rng) => {
    let r = rng() * list.reduce((n, x) => n + x[1], 0);
    for (const [v, w] of list) { r -= w; if (r < 0) return v; }
    return list[list.length - 1][0];
  };
})(typeof window === 'undefined' ? globalThis : window);
