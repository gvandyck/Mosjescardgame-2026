/* Bench v2 shared Slab Market, part 1b: the whole live Market, only where it is shown (19 Dec 2026, "read less": the free
   daily quota ran out; every page load read the whole Market, ~730 documents, on every screen).
   - On the Market screens (ROUTES) the loose cards' summary (js/market/loose-index.js), every Market slab, open listing and the 50 newest sales stay live,
     as before. Leaving them stops that; what was read stays in memory.
   - A move made from another screen (F.act → F.fresh) first reads loose cards, Market slabs, open listings and the newest
     sales once
     (again only after a minute), so it is priced and checked on the Market as it is now.
   - Every other screen only has the small copies (js/market/fire-mirror.js F.light) and the Market's supply as last
     counted (js/market/supply-fire.js keeps it on this device). */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire;
  if (!F) return;
  const SALES = 50, AGAIN = 60 * 1000;
  const ROUTES = ['market', 'market-deals', 'market-card', 'market-swap', 'market-trades', 'market-history', 'swap-pick', 'trader', 'trader-pick', 'trader-sign', 'slab-sell'];
  const route = () => String((global.Shell && global.Shell.current && global.Shell.current()) || '');
  F.onMarket = () => ROUTES.indexOf(route()) >= 0;
  const Clean = () => global.MosjesClean;
  const salesQ = (fs) => fs.query(F.col('sales'), fs.orderBy('t', 'desc'), fs.limit(SALES));
  const openQ = (fs) => fs.query(F.col('listings'), fs.where('status', '==', 'open'));
  const put = {
    open: (s) => { F.open = F.list(s, Clean().listing); },
    /* The loose cards: their summary (js/market/loose-index.js), one document instead of ~300. Built once if missing. */
    index: (s) => {
      F.loose = s && s.exists() ? F.looseFromIndex(s.data()) : [];
      if (s && !s.exists()) F.seedLooseIndex().catch((e) => console.warn('[market] loose summary', e));
    },
    stock: (s) => { F.stock = F.list(s, Clean().slab); },
    sales: (s) => { F.sales = F.list(s, Clean().sale); }
  };
  let subs = [], liveReady = null, liveFor = null, fetching = null;

  F.dropLive = function () { subs.forEach((u) => u()); subs = []; liveReady = null; liveFor = null; };
  F.live = function () {
    return F.light().then(() => {
      if (liveReady && liveFor === F.uid) return liveReady;
      F.dropLive();
      const fs = F.fs(), uid = F.uid, waits = [];
      liveFor = uid;
      /* soft(): this part may be missing (rules without it): it never blocks the Market. */
      const sub = (q, apply, soft) => waits.push(new Promise((res, rej) => {
        let first = true;
        const u = fs.onSnapshot(q, (snap) => { apply(snap); F.gotAt = Date.now(); if (first) { first = false; res(); } F.changed(); }, (e) => {
          if (soft) { console.warn('[market] not readable', e); soft(); res(); return; }
          console.error('[market] live copy stopped', e);
          if (first) { first = false; rej(e); }
        });
        subs.push(() => { u(); if (first) { first = false; res(); } });   // stopped by a pause: nobody waits for ever
      }));
      sub(F.ref(F.INDEX), put.index, () => { F.loose = []; });
      sub(F.col('stock'), put.stock);
      sub(openQ(fs), put.open);
      sub(salesQ(fs), put.sales);
      liveReady = Promise.all(waits).catch((e) => { liveReady = null; throw e; });
      return liveReady;
    });
  };
  /* Before a move: the Market as it is now. */
  F.fresh = async function () {
    if (F.onMarket()) return F.live();
    await F.light();
    if (liveReady) return liveReady;
    if (Date.now() - (F.gotAt || 0) < AGAIN) return null;
    if (!fetching) {
      fetching = (async () => {
        const fs = F.fs();
        const index = async () => {
          let d = await fs.getDoc(F.ref(F.INDEX));
          if (!d.exists()) { await F.seedLooseIndex(); d = await fs.getDoc(F.ref(F.INDEX)); }
          return d;
        };
        const [l, s, x, o] = await Promise.all([index().catch(() => null), fs.getDocs(F.col('stock')), fs.getDocs(salesQ(fs)),
          fs.getDocs(openQ(fs))]);
        if (l) put.index(l);
        put.stock(s); put.sales(x); put.open(o);
        F.gotAt = Date.now();
        F.changed();
      })().finally(() => { fetching = null; });
    }
    return fetching;
  };
  /* The screens' reads: the whole live Market on its own screens, the small copies elsewhere. */
  F.start = () => (F.onMarket() ? F.live() : F.light());

  /* Going to a Market screen starts the live Market; leaving them stops it. */
  function routed() {
    if (!F.onMarket()) { F.dropLive(); return; }
    if (Save && Save.cloud && Save.cloud.uid && Save.cloud.uid()) F.live().catch((e) => console.warn('[market] live', e));
  }
  /* A tab nobody looks at stops listening (js/app/cloud/tab-pause.js); looked at again, it listens again. */
  const T = global.MosjesTabPause;
  if (T) {
    T.add('market', F.pause, () => { if (F.uid && Save && Save.cloud && Save.cloud.uid && Save.cloud.uid() === F.uid) F.start().catch((e) => console.warn('[market] back', e)); });
    T.busy(() => F.acting > 0);
  }
  if (global.document && global.MutationObserver) {
    new global.MutationObserver(routed).observe(global.document.body, { attributes: true, attributeFilter: ['data-route'] });
  }
})(window, window.MosjesSave);
