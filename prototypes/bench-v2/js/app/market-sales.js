/* Bench v2: Sales, a tab of the Market's hero (Gandalf, 30 Dec 2026). #market-history: the three dearest sales big, who sold
   most this week (slabs and raw cards in one total, with the numbers: js/market/week-sales.js) and what just sold.
   Under it every sale, or only yours. .top(sales) = dearest first, this week's (older ones when this week has none). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const H = () => global.MosjesMarketHero;
  const KIND = { quick: 'Sold to the Market', market: 'Bought from the Market', deal: 'Daily Deal', listing: 'Player sale', trade: 'Trade' };
  let mineOnly = false;

  const known = (x) => !!global.MosjesEngine.def(x.cardId);
  function top(sales) {
    const from = global.MosjesMarketTime.weekStart(M().now()), week = (sales || []).filter((x) => known(x) && x.t >= from);
    return (week.length ? week : (sales || []).filter(known)).slice().sort((a, b) => b.price - a.price);
  }
  const face = (x, w) => (x.raw ? global.MosjesCards.renderCard(global.MosjesEngine.def(x.cardId), { art: global.UI.art(global.MosjesEngine.def(x.cardId)), width: w, finish: x.finish || 'normal' })
    : global.MosjesSlabs.slab(U().asSlab(x), { width: w }));
  const short = (x) => esc(global.MosjesEngine.def(x.cardId).name);
  const person = (id, name) => (id === (Save.me() || {}).id ? 'You' : id === 'market' || !id ? 'The Market' : esc(name || 'A player'));
  const seller = (x) => person(x.seller, x.sellerName);

  function podium(list) {
    const three = list.slice(0, 3), order = three.length === 3 ? [1, 0, 2] : three.map((x, i) => i);
    return '<ol class="mh-podium">' + order.map((i) => '<li class="p' + (i + 1) + '" value="' + (i + 1) + '">' + face(three[i], 'var(--pod-w)') + '<b class="tp-n">' + (i + 1) + ' · ' + short(three[i]) + '</b>' + U().coins(three[i].price) + '<small>' + seller(three[i]) + '</small></li>').join('') + '</ol>';
  }
  const many = (x) => [x.slabs ? U().num(x.slabs) + (x.slabs === 1 ? ' slab' : ' slabs') : '', x.raw ? U().num(x.raw) + ' raw' : ''].filter(Boolean).join(', ');
  function best(week) {
    return '<section class="mh-tile" aria-label="Best sellers this week"><h3>Best sellers this week</h3>' + (week.length ? '<ol>' + week.slice(0, 5).map((x, i) =>
      '<li class="mh-ln" data-seller="' + esc(x.id) + '"><span class="mh-rank">' + (i + 1) + '</span><span class="mh-lt"><b>' + esc(x.name) + '</b><small>' + many(x) + '</small></span>' + U().coins(x.coins) + '</li>').join('') + '</ol>' : '<p>Nobody sold anything yet</p>') + '</section>';
  }
  const just = (sales, now) => '<section class="mh-tile" aria-label="Just sold"><h3>Just sold</h3><ul>' + sales.slice(0, 3).map((x) => '<li class="mh-ln"><span class="mh-pic">' + face(x, '44px') + '</span><span class="mh-lt"><b>' + short(x) + '</b><small>' + seller(x) + ', ' + U().ago(now - x.t) + '</small></span>' + U().coins(x.price) + '</li>').join('') + '</ul></section>';

  function every(sales) {
    const p = Save.me(), list = sales.filter((x) => !mineOnly || x.buyer === p.id || x.seller === p.id);
    const who = (x) => (x.seller === p.id || x.buyer === p.id ? 'You' : esc(x.buyerName || x.sellerName || ''));
    return '<section class="mh-all"><div class="mk-hd"><h2>All sales</h2></div><div class="mk-tabs sub" role="group" aria-label="Show"><button class="chip' + (!mineOnly ? ' on' : '') + '" data-mine="0" aria-pressed="' + !mineOnly + '">All sales</button>' +
      '<button class="chip' + (mineOnly ? ' on' : '') + '" data-mine="1" aria-pressed="' + mineOnly + '">Only mine</button></div>' +
      (list.length ? '<ul class="glass mk-history">' + list.map((x) => '<li><time>' + esc(new Date(x.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</time>' +
        '<span class="mk-li-n"><b>' + esc(U().cardName(x.cardId)) + '</b><small>' + esc(x.raw ? 'Raw card' + (U().FIN[x.finish] ? ' · ' + U().FIN[x.finish] : '') : U().gradeText(x.grade, x.finish)) + ' · ' + KIND[x.kind] + (who(x) ? ' · ' + who(x) : '') + '</small></span>' + U().coins(x.price) + '</li>').join('') + '</ul>'
        : '<section class="glass mk-empty-box"><h2>No sales yet</h2><p>Every sale on the Market shows up here.</p></section>') + '</section>';
  }
  async function render(el, quiet) {
    if (!quiet) H().loading(el, 'market-history');
    const [r, week] = await Promise.all([M().getHistory(), M().getWeekSales()]);
    if (Shell.current() !== 'market-history') return;
    X().live('market-history', () => render(el, true));
    const sales = r.sales, y = global.scrollY, list = top(sales);
    const scene = '<div class="mh-sales">' + (list.length ? podium(list) : '<div class="mh-cap"><b class="mh-name">No sales yet</b><small>The dearest sales stand here</small></div>') +
      '<div class="mh-lists">' + best(week) + (sales.length ? just(sales.filter(known), M().now()) : '') + '</div></div>';
    el.innerHTML = H().page('market-history', scene, { primary: true, below: every(sales) });
    X().ui.msg = '';
    if (quiet) global.scrollTo(0, y);
    H().wire(el, 'market-history');
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-mine]');
      if (b) { mineOnly = b.dataset.mine === '1'; render(el, true); }
    };
  }
  Shell.route('market-history', { render, needsPlayer: true });
  global.MosjesMarketSales = { top };
})(window, window.Shell, window.MosjesSave);
