/* Bench v2: "Select" in the Slab Vault (Gandalf, 19 Dec 2026: "add a 'sell multiple' multi select for vault slab sales").
   Select turns the "Your slabs" tiles into ticks; a bar at the bottom shows how many and what they are worth, with
   "Sell to the shop" and "List on the Market" (js/app/vault-sell-ui.js), "Select all" and "Clear". The sorts keep working.
   No guarding (Gandalf): the showcase slab, 10s and special finishes can all be ticked. Only a slab the Market itself can't
   take is not tickable: one already listed, a Traded Slab (the Market doesn't buy it; its own page lists it for players), or one bought minutes ago (its resale wait).
   MosjesVaultPick: on() / toggle() / off(), ticked(p) the picked slabs, tile(s) the attributes of a tile, head(p), bar(p). */
(function (global) {
  'use strict';
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = { on: false, ids: new Set(), done: null };
  const num = (n) => (global.MosjesMarketUI ? global.MosjesMarketUI.num(n) : String(n));
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  /* Why this slab can't be ticked ('' = it can). */
  function why(s) {
    if (s.listing) return 'Already for sale';
    if (s.ruil) return 'From Daggoe: sell it on its own page';
    const B = global.MosjesBuyHold, now = global.MarketService && global.MarketService.now ? global.MarketService.now() : Date.now();
    return B && B.waitLeft(s, now) ? 'Bought just now' : '';
  }
  /* The picked slabs that are still in the vault and still tickable, in the vault's order. */
  /* Only what the Show row lets through (js/app/vault-filter.js): a hidden slab is never sold by a tick you can't see. */
  const visible = (p) => { const l = (p && p.slabs) || []; return global.MosjesVaultFilter ? global.MosjesVaultFilter.shown(l) : l; };
  const ticked = (p) => visible(p).filter((s) => st.ids.has(s.id) && !why(s));
  const worth = (list) => list.reduce((a, s) => a + (global.MosjesWorth ? global.MosjesWorth.slabNow(s) : 0), 0);

  function tap(p, id) {
    const s = ((p && p.slabs) || []).find((x) => x.id === id);
    if (!s || why(s)) return false;
    if (st.ids.has(id)) st.ids.delete(id); else st.ids.add(id);
    return true;
  }
  const all = (p) => { visible(p).forEach((s) => { if (!why(s)) st.ids.add(s.id); }); };
  const clear = () => { st.ids.clear(); };
  const off = () => { st.on = false; st.ids.clear(); };
  const toggle = () => { st.on = !st.on; st.ids.clear(); st.done = null; };

  /* A tile while Select is on: a tick instead of "open". */
  function tile(s) {
    const no = why(s), on = st.ids.has(s.id) && !no;
    return no ? ' data-tick-no aria-disabled="true" title="' + esc(no) + '"' : ' data-tick="' + esc(s.id) + '" aria-pressed="' + on + '"';
  }
  const mark = (s) => (why(s) ? '<span class="vs-no">' + esc(why(s)) + '</span>' : '<span class="vs-tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>');

  /* "Slabs: 92", how many you see with the filters and the search on (Gandalf, 31 Dec), with the search bar (Gandalf, 26 Dec) and the Select button beside it. */
  const search = (p) => (p.slabs.length > 1 || global.MosjesVaultSearch.now() ? global.MosjesVaultSearch.bar() : '');
  const head = (p, n) => '<div class="vs-head"><h2>Slabs: <span class="vs-count">' + n + '</span></h2>' + search(p) +
    '<button class="btn' + (st.on ? ' on' : '') + '" data-do="select" aria-pressed="' + st.on + '">' + (st.on ? 'Done' : 'Select') + '</button></div>';
  function barIn(p) {
    const list = ticked(p), n = list.length, free = visible(p).filter((s) => !why(s)).length;
    return '<div class="vs-left"><p class="vs-sum" aria-live="polite"><b class="vs-n">' + plural(n, 'slab', 'slabs') + '</b>' +
      (n ? '<span class="vs-coins">worth <b>' + num(worth(list)) + '</b> coins</span>' : '<span class="vs-coins">Tap slabs to pick them</span>') + '</p>' +
      '<div class="vs-quick"><button class="btn link" data-vs="all"' + (n < free ? '' : ' disabled') + '>Select all</button>' +
      '<button class="btn link" data-vs="clear"' + (n ? '' : ' disabled') + '>Clear</button></div></div>' +
      '<div class="vs-go"><button class="btn" data-vs="market"' + (n ? '' : ' disabled') + '>List on the Market</button>' +
      '<button class="btn primary" data-vs="shop"' + (n ? '' : ' disabled') + '>Sell to the shop</button></div>';
  }
  const bar = (p) => (st.on && p.slabs.length ? '<div class="vs-bar" role="region" aria-label="Picked slabs">' + barIn(p) + '</div>' : '');
  /* The line after a sale or listing, shown once above the slabs. */
  function doneLine() {
    if (!st.done) return '';
    const h = '<p class="sell-done vs-done" role="status">' + st.done + '</p>';
    st.done = null;
    return h;
  }

  global.MosjesVaultPick = { on: () => st.on, toggle, off, tap, all, clear, ticked, why, worth, tile, mark, head, bar, barIn, doneLine,
    say: (html) => { st.done = html; } };
})(window);
