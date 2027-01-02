/* Bench v2 bot: how good a board is (1 Jan 2027). MosjesBot.score(state, p) → the chance that player p wins, 0 to 1.
   The weights were fitted on 295,000 turn starts from fights between two quick bots (all lab and bot decks plus random decks);
   it names the winner in 74% of them. First number: the player whose turn it is, second: the other one. */
(function (B, E) {
  'use strict';
  const BIAS = 0.38;
  const W = { ko1: [0.32, -0.47], ko2: [0.84, -0.73], hand: [0.85, -0.73], n: [-1.17, 0.54], hp: [0.97, -0.91], ahp: [0.38, -0.57], energy: [1.26, -0.91], eva: [-0.15, 0.06], evb: [-0.18, -0.02], tools: [0.37, -0.44], pow: [1.70, -0.85], kill: [0.06, -0.06], powb: [0.83, -0.95], alone: [-0.31, 0.30] };
  const names = Object.keys(W);
  function side(s, i) {
    const pl = s.players[i], a = pl.active, b = pl.bench, ms = E.mosjesOf(pl), foe = s.players[E.other(i)].active;
    const sum = (l, f) => l.reduce((v, m) => v + f(m), 0), ev = (m) => Math.max(-45, B.energyValue(m, m.energy)) / 50, pw = (m) => (m && foe ? Math.min(160, B.power(s, i, m)) : 0), pa = pw(a);
    return [pl.ko.length >= 1 ? 1 : 0, pl.ko.length >= 2 ? 1 : 0, Math.min(8, pl.hand.length) / 5, ms.length / 3, sum(ms, E.hpLeft) / 200, a ? E.hpLeft(a) / 100 : 0, sum(ms, E.energyOn) / 4,
      a ? ev(a) : 0, sum(b, ev), sum(ms, (m) => m.tools.length) / 2, pa / 100, pa >= 60 ? 1 : 0, b.reduce((v, m) => Math.max(v, pw(m)), 0) / 100, b.length ? 0 : 1];
  }
  B.score = function (s, p) {
    if (s.phase === 'over') return s.winner === null ? 0.5 : s.winner === p ? 1 : 0;
    const c = s.current, x = side(s, c), y = side(s, 1 - c);
    const v = 1 / (1 + Math.exp(-names.reduce((t, n, i) => t + W[n][0] * x[i] + W[n][1] * y[i], BIAS)));
    return c === p ? v : 1 - v;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
