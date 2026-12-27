/* Bench v2: the card counter "3,173 / 6,100 total cards" (Gandalf, 16 Dec 2026). The numbers are Store.cards() (js/app/store.js),
   the same limit that stops buying and opening. line(): the small counter (Collection, Shop). warn(where): the alert bar once
   it is nearly full; in the Collection a tap starts Sell bulk, in the Shop it goes to the Collection. hint(): under a sealed pack.
   Looks: css/card-room.css and css/alert-bar.css. */
(function (global) {
  'use strict';
  const num = (n) => n.toLocaleString('en-GB');
  const cards = () => global.MosjesStore.cards();

  /* Nearly full: the cards in your unopened packs need places too, so say how many (Gandalf, 27 Dec 2026). */
  const packs = (c) => (c.near && c.waiting ? ' <span>+ ' + num(c.waiting) + ' in unopened packs</span>' : '');

  function line() {
    const c = cards();
    return c ? '<p class="card-room' + (c.near ? ' near' : '') + '"><b>' + num(c.owned) + ' / ' + num(c.max) + '</b> <span>total cards</span>' + packs(c) + '</p>' : '';
  }
  function text(c) {
    if (!c.full) return 'Room for ' + num(c.left) + ' more cards';
    return c.open ? 'Your unopened packs need the last space' : 'No room for more cards';
  }
  function warn(where) {
    const c = cards();
    if (!c || !c.near) return '';
    const tag = where === 'shop' ? 'a' : where === 'selling' ? 'section' : 'button';
    const go = where === 'shop' ? ' href="#collection"' : where === 'selling' ? '' : ' type="button" data-do="sellbulk"';
    return '<' + tag + ' class="glass mk-banner space' + (c.full ? ' full' : '') + '"' + go + '><b>' + text(c) + '</b><span>' + (!c.full && c.open > c.left ? 'Plus your unopened packs. ' : '') + 'Sell cards to make space</span></' + tag + '>';
  }
  function hint() {
    const c = cards();
    return c && c.near && c.open ? 'Room for ' + num(c.open) + ' more cards' : '';
  }

  global.MosjesCardRoom = { line, warn, hint };
})(window);
