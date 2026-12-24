/* Bench v2 battle: a player's deck as a stack of card backs on the board. Not clickable: it never shows a card's name
   or the order. One layer per 5 cards (at least 1). Empty: a dashed slot with the word Deck and the number 0. */
(function (UI) {
  'use strict';
  UI.deckPile = function (s, p) {
    const n = s.players[p].deck.length, who = p === UI.st.viewer ? 'Your' : 'Their';
    const label = who + ' deck, ' + n + ' card' + (n === 1 ? '' : 's') + ' left';
    let stack = '<span class="tile empty" style="--tw:var(--pw)">Deck</span>';
    if (n) {
      let layers = '';
      for (let i = 0; i < Math.max(1, Math.ceil(n / 5)); i++) layers += '<i style="--i:' + i + '"></i>';
      stack = '<span class="pstk" style="' + UI.tiltStyle('player' + p, 'deck') + '">' + layers + '</span>';
    }
    return '<div class="pile deck' + (n ? '' : ' none') + '" data-pile="deck" data-p="' + p + '" role="img" aria-label="' + label + '">' + stack +
      '<span class="plab" aria-hidden="true">Deck <b>' + n + '</b></span></div>';
  };
})(window.UI);
