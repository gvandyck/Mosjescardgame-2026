/* Bench v2: the Slab Vault's "Show" row (Gandalf, 20 Dec 2026: "more options for sorting/filtering (wavey, fuzzy)").
   All, or one finish at a time (Common, Holo, Confetti, Wavey, Fuzzy: only the ones you have, each with its count), and a
   "10s only" toggle beside them. Remembered on this device, like the sort. Only "Your slabs": the showcase and the grader
   stay as they are. Select (js/app/vault-pick.js) works on what is shown.
   The search bar (js/app/coll-search.js, MosjesVaultSearch; Gandalf, 26 Dec) narrows it further; it is not remembered.
   MosjesVaultFilter.shown(slabs) = the slabs that pass; .on() = a filter is set; .bar(slabs) = the row; .tap(el) = a chip
   was tapped (true when it was one of ours). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.vault-filter';
  const FINS = ['normal', 'holo', 'confetti', 'wavey', 'dubbel'];   // dubbel = Fuzzy
  const finOf = (s) => s.finish || (s.holo ? 'holo' : 'normal');
  const isTen = (s) => +s.grade >= 10;
  let st = null;

  function get() {
    if (st) return st;
    st = { fin: '', ten: false };
    try { const o = JSON.parse(global.localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') st = { fin: FINS.indexOf(o.fin) >= 0 ? o.fin : '', ten: !!o.ten }; } catch (e) { /* private mode */ }
    return st;
  }
  function set(next) {
    st = Object.assign(get(), next);
    try { global.localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ }
  }
  /* A finish you no longer have counts as All, so the grid is never empty by a forgotten choice. */
  const finNow = (slabs) => { const f = get().fin; return f && slabs.some((s) => finOf(s) === f) ? f : ''; };
  const found = (s) => { const c = global.MosjesEngine.defs[s.cardId]; return !global.MosjesVaultSearch.now() || (!!c && global.MosjesVaultSearch.hit(c)); };
  const shown = (slabs) => { const f = finNow(slabs), ten = get().ten; return slabs.filter((s) => (!f || finOf(s) === f) && (!ten || isTen(s)) && found(s)); };
  const on = (slabs) => !!finNow(slabs) || get().ten;

  const chip = (attr, label, n, pressed) => '<button class="chip' + (pressed ? ' on' : '') + '" ' + attr + ' aria-pressed="' + pressed + '">' + label +
    ' <small class="vf-n">' + n + '</small></button>';
  function bar(slabs) {
    const f = finNow(slabs), names = global.MosjesCopies.NAMES, have = FINS.filter((x) => slabs.some((s) => finOf(s) === x));
    const tens = slabs.filter(isTen).length;
    if (have.length < 2 && !tens) return '';
    return '<div class="coll-sort vault-show" role="group" aria-label="Show"><span>Show</span>' +
      (have.length > 1 ? chip('data-fin=""', 'All', slabs.length, !f) + have.map((x) => chip('data-fin="' + x + '"', names[x], slabs.filter((s) => finOf(s) === x).length, f === x)).join('') : '') +
      (tens ? chip('data-ten', '10s only', tens, get().ten) : '') + '</div>';
  }
  /* A tap on the row: the new choice is kept; the caller draws the shelf again. */
  function tap(b) {
    if (b.dataset.fin != null) { set({ fin: b.dataset.fin }); return true; }
    if (b.hasAttribute('data-ten')) { set({ ten: !get().ten }); return true; }
    return false;
  }

  global.MosjesVaultFilter = { shown, on, bar, tap, finOf, FINS };
})(window);
