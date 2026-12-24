/* Bench v2 desktop battle: the board tile (Gandalf, 22 Dec: exact board). Only on screens 1100 px and wider (#app.desk).
   The phone keeps the tile from js/mosjes-cards.js unchanged. Here the HP number carries the colour (green full, yellow in
   between, red at 30% or less) and there is no HP bar. No ability on the tile: it crowded the card (Gandalf, 24 Dec);
   you read and use it in the Mosje's pop-up (desk-input.js). Styles: css/battle-desk.css. */
(function (UI, E) {
  'use strict';
  const base = UI.tile;

  function hpClass(m) {
    const max = E.maxHp(m), left = max - (m.damage || 0);
    if (left >= max) return 'full';
    return left / max <= 0.3 ? 'low' : 'mid';
  }

  UI.tile = function (s, m, extra) {
    const html = base(s, m, extra);
    if (!(UI.isDesk && UI.isDesk())) return html;
    return html
      .replace('<span class="hpline">', '<span class="hpline ' + hpClass(m) + '">')
      .replace(/<span class="hpbar[^"]*"><span style="width:[^"]*"><\/span><\/span>/, '');
  };
})(window.UI, window.MosjesEngine);
