/* Bench v2 Mosje detail: the "state now" boxes under the card, HP and Energy (design: artifact a9931ce4). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  UI.mosjeNow = function (s, m) {
    const hpBig = m.damage ? UI.hpLeft(m) : E.maxHp(m);
    /* The big number already shows the HP, so a line that is "No damage" needs nothing more (Gandalf, 23 Dec). */
    const hpLine = m.damage ? '<b class="key hurt">' + m.damage + ' damage</b> · ' + UI.hpLeft(m) + ' HP left' : 'No damage';
    const hp = '<div class="md-now"><span class="big">' + hpBig + '<small>HP</small></span><div><p>' + hpLine + '</p></div></div>';

    const syms = m.energy.map(E.energySym), d = E.def(m);
    const basic = syms.filter((x) => x !== 'S'), sp = syms.length - basic.length;
    const pays = d.attacks.filter((a) => E.canPayAttack(m.energy, a.cost)).map((a) => a.name);
    const shown = basic.join(' ') + (sp ? (basic.length ? ' + ' : '') + sp + ' any' : '');
    const energy = syms.length
      ? '<div class="md-now en"><span class="pips">' + UI.pips(syms.map((x) => (x === 'S' ? '*' : x))) + '</span>' +
        '<b class="src">' + syms.length + ' attached</b>' +
        '<p>Energy: ' + esc(shown) + ' (' + (pays.length ? 'pays ' + pays.map((n) => '<b class="key">' + esc(n) + '</b>').join(', ') : 'pays no attack yet') + ')</p></div>'
      : '<div class="md-now en"><p>No Energy attached</p></div>';
    return hp + energy;
  };
})(window.UI, window.MosjesEngine);
