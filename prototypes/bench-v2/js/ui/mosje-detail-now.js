/* Bench v2 Mosje detail: the "state now" box under the card. One box for HP and Energy (Gandalf, 24 Dec: "maybe fuse them?").
   It says only what the attached cards next to it don't: the HP, the damage, and which attacks the Energy pays. */
(function (UI, E) {
  'use strict';

  UI.mosjeNow = function (s, m) {
    const pays = E.def(m).attacks.filter((a) => E.canPayAttack(m.energy, a.cost)).map((a) => '<b class="key">' + UI.esc(a.name) + '</b>');
    return '<div class="md-now"><span class="big">' + (m.damage ? UI.hpLeft(m) : E.maxHp(m)) + '<small>HP</small></span><div>' +
      (m.damage ? '<p><b class="key hurt">' + m.damage + ' damage</b></p>' : '') +
      '<p>' + (pays.length ? 'Energy for ' + pays.join(', ') : 'Not enough Energy to attack') + '</p></div></div>';
  };
})(window.UI, window.MosjesEngine);
