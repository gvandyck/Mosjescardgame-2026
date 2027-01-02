/* League try-out: the final of the month (idea of 2 Jan 2027, for Gandalf's "make the 1337 card a reward of the season"). Four weeks give four
   places; on the last Sunday, 21:00, two semi-finals and a final. The winner gets the card 1337 with the champion words and the month.
   week(S) → what one finished week leaves behind · four(weeks) → the four finalists, strongest first · knock(seed, a, b, mine) → one match, in
   the shape of playNight's games, always with a winner. Nobody has league bonuses in a final. */
(function (G) {
  'use strict';
  const L = G.League, WEEKS = 4, NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = (n) => `${NAMES[n % 12]} ${2027 + Math.floor(n / 12)}`;
  const week = (S) => L.table(S).slice(0, 4).map((c) => ({ i: c.i, pts: c.pts, diff: c.kf - c.ka }));
  const better = (a, b) => b.pts - a.pts || b.diff - a.diff || a.i - b.i;
  /* Every champion has one place. Who wins two weeks leaves a place for the best number two of the month (then the best number three, and so on). */
  function four(weeks) {
    const out = [];
    for (let place = 0; place < 4 && out.length < 4; place++) {
      weeks.map((w, n) => Object.assign({ week: n + 1, place: place + 1 }, w[place])).sort(better)
        .forEach((c) => { if (out.length < 4 && !out.some((x) => x.i === c.i)) out.push(c); });
    }
    return out;
  }
  const none = () => ({ hp: {}, dmg: {}, draw: 0 });
  function knock(seed, x, y, mine, sure) {
    const [a, b] = y === 0 ? [y, x] : [x, y], ids = (i) => (i === 0 ? mine.deck : L.CLUBS[i].decks[0]);
    for (let n = 0; ; n++) {   // a draw is played again
      const live = { seed: `${seed}:${a}:${b}:${ids(a)}:${n}`, names: [L.CLUBS[a].name, L.CLUBS[b].name], ids: [ids(a), ids(b)], swaps: a ? [] : mine.swaps, mine: a === 0,
        styles: [a, b].map((i) => (i === 0 ? mine.style : L.PLAYS[ids(i)])), boosts: [none(), none()], faces: [ids(a), ids(b)].map((d) => L.mosjes(d)[0].id) };
      const f = L.fight(live.seed, live.names, [L.tuned(live.ids[0], live.swaps), L.deck(live.ids[1])], [none(), none()], live.styles);
      if (f.winner !== null && !(sure && a === 0 && f.winner && n < 40)) return { a, b, da: ids(a), db: ids(b), live, f, won: f.winner ? b : a };
    }
  }
  Object.assign(L, { WEEKS, month, week, four, knock });
})(typeof window !== 'undefined' ? window : globalThis);
