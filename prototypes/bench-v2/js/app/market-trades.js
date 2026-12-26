/* Bench v2 Slab Market screens, part 3:
   #market-trades   today's Trade offers: give (a slab from your vault) / get (another slab + coins), what each sells for,
                    time left, Accept / Decline. New offers have a dashed outline.
   #market-history  sales history: every sale on the Market, or only yours. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const S = () => global.MosjesSlabs;
  let mineOnly = false;

  const noOf = (s) => (s.topper && s.topper.no ? '<b>No. ' + (+s.topper.no) + '</b> · ' : '');   // people hunt for the No. 1 (Gandalf, 26 Dec)
  function offer(o, p, now) {
    const give = p.slabs.find((s) => s.id === o.ask) || { cardId: o.askCard, grade: o.askGrade, finish: o.askFinish };
    const why = o.gone ? 'That slab is no longer in your vault.' : o.locked ? 'That slab is listed for players: cancel the listing to trade it.' : '';
    return '<article class="glass mk-trade' + (o.isNew ? ' is-new' : '') + '"><div class="mk-trade-row">' +
      '<div class="mk-side"><p class="eyebrow">You give</p><button class="mk-look-btn" data-lookgive="' + esc(o.id) + '" aria-label="Look closer at the slab you give">' + S().slab(U().asSlab(give), { width: 'var(--trade-w)' }) + '</button>' +
      global.MosjesTopTier.tag(o.askCard) + '<b>' + esc(U().cardName(o.askCard)) + '</b><small>' + noOf(give) + esc(U().gradeText(o.askGrade, o.askFinish)) + ' · sells for ' + U().num(o.askNow) + '</small></div>' +
      '<span class="mk-arrow" aria-hidden="true">⇄</span>' +
      '<div class="mk-side"><p class="eyebrow">You get</p><button class="mk-look-btn" data-lookget="' + esc(o.id) + '" aria-label="Look closer at the slab you get">' + S().slab(U().asSlab(o.get, 'Trade offer'), { width: 'var(--trade-w)' }) + '</button>' +
      global.MosjesTopTier.tag(o.get.cardId) + '<b>' + esc(U().cardName(o.get.cardId)) + '</b><small>' + noOf(o.get) + esc(U().gradeText(o.get.grade, o.get.finish)) + ' · sells for ' + U().num(o.getNow) + '</small>' +
      (o.coins ? '<p class="mk-plus">+ ' + U().coins(o.coins) + '</p>' : '') + '</div></div>' +
      '<p class="mk-sub">' + U().left(o.ends - now) + ' left</p>' +
      (why ? '<p class="mk-warn">' + esc(why) + '</p>' : '') +
      '<div class="row"><button class="btn link big" data-decline="' + esc(o.id) + '">Decline</button><button class="btn big" data-accept="' + esc(o.id) + '"' + (why ? ' disabled' : '') + '>Accept</button></div></article>';
  }
  /* Gandalf, 22 Dec: Swap and Trade offers are one tab, "Trades". The Trade offers are a block on that page (js/app/swap-screen.js):
     block() draws them, act() answers a tap (Accept / Decline / Look closer) and returns true when it was one of theirs. */
  function block(r, p, now) {
    if (!r || !r.offers || !r.offers.length) return '';
    return '<h2 class="mk-trades-h">Trade offers <small>' + r.offers.length + '</small></h2><div class="mk-trades">' + r.offers.map((o) => offer(o, p, now)).join('') + '</div>';
  }
  async function act(ev, r, redraw) {
    const b = ev.target.closest('[data-accept],[data-decline],[data-lookgive],[data-lookget]');
    if (!b) return false;
    const p = Save.me();
    const o = r.offers.find((x) => x.id === (b.dataset.accept || b.dataset.decline || b.dataset.lookgive || b.dataset.lookget));
    if (!o) return true;
    if (b.dataset.lookgive) {
      const give = p.slabs.find((s) => s.id === o.ask) || { cardId: o.askCard, grade: o.askGrade, finish: o.askFinish };
      global.MosjesMarketLook.open(give, { title: 'You give', who: 'from your vault', price: o.askNow, priceLabel: 'Sells for' });
      return true;
    }
    if (b.dataset.lookget) {
      global.MosjesMarketLook.open(o.get, { title: 'You get', who: 'from the Market', price: o.getNow, priceLabel: 'Sells for', note: o.coins ? 'Plus ' + U().num(o.coins) + ' coins.' : '' });
      return true;
    }
    if (b.dataset.decline) {
      const yes = await global.MosjesConfirm.open({ title: 'Decline this offer?', html: '<p>It goes away for good.</p>', ok: 'Decline', cancel: 'Keep it' });
      if (!yes) return true;
      await M().declineTrade(o.id); X().say('Offer declined.'); redraw();
      return true;
    }
    const yes = await global.MosjesConfirm.open({ title: 'Accept this trade?', ok: 'Accept trade',
      html: '<p>Your ' + esc(U().cardName(o.askCard)) + ' ' + esc(o.askGrade) + ' goes to the Market. You get ' + esc(U().cardName(o.get.cardId)) + ' ' + esc(o.get.grade) + (o.coins ? ' and ' + U().coins(o.coins) : '') + '.</p>' });
    if (!yes) return true;
    const res = await M().acceptTrade(o.id);
    X().say(res.error || 'Traded! The new slab is in your Slab Vault.');
    redraw();
    return true;
  }
  /* Offers waiting for you: Swap offers on your slabs, counters you still answer, and today's Trade offers. The menu's Market item shows it. */
  /* Gandalf, 22 Dec: only what is waiting for him and not yet seen or answered. Swap offers on his slabs, counters to answer,
     Trade offers and the Daily Deals (the board marks them seen, `deals` is its count, kept for the other screens). */
  const PARTS = { mine: 0, back: 0, trade: 0, deals: 0 };
  function paint() {
    global.MosjesTradesBadge = PARTS.mine + PARTS.back + PARTS.trade + PARTS.deals;
    if (global.MosjesNavPaint) global.MosjesNavPaint();
  }
  function badge(sw, tr, deals) {
    if (sw) {
      PARTS.mine = (sw.mine || []).reduce((a, p) => a + p.offers.filter((o) => o.isNew).length, 0) + (sw.found || []).filter((p) => p.isNew).length;   // found: up for your ask (js/market/asks.js)
      PARTS.back = (sw.offers || []).filter((o) => o.turn === 'from' && o.askNew).length;
    }
    if (tr) PARTS.trade = (tr.offers || []).filter((o) => o.isNew).length;
    if (deals != null) PARTS.deals = deals;
    paint();
  }
  /* The Lobby's news (js/app/dashboard.js): the same things counted since the last visit, for the menu before any Market screen. */
  function lobby(n) { PARTS.mine = n.newSwaps || 0; PARTS.trade = n.newOffers || 0; PARTS.deals = n.newDeals || 0; PARTS.back = 0; paint(); }
  global.MosjesTradeOffers = { block, act, offer, badge, lobby, seen: (r) => { const f = r.offers.filter((o) => o.isNew).map((o) => o.id); if (f.length) M().markSeen(f); } };

  const KIND = { quick: 'Sold to the Market', market: 'Bought from the Market', deal: 'Daily Deal', listing: 'Player sale', trade: 'Trade' };
  async function renderHistory(el, quiet) {
    if (!quiet) el.innerHTML = '<div class="shell-page market-page">' + X().bar('Sales', 'market', 'Back to the Market board') + '<p class="mk-loading">Loading…</p></div>';
    const r = await M().getHistory();
    if (Shell.current() !== 'market-history') return;
    X().live('market-history', () => renderHistory(el, true));
    const p = Save.me(), list = r.sales.filter((x) => !mineOnly || x.buyer === p.id || x.seller === p.id);
    const who = (x) => (x.seller === p.id || x.buyer === p.id ? 'You' : esc(x.buyerName || x.sellerName || ''));
    el.innerHTML = '<div class="shell-page market-page">' + X().bar('Sales', 'market', 'Back to the Market board') + X().tabs('market-history', 0) +
      '<div class="mk-tabs sub" role="group" aria-label="Show"><button class="chip' + (!mineOnly ? ' on' : '') + '" data-mine="0" aria-pressed="' + !mineOnly + '">All sales</button>' +
      '<button class="chip' + (mineOnly ? ' on' : '') + '" data-mine="1" aria-pressed="' + mineOnly + '">Only mine</button></div>' +
      (list.length ? '<ul class="glass mk-history">' + list.map((x) => '<li><time>' + esc(new Date(x.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</time>' +
        '<span class="mk-li-n"><b>' + esc(U().cardName(x.cardId)) + '</b><small>' + esc(x.raw ? 'Raw card' + (U().FIN[x.finish] ? ' · ' + U().FIN[x.finish] : '') : U().gradeText(x.grade, x.finish)) + ' · ' + KIND[x.kind] + (who(x) ? ' · ' + who(x) : '') + '</small></span>' + U().coins(x.price) + '</li>').join('') + '</ul>'
        : '<section class="glass mk-empty-box"><h2>No sales yet</h2><p>Every sale on the Market shows up here.</p></section>') + '</div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-go],[data-mine]');
      if (!b) return;
      if (b.dataset.go) return Shell.go(b.dataset.go);
      mineOnly = b.dataset.mine === '1'; renderHistory(el);
    };
  }

  /* The old tab's address lands on Trades (Gandalf, 22 Dec: keep old links working). */
  Shell.route('market-trades', { render: () => Shell.go('market-swap'), needsPlayer: true });
  Shell.route('market-history', { render: renderHistory, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
