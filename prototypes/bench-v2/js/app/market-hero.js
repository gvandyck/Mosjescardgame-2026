/* Bench v2 Market, the hero (Gandalf, 30 Dec 2026, option F): one card with five tabs at the bottom, in place of the old
   Board / Trades / Sales / Daggoe tabs. Every tab is its own page address, so links and Back keep working:
   New #market (js/app/market-new.js) · Daggoe #trader (trader.js) · Trades #market-swap (swap-screen.js) ·
   Sales #market-history (market-sales.js) · Deals #market-deals (market-today.js).
   MosjesMarketHero.page(here, scene, { below, primary }) = the whole page: primary: the scene has no white button of its own,
   so "Sell or trade" is the white one. .wire(el) after drawing it: the two buttons on top and the words on the tabs.
   .loading(el, here): the first moment; from one tab to the other the old scene stays until the new one is there. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const TABS = [['market', 'New'], ['trader', 'Daggoe'], ['market-swap', 'Trades'], ['market-history', 'Sales'], ['market-deals', 'Deals']];
  let facts = {}, factsOf = null, kept = null;   // kept: the page you came from (html), while the next tab loads

  const thumb = (s) => (s ? global.MosjesSlabs.slab(U().asSlab(s), { width: '84px' }) : '');
  function tab([route, name], here) {
    const f = facts[route] || {}, on = route === here;
    return '<a class="mh-tab' + (on ? ' on' : '') + '" href="#' + route + '"' + (on ? ' aria-current="page"' : '') + '>' +
      '<span class="mh-thumb" aria-hidden="true">' + (route === 'trader' ? '<img src="img/pics/daggoe.webp" alt="">' : f.thumb || '') + '</span>' +
      '<span class="mh-tab-t"><b>' + name + (f.n ? ' <i class="mk-dot">' + f.n + '</i>' : '') + '</b><small>' + (f.sub || '') + '</small></span></a>';
  }
  const tabs = (here) => TABS.map((t) => tab(t, here)).join('');
  const top = (primary) => '<div class="mh-acts"><button class="btn" data-mh-ask>Ask for a card</button><button class="btn' + (primary ? ' primary' : '') + '" data-mh-sell>Sell or trade</button></div>';
  function page(here, scene, o) {
    o = o || {};
    if (factsOf !== (Save.me() || {}).id) { facts = {}; factsOf = (Save.me() || {}).id; }
    return '<div class="shell-page market-page mh-page" data-mh="' + here + '">' + global.MosjesMarketScreens.bar('Market', 'home') + global.MosjesMarketScreens.msg() + top(o.primary) +
      '<section class="mh-hero"><div class="mh-scene">' + scene + '</div><nav class="mh-tabs" aria-label="Market">' + tabs(here) + '</nav></section>' + (o.below || '') + '</div>';
  }
  function loading(el, here) {
    if (kept && Date.now() - kept.at < 4000) { el.innerHTML = kept.html; el.querySelector('.mh-page').inert = true; el.querySelector('.mh-tabs').innerHTML = tabs(here); }
    else el.innerHTML = page(here, '<p class="mk-loading">Loading the Market…</p>');
    taps(el);   // the buttons and tabs work while the rest is on its way
    kept = null;
  }

  /* ---------- the words on the tabs ---------- */
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  function ingest(d) {
    const put = (r, x) => { facts[r] = Object.assign({}, facts[r], x); };
    if (d.fresh) put('market', { thumb: d.fresh[0] ? thumb(d.fresh[0].thing) : '', sub: d.fresh[0] ? esc(global.MosjesEngine.def(d.fresh[0].cardId).name) + ' just in' : 'Nothing new' });
    if (d.sw && d.tr) {
      const q = global.MosjesSwapUI.waiting(d.sw, d.tr), looking = (d.sw.asks || []).length;
      put('market-swap', { n: q.fresh, sub: count(q.list.length, 'offer', 'offers') + ', ' + looking + ' looking', thumb: thumb((q.list.length ? q.list[0].get : []).concat((d.sw.posts || []).map((p) => p.slab)).find((s) => s && s.grade)) });
    }
    if (d.sales) { const s = global.MosjesMarketSales.top(d.sales)[0]; put('market-history', { sub: s ? 'Top sale ' + U().num(s.price) : 'No sales yet', thumb: s && !s.raw ? thumb(s) : '' }); }
    if (d.deals) put('market-deals', { n: Shell.current() === 'market-deals' ? 0 : d.deals.deals.filter((x) => x.isNew).length, sub: 'New in ' + U().left(d.deals.ends - global.MarketService.now()), thumb: thumb(d.deals.deals[0]) });
    if (d.visit) put('trader', { sub: d.visit.open ? 'In town until Sunday' : 'Not in town' });
  }
  async function fill(el, here) {
    const R = global.MosjesRuil, now = M().now();
    ingest({ visit: { open: R && R.hours ? R.hours(now).open : false } });
    const quiet = (p) => p.catch(() => null);
    const [stock, board, sw, tr, hist, wd] = await Promise.all([quiet(M().getStock()), quiet(M().getBoard({ grade: 10, finish: 'normal' })), quiet(M().getSwaps()), quiet(M().getTradeOffers()), quiet(M().getHistory()), quiet(M().getWeeklyDeals())]);
    if (stock && board && hist) ingest({ fresh: global.MosjesMarketNew.items(stock.stock, board, hist.sales) });
    if (sw && tr) ingest({ sw, tr });
    if (hist) ingest({ sales: hist.sales });
    if (wd) ingest({ deals: wd });
    const nav = el.isConnected && Shell.current() === here && el.querySelector('.mh-tabs');
    if (nav) nav.innerHTML = tabs(here);
  }
  function wire(el, here) { taps(el); fill(el, here); }
  function taps(el) {
    const box = el.querySelector('.mh-page');
    if (!box) return;
    box.querySelector('[data-mh-ask]').onclick = async (ev) => { ev.stopPropagation(); if (await global.MosjesAskUI.open()) Shell.go('market-swap'); };
    box.querySelector('[data-mh-sell]').onclick = (ev) => { ev.stopPropagation(); global.MosjesSwapPick.up(); };
    /* To another tab: no slide, the page stays where you were. */
    box.querySelector('.mh-tabs').onclick = (ev) => {
      const a = ev.target.closest('a');
      if (!a || a.getAttribute('aria-current')) return;
      kept = { html: el.innerHTML, at: Date.now() };
      const y = global.scrollY;
      if (global.ShellFx) global.ShellFx.once('none');
      global.addEventListener('hashchange', () => global.scrollTo(0, y), { once: true });
    };
  }
  global.MosjesMarketHero = { page, wire, loading, ROUTES: TABS.map((t) => t[0]) };
})(window, window.Shell, window.MosjesSave);
