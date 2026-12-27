/* De Kluis: fifteen spots. Coins that land stay. Three respins, and every new coin gives you three again.
   Fill all fifteen and the vault opens for the jackpot. All amounts are times your bet. */
(function (G) {
  'use strict';
  const R = G.MGR;
  const CELLS = 15, START = 4, RESPINS = 3, JACKPOT = 50;
  const LAND = 0.053;                      // chance that one empty spot gets something, each respin
  const TILES = [['coin', 92], ['double', 3], ['card', 5]];     // double = Lucky Coin: everything on the board counts twice
  const VALUES = [[0.05, 58], [0.1, 29], [0.2, 7], [0.5, 1.8], [1, 1], [3, 0.4]];
  const CARD_VALUE = 0.1;                  // a Mosje card is yours, and it is worth this much too

  function tile(rng) {
    const kind = R.pick(TILES, rng);
    return { kind, value: kind === 'coin' ? R.pick(VALUES, rng) : kind === 'card' ? CARD_VALUE : 0 };
  }
  const round = (n) => Math.round(n * 100) / 100;
  /* The whole run at once: steps = [{ landed: [{ at, kind, value }], left, total }]. */
  function run(rng) {
    const cells = Array(CELLS).fill(null), steps = [];
    const total = () => round(cells.reduce((n, c) => n + (c ? c.value : 0), 0));
    const place = (spots) => {
      const landed = spots.map((at) => { const t = tile(rng); cells[at] = { ...t }; return { at, ...t }; });
      landed.filter((t) => t.kind === 'double').forEach(() => cells.forEach((c) => { if (c) c.value *= 2; }));
      return landed;
    };
    const free = cells.map((_, i) => i);
    const first = Array.from({ length: START }, () => free.splice(Math.floor(rng() * free.length), 1)[0]);
    let left = RESPINS;
    steps.push({ landed: place(first), left, total: total() });
    while (left > 0 && cells.includes(null)) {
      const spots = cells.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0 && rng() < LAND);
      left = spots.length ? RESPINS : left - 1;
      const landed = place(spots);
      steps.push({ landed, left, total: total() });
    }
    const full = !cells.includes(null);
    return { steps, full, cards: cells.filter((c) => c && c.kind === 'card').length, pay: round(total() + (full ? JACKPOT : 0)) };
  }
  R.vault = { CELLS, RESPINS, JACKPOT, VALUES, run };
})(typeof window === 'undefined' ? globalThis : window);
