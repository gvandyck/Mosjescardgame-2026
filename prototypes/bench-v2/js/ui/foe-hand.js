/* Bench v2 battle: the opponent's hand as a small fan of card backs with the number next to it (Gandalf, 2 Jan 2027:
   "add a small hand of the opponent, i cant see how many cards they have"). Used by the desktop top line
   (js/ui/desk-top.js) and the phone's top bar (js/ui/board.js). It only ever knows how many cards there are: no name, no id.
   Look and sizes: css/foe-hand.css. */
(function (UI) {
  'use strict';
  const TURN = 5, WIDE = 7;   // degrees between two cards; from this many cards on, the fan stays equally wide and the cards lie closer

  UI.foeHand = function (s, p) {
    const n = s.players[p].hand.length, k = n > WIDE ? (WIDE - 1) / (n - 1) : 1;
    let cards = '';
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) * k;
      cards += '<i style="--i:' + (i * k).toFixed(3) + ';--r:' + (t * TURN).toFixed(2) + 'deg;--y:' + (t * t).toFixed(3) + '"></i>';
    }
    return '<div class="foehand" role="img" aria-label="Their hand: ' + n + ' card' + (n === 1 ? '' : 's') + '">' +
      '<span class="foefan" style="--n:' + Math.min(n, WIDE) + '">' + cards + '</span><strong>' + n + '</strong></div>';
  };
})(window.UI = window.UI || {});
