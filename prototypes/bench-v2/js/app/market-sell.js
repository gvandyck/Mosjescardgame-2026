/* Bench v2 Slab Market screens, part 2: #slab-sell, the Sell sheet (from a slab in the Slab Vault: "Sell for X").
   Slab preview, ONE "Sell for X" button, high / low right now with the 7-day line, and "Put up for sale": your own
   price (min 50), for 1, 3 or 7 days; every player can buy it (open and visible: Gandalf, 7 Dec).
   A listed slab shows its listing and Cancel instead. MosjesMarketSell.open(slabId, true) opens at "Put up for sale". */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const CFG = () => global.MosjesMarketConfig;
  const st = { slab: null, days: 3, price: null, done: null, jump: false };

  async function render(el) {
    const p = Save.me(), s = st.done ? null : p.slabs.find((x) => x.id === st.slab);
    if (st.done) return doneView(el, p);
    if (!s) return Shell.showNow('slabs');
    el.innerHTML = '<div class="shell-page market-page sell-page">' + X().bar('Sell this slab', 'slab', 'Back to the slab') + '<p class="mk-loading">Loading…</p></div>';
    const q = await M().quote(s.id);
    if (Shell.current() !== 'slab-sell') return;
    if (q.error) { X().say(q.error); return Shell.showNow('slabs'); }
    const board = s.listing ? (await M().getBoard({ grade: s.grade, finish: s.finish || 'normal' })).mine.find((l) => l.id === s.listing) : null;
    if (st.price == null) st.price = Math.max(CFG().minListPrice, q.live);
    const left = board ? U().left(board.ends - M().now()) : '';
    const BU = global.MosjesBuyUI, hold = global.MosjesBuyHold.waitLeft(s, M().now());   // bought recently (config.resaleWaitMinutes)
    const listed = board
      ? '<section class="glass mk-listed"><p class="eyebrow">For sale</p><p>Listed for players at ' + U().coins(board.price) + ', ' + left + ' left.</p>' +
        '<button class="btn big" data-do="cancel">Cancel listing</button></section>'
      : hold ? '<section class="glass mk-listed"><p class="eyebrow">On hold</p><p>You bought this slab recently. ' + BU.wait(s, 'mk-wait', 'redraw') + '.</p>' +
        BU.button(s, 'class="btn primary big"', 'Sell this slab') + BU.undo(s, 'big') + '</section>'
      : '<section class="glass mk-quick"><button class="btn primary big" data-do="quick"' + (q.quickLeft === 0 ? ' disabled' : '') + '>Sell for ' + U().num(q.sell) + '</button>' +
        // Daily limit (off by default; config.dailySellLimit)
        (q.quickLeft == null ? '' : '<p class="mk-sub" data-quick-left>' + (q.quickLeft
          ? q.quickLeft + ' of ' + CFG().dailySellLimit + ' sales left today.'
          : 'You sold ' + CFG().dailySellLimit + ' slabs today. Selling opens again tomorrow; you can still put it up for sale.') + '</p>') +
        '</section>' +
        '<section class="glass mk-list"><div class="mk-hd"><h2>Put up for sale</h2></div>' +
        '<label class="mk-f mk-pricefld"><span>Your price (' + CFG().minListPrice + ' to ' + U().num(q.maxList) + ')</span><input type="number" inputmode="numeric" min="' + CFG().minListPrice + '" max="' + q.maxList + '" step="1" value="' + esc(st.price) + '" data-price></label>' +
        '<p class="mk-sub" data-youget></p>' +
        '<div class="mk-days" role="radiogroup" aria-label="Time on market">' + CFG().listDays.map((d) => '<button class="chip' + (d === st.days ? ' on' : '') + '" role="radio" aria-checked="' + (d === st.days) + '" data-days="' + d + '">' + d + (d === 1 ? ' day' : ' days') + '</button>').join('') + '</div>' +
        '<button class="btn big" data-do="list">List for players</button>' +
        '</section>';
    el.innerHTML = '<div class="shell-page market-page sell-page">' + X().bar('Sell this slab', 'slab', 'Back to the slab') + X().msg() +
      '<div class="sell-cols"><div class="sell-stage">' + global.MosjesSlabs.slab(s, { width: 'var(--sell-w)', holo: true }) + '</div>' +
      '<div class="sell-side">' + listed + '<section class="glass mk-pricebox"><div class="mk-hd"><h2>Last 7 days</h2>' + U().markTag(q.mark) + '</div>' +
      '<div class="mk-graph">' + U().spark(q.line, 320, 72) + '</div><p class="mk-sub">' + esc(U().gradeText(s.grade, s.finish || 'normal')) + ' · ' + U().change(q.change) + ' today' + (q.trending ? ' · 🔥 trending' : '') + '</p></section></div></div></div>';
    X().ui.msg = '';
    const youGet = () => {
      const n = Math.floor(+st.price || 0), out = el.querySelector('[data-youget]');
      if (!out) return;
      out.innerHTML = n > q.maxList ? 'The highest price for this slab is ' + U().num(q.maxList) + ' coins.'
        : n >= CFG().minListPrice ? 'You get ' + U().coins(n) + ' when someone buys it' + (n < q.sell ? ' (less than selling it now!)' : '') + '.' : 'The lowest price is ' + CFG().minListPrice + ' coins.';
    };
    youGet();
    const own = st.jump && el.querySelector('.mk-list');
    st.jump = false;
    if (own) own.scrollIntoView({ block: 'center' });
    el.oninput = (ev) => { if (ev.target.dataset.price != null) { st.price = ev.target.value; youGet(); } };
    el.onclick = async (ev) => {
      const b = ev.target.closest('[data-go],[data-do],[data-days]');
      if (!b) return;
      if (b.dataset.go) return Shell.go(b.dataset.go);
      if (b.dataset.days) { st.days = +b.dataset.days; return render(el); }
      if (b.dataset.do === 'quick') {
        const yes = await global.MosjesConfirm.open({ title: 'Sell this slab?', html: '<p>You get ' + U().coins(q.sell) + ' right away. The slab is gone from your vault.</p>', ok: 'Sell for ' + U().num(q.sell) });
        if (!yes) return;
        const r = await M().quickSell(s.id);
        if (r.error) { X().say(r.error); return render(el); }
        st.done = { kind: 'quick', coins: r.coins, cardId: s.cardId, grade: s.grade };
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
      '<section class="glass mk-done" role="status"><h2>Sold!</h2><p>' + esc(U().cardName(d.cardId)) + ', grade ' + esc(d.grade) + ': you got ' + U().coins(d.coins) + '.</p>' +
      '<p class="mk-sub">You now have ' + U().num(p.coins) + ' coins.</p>' +
      '<div class="row"><button class="btn primary big" data-go="slabs">Back to the vault</button><button class="btn big" data-go="market">Open the Market</button></div></section></div>';
    el.onclick = (ev) => { const b = ev.target.closest('[data-go]'); if (b) Shell.go(b.dataset.go); };
  }

  Shell.route('slab-sell', { render, needsPlayer: true, leave() { st.done = null; st.price = null; st.jump = false; } });
  global.MosjesMarketSell = { open(slabId, list) { st.slab = slabId; st.done = null; st.price = null; st.jump = !!list; Shell.go('slab-sell'); } };
})(window, window.Shell, window.MosjesSave);
