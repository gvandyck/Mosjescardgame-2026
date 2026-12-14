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

  function tile(l, now) {
    const s = l.slab, name = U().cardName(s.cardId);
    return '<li><button class="mk-look-btn" data-lookplayer="' + esc(l.id) + '" aria-label="' + esc('Look closer: ' + name) + '">' + global.MosjesSlabs.slab(U().asSlab(s), { width: 'var(--offer-w)' }) + '</button>' +
      global.MosjesTopTier.tag(s.cardId) + '<b>' + esc(name) + '</b><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + '</small>' +
      '<small class="mk-player-who">' + esc(who(l)) + ' · ' + U().left(l.ends - now) + ' left</small>' +
      '<button class="btn small" data-buyplayer="' + esc(l.id) + '"' + short(l.price) + '>Buy for ' + U().num(l.price) + '</button></li>';
  }
  function block(list, now) {
    const n = (list || []).length;
    return '<section class="mk-players" aria-label="Slabs from players"><div class="mk-hd"><h2>From players</h2>' + (n ? '<small>' + n + (n === 1 ? ' slab' : ' slabs') + '</small>' : '') + '</div>' +
      (n ? global.MosjesSideRow.html(list.map((l) => tile(l, now)).join(''))
        : '<div class="mk-players-none"><p>No other player is selling a slab right now.</p><button class="btn small" data-go="slabs">Sell one of yours</button></div>') + '</section>';
  }

  function buy(l, redraw) {
    return global.MosjesMarketScreens.confirmBuy('Buy from ' + who(l) + '?', U().asSlab(l.slab), l.price,
      '<p class="mk-sub">Listed until ' + esc(new Date(l.ends).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })) + '.</p>', () => M().buyListing(l.id), redraw);
  }
  function look(l, now, redraw) {
    const mine = l.seller === (Save.me() || {}).id;
    return global.MosjesMarketLook.open(l.slab, { title: 'Player listing', who: mine ? 'You' : who(l), price: l.price,
      note: esc(U().left(l.ends - now)) + ' left.', action: mine ? null : { label: 'Buy for ' + U().num(l.price), run: () => buy(l, redraw) } });
  }

  global.MosjesMarketPlayers = { block, buy, look };
})(window, window.Shell, window.MosjesSave);
