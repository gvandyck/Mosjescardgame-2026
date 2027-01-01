/* League try-out: one fight between two decks, played by the game's own engine and bot (like Auto battle: 30 turns each).
   boosts = [of seat 0, of seat 1], each { hp: { cardId: n }, dmg: { cardId: n }, draw: n }: only in the league.
   fight(...) → { winner: 0|1|null, ko: [a, b], turns, frames: [...], stats: [{ cardId: { ko, dmg } } x2], top: biggest hit, low: [worst gap x2] } */
(function (G) {
  'use strict';
  const E = G.MosjesEngine, B = G.MosjesBot;
  let now = [{}, {}];                                   // the boosts of the fight that is being played
  const plain = E.maxHp;
  E.maxHp = (m) => plain(m) + (((now[String(m.uid).startsWith('p1-') ? 1 : 0] || {}).hp || {})[m.id] || 0);

  const mos = (m) => (m ? { uid: m.uid, id: m.id, hp: Math.max(0, E.hpLeft(m)), max: E.maxHp(m), en: m.energy.length } : null);
  const side = (pl) => ({ active: mos(pl.active), bench: pl.bench.map(mos), ko: pl.ko.length });
  const LABEL = 'League bonus';
  function power(s) {                                   // +damage for the Mosjes of the player whose turn it is
    const dmg = (now[s.current] || {}).dmg || {};
    E.mosjesOf(s.players[s.current]).forEach((m) => {
      if (dmg[m.id] && !m.boosts.some((b) => b[0] === LABEL)) m.boosts.push([LABEL, dmg[m.id]]);
    });
  }

  function fight(seed, names, decks, boosts) {
    now = boosts;
    let s = E.newGame({ seed, names, decks, turnLimit: 30, tieBreak: 'ko' });
    boosts.forEach((b, p) => { if (b.draw) E.draw(s, p, b.draw); });
    s.log = [];
    const frames = [], stats = [{}, {}], low = [0, 0];
    let top = { n: 0, p: 0, id: '' };
    const note = (p, id) => stats[p][id] || (stats[p][id] = { ko: 0, dmg: 0 });
    for (let i = 0; i < 5000 && s.phase !== 'over'; i++) {
      const p = E.actor(s), before = s.players.map((pl) => pl.ko.length);
      const att = s.players.map((pl) => pl.active && pl.active.id);
      if (s.phase === 'main') power(s);
      const a = B.next(s, p) || { type: 'endTurn' };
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
      const lines = s.log.filter((l) => l.big || / attacks with /.test(l.text)).filter((l) => !/^Turn /.test(l.text));
      if (lines.length) frames.push({ turn: s.turn, by: lines[0].p, lines: lines.map((l) => ({ p: l.p, text: l.text })), sides: s.players.map(side) });
    }
    return { winner: s.winner, ko: s.players.map((pl) => pl.ko.length), turns: s.turn, reason: s.reason, frames, stats, top, low };
  }
  G.League = Object.assign(G.League || {}, { fight });
})(typeof window !== 'undefined' ? window : globalThis);
