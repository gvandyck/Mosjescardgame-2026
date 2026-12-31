/* Bench v2 battle: your own cards in their play sleeves (js/app/sleeves.js), in your hand, your pop-ups and your deck pile.
   Only looks: the engine knows nothing of sleeves. The board tiles stay as they are.
   UI.sleeveOf(card) → the look when this card of yours is in a sleeve, else null; UI.sleeve(html draw, card, width) puts it in;
   UI.sleeveBack(p) → { cls, style } for the back of player p's cards, or null. */
(function (UI) {
  'use strict';
  let known = null;   // { game, ids: { cardId: 1 }, look }: read once per game
  function read(game) {
    const Save = window.MosjesSave, S = window.MosjesSleeves, me = Save && Save.current() && Save.me();
    known = { game, ids: {}, look: null };
    if (!me || !S || !S.has(me)) return;
    const s = S.state(me);
    Object.keys(me.copies || {}).forEach((id) => me.copies[id].forEach((c) => { if (s.on[c.uid] !== undefined) known.ids[id] = 1; }));
    if (Object.keys(known.ids).length) known.look = window.MosjesSleeveLook.read(s.look);
  }
  /* Your own seat with your own deck; two bots without your deck have no "you". */
  function mine(p) {
    const g = UI.st && UI.st.g;
    if (!g || !g.players[p]) return false;
    const game = g.seed + '|' + g.startedAt;
    if (!known || known.game !== game) read(game);
    return !!known.look && p === UI.st.viewer && (g.players[p].deckId === 'my-deck' || UI.st.mode === 'live');
  }
  const seat = (c) => { const m = /^p([01])-/.exec((c && c.uid) || ''); return m ? +m[1] : -1; };
  UI.sleeveOf = (c) => (c && typeof c === 'object' && mine(seat(c)) && known.ids[c.id] ? known.look : null);
  UI.sleeve = function (draw, c, width) {   // no width: a pop-up, where css/sleeves.css gives the size
    const look = UI.sleeveOf(c), L = window.MosjesSleeveLook;
    return look ? L.html(draw(width ? L.inner(width) : width), look, { width: width || '220px' }) : draw(width);
  };
  UI.sleeveBack = (p) => (mine(p) ? window.MosjesSleeveLook.back(known.look) : null);
})(window.UI = window.UI || {});
