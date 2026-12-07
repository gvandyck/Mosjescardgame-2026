/* Bench v2: "Loose cards" on the Market and on a card's Market page (Gandalf, 7 Dec 2026; rules: js/market/loose.js).
   One tile per card and finish with how many there are and one price. Never a score or a wear mark.
   MosjesMarketLoose.block(list, all) → html (data-loosebuy="cardId|finish", data-looseall);  .buy(item, redraw). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const FIRST = () => (global.matchMedia && global.matchMedia('(min-width: 1100px)').matches ? 8 : 4);
  function face(x) {
    const d = global.MosjesEngine.def(x.cardId);
    return global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: 'var(--mk-card-w)', finish: x.finish });
  }
  const finishName = (f) => global.MosjesCopies.NAMES[f] || f;
  function tile(x) {
    return '<li class="glass"><button class="mk-look-btn" data-card="' + esc(x.cardId) + '" aria-label="' + esc(U().cardName(x.cardId)) + '">' + face(x) + '</button>' +
      global.MosjesTopTier.tag(x.cardId) + '<b>' + esc(U().cardName(x.cardId)) + '</b><small>' + esc(finishName(x.finish)) + (x.count > 1 ? ' · ×' + x.count : '') + '</small>' +
      '<button class="btn small" data-loosebuy="' + esc(x.cardId + '|' + x.finish) + '"' + ((Save.me() || {}).coins < x.price ? ' disabled' : '') + '>Buy for ' + U().num(x.price) + '</button></li>';
  }
  function block(list, all) {
    if (!list || !list.length) return '';
    const n = list.reduce((a, x) => a + x.count, 0), show = all ? list : list.slice(0, FIRST());
    return '<section class="mk-loose" aria-label="Loose cards"><div class="mk-hd"><h2>Loose cards</h2><small>' + n + (n === 1 ? ' card' : ' cards') + '</small></div>' +
      '<ul>' + show.map(tile).join('') + '</ul>' +
      (show.length < list.length ? '<button class="btn mk-more" data-looseall>Show all ' + list.length + '</button>' : '') + '</section>';
  }
  /* item: one entry of the list (found again from the button's "cardId|finish"). */
  const find = (list, id) => (list || []).find((x) => x.cardId + '|' + x.finish === id);
  async function buy(x, redraw) {
    const p = Save.me(), say = global.MosjesMarketScreens.say;
    if (!x) return;
    if (p.coins < x.price) { say('You need ' + x.price + ' coins; you have ' + p.coins + '.'); return redraw(); }
    const yes = await global.MosjesConfirm.open({ title: 'Buy this loose card?', ok: 'Buy for ' + U().num(x.price),
      html: '<div class="mk-buybox">' + face(x) + '<div><p><b>' + esc(U().cardName(x.cardId)) + '</b></p><p>' + U().coins(x.price) + '</p>' +
        '<p class="mk-sub">You have ' + U().num(p.coins) + ' → ' + U().num(p.coins - x.price) + ' after.</p></div></div>' });
    if (!yes) return;
    const r = await global.MarketService.buyRaw(x.cardId, x.finish, x.price);
    say(r.error || 'Bought! It is in your Collection.');
    redraw();
  }
  global.MosjesMarketLoose = { block, find, buy };
})(window, window.Shell, window.MosjesSave);
