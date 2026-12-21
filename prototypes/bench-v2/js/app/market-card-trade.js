/* Bench v2 Market, a card's own page (#market-card): "For trade" next to "For sale" (Gandalf, 21 Dec 2026: his Fuzzy 10
   was up on Swap and he expected it on the Market). Every Swap post of this card, slab or raw card: who put it up, Offer a
   trade (the Swap picker, js/app/swap-pick.js) or, for yours, Take down. Nothing up: no section.
   html(swaps, cardId) → '' or a section (data-tradeoffer / data-tradedown / data-tradelook); click(b, swaps, redraw). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const W = () => global.MosjesSwap;
  const UI = () => global.MosjesSwapUI;
  const U = () => global.MosjesMarketUI;

  function posts(swaps, cardId) {
    const of = (p) => { const t = W().thing(p); return t && t.cardId === cardId; };
    return ((swaps && swaps.mine) || []).filter(of).map((p) => Object.assign({ mine: true }, p))
      .concat(((swaps && swaps.posts) || []).filter(of).sort((a, b) => (b.at || 0) - (a.at || 0)));
  }
  function row(p) {
    const t = W().thing(p), who = p.mine ? 'You' : esc(p.ownerName || 'A player');
    const btn = p.mine ? '<button class="btn small" data-tradedown="' + esc(p.id) + '">Take down</button>'
      : p.offered ? '<button class="btn small" data-go="market-swap">See your offer</button>'
        : '<button class="btn small primary" data-tradeoffer="' + esc(p.id) + '">Offer a trade</button>';
    const face = W().isCard(t) ? UI().slab(t, 'var(--offer-w)') : '<button class="mk-look-btn" data-tradelook="' + esc(p.id) + '" aria-label="' + esc('Look closer: grade ' + t.grade) + '">' + UI().slab(t, 'var(--offer-w)') + '</button>';
    return '<li class="glass mk-offer' + (W().isCard(t) ? ' mk-raw-offer' : '') + '">' + face + '<span class="mk-li-n"><b>' + esc(UI().grade(t)) + '</b><small>' + who + '</small></span>' +
      '<i class="mk-from-tag">Trade</i>' + btn + '</li>';
  }
  function html(swaps, cardId) {
    const list = posts(swaps, cardId);
    if (!list.length) return '';
    return '<section class="mk-forsale mk-fortrade"><div class="mk-hd"><h2>For trade</h2><small>' + list.length + '</small></div><ul>' + list.map(row).join('') + '</ul></section>';
  }
  /* b = the clicked button; true when it was one of ours. */
  function click(b, swaps, redraw) {
    const d = b.dataset, all = ((swaps && swaps.mine) || []).concat((swaps && swaps.posts) || []);
    const p = all.find((x) => x.id === (d.tradeoffer || d.tradedown || d.tradelook));
    if (!p) return false;
    if (d.tradeoffer) global.MosjesSwapPick.offer(p);
    else if (d.tradedown) global.MosjesMarketFrom.unpost(p, { redraw });
    else global.MosjesMarketLook.open(W().thing(p), { title: 'Up for trade', who: p.owner === (Save.me() || {}).id ? 'You' : p.ownerName || 'A player', note: esc('Listed ' + U().ago(global.MarketService.now() - (p.at || 0))) });
    return true;
  }

  global.MosjesMarketCardTrade = { html, click };
})(window, window.Shell, window.MosjesSave);
