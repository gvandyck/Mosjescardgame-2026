/* Bench v2 Slab Market screens, part 3:
   #market-trades   this week's Trade offers: give (a slab from your vault) / get (another slab + coins), what it is worth now,
                    days left, Accept / Decline. New offers have a dashed outline.
   #market-history  sales history: every sale on the Market, or only yours. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const S = () => global.MosjesSlabs;
  let mineOnly = false;

  function offer(o, p, now) {
    const give = p.slabs.find((s) => s.id === o.ask) || { cardId: o.askCard, grade: o.askGrade, finish: o.askFinish };
    const pct = Math.round((o.getNow + o.coins) / o.askNow * 100);
    const why = o.gone ? 'That slab is no longer in your vault.' : o.locked ? 'That slab is listed for players: cancel the listing to trade it.' : '';
    return '<article class="glass mk-trade' + (o.isNew ? ' is-new' : '') + '"><div class="mk-trade-row">' +
      '<div class="mk-side"><p class="eyebrow">You give</p><button class="mk-look-btn" data-lookgive="' + esc(o.id) + '" aria-label="Look closer at the slab you give">' + S().slab(U().asSlab(give), { width: 'var(--trade-w)' }) + '</button>' +
      '<b>' + esc(U().cardName(o.askCard)) + '</b><small>' + esc(U().gradeText(o.askGrade, o.askFinish)) + ' · worth ' + U().num(o.askNow) + ' now</small></div>' +
      '<span class="mk-arrow" aria-hidden="true">⇄</span>' +
      '<div class="mk-side"><p class="eyebrow">You get</p><button class="mk-look-btn" data-lookget="' + esc(o.id) + '" aria-label="Look closer at the slab you get">' + S().slab(U().asSlab(o.get, 'Trade offer'), { width: 'var(--trade-w)' }) + '</button>' +
      '<b>' + esc(U().cardName(o.get.cardId)) + '</b><small>' + esc(U().gradeText(o.get.grade, o.get.finish)) + ' · worth ' + U().num(o.getNow) + ' now</small>' +
      (o.coins ? '<p class="mk-plus">+ ' + U().coins(o.coins) + '</p>' : '') + '</div></div>' +
      '<p class="mk-sub">You get <b>' + pct + '%</b> of what you give, at today’s prices · ' + U().left(o.ends - now) + ' left</p>' +
      (why ? '<p class="mk-warn">' + esc(why) + '</p>' : '') +
      '<div class="row"><button class="btn big" data-decline="' + esc(o.id) + '">Decline</button><button class="btn primary big" data-accept="' + esc(o.id) + '"' + (why ? ' disabled' : '') + '>Accept</button></div></article>';
  }
  async function renderTrades(el) {
    el.innerHTML = '<div class="shell-page market-page">' + X().bar('Trade offers', 'market', 'Back to the Market board') + '<p class="mk-loading">Loading…</p></div>';
    const r = await M().getTradeOffers();
    if (Shell.current() !== 'market-trades') return;
    const p = Save.me(), now = M().now();
    el.innerHTML = '<div class="shell-page market-page">' + X().bar('Trade offers', 'market', 'Back to the Market board') + X().tabs('market-trades', 0) + X().msg() +
      '<p class="mk-intro">Every Monday the Market makes you 1 or 2 offers: it wants one of your slabs and gives another slab plus coins. Some are good, some are bad. Check the live prices.</p>' +
      (r.offers.length ? '<div class="mk-trades">' + r.offers.map((o) => offer(o, p, now)).join('') + '</div>'
        : '<section class="glass mk-empty-box"><h2>No offers right now</h2><p>New offers come every Monday. You need at least one slab in your vault that is not listed.</p></section>') + '</div>';
    X().ui.msg = '';
    const fresh = r.offers.filter((o) => o.isNew).map((o) => o.id);
    if (fresh.length) M().markSeen(fresh);
    el.onclick = async (ev) => {
      const b = ev.target.closest('[data-go],[data-accept],[data-decline],[data-lookgive],[data-lookget]');
      if (!b) return;
      if (b.dataset.go) return Shell.go(b.dataset.go);
      const o = r.offers.find((x) => x.id === (b.dataset.accept || b.dataset.decline || b.dataset.lookgive || b.dataset.lookget));
      if (b.dataset.lookgive) {
        const give = p.slabs.find((s) => s.id === o.ask) || { cardId: o.askCard, grade: o.askGrade, finish: o.askFinish };
        return global.MosjesMarketLook.open(give, { title: 'You give', who: 'from your vault', price: o.askNow, note: 'Worth this much now, at the live price.' });
      }
      if (b.dataset.lookget) {
        return global.MosjesMarketLook.open(o.get, { title: 'You get', who: 'from the Market', price: o.getNow, note: (o.coins ? 'Plus ' + U().num(o.coins) + ' coins. ' : '') + 'Worth this much now, at the live price.' });
      }
      if (b.dataset.decline) {
        const yes = await global.MosjesConfirm.open({ title: 'Decline this offer?', html: '<p>It goes away for good.</p>', ok: 'Decline', cancel: 'Keep it' });
        if (!yes) return;
        await M().declineTrade(o.id); X().say('Offer declined.'); return renderTrades(el);
      }
      const yes = await global.MosjesConfirm.open({ title: 'Accept this trade?', ok: 'Accept trade',
        html: '<p>Your ' + esc(U().cardName(o.askCard)) + ' ' + o.askGrade + ' goes to the Market. You get ' + esc(U().cardName(o.get.cardId)) + ' ' + o.get.grade + (o.coins ? ' and ' + U().coins(o.coins) : '') + '.</p>' });
      if (!yes) return;
      const res = await M().acceptTrade(o.id);
      X().say(res.error || 'Traded! The new slab is in your Slab Vault.');
      renderTrades(el);
    };
  }

  const KIND = { quick: 'Sold to the Market', market: 'Bought from the Market', deal: 'Weekly Deal', listing: 'Player sale', trade: 'Trade' };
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
        '<span class="mk-li-n"><b>' + esc(U().cardName(x.cardId)) + '</b><small>' + esc(U().gradeText(x.grade, x.finish)) + ' · ' + KIND[x.kind] + (who(x) ? ' · ' + who(x) : '') + '</small></span>' + U().coins(x.price) + '</li>').join('') + '</ul>'
        : '<section class="glass mk-empty-box"><h2>No sales yet</h2><p>Every sale on the Market shows up here.</p></section>') + '</div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-go],[data-mine]');
      if (!b) return;
      if (b.dataset.go) return Shell.go(b.dataset.go);
      mineOnly = b.dataset.mine === '1'; renderHistory(el);
    };
  }

  Shell.route('market-trades', { render: renderTrades, needsPlayer: true });
  Shell.route('market-history', { render: renderHistory, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
