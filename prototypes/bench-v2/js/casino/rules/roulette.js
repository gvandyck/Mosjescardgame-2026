/* Mosjes Roulette: 25 pockets, all the same size: 24 Mosjes (8 of each type) and one Te Hard Gaan, where only a chip on it wins.
   A chip on a Mosje pays 24.5 times (was 24; Gandalf, 1 Jan 2027: a win pays more), a chip on a type 3 times. Amounts are times one chip. */
(function (G) {
  'use strict';
  const MOSJES = {
    physical: ['Jeffrey', 'Michelle', 'Alyssa', 'Ronald', 'Parkour West', 'Gandoe', 'Chris', 'Coert'],
    digital: ['Gandoe', 'Youri', 'Coert', 'FPS Coert', 'Martin', 'Jeffrey', 'Cless', 'FPS West'],
    creative: ['Ronald', 'Binti', 'Jeffrey', 'Ming', 'Tuk', 'DJ 80/20', 'Aad', 'Jisca']
  };
  const TYPES = Object.keys(MOSJES), ZERO = 'zero', PAYS = { one: 24.5, type: 3 };
  /* Clockwise: the types take turns. A pocket is 'physical-0' and so on. */
  const WHEEL = [ZERO];
  for (let i = 0; i < 8; i++) TYPES.forEach((t, k) => WHEEL.push(t + '-' + (i * 3 + k * 2) % 8));
  const type = (id) => id.split('-')[0];
  const spin = (rng) => Math.floor(rng() * WHEEL.length);
  /* bets = { id or type: number of chips } */
  const pay = (bets, at) => (bets[WHEEL[at]] || 0) * PAYS.one + (TYPES.includes(type(WHEEL[at])) ? (bets[type(WHEEL[at])] || 0) * PAYS.type : 0);
  G.MGR.roulette = { MOSJES, TYPES, ZERO, WHEEL, PAYS, type, spin, pay };
})(typeof window === 'undefined' ? globalThis : window);
