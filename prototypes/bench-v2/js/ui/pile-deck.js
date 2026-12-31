/* Bench v2 battle: a player's deck as a stack of card backs on the board. One layer per 5 cards (at least 1).
   The stack itself never shows a card's name or the order. Your own deck is a button: it opens the list of the cards
   still in it, sorted, never in draw order (js/ui/deck-sheet.js). The other player's deck stays closed, like in any
   card game (Gandalf, 24 Dec 2026). Empty: a dashed slot with the word Deck and the number 0. */
(function (UI) {
  'use strict';
  /* May this deck be opened? Only your own (the player at the bottom); a game between two bots has no "you". */
  UI.deckOpens = (s, p) => p === UI.st.viewer && !(UI.watching() && !UI.st.auto) && s.players[p].deck.length > 0;

  UI.deckPile = function (s, p) {
    const n = s.players[p].deck.length, who = p === UI.st.viewer ? 'Your' : 'Their';
    const label = who + ' deck, ' + n + ' card' + (n === 1 ? '' : 's') + ' left';
    let stack = '<span class="tile empty" style="--tw:var(--pw)">Deck</span>';
    if (n) {
      let layers = '';
      const sl = UI.sleeveBack(p);   // your play sleeves (js/ui/sleeved.js)
      for (let i = 0; i < Math.max(1, Math.ceil(n / 5)); i++) layers += '<i' + (sl ? ' class="' + sl.cls + '"' : '') + ' style="--i:' + i + (sl ? ';' + sl.style : '') + '"></i>';
      stack = '<span class="pstk" style="' + UI.tiltStyle('player' + p, 'deck') + '">' + layers + '</span>';
    }
    const inner = stack + '<span class="plab" aria-hidden="true">Deck <b>' + n + '</b></span>';
    const at = ' data-pile="deck" data-p="' + p + '" aria-label="' + label + '"';
    return UI.deckOpens(s, p)
      ? '<button class="pile deck" data-do="deck"' + at + '>' + inner + '</button>'
      : '<div class="pile deck' + (n ? '' : ' none') + '"' + at + ' role="img">' + inner + '</div>';
  };
})(window.UI);
