/* League try-out: what the rewards do in a fight. boosts = [of seat 0, of seat 1], each { hp: { cardId: n }, dmg: { cardId: n }, draw: n }.
   Used by the quick result (fight.js) and by the live board (board/live.js), so both play the very same match.
   deal(s, boosts) → a new game with the extra HP and the extra cards · power(s): +damage for the Mosjes whose turn it is */
(function (G) {
  'use strict';
  const E = G.MosjesEngine, LABEL = 'League bonus', plain = E.maxHp;
  let now = [{}, {}];                                   // the boosts of the fight that is being played
  E.maxHp = (m) => plain(m) + (((now[String(m.uid).startsWith('p1-') ? 1 : 0] || {}).hp || {})[m.id] || 0);

  function deal(s, boosts) {
    now = boosts;
    boosts.forEach((b, p) => { if (b.draw) E.draw(s, p, b.draw); });
    return s;
  }
  function power(s) {
    if (s.phase !== 'main') return;
    const dmg = (now[s.current] || {}).dmg || {};
    E.mosjesOf(s.players[s.current]).forEach((m) => {
      if (dmg[m.id] && !m.boosts.some((b) => b[0] === LABEL)) m.boosts.push([LABEL, dmg[m.id]]);
    });
  }
  G.League = Object.assign(G.League || {}, { deal, power });
})(typeof window !== 'undefined' ? window : globalThis);
