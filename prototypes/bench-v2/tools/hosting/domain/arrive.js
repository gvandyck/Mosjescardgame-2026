/* mosjes.nl takes in what a player's device brought from eightytwenty.nl (move.js; docs/proto-bench-v2/MOSJES-NL-PLAN.md).
   First in the page, before any game script reads its settings or the router reads the # part. Afterwards the address is the
   one the player had (#mv=… is replaced, so it is not in the history either). Anything odd: ignored, the game starts as new. */
(function (G) {
  'use strict';
  const h = G.location.hash, M = G.MosjesMove;
  if (!M || h.indexOf('#mv=') !== 0) return;
  let back = '';
  try {
    const got = M.unpack(h.slice(4));
    M.apply(G.localStorage, got.keys);
    back = got.hash;
  } catch (e) { /* not ours, or no storage: start as new */ }
  try { G.history.replaceState(G.history.state, '', G.location.pathname + G.location.search + back); } catch (e) { G.location.hash = back; }
})(window);
