/* Bench v2 Slab Market: the Prime slab spot (Gandalf, 3 Dec: "make it prime slab spot").
   The most expensive slab anyone can buy right now (the Market's stock or a friend's listing) sits on top of the board,
   big, above the Weekly Deals. Your own listings never take the spot. Nothing for sale: no spot.
   21 Dec (Gandalf): a slab a player put up on Swap may take the spot too (kind 'trade': Offer a trade instead of Buy), so
   every slab is ranked by what it is worth (MosjesWorth.slabNow, what the shop pays now), not by its asking price; the
   price breaks a tie. Still never yours. */
(function (global) {
  'use strict';
  const M = () => global.MarketService;
  const U = () => global.MosjesMarketUI;
  const S = () => global.MosjesSlabs;
  const esc = (s) => global.Shell.esc(s);

  /* board = MarketService.getBoard(); me = your player id; swaps = MarketService.getSwaps() (optional).
     → { kind: 'stock'|'listing'|'trade', id, slab, price (null for a trade), who, worth, post? } or null */
  const worth = (s) => (global.MosjesWorth ? global.MosjesWorth.slabNow(s) : 0) || 0;
  async function find(board, me, swaps) {
    const ids = board.cards.filter((c) => c.stock + c.listings > 0).map((c) => c.cardId);
    const cards = await Promise.all(ids.map((id) => M().getCard(id)));
    const all = [];
    cards.forEach((c) => {
      c.stock.forEach((o) => all.push({ kind: 'stock', id: o.id, slab: o, price: o.price, who: o.ownerName || 'The Market' }));
      c.listings.filter((l) => l.seller !== me && l.slab).forEach((l) => all.push({ kind: 'listing', id: l.id, slab: l.slab, price: l.price, who: l.sellerName || 'A player' }));
    });
    ((swaps && swaps.posts) || []).filter((p) => p.owner !== me && p.slab && p.slab.cardId).forEach((p) =>
      all.push({ kind: 'trade', id: p.id, slab: p.slab, price: null, who: p.ownerName || 'A player', post: p }));
    all.forEach((x) => { x.worth = worth(x.slab); });
    return all.sort((a, b) => b.worth - a.worth || (b.price || 0) - (a.price || 0))[0] || null;
  }

  function block(pr) {
    if (!pr) return '';
    const s = pr.slab, name = U().cardName(s.cardId);
    return '<section class="mk-prime" aria-label="Prime slab"><div class="mk-hd"><h2>Prime slab</h2></div>' +
      '<article class="glass mk-prime-card">' +
      '<button class="mk-look-btn" data-lookprime aria-label="' + esc('Look closer: ' + name) + '">' + S().slab(U().asSlab(s, 'Prime slab'), { width: 'var(--prime-w)' }) + '</button>' +
      '<div class="mk-prime-t"><i class="mk-prime-tag">★ Prime slab</i>' + global.MosjesTopTier.tag(s.cardId) + '<b>' + esc(name) + '</b><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + '</small>' +
      (U().eye(s, M().now()) ? '<small class="mk-eye">' + U().eye(s, M().now()) + '</small>' : '') +
      '<button class="btn primary" data-buyprime' + (((global.MosjesSave.me() || {}).coins < pr.price) ? ' disabled' : '') + '>Buy for ' + U().num(pr.price) + '</button></div></article></section>';
  }

  /* The buy (confirm dialog) for the spot; redraw after. */
  function buy(pr, redraw) {
    const X = global.MosjesMarketScreens, s = U().asSlab(pr.slab, 'Prime slab');
    if (pr.kind === 'stock') return X.confirmBuy('Buy the Prime slab?', s, pr.price, '', () => M().buy(pr.id), redraw);
    return X.confirmBuy('Buy the Prime slab from ' + pr.who + '?', s, pr.price, '', () => M().buyListing(pr.id), redraw);
  }
  const offer = (pr) => (pr.post.offered ? global.Shell.go('market-swap') : global.MosjesSwapPick.offer(pr.post));
  function look(pr, redraw) {
    if (pr.kind === 'trade') return global.MosjesMarketLook.open(pr.slab, { title: 'Prime slab · up for trade', who: pr.who, worth: pr.worth, note: 'Open to offers.',
      action: { label: pr.post.offered ? 'See your offer' : 'Offer a trade', run: () => offer(pr) } });
    return global.MosjesMarketLook.open(pr.slab, { title: 'Prime slab', who: pr.who, price: pr.price,
      action: { label: 'Buy for ' + U().num(pr.price), run: () => buy(pr, redraw) } });
  }

  global.MosjesMarketPrime = { find, block, buy, look, offer };
})(window);
