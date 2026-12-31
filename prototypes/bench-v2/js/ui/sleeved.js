/* Bench v2 battle: both decks in their play sleeves (js/app/sleeves.js): the deck piles, every card that flies, your hand, the
   Mosjes and Places on the board, the Welloe piles and the pop-ups. A deck is in sleeves as a whole or not at all, so nobody
   can tell which card is next (Gandalf, 31 Dec 2026). Only looks: the engine knows nothing of sleeves.
   A friend's sleeves come with their side of the match (look.sleeve, js/app/live/live-side.js).
   UI.sleeveOf(card) → the look when this card is in a sleeve, else null; UI.sleeve(html draw, card, width) puts it in;
   UI.sleeveBack(p) → { cls, style } for the back of player p's cards, or null; UI.sleeveTile(mosje) → the same for a board tile. */
(function (UI) {
  'use strict';
  let known = null;   // { game, look }: your own, read once per game
  function yours(g) {
    const game = g.seed + '|' + g.startedAt;
    if (known && known.game === game) return known.look;
    const Save = window.MosjesSave, S = window.MosjesSleeves, me = Save && Save.current() && Save.me();
    const s = me && S && S.has(me) ? S.state(me) : null;
    known = { game, look: s && s.sleeved ? window.MosjesSleeveLook.read(s.look) : null };
    return known.look;
  }
  /* The look of player p's sleeves, or null. "Yours" = your seat with your own deck; two bots without your deck have no "you". */
  function lookOf(p) {
    const st = UI.st, g = st && st.g;
    if (!g || !g.players[p] || !window.MosjesSleeveLook) return null;
    if (p === st.viewer) return g.players[p].deckId === 'my-deck' || st.mode === 'live' ? yours(g) : null;
    return st.mode === 'live' && st.live ? window.MosjesSleeveLook.unpack((st.live.look || {}).sleeve) : null;
  }
  const seat = (c) => { const m = /^p([01])-/.exec((c && c.uid) || ''); return m ? +m[1] : -1; };
  UI.sleeveOf = (c) => (c && typeof c === 'object' ? lookOf(seat(c)) : null);
  UI.sleeve = function (draw, c, width) {   // no width: a pop-up, where css/sleeves.css gives the size
    const look = UI.sleeveOf(c), L = window.MosjesSleeveLook;
    return look ? L.html(draw(width ? L.inner(width) : width), look, { width: width || '220px' }) : draw(width);
  };
  UI.sleeveBack = (p) => { const look = lookOf(p); return look ? window.MosjesSleeveLook.back(look) : null; };
  UI.sleeveTile = (m) => { const look = UI.sleeveOf(m); return look ? window.MosjesSleeveLook.tile(look) : null; };
})(window.UI = window.UI || {});
