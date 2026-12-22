/* Bench v2 reward track for levels 5 to 50 (docs/proto-bench-v2/mats-and-levels/HANDOFF.md). Data only, no logic.
   Odd levels give a mat, even levels coins, round levels Duure packs. The free booster at every level-up is separate.
   Owner: chat D (levels). Chat C reads mat ids; chat B makes the art. */
(function (G) {
  'use strict';
  G.MosjesSinks = Object.assign(G.MosjesSinks || {}, {
    levelTrack: [
  { level: 5, mat: 'mat-daken' },
  { level: 6, coins: 500 },
  { level: 7, mat: 'mat-zandvoort' },
  { level: 8, coins: 500 },
  { level: 9, mat: 'mat-punto-banco' },
  { level: 10, packs: 1 },
  { level: 11, mat: 'mat-natuur' },
  { level: 12, coins: 500 },
  { level: 13, mat: 'mat-keuken' },
  { level: 14, coins: 500 },
  { level: 15, mat: 'mat-youri' },
  { level: 16, coins: 500 },
  { level: 17, mat: 'mat-gym' },
  { level: 18, coins: 500 },
  { level: 19, mat: 'mat-cockpit' },
  { level: 20, packs: 2 },
  { level: 21, mat: 'mat-silverstone' },
  { level: 22, coins: 1000 },
  { level: 23, mat: 'mat-roots' },
  { level: 24, coins: 1000 },
  { level: 25, mat: 'mat-glowing-sea' },
  { level: 26, coins: 1000 },
  { level: 27, mat: 'mat-burning-sky' },
  { level: 28, coins: 1000 },
  { level: 29, mat: 'mat-crystals' },
  { level: 30, packs: 3 },
  { level: 31, mat: 'mat-snow-valley' },
  { level: 32, coins: 1500 },
  { level: 33, mat: 'mat-star-valley' },
  { level: 34, coins: 1500 },
  { level: 35, mat: 'mat-fire-swirl' },
  { level: 36, coins: 1500 },
  { level: 37, mat: 'mat-red-tree' },
  { level: 38, coins: 1500 },
  { level: 39, mat: 'mat-manta-sea' },
  { level: 40, packs: 4 },
  { level: 41, mat: 'mat-lightning' },
  { level: 42, coins: 2000 },
  { level: 43, mat: 'mat-red-skyline' },
  { level: 44, coins: 2000 },
  { level: 45, mat: 'mat-night-wave' },
  { level: 46, coins: 2000 },
  { level: 47, mat: 'mat-dragon-waves' },
  { level: 48, coins: 2000 },
  { level: 49, mat: 'mat-leaf-dragon' },
  { level: 50, mat: 'mat-overgrown-city', packs: 5 }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
