/* Bench v2 Mosje detail: the "state now" box under the card. One box for HP and Energy (Gandalf, 24 Dec: "maybe fuse them?").
   Everything is said once, in words: "2x Creative Energy", no icons (Gandalf, 24 Dec). Which attacks it pays only if there are any. */
(function (UI, E) {
  'use strict';

  /* "2x Physical Energy, 1x Ronald Kip"; the count never stands alone at the end of a line (\u00a0). */
  function energyText(m) {
    const count = new Map();
    m.energy.forEach((e) => count.set(E.nm(e), (count.get(E.nm(e)) || 0) + 1));
    return Array.from(count, ([name, n]) => n + 'x\u00a0' + name).join(', ') || 'No Energy';
  }

  UI.mosjeNow = function (s, m) {
    const pays = E.def(m).attacks.filter((a) => E.canPayAttack(m.energy, a.cost)).map((a) => '<b class="key">' + UI.esc(a.name) + '</b>');
    return '<div class="md-now"><span class="big">' + (m.damage ? UI.hpLeft(m) : E.maxHp(m)) + '<small>HP</small></span><div>' +
      (m.damage ? '<p><b class="key hurt">' + m.damage + ' damage</b></p>' : '') +
      '<p>' + UI.esc(energyText(m)) + '</p>' + (pays.length ? '<p>Enough for ' + pays.join(', ') + '</p>' : '') + '</div></div>';
  };
})(window.UI, window.MosjesEngine);
