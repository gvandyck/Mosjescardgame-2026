/* Bench v2 battle: a player's Welloe pile (the discard pile) as real cards on the board. The newest card lies face up
   on top, a bit faded so it does not look like a card in play, with up to 2 older cards under it. A real button: it
   opens the pile (js/ui/welloe-sheet.js). Empty: a dashed slot with the word Welloe. */
(function (UI, E) {
  'use strict';
  const card = (cls, c) => '<span class="' + cls + '">' + UI.card(c, 'var(--pw)') + '</span>';

  UI.welloePile = function (s, p) {
    const list = UI.pileShown(s, p), n = list.length, top = list[n - 1];
    const who = p === UI.st.viewer ? 'Your' : 'Their';
    const label = who + ' Welloe pile, ' + n + ' card' + (n === 1 ? '' : 's') + (top ? ', last: ' + E.nm(top) : '');
    const stack = n
      ? '<span class="pstk" aria-hidden="true">' + (n > 2 ? card('un a', list[n - 3]) : '') + (n > 1 ? card('un b', list[n - 2]) : '') + card('top', top) + '</span>'
      : '<span class="tile empty" style="--tw:var(--pw)" aria-hidden="true">Welloe</span>';
    return '<button class="pile wel' + (n ? '' : ' none') + '" data-do="welloe" data-pile="wel" data-p="' + p + '" aria-label="' + UI.esc(label) + '">' + stack +
      '<span class="plab" aria-hidden="true">Welloe <b>' + n + '</b></span></button>';
  };
})(window.UI, window.MosjesEngine);
