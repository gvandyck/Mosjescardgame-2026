/* Bench v2 reward track for levels 5 to 50 (docs/proto-bench-v2/mats-and-levels/HANDOFF.md). Data only, no logic.
   Odd levels give a mat, even levels coins, round levels Duure packs (packs: how many). The free booster at every
   level-up is separate (js/app/level-reward.js). A mat with no art yet is kept for the player (matReady).
   Each entry: { level, mat?: id, name?: shown name, coins?, packs?, speed? }. speed: an Auto opener speed (js/app/auto-speed.js), 23 Dec. Owner: chat D (levels). Chat C reads mat ids; chat B makes the art. */
(function (G) {
  'use strict';
  G.MosjesSinks = Object.assign(G.MosjesSinks || {}, {
    levelTrack: [
  { level: 5, mat: 'mat-daken', name: 'De Daken' },
  { level: 6, coins: 500 },
  { level: 7, mat: 'mat-zandvoort', name: 'Circuit Zandvoort' },
  { level: 8, coins: 500 },
  { level: 9, mat: 'mat-punto-banco', name: 'Punto Banco' },
  { level: 10, packs: 1 },
  { level: 11, mat: 'mat-natuur', name: 'Zo is Natuur' },
  { level: 12, coins: 500 },
  { level: 13, mat: 'mat-keuken', name: 'Ronnie’s Kitchen' },
  { level: 14, coins: 500 },
  { level: 15, mat: 'mat-youri', name: 'Youri’s Woonkamer' },
  { level: 16, coins: 500 },
  { level: 17, mat: 'mat-gym', name: 'Gym' },
  { level: 18, coins: 500 },
  { level: 19, mat: 'mat-cockpit', name: 'De Cockpit' },
  { level: 20, packs: 2 },
  { level: 21, mat: 'mat-silverstone', name: 'Silverstone' },
  { level: 22, coins: 1000 },
  { level: 23, mat: 'mat-roots', name: 'Orange Roots' },
  { level: 24, coins: 1000 },
  { level: 25, mat: 'mat-glowing-sea', name: 'Glowing Sea' },
  { level: 26, coins: 1000 },
  { level: 27, mat: 'mat-burning-sky', name: 'Burning Sky' },
  { level: 28, coins: 1000 },
  { level: 29, mat: 'mat-crystals', name: 'Crystals' },
  { level: 30, packs: 3 },
  { level: 31, mat: 'mat-snow-valley', name: 'Snow Valley' },
  { level: 32, coins: 1500 },
  { level: 33, mat: 'mat-star-valley', name: 'Star Valley' },
  { level: 34, coins: 1500 },
  { level: 35, mat: 'mat-fire-swirl', name: 'Fire Swirl' },
  { level: 36, coins: 1500 },
  { level: 37, mat: 'mat-red-tree', name: 'Red Tree' },
  { level: 38, coins: 1500 },
  { level: 39, mat: 'mat-manta-sea', name: 'Manta Sea' },
  { level: 40, packs: 4, speed: '2x' },
  { level: 41, mat: 'mat-lightning', name: 'Lightning' },
  { level: 42, coins: 2000 },
  { level: 43, mat: 'mat-red-skyline', name: 'Red Skyline' },
  { level: 44, coins: 2000 },
  { level: 45, mat: 'mat-night-wave', name: 'Night Wave', speed: '2.5x' },
  { level: 46, coins: 2000 },
  { level: 47, mat: 'mat-dragon-waves', name: 'Dragon in Waves' },
  { level: 48, coins: 2000 },
  { level: 49, mat: 'mat-leaf-dragon', name: 'Red Leaf Dragon' },
  { level: 50, mat: 'mat-overgrown-city', name: 'Overgrown City', packs: 5, speed: '3x' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
