/* The playing cards of the card tables: rank 1 (A) to 13 (K), every rank equally likely, from a pile that never runs out. */
(function (G) {
  'use strict';
  const LABEL = [null, 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const ART = [null, 'wild', 'physical', 'digital', 'creative', 'melk', 'redbull', 'doner', 'weed', 'cats', 'saiyan', 'ming', 'binti', 'gambler'];
  G.MGR.ranks = { LABEL, ART, draw: (rng) => 1 + Math.floor(rng() * 13) };
})(typeof window === 'undefined' ? globalThis : window);
