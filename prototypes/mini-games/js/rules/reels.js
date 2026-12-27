/* Obby Reels: 3 by 3, five lines. All amounts are times your bet.
   Lucky Coin is wild. Three boosters anywhere open a pack: five cards face down, you turn three.
   CHANCES: [symbol, weight, what three on a line pay]. */
(function (G) {
  'use strict';
  const R = G.MGR;
  const SYMBOLS = [
    ['physical', 17, 1.5], ['digital', 17, 1.5], ['creative', 17, 1.5],
    ['doner', 13, 4], ['redbull', 12, 5],
    ['ming', 8, 12], ['kasteluck', 6, 30], ['gambler', 4.5, 50],
    ['wild', 4, 150], ['booster', 9.5, 0]
  ];
  const MOSJES = ['ming', 'kasteluck', 'gambler'];
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [6, 4, 2]];   // cells left to right, row by row
  const PACK = [[0.5, 30], [1, 30], [2, 22], [4, 11], [10, 5], [30, 2]];
  const pays = Object.fromEntries(SYMBOLS.map(([id, , p]) => [id, p]));
  const symbol = (rng) => R.pick(SYMBOLS, rng);

  function lineWin(grid, line) {
    const on = line.map((i) => grid[i]), real = on.filter((s) => s !== 'wild');
    if (real.includes('booster') || real.some((s) => s !== real[0])) return null;
    const id = real[0] || 'wild';
    return { line, id, pay: pays[id] };
  }
  /* One spin: the nine cells, the winning lines, the pack (or null) and the Mosje cards you win. */
  function spin(rng) {
    const grid = Array.from({ length: 9 }, () => symbol(rng));
    const wins = LINES.map((l) => lineWin(grid, l)).filter(Boolean);
    const pack = grid.filter((s) => s === 'booster').length >= 3 ? Array.from({ length: 5 }, () => R.pick(PACK, rng)) : null;
    return { grid, wins, pack, pay: wins.reduce((n, w) => n + w.pay, 0), cards: [...new Set(wins.map((w) => w.id))].filter((id) => MOSJES.includes(id)) };
  }
  R.reels = { SYMBOLS, LINES, PACK, MOSJES, spin, symbol };
})(typeof window === 'undefined' ? globalThis : window);
