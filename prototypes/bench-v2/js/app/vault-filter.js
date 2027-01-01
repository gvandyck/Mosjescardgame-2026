/* Bench v2: the Slab Vault's "Show" row (Gandalf, 20 Dec 2026: "more options for sorting/filtering (wavey, fuzzy)").
   All, or one finish at a time (Common, Holo, Confetti, Wavey, Fuzzy: only the ones you have, each with its count), and a
   "10s only" toggle beside them. Remembered on this device, like the sort. Select (js/app/vault-pick.js) works on what is shown.
   Above it the Category row (Gandalf, 26 Dec: "click on a category and ONLY show mosjes"): All, or one kind of card
   (Mosjes, Piecies, Places, Snelle, Energy: only the ones you have). It works together with the Show row.
   The search bar (js/app/coll-search.js, MosjesVaultSearch; Gandalf, 26 Dec) narrows it further; it is not remembered.
   MosjesVaultFilter.shown(slabs) = the slabs that pass; .on() = a filter is set; .bar(slabs) = both rows; .tap(el) = a chip
   was tapped (true when it was one of ours); .CHIPS = their selector, .again(el) = the selector of the same chip after a redraw.
   MosjesCaseFilter = the same rows for Choose slabs on the Profile (js/app/case-ui.js; Gandalf, 26 Dec: "exact same
   filter/sorts"), with its own choice, not remembered: .clear(). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.vault-filter';
  const FINS = ['normal', 'holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen'];   // dubbel = Fuzzy
  const KINDS = [['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['place', 'Places'], ['snelle', 'Snelle'], ['energy', 'Energy']];   // the Collection's order
  const kindOf = (s) => (global.MosjesEngine.defs[s.cardId] || {}).kind;
  const finOf = (s) => s.finish || (s.holo ? 'holo' : 'normal');
  const isTen = (s) => +s.grade >= 10;
  const CHIPS = '.vault-show [data-kind], .vault-show [data-fin], .vault-show [data-ten]';
  const again = (b) => '.vault-show ' + (b.dataset.kind != null ? '[data-kind="' + b.dataset.kind + '"]' : b.dataset.fin != null ? '[data-fin="' + b.dataset.fin + '"]' : '[data-ten]');

  /* key: where it is remembered ('' = nowhere); search(): its search bar. */
  function make(key, search) {
    let st = null;
    function get() {
      if (st) return st;
      st = { fin: '', ten: false, kind: '' };
      if (key) try { const o = JSON.parse(global.localStorage.getItem(key) || 'null'); if (o && typeof o === 'object') st = { fin: FINS.indexOf(o.fin) >= 0 ? o.fin : '', ten: !!o.ten, kind: KINDS.some((k) => k[0] === o.kind) ? o.kind : '' }; } catch (e) { /* private mode */ }
      return st;
    }
    function set(next) {
      st = Object.assign(get(), next);
      if (key) try { global.localStorage.setItem(key, JSON.stringify(st)); } catch (e) { /* private mode */ }
    }
    /* A finish or kind you no longer have counts as All, so the grid is never empty by a forgotten choice. */
    const finNow = (slabs) => { const f = get().fin; return f && slabs.some((s) => finOf(s) === f) ? f : ''; };
    const kindNow = (slabs) => { const k = get().kind; return k && slabs.some((s) => kindOf(s) === k) ? k : ''; };
    const found = (s) => { const c = global.MosjesEngine.defs[s.cardId]; return !search().now() || (!!c && search().hit(c)); };
    const shown = (slabs) => { const f = finNow(slabs), k = kindNow(slabs), ten = get().ten; return slabs.filter((s) => (!k || kindOf(s) === k) && (!f || finOf(s) === f) && (!ten || isTen(s)) && found(s)); };
    const on = (slabs) => !!finNow(slabs) || !!kindNow(slabs) || get().ten;

    const chip = (attr, label, n, pressed) => '<button class="chip' + (pressed ? ' on' : '') + '" ' + attr + ' aria-pressed="' + pressed + '">' + label +
      ' <small class="vf-n">' + n + '</small></button>';
    function kinds(slabs) {
      const k = kindNow(slabs), have = KINDS.filter((x) => slabs.some((s) => kindOf(s) === x[0]));
      if (have.length < 2) return '';
      return '<div class="coll-sort vault-show vault-kinds" role="group" aria-label="Category"><span>Cards</span>' + chip('data-kind=""', 'All', slabs.length, !k) +
        have.map((x) => chip('data-kind="' + x[0] + '"', x[1], slabs.filter((s) => kindOf(s) === x[0]).length, k === x[0])).join('') + '</div>';
    }
    const bar = (slabs) => kinds(slabs) + show(slabs);
    function show(slabs) {
      const f = finNow(slabs), names = global.MosjesCopies.NAMES, have = FINS.filter((x) => slabs.some((s) => finOf(s) === x));
      const tens = slabs.filter(isTen).length;
      if (have.length < 2 && !tens) return '';
      return '<div class="coll-sort vault-show" role="group" aria-label="Show"><span>Show</span>' +
        (have.length > 1 ? chip('data-fin=""', 'All', slabs.length, !f) + have.map((x) => chip('data-fin="' + x + '"', names[x], slabs.filter((s) => finOf(s) === x).length, f === x)).join('') : '') +
        (tens ? chip('data-ten', '10s only', tens, get().ten) : '') + '</div>';
    }
    /* A tap on the row: the new choice is kept; the caller draws the shelf again. */
    function tap(b) {
      if (b.dataset.kind != null) { set({ kind: b.dataset.kind }); return true; }
      if (b.dataset.fin != null) { set({ fin: b.dataset.fin }); return true; }
      if (b.hasAttribute('data-ten')) { set({ ten: !get().ten }); return true; }
      return false;
    }

    return { shown, on, bar, tap, clear: () => set({ fin: '', ten: false, kind: '' }), again, CHIPS, finOf, FINS };
  }

  global.MosjesVaultFilter = make(KEY, () => global.MosjesVaultSearch);
  global.MosjesCaseFilter = make('', () => global.MosjesCaseSearch);
  global.MosjesTradeFilter = make('', () => global.MosjesTradeSearch);   // every slab picker of the Market (js/app/slab-tools.js)
})(window);
