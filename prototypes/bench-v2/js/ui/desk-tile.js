/* Bench v2 desktop battle: the board tile (Gandalf, 22 Dec: exact board). Only on screens 1100 px and wider (#app.desk).
   The phone keeps the tile from js/mosjes-cards.js unchanged. Here the HP number carries the colour (green full, yellow in
   between, red at 30% or less), there is no HP bar and no "No Energy" text, and a Bank tile shows one line: its ability
   (real card text from the card data). Styles: css/battle-desk.css. */
(function (UI, E) {
  'use strict';
  const base = UI.tile;
  const esc = UI.esc;

  function hpClass(m) {
    const max = E.maxHp(m), left = max - (m.damage || 0);
    if (left >= max) return 'full';
    return left / max <= 0.3 ? 'low' : 'mid';
  }

  UI.tile = function (s, m, extra) {
    const html = base(s, m, extra);
    if (!(UI.isDesk && UI.isDesk())) return html;
    let out = html
      .replace('<span class="hpline">', '<span class="hpline ' + hpClass(m) + '">')
      .replace(/<span class="hpbar[^"]*"><span style="width:[^"]*"><\/span><\/span>/, '');
    const ability = E.def(m).ability;
    if (ability && !(extra && extra.active)) {
      out = out.replace('<span class="tbar">', '<span class="tbar"><span class="trait"><b>Ability</b>' + esc(ability) + '</span>');
    }
    return out;
  };
})(window.UI, window.MosjesEngine);
