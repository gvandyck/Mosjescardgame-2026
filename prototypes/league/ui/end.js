/* League try-out: the last evening is over. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  U.end = (S) => {
    const t = L.table(S), me = L.place(S, 0), best = U.top(S, 1)[0];
    const star = Object.entries(S.clubs[t[0].i].career).sort((a, b) => b[1].ko - a[1].ko)[0][0];
    const mine = Object.entries(S.clubs[0].career).sort((a, b) => b[1].ko - a[1].ko)[0];
    return `<section class="result won end">${U.art(star)}<div><p>The season is over</p><h1>${t[0].you ? 'You are champion' : U.esc(t[0].name) + (/ & |Jongens/.test(t[0].name) ? ' are' : ' is') + ' champion'}</h1>
      <p>You finish <b>${U.th(me)}</b>. ${me <= L.GOAL ? 'You made your goal.' : 'Your goal was top ' + L.GOAL + '.'}</p>
      <button class="btn primary" data-do="new">Start a new season</button></div></section>
    <div class="cols"><div class="main"><section class="panel"><h2>Mosjes of the season</h2><div class="best">
      ${[[best.id, best.i, 'Most Knock Outs of all clubs'], [mine[0], 0, 'Your best Mosje']].filter((x, n) => !n || best.i || best.id !== x[0]).map(([id, i, w]) => `<div>${U.face(id, i, 'lg')}<span><small>${w}</small><b>${U.esc(U.full(L.def(id)))}</b><span>${U.esc(L.CLUBS[i].name)} · ${S.clubs[i].career[id].ko} Knock Outs in ${S.clubs[i].career[id].m} matches</span></span></div>`).join('')}
      </div><p class="muted">All bonuses end here. In the real league the careers would stay.</p></section></div><aside>${U.table(S)}</aside></div>`;
  };
})(window);
