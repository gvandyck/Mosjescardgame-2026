/* Bench v2 Market board, "From players" (Gandalf, 21 Dec 2026, option A · Rij): every slab or raw card a player puts up, in
   one row right under Today. Sales (a price) and Swap posts (a "Trade" tag, Gandalf 21 Dec: "yes, with Trade tag"), raw
   cards drawn as the card itself. Yours first (soft mint, "Your slab"), then newest first; nothing up = no section.
   A tap opens the Look dialog: Buy (a sale), Offer a trade (the Swap picker, js/app/swap-pick.js) or Take down (yours).
   items(board, swaps) → list · html(list) → '' or a section (data-from="<key>") · look(key, list, now, h) with
   h = { redraw, cancel(id, raw) }. Styles: css/market-from.css. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const RL = () => global.MosjesRawListing;
  const RW = () => global.MosjesRawList;
  const W = () => global.MosjesSwap;
  const open = (l) => !l.status || l.status === 'open';

  /* One list for both kinds: { key, trade, mine, raw, cardId, thing, price, at, who, seller, src }. */
  function items(board, swaps) {
    const me = (Save.me() || {}).id;
    const sale = (l, mine) => ({ key: 'l:' + l.id, trade: false, mine, raw: RL().isRaw(l), cardId: RL().cardIdOf(l), thing: RL().isRaw(l) ? l.card : l.slab, price: l.price, at: l.at || 0, who: l.sellerName, seller: l.seller, src: l });
    const post = (p, mine) => { const t = W().thing(p); return t && { key: 'w:' + p.id, trade: true, mine, raw: W().isCard(t), cardId: t.cardId, thing: t, price: null, at: p.at || 0, who: p.ownerName, seller: p.owner, src: p }; };
    const all = (board.mine || []).filter(open).map((l) => sale(l, true))
      .concat((board.players || []).filter((l) => open(l) && l.seller !== me).map((l) => sale(l, false)))
      .concat(((swaps && swaps.mine) || []).map((p) => post(p, true)), ((swaps && swaps.posts) || []).map((p) => post(p, false)))
      .filter((x) => x && x.thing && x.cardId && global.MosjesEngine.def(x.cardId));
    return all.sort((a, b) => (b.mine - a.mine) || (b.at - a.at));
  }

  const cardOf = (x) => x.cardId;
  function face(x) {
    if (x.raw) return x.trade ? global.MosjesSwapUI.slab(x.thing, 'var(--from-w)') : RW().face(x.src, 'var(--from-w)');
    return global.MosjesSlabs.slab(U().asSlab(x.thing), { width: 'var(--from-w)' });
  }
  const pic = (x) => (global.MosjesPics ? (x.mine ? global.MosjesPics.mine((Save.me() || {}).name, 'av-from') : global.MosjesPics.friend(x.seller, x.who || '?', 'av-from')) : '');
  const whoText = (x) => (x.mine ? (x.raw ? 'Your card' : 'Your slab') : x.who || 'A player');
  function tile(x) {
    const name = U().cardName(cardOf(x));
    const label = name + (x.raw ? ', raw card' : ', grade ' + x.thing.grade) + ', ' + (x.mine ? 'yours' : 'from ' + (x.who || 'a player')) + (x.trade ? ', up for trade' : ', ' + x.price + ' coins');
    return '<button class="mk-from-it' + (x.mine ? ' mine' : '') + '" data-from="' + esc(x.key) + '" aria-label="' + esc(label) + '">' +
      '<span class="mk-from-who">' + pic(x) + '<span>' + esc(whoText(x)) + '</span></span>' +
      '<span class="mk-from-face">' + face(x) + '</span><b class="mk-from-name">' + esc(name) + '</b>' +
      (x.trade ? '<i class="mk-from-tag">Trade</i>' : '<span class="mk-from-p">' + U().coins(x.price) + '</span>') + '</button>';
  }
  function html(list) {
    if (!list.length) return '';
    return '<section class="mk-from" aria-labelledby="mk-from-h"><div class="mk-hd"><h2 id="mk-from-h">From players</h2></div>' +
      '<div class="mk-from-panel"><div class="mk-from-row">' + list.map(tile).join('') + '</div></div></section>';
  }

  /* ---------- a tap ---------- */
  function unpost(p, h) {
    const offers = (p.offers || []).length;
    return global.MosjesConfirm.open({ title: 'Take it down?', ok: 'Take down', cancel: 'Leave it up',
      html: '<p>' + (offers ? 'The ' + (offers === 1 ? 'offer' : 'offers') + ' on it will be sent back. ' : '') + 'It goes back to you.</p>' })
      .then(async (yes) => {
        if (!yes) return;
        const r = await M().swapUnpost(p.id);
        global.MosjesMarketScreens.say(r.error || 'Taken down. It is back with you.');
        h.redraw();
      });
  }
  const offer = (p) => (p.offered ? Shell.go('market-swap') : global.MosjesSwapPick.offer(p));
  function look(key, list, now, h) {
    const x = list.find((y) => y.key === key);
    if (!x) return null;
    const P = global.MosjesMarketPlayers, id = x.src.id;
    const down = () => (x.trade ? unpost(x.src, h) : h.cancel(id, x.raw));
    if (x.raw) return x.mine ? down() : x.trade ? offer(x.src) : P.buy(x.src, h.redraw);   // a raw card: straight to its step
    const coins = x.trade && W().coinsOf ? W().coinsOf(x.src) : 0;
    const note = 'Listed ' + U().ago(now - x.at) + (x.trade ? ' · open to offers' + (coins ? ' · ' + (x.mine ? 'you add ' : 'they add ') + U().num(coins) + ' coins' : '') + (x.src.offered ? ' · you made an offer' : '') : '');
    const action = x.mine ? { label: 'Take down', run: down }
      : x.trade ? { label: x.src.offered ? 'See your offer' : 'Offer a trade', run: () => offer(x.src) }
        : { label: 'Buy for ' + U().num(x.price), run: () => P.buy(x.src, h.redraw) };
    return global.MosjesMarketLook.open(x.thing, { title: x.trade ? 'Up for trade' : 'From players', who: x.mine ? 'You' : x.who || 'A player', price: x.price, note: esc(note), action });
  }

  global.MosjesMarketFrom = { items, html, look, unpost };
})(window, window.Shell, window.MosjesSave);
