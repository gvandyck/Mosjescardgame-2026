/* Bench v2: the one coin drawing (14 Dec 2026): a plain yellow round coin with one inner ring, no symbol.
   Every coin on screen comes from here. MosjesCoin.icon(cls): cls = the spot's own class, for its size (css/coin.css). */
(function (g) {
  'use strict';
  const DRAW = '<circle cx="12" cy="12" r="9" fill="var(--ui-coin-fill, var(--ui-coin))"/>' +
    '<circle cx="12" cy="12" r="5.5" fill="none" stroke="#0d0b14" stroke-width="1.6" opacity=".35"/>';
  const icon = (cls) => '<svg class="coin-mark' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + DRAW + '</svg>';
  g.MosjesCoin = { icon };
})(window);
