/* Tumble: thirty spots, no lines. Eight or more of the same card anywhere pay and vanish, the rest drops down,
   and every drop in a row multiplies more. All amounts are times your bet.
   Gandalf, 1 Jan 2027, more luck: small wins and the second drop pay more, the rare huge ones less. */
(function (G) {
  'use strict';
  const R = G.MGR;
  const COLS = 6, ROWS = 5, NEED = 8;
  /* [symbol, weight, pay for 8-9, 10-11, 12 or more] */
  const SYMBOLS = [
    ['physical', 17, 0.25, 0.4, 0.8], ['digital', 17, 0.25, 0.4, 0.8], ['creative', 17, 0.25, 0.4, 0.8],
    ['melk', 14, 0.25, 0.5, 1], ['weed', 13, 0.3, 0.6, 1.5], ['cats', 12, 0.4, 0.8, 2], ['wizard', 10, 0.6, 1.5, 5]
  ];
  const STEPS = [1, 3, 4, 5];
  const row = Object.fromEntries(SYMBOLS.map((s) => [s[0], s]));
  const symbol = (rng) => R.pick(SYMBOLS, rng);
  const payFor = (id, n) => (n < NEED ? 0 : row[id][n >= 12 ? 4 : n >= 10 ? 3 : 2]);
  const at = (c, r) => r * COLS + c;

  const hits = (grid) => SYMBOLS.map(([id]) => ({ id, cells: grid.map((s, i) => (s === id ? i : -1)).filter((i) => i >= 0) }))
    .filter((h) => h.cells.length >= NEED).map((h) => ({ ...h, pay: payFor(h.id, h.cells.length) }));

  /* Take the winners out and let the rest fall. from[i] = the row the card in cell i came from (negative = new, from above). */
  function drop(grid, gone, rng) {
    const next = [], from = [];
    for (let c = 0; c < COLS; c++) {
      const keep = [];
      for (let r = ROWS - 1; r >= 0; r--) if (!gone.has(at(c, r))) keep.push(r);
      for (let r = ROWS - 1, k = 0; r >= 0; r--, k++) {
        const old = k < keep.length;
        next[at(c, r)] = old ? grid[at(c, keep[k])] : symbol(rng);
        from[at(c, r)] = old ? keep[k] : r - (ROWS - keep.length);
      }
    }
    return { grid: next, from };
  }
  /* One spin: steps = [{ grid, from, hits, mult, pay }]; the last step has no hits. */
  function spin(rng) {
    let grid = Array.from({ length: COLS * ROWS }, () => symbol(rng)), from = null, pay = 0;
    const steps = [];
    for (let n = 0; ; n++) {
      const h = hits(grid), mult = STEPS[Math.min(n, STEPS.length - 1)];
      const won = h.reduce((s, x) => s + x.pay, 0) * mult;
      steps.push({ grid, from, hits: h, mult, pay: won });
      pay += won;
      if (!h.length) return { steps, pay: Math.round(pay * 100) / 100 };
      ({ grid, from } = drop(grid, new Set(h.flatMap((x) => x.cells)), rng));
    }
  }
  R.tumble = { COLS, ROWS, NEED, SYMBOLS, STEPS, spin, symbol };
})(typeof window === 'undefined' ? globalThis : window);
