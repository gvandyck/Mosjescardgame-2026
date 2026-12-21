/* Bench v2 Slab Market: "From players" (Gandalf, 14 Dec 2026: "player offered slabs for sale should get its own highlight
   section on market somewhere just below the top cards"). Every slab another player put up for sale at their own price,
   newest first, one sideways row under the Prime slab and the Daily Deals. Never the computer's slabs, never your own
   (those are under "Your listings"). MosjesMarketPlayers.block(listings, now) → html (data-lookplayer / data-buyplayer);
   .buy(listing, redraw)  .look(listing, now, redraw) — also used by a card's Market page. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const who = (l) => l.sellerName || 'A player';
  const short = (price) => ((Save.me() || {}).coins < price ? ' disabled' : '');

  const RL = () => global.MosjesRawListing;   // a raw card for sale (21 Dec): js/app/raw-list.js draws it
  const RW = () => global.MosjesRawList;
  function rawTile(l) {
    const name = U().cardName(RL().cardIdOf(l));
    return '<li class="mk-player-raw"><button class="mk-look-btn" data-lookplayer="' + esc(l.id) + '" aria-label="' + esc('Look closer: ' + name) + '">' + RW().face(l, 'var(--offer-w)') + '</button>' +
      global.MosjesTopTier.tag(RL().cardIdOf(l)) + '<b>' + esc(name) + '</b><small>' + esc(RW().text(l)) + '</small>' +
      '<small class="mk-player-who">' + esc(who(l)) + '</small>' +
      '<button class="btn small" data-buyplayer="' + esc(l.id) + '"' + short(l.price) + '>Buy for ' + U().num(l.price) + '</button></li>';
  }
  function tile(l, now) {
    if (RL().isRaw(l)) return rawTile(l);
    const s = l.slab, name = U().cardName(s.cardId);
    return '<li><button class="mk-look-btn" data-lookplayer="' + esc(l.id) + '" aria-label="' + esc('Look closer: ' + name) + '">' + global.MosjesSlabs.slab(U().asSlab(s), { width: 'var(--offer-w)' }) + '</button>' +
      global.MosjesTopTier.tag(s.cardId) + '<b>' + esc(name) + '</b><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + '</small>' +
      '<small class="mk-player-who">' + esc(who(l)) + '</small>' +
      '<button class="btn small" data-buyplayer="' + esc(l.id) + '"' + short(l.price) + '>Buy for ' + U().num(l.price) + '</button></li>';
  }
  function block(list, now) {
    const n = (list || []).length;
    return '<section class="mk-players" aria-label="Slabs from players"><div class="mk-hd"><h2>From players</h2>' + (n ? '<small>' + n + (n === 1 ? ' slab' : ' slabs') + '</small>' : '') + '</div>' +
      (n ? global.MosjesSideRow.html(list.map((l) => tile(l, now)).join(''))
        : '<div class="mk-players-none"><p>No other player is selling a slab right now.</p><button class="btn small" data-go="slabs">Sell one of yours</button></div>') + '</section>';
  }

  /* A raw card: the buy box shows the card in its finish (never its scores). */
  const rawBox = (l) => ({ rawFace: '<div class="mk-raw-face">' + RW().face(l, '150px') + '<p class="mk-sub">' + esc(U().cardName(RL().cardIdOf(l))) + ' · ' + esc(RW().text(l)) + '</p></div>' });
  function buy(l, redraw) {
    if (RL().isRaw(l)) return global.MosjesMarketScreens.confirmBuy('Buy from ' + who(l) + '?', rawBox(l), l.price, '', () => M().buyListing(l.id), redraw);
    return global.MosjesMarketScreens.confirmBuy('Buy from ' + who(l) + '?', U().asSlab(l.slab), l.price,
      '', () => M().buyListing(l.id), redraw);
  }
  function look(l, now, redraw) {
    const mine = l.seller === (Save.me() || {}).id;
    if (RL().isRaw(l)) return mine ? global.MosjesCardZoom.open(RW().face(l, 'min(88vw, calc(80vh / 1.4))'), 'Your raw card, zoomed in') : buy(l, redraw);
    return global.MosjesMarketLook.open(l.slab, { title: 'Player listing', who: mine ? 'You' : who(l), price: l.price,
      note: '', action: mine ? null : { label: 'Buy for ' + U().num(l.price), run: () => buy(l, redraw) } });
  }

  global.MosjesMarketPlayers = { block, buy, look };
})(window, window.Shell, window.MosjesSave);
