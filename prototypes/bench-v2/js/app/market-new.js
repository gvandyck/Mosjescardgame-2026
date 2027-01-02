/* Bench v2 Market, "New on the market" (Gandalf, 30 Dec 2026: "where newly sold cards have a place to shine"): one big
   carousel. What a player just sold to the Market (it stands there for a bit more: config shopMarkup) and what players sell
   at their own price, newest first; with fewer than FEW of those, the newest other slabs of the Market fill it up.
   items(stock, board, sales) → [{ key, kind: 'stock'|'listing', cardId, thing, raw, price, at, who, mine, src }]
   html(list, now) · wire(el, list, now, { redraw, cancel }) = moving it (tap a side slab, swipe, arrow keys, the wheel) and Buy. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const RL = () => global.MosjesRawListing;
  const FEW = 7, MOST = 14, NEAR = 3;
  let at = '';   // the slab in the middle, kept over a redraw

  function items(stock, board, sales) {
    const me = (Save.me() || {}).id, by = {};
    (sales || []).forEach((x) => { if (x.kind === 'quick' && x.sellerName && x.ref && !by[x.ref]) by[x.ref] = x; });   // the newest sale of that slab
    const shelf = (stock || []).map((o) => { const x = by[o.id]; return { key: 's:' + o.id, kind: 'stock', cardId: o.cardId, thing: o, price: o.price, at: o.inAt || o.at || 0, who: x ? (x.seller === me ? 'you' : x.sellerName) : '', src: o }; });
    const listed = (l, mine) => ({ key: 'l:' + l.id, kind: 'listing', cardId: RL().cardIdOf(l), raw: RL().isRaw(l), thing: RL().isRaw(l) ? l.card : l.slab, price: l.price, at: l.at || 0, who: mine ? 'you' : l.sellerName || 'a player', mine, src: l });
    const open = (l) => !l.status || l.status === 'open';
    const theirs = (board.mine || []).filter(open).map((l) => listed(l, true)).concat((board.players || []).filter((l) => open(l) && l.seller !== me).map((l) => listed(l, false)));
    const news = (a, b) => b.at - a.at, known = (x) => x.thing && global.MosjesEngine.def(x.cardId);
    const own = shelf.filter((x) => x.who).sort(news).slice(0, MOST).concat(theirs).filter(known);
    const rest = shelf.filter((x) => !x.who && known(x)).sort(news).slice(0, Math.max(0, FEW - own.length));
    return own.sort(news).concat(rest);
  }

  const name = (x) => U().cardName(x.cardId);
  const face = (x, w) => (x.raw ? global.MosjesRawList.face(x.src, w) : global.MosjesSlabs.slab(U().asSlab(x.thing), { width: w }));
  const sold = (x, now) => (x.kind === 'listing' ? (x.mine ? 'Your price' : esc(x.who) + ' sells this') : x.who ? 'Sold by ' + esc(x.who) : 'On the Market') + ', ' + U().ago(now - x.at);
  const label = (x) => name(x) + (x.raw ? ', raw card' : ', grade ' + x.thing.grade) + ', ' + x.price + ' coins';
  const index = (list) => Math.max(0, list.findIndex((x) => x.key === at));
  /* How far from the middle; with five or more it goes round. */
  function gap(i, mid, n) { let d = i - mid; if (n > 4) { d = (d + n) % n; if (d > n / 2) d -= n; } return d; }

  function caption(x, now) {
    const poor = (Save.me() || {}).coins < x.price;
    return '<h2 class="mh-k">New on the market</h2><b class="mh-name">' + esc(name(x)) + '</b><span class="mh-price">' + U().coins(x.price) + '</span><small>' + sold(x, now) + '</small>' +
      (x.mine ? '<button class="btn" data-new-down>Take down</button>' : '<button class="btn primary" data-new-buy' + (poor ? ' disabled' : '') + '>' + (poor ? 'Not enough coins' : 'Buy') + '</button>');
  }
  function html(list, now) {
    if (!list.length) return '<div class="mh-cap"><h2 class="mh-k">New on the market</h2><b class="mh-name">Nothing new right now</b><small>What players sell shows up here</small></div>';
    return '<div class="mh-stage" role="group" aria-label="New on the market">' + list.map((x) => '<button class="mh-it" data-new="' + esc(x.key) + '" aria-label="' + esc(label(x)) + '"></button>').join('') + '</div>' +
      '<div class="mh-cap" data-new-cap aria-live="polite"></div>';
  }

  function wire(el, list, now, h) {
    const stage = el.querySelector('.mh-stage'), cap = el.querySelector('[data-new-cap]');
    if (!stage) return;
    const tiles = Array.from(stage.children);
    function place() {
      const mid = index(list);
      tiles.forEach((t, i) => {
        const d = gap(i, mid, list.length), a = Math.abs(d);
        if (a <= NEAR && !t.firstChild) t.innerHTML = face(list[i], 'var(--new-w)');
        t.dataset.d = a > NEAR ? 'far' : a;
        t.style.setProperty('--dir', Math.sign(d));
        t.tabIndex = a > 2 ? -1 : 0;
      });
      cap.innerHTML = caption(list[mid], now);
    }
    const move = (dir) => { at = list[(index(list) + dir + list.length) % list.length].key; place(); };
    const buy = (x) => (x.kind === 'stock' ? h.buyStock(x.src) : global.MosjesMarketPlayers.buy(x.src, h.redraw));
    function look(x) {
      if (x.raw) return x.mine ? h.cancel(x.src.id, true) : buy(x);
      const eye = x.kind === 'stock' ? U().eye(x.src, now) : '';
      return global.MosjesMarketLook.open(x.thing, { title: 'New on the market', who: x.kind === 'listing' ? (x.mine ? 'You' : x.who) : '', price: x.price, note: sold(x, now) + (eye ? ' · ' + eye : ''),
        action: x.mine ? { label: 'Take down', run: () => h.cancel(x.src.id, false) } : { label: 'Buy for ' + U().num(x.price), run: () => buy(x) } });
    }
    let from = null, swiped = false;
    stage.addEventListener('pointerdown', (ev) => { from = { x: ev.clientX, y: ev.clientY }; swiped = false; });
    stage.addEventListener('touchend', (ev) => {
      const t = ev.changedTouches[0], dx = from ? t.clientX - from.x : 0;
      if (from && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(t.clientY - from.y)) { swiped = true; move(dx < 0 ? 1 : -1); }
    });
    stage.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-new]');
      if (!b || swiped) { swiped = false; return; }
      const x = list.find((y) => y.key === b.dataset.new);
      if (index(list) === list.indexOf(x)) return look(x);
      at = x.key; place();
    });
    global.MosjesWheelScroll.steps(stage, move);   // only with the setting on
    stage.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); move(ev.key === 'ArrowRight' ? 1 : -1); tiles[index(list)].focus({ preventScroll: true }); } });
    cap.addEventListener('click', (ev) => {
      const x = list[index(list)];
      if (ev.target.closest('[data-new-buy]')) buy(x);
      else if (ev.target.closest('[data-new-down]')) h.cancel(x.src.id, x.raw);
    });
    place();
  }
  global.MosjesMarketNew = { items, html, wire, first: () => { at = ''; } };
})(window, window.Shell, window.MosjesSave);
