/* Bench v2 Slab Market screens, part 2: #slab-sell, the Sell sheet (from a slab in the Slab Vault: "Sell this slab").
   Slab preview, live price + change today, the 7-day line, "Market buys at X" with Quick sell,
   or your own price (min 50) with "You get", time on market (1, 3 or 7 days) and List for players.
   A listed slab shows its listing and Cancel instead. MosjesMarketSell.open(slabId) opens it. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const CFG = () => global.MosjesMarketConfig;
  const st = { slab: null, days: 3, price: null, done: null };

  async function render(el) {
    const p = Save.me(), s = st.done ? null : p.slabs.find((x) => x.id === st.slab);
    if (st.done) return doneView(el, p);
    if (!s) return Shell.showNow('slabs');
    el.innerHTML = '<div class="shell-page market-page sell-page">' + X().bar('Sell this slab', 'slab', 'Back to the slab') + '<p class="mk-loading">Loading…</p></div>';
    const q = await M().quote(s.id);
    if (Shell.current() !== 'slab-sell') return;
    if (q.error) { X().say(q.error); return Shell.showNow('slabs'); }
    const board = s.listing ? (await M().getBoard({ grade: s.grade, finish: s.finish || 'normal' })).mine.find((l) => l.id === s.listing) : null;
    if (st.price == null) st.price = q.live;
    const left = board ? U().left(board.ends - M().now()) : '';
    const hold = s.heldUntil > M().now() ? s.heldUntil - M().now() : 0;   // bought recently (config.holdHours)
    const listed = board
      ? '<section class="glass mk-listed"><p class="eyebrow">For sale</p><p>Listed for players at ' + U().coins(board.price) + ', ' + left + ' left.</p>' +
        '<p class="mk-sub">While it is listed you can’t sell it to the Market, list it twice or make it your showcase.</p>' +
        '<button class="btn big" data-do="cancel">Cancel listing</button></section>'
      : hold ? '<section class="glass mk-listed"><p class="eyebrow">On hold</p><p>You bought this slab recently. You can quick sell it or list it for players in ' + U().left(hold) + '.</p><p class="mk-sub">A bought slab is held for ' + CFG().holdHours + ' hours, so nobody can buy and flip it right away.</p></section>'
      : '<section class="glass mk-quick"><div class="mk-hd"><h2>Quick sell</h2><small>instant, the Market always buys</small></div>' +
        '<p class="mk-big">' + (q.buyer ? esc(q.buyer) + ' offers ' : 'Market buys at ') + U().coins(q.quick) + '</p><p class="mk-sub">' +
        (q.buyer ? 'The best offer from a trader right now. Traders only have so many coins.' : 'No trader wants it right now, so the Market pays a low price.') + '</p>' +
        (q.capped ? '<p class="mk-sub" data-capped>You bought this slab, so the Market pays at most ' + Math.round(CFG().resellShare * 100) + '% of what you paid.</p>' : '') +
        '<button class="btn primary big" data-do="quick"' + (q.quickLeft === 0 ? ' disabled' : '') + '>Quick sell · ' + U().num(q.quick) + '</button>' +
        // Daily limit (Gandalf, 6 Dec: slow the Market down): how many quick sells are left today.
        (q.quickLeft == null ? '' : '<p class="mk-sub" data-quick-left>' + (q.quickLeft
          ? q.quickLeft + ' of ' + CFG().dailyQuickSellLimit + ' quick sells left today.'
          : 'You sold ' + CFG().dailyQuickSellLimit + ' slabs to the Market today. Quick sell opens again tomorrow; you can still list it for players.') + '</p>') +
        '</section>' +
        '<section class="glass mk-list"><div class="mk-hd"><h2>List for players</h2><small>your own price, no fee</small></div>' +
        '<label class="mk-f mk-pricefld"><span>Your price (' + CFG().minListPrice + ' to ' + U().num(q.maxList) + ')</span><input type="number" inputmode="numeric" min="' + CFG().minListPrice + '" max="' + q.maxList + '" step="1" value="' + esc(st.price) + '" data-price></label>' +
        '<p class="mk-sub" data-youget></p>' +
        '<div class="mk-days" role="radiogroup" aria-label="Time on market">' + CFG().listDays.map((d) => '<button class="chip' + (d === st.days ? ' on' : '') + '" role="radio" aria-checked="' + (d === st.days) + '" data-days="' + d + '">' + d + (d === 1 ? ' day' : ' days') + '</button>').join('') + '</div>' +
        '<button class="btn big" data-do="list">List for players</button>' +
        '<p class="mk-sub">Listed slabs are locked until they sell, you cancel, or the time runs out (then it comes back to your vault).</p></section>';
    el.innerHTML = '<div class="shell-page market-page sell-page">' + X().bar('Sell this slab', 'slab', 'Back to the slab') + X().msg() +
      '<div class="sell-cols"><div class="sell-stage">' + global.MosjesSlabs.slab(s, { width: 'var(--sell-w)', holo: true }) + '</div>' +
      '<div class="sell-side"><section class="glass mk-pricebox"><div class="mk-hd"><h2>Live price</h2><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + (q.trending ? ' · 🔥 trending' : '') + '</small></div>' +
      '<p class="mk-big">' + U().coins(q.live) + U().change(q.change) + '</p>' + U().spark(q.line, 320, 64) + '<p class="mk-sub">Last 7 days</p></section>' +
      listed + '</div></div></div>';
    X().ui.msg = '';
    const youGet = () => {
      const n = Math.floor(+st.price || 0), out = el.querySelector('[data-youget]');
      if (!out) return;
      out.innerHTML = n > q.maxList ? 'The highest price for this slab is ' + U().num(q.maxList) + ' coins.'
        : n >= CFG().minListPrice ? 'You get ' + U().coins(n) + ' when someone buys it' + (n < q.quick ? ' (less than Quick sell!)' : '') + '.' : 'The lowest price is ' + CFG().minListPrice + ' coins.';
    };
    youGet();
    el.oninput = (ev) => { if (ev.target.dataset.price != null) { st.price = ev.target.value; youGet(); } };
    el.onclick = async (ev) => {
      const b = ev.target.closest('[data-go],[data-do],[data-days]');
      if (!b) return;
      if (b.dataset.go) return Shell.go(b.dataset.go);
      if (b.dataset.days) { st.days = +b.dataset.days; return render(el); }
      if (b.dataset.do === 'quick') {
        const yes = await global.MosjesConfirm.open({ title: 'Sell to ' + (q.buyer || 'the Market') + '?', html: '<p>You get ' + U().coins(q.quick) + ' right away. The slab is gone from your vault.</p>', ok: 'Quick sell · ' + U().num(q.quick) });
        if (!yes) return;
        const r = await M().quickSell(s.id);
        if (r.error) { X().say(r.error); return render(el); }
        st.done = { kind: 'quick', coins: r.coins, buyer: r.buyer, cardId: s.cardId, grade: s.grade };
        return render(el);
      }
      if (b.dataset.do === 'list') {
        const n = Math.floor(+st.price || 0);
        if (!(n >= CFG().minListPrice)) { X().say('The lowest price is ' + CFG().minListPrice + ' coins.'); return render(el); }
        const yes = await global.MosjesConfirm.open({ title: 'List it for ' + U().num(n) + ' coins?', html: '<p>For ' + st.days + (st.days === 1 ? ' day' : ' days') + '. Cancel any time, no fee.</p>', ok: 'List for players' });
        if (!yes) return;
        const r = await M().listForPlayers(s.id, n, st.days);
        X().say(r.error || 'Listed for ' + st.days + (st.days === 1 ? ' day' : ' days') + '. Players can buy it on the Market board.');
        return render(el);
      }
      if (b.dataset.do === 'cancel') {
        const r = await M().cancelListing(s.listing);
        X().say(r.error || 'Listing cancelled. The slab is back in your vault.');
        return render(el);
      }
    };
  }
  function doneView(el, p) {
    const d = st.done;
    el.innerHTML = '<div class="shell-page market-page sell-page">' + X().bar('Sold', 'slabs', 'Back to the Slab Vault') +
      '<section class="glass mk-done" role="status"><h2>Sold to ' + esc(d.buyer || 'the Market') + '</h2><p>' + esc(U().cardName(d.cardId)) + ', grade ' + d.grade + ': you got ' + U().coins(d.coins) + '.</p>' +
      '<p class="mk-sub">You now have ' + U().num(p.coins) + ' coins.</p>' +
      '<div class="row"><button class="btn primary big" data-go="slabs">Back to the vault</button><button class="btn big" data-go="market">Open the Market</button></div></section></div>';
    el.onclick = (ev) => { const b = ev.target.closest('[data-go]'); if (b) Shell.go(b.dataset.go); };
  }

  Shell.route('slab-sell', { render, needsPlayer: true, leave() { st.done = null; st.price = null; } });
  global.MosjesMarketSell = { open(slabId) { st.slab = slabId; st.done = null; st.price = null; Shell.go('slab-sell'); } };
})(window, window.Shell, window.MosjesSave);
