/* Bench v2: the search bar in the Collection, Edit deck and Sell cards (Gandalf, 26 Dec 2026: "add a searchbar for card
   names or texts"). It looks and searches like the Market's (js/app/market-all.js, the words are MosjesMarketKinds.words).
   Every word you type must be on the card, in any order; accents and capitals don't matter.
   MosjesCollSearch.bar() = the box. .hit(card) = does it fit? .nameFirst(cards) = hits in the name before hits in the text.
   .now() / .clear() = what is typed. .listen(el, redraw) = redraw() after typing. .hold(el) = call before a redraw of the
   whole page, and the function it gives after it: the cursor stays in the box.
   MosjesVaultSearch = the same bar with its own words, for "Your slabs" in the Slab Vault (js/app/vault-filter.js);
   MosjesCaseSearch = the same for Choose slabs on the Profile (js/app/case-ui.js). .slabs(list) = slabs, name hits first. */
(function (global) {
  'use strict';
  const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esc = (s) => global.Shell.esc(s);
  const known = {};   // card id → its words, made once
  const text = (c) => known[c.id] || (known[c.id] = plain(global.MosjesMarketKinds.words(c)));
  const all = (words, s) => words.every((w) => s.includes(w));
  const box = (el) => el.querySelector('[data-coll-q]');

  function make() {
    let q = '';
    const parts = () => plain(q).split(/\s+/).filter(Boolean);

    const hit = (c) => all(parts(), text(c));
    const nameHits = (cards) => { const words = parts(); return new Set(cards.filter((c) => all(words, plain(c.name + ' ' + (c.epithet || '')))).map((c) => c.id)); };
    function nameFirst(cards) {
      if (!parts().length) return cards;
      const named = nameHits(cards);
      return cards.filter((c) => named.has(c.id)).concat(cards.filter((c) => !named.has(c.id)));
    }
    const bar = () => '<label class="mk-search coll-search"><span aria-hidden="true">⌕</span><input type="search" data-coll-q value="' + esc(q) +
      '" placeholder="Search names and texts" aria-label="Search card names and texts" autocomplete="off"></label>';

    function slabs(list) {
      if (!parts().length) return list;
      const named = nameHits(list.map((s) => global.MosjesEngine.def(s.cardId)));
      return list.filter((s) => named.has(s.cardId)).concat(list.filter((s) => !named.has(s.cardId)));
    }
    function listen(el, redraw) {
      let typing = null;
      el.oninput = (ev) => {
        if (!ev.target.matches('[data-coll-q]')) return;
        q = ev.target.value.trim();
        clearTimeout(typing);
        typing = setTimeout(() => { if (box(el) === ev.target) redraw(); }, 150);   // not on another page's box
      };
    }
    function hold(el) {
      const was = box(el);
      if (!was || document.activeElement !== was) return () => {};
      const { value, selectionStart: a, selectionEnd: b } = was;
      return () => { const i = box(el); if (i) { i.value = value; i.focus({ preventScroll: true }); i.setSelectionRange(a, b); } };
    }

    return { bar, hit, nameFirst, slabs, now: () => q, clear: () => { q = ''; }, listen, hold };
  }

  global.MosjesCollSearch = make();
  global.MosjesVaultSearch = make();
  global.MosjesCaseSearch = make();
  global.MosjesHuntSearch = make();    // "Hunting for": Choose cards (js/app/hunt-ui.js)
  global.MosjesTradeSearch = make();   // every slab picker of the Market (js/app/slab-tools.js)
})(window);
