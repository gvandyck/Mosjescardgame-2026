/* Bench v2 Slab Market: today's Trade offers from the Market (they stand on Trades, js/app/swap-screen.js): Accept and Decline,
   and the count of what waits for you on the menu's Market item. The sales history: js/app/market-sales.js. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;

  /* Gandalf, 22 Dec: Swap and Trade offers are one tab, "Trades" (js/app/swap-screen.js draws them). act() answers a tap
     (Accept / Decline) and returns true when it was one of these. */
  async function act(ev, r, redraw) {
    const b = ev.target.closest('[data-accept],[data-decline]');
    if (!b) return false;
    const o = r.offers.find((x) => x.id === (b.dataset.accept || b.dataset.decline));
    if (!o) return true;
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
  global.MosjesTradeOffers = { act, badge, lobby, seen: (r) => { const f = r.offers.filter((o) => o.isNew).map((o) => o.id); if (f.length) M().markSeen(f); } };

  /* The old tab's address lands on Trades (Gandalf, 22 Dec: keep old links working). */
  Shell.route('market-trades', { render: () => Shell.showNow('market-swap'), needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
