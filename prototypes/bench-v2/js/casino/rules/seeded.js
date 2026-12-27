/* A repeatable random number source (mulberry32), for the odds check and screenshots. */
(function (G) {
  'use strict';
  G.MGR = G.MGR || {};
  G.MGR.seeded = (a) => () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})(typeof window === 'undefined' ? globalThis : window);
