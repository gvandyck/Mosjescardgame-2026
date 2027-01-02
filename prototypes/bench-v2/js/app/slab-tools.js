/* Bench v2: the Vault's own search, sort and filters on top of every slab picker of the Market (Gandalf, 30 Dec 2026: "I want
   our usual sorting from our Vault sorting/filtering on top"): the trade screen, Sell or trade, Daggoe's picker.
   One picker is open at a time, so they share one choice; .reset() when a picker opens.
   MosjesSlabTools.bar(slabs) = the rows (nothing for one slab), .list(slabs) = what they show, in order, .tap(el) = a chip was
   tapped (true when it was one of ours), .again(el) = the selector of that chip after a redraw, .search = the search bar's own. */
(function (global) {
  'use strict';
  const CS = () => global.MosjesCollSort, VF = () => global.MosjesTradeFilter, VS = () => global.MosjesTradeSearch;
  let sort = { key: 'new', turned: false };
  const reset = () => { sort = { key: 'new', turned: false }; VF().clear(); VS().clear(); };
  const bar = (slabs) => (slabs.length < 2 ? '' : '<div class="st-tools">' + VS().bar() + CS().bar(CS().VAULT_SORTS, sort.key, sort.turned) + VF().bar(slabs) + '</div>');
  const list = (slabs) => (slabs.length < 2 ? slabs : VS().slabs(CS().orderSlabs(VF().shown(slabs), sort.key, sort.turned)));
  function tap(b) {
    if (b.dataset.sort) { sort = { key: b.dataset.sort, turned: CS().next(b.dataset.sort, sort.key, sort.turned) }; return true; }
    return !!b.closest('.vault-show') && VF().tap(b);
  }
  const again = (b) => (b.dataset.sort ? '.st-tools [data-sort="' + b.dataset.sort + '"]' : VF().again(b));
  global.MosjesSlabTools = { reset, bar, list, tap, again, search: { listen: (el, fn) => VS().listen(el, fn), hold: (el) => VS().hold(el) } };
})(window);
