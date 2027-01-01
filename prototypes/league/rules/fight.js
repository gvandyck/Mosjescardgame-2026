/* League try-out: one fight between two decks, played by the game's own engine and bot (like Auto battle: 30 turns each).
   boosts = [of seat 0, of seat 1], each { hp: { cardId: n }, dmg: { cardId: n }, draw: n }: only in the league.
   styles = how each side plays (style.js).
   fight(...) → { winner: 0|1|null, ko: [a, b], turns, stats: [{ cardId: { ko, dmg } } x2], top: biggest hit, low: [worst gap x2] } */
(function (G) {
  'use strict';
  const E = G.MosjesEngine;
  function fight(seed, names, decks, boosts, styles) {
    G.League.play(styles);
    let s = G.League.deal(E.newGame({ seed, names, decks, turnLimit: 30, tieBreak: 'ko' }), boosts);
    s.log = [];
    const stats = [{}, {}], low = [0, 0];
    let top = { n: 0, p: 0, id: '' };
    const note = (p, id) => stats[p][id] || (stats[p][id] = { ko: 0, dmg: 0 });
    for (let i = 0; i < 5000 && s.phase !== 'over'; i++) {
      const p = E.actor(s), before = s.players.map((pl) => pl.ko.length);
      const att = s.players.map((pl) => pl.active && pl.active.id);
      G.League.power(s);
      const a = G.League.next(s, p) || { type: 'endTurn' };
      s.log = [];
      try { s = E.apply(s, a); } catch (e) { s = E.apply(s, { type: 'endTurn' }); }
      s.players.forEach((pl, q) => {
        E.mosjesOf(pl).forEach((m) => note(q, m.id));
        for (let n = before[q]; n < pl.ko.length; n++) if (att[q]) note(q, att[q]).ko += 1;
      });
      low[0] = Math.max(low[0], s.players[1].ko.length - s.players[0].ko.length);
      low[1] = Math.max(low[1], s.players[0].ko.length - s.players[1].ko.length);
      s.log.filter((l) => l.text).forEach((l) => {
        const hit = / = (\d+) damage|for (\d+) damage/.exec(l.text), n = hit ? +(hit[1] || hit[2]) : 0;
        if (n && att[l.p]) { note(l.p, att[l.p]).dmg += n; if (n > top.n) top = { n, p: l.p, id: att[l.p] }; }
      });
    }
    return { winner: s.winner, ko: s.players.map((pl) => pl.ko.length), turns: s.turn, reason: s.reason, stats, top, low };
  }
  G.League = Object.assign(G.League || {}, { fight });
})(typeof window !== 'undefined' ? window : globalThis);
