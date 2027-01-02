/* Bench v2 desktop battle: the opponent's attacks, the same panel as yours but small, next to their Active
   (Gandalf, 2 Jan 2027). Only to read: nothing in it can be clicked. */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  /* The game as it stands on their turn: now, or their next one. A copy, so the real game never changes.
     Before their turn starts, what only counted in their last turn (boosts, moved up, a Place played) is gone, as in E.startTurn. */
  function onTheirTurn(s, p) {
    const now = Object.assign({}, s, { phase: 'main', queue: [], flow: null, current: p });
    if (s.current === p) return now;
    const pl = s.players[p], turn = s.turn + 1, next = pl.active.nextBoost;
    const active = Object.assign({}, pl.active, { movedUp: false, boosts: next && next.turn === turn ? [['Scroll Gokken', next.n]] : [] });
    now.turn = turn;
    now.players = s.players.map((x, i) => (i === p ? Object.assign({}, x, { active, placed: false }) : x));
    return now;
  }

  function row(x, m) {
    const c = x.calc, ko = c && x.ok ? (c.ko ? '<em>KO</em>' : c.canKo ? '<em>KO?</em>' : '') : '';
    return '<li class="dfoe-a' + (x.ok ? '' : ' off') + '"><span class="pips">' + UI.pips(x.atk.cost) + '</span>' +
      '<span class="dfoe-t"><b>' + esc(x.atk.name) + '</b>' + (x.ok ? '' : UI.whyOff(x.reason, m.energy, x.atk.cost)) + '</span>' +
      '<span class="dfoe-d">' + UI.dmgOf(c) + ko + '</span></li>';
  }

  UI.deskFoe = function (s) {
    const p = E.other(UI.st.viewer), m = s.players[p].active;
    if (UI.watching() || s.phase === 'setup' || !m) return '';
    return '<section class="dfoe glass" aria-label="Their attacks"><header>' + esc(E.nm(m)) + ' attacks</header><ul>' +
      E.attackInfo(onTheirTurn(s, p), p).map((x) => row(x, m)).join('') + '</ul></section>';
  };
})(window.UI, window.MosjesEngine);
