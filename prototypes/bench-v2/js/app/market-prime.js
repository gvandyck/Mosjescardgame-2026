/* Bench v2 Slab Market: the Prime slab spot (Gandalf, 3 Dec: "make it prime slab spot").
   The most expensive slab anyone can buy right now (the Market's stock or a friend's listing) sits on top of the board,
   big, above the Weekly Deals. Your own listings never take the spot. Nothing for sale: no spot. */
(function (global) {
  'use strict';
  const M = () => global.MarketService;
  const U = () => global.MosjesMarketUI;
  const S = () => global.MosjesSlabs;
  const esc = (s) => global.Shell.esc(s);

  /* board = MarketService.getBoard(); me = your player id. → { kind: 'stock'|'listing', id, slab, price, live, who } or null */
  async function find(board, me) {
    const ids = board.cards.filter((c) => c.stock + c.listings > 0).map((c) => c.cardId);
    const cards = await Promise.all(ids.map((id) => M().getCard(id)));
    const all = [];
    cards.forEach((c) => {
      c.stock.forEach((o) => all.push({ kind: 'stock', id: o.id, slab: o, price: o.price, live: o.live, who: o.ownerName || 'The Market' }));
      c.listings.filter((l) => l.seller !== me).forEach((l) => all.push({ kind: 'listing', id: l.id, slab: l.slab, price: l.price, live: l.live, who: l.sellerName || 'A player' }));
    });
    return all.sort((a, b) => b.price - a.price)[0] || null;
  }

  function block(pr) {
    if (!pr) return '';
    const s = pr.slab, name = U().cardName(s.cardId), grail = s.grade === 10 && (s.finish === 'holo' || s.finish === 'confetti' || s.finish === 'wavey');
    return '<section class="mk-prime" aria-label="Prime slab"><div class="mk-hd"><h2>Prime slab</h2></div>' +
      '<article class="glass mk-prime-card' + (grail ? ' grail' : '') + '">' +
      '<button class="mk-look-btn" data-lookprime aria-label="' + esc('Look closer: ' + name) + '">' + S().slab(U().asSlab(s, 'Prime slab'), { width: 'var(--prime-w)' }) + '</button>' +
      '<div class="mk-prime-t"><i class="mk-prime-tag">★ Prime slab</i><b>' + esc(name) + '</b><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + ' · sold by ' + esc(pr.who) + '</small>' +
      '<p class="mk-deal-p">' + U().coins(pr.price) + (pr.live ? '<small>live ' + U().num(pr.live) + ' · ' + esc(U().vsLive(pr.price, pr.live)) + '</small>' : '<small>the live price</small>') + '</p>' +
      (U().eye(s, M().now()) ? '<small class="mk-eye">' + U().eye(s, M().now()) + '</small>' : '') +
      '<button class="btn primary" data-buyprime' + (((global.MosjesSave.me() || {}).coins < pr.price) ? ' disabled' : '') + '>Buy · ' + U().num(pr.price) + '</button></div></article></section>';
  }

  /* The buy (confirm dialog) for the spot; redraw after. */
  function buy(pr, redraw) {
    const X = global.MosjesMarketScreens, s = U().asSlab(pr.slab, 'Prime slab');
    if (pr.kind === 'stock') return X.confirmBuy('Buy the Prime slab?', s, pr.price, pr.live, '', () => M().buy(pr.id), redraw);
    return X.confirmBuy('Buy the Prime slab from ' + pr.who + '?', s, pr.price, pr.live, '', () => M().buyListing(pr.id), redraw);
  }
  function look(pr, redraw) {
    return global.MosjesMarketLook.open(pr.slab, { title: 'Prime slab', who: pr.who, price: pr.price, live: pr.live || undefined,
      note: pr.kind === 'stock' ? undefined : 'Listed by ' + esc(pr.who) + '.',
      action: { label: 'Buy · ' + U().num(pr.price), run: () => buy(pr, redraw) } });
  }

  global.MosjesMarketPrime = { find, block, buy, look };
})(window);
