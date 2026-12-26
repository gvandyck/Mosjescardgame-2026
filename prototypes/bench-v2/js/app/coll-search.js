/* Bench v2: the search bar in the Collection, Edit deck and Sell cards (Gandalf, 26 Dec 2026: "add a searchbar for card
   names or texts"). It looks and searches like the Market's (js/app/market-all.js, the words are MosjesMarketKinds.words).
   Every word you type must be on the card, in any order; accents and capitals don't matter.
   MosjesCollSearch.bar() = the box. .hit(card) = does it fit? .nameFirst(cards) = hits in the name before hits in the text.
   .now() / .clear() = what is typed. .listen(el, redraw) = redraw() after typing. .hold(el) = call before a redraw of the
   whole page, and the function it gives after it: the cursor stays in the box. */
(function (global) {
  'use strict';
  const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esc = (s) => global.Shell.esc(s);
  let q = '';
  const known = {};   // card id → its words, made once
  const text = (c) => known[c.id] || (known[c.id] = plain(global.MosjesMarketKinds.words(c)));
  const parts = () => plain(q).split(/\s+/).filter(Boolean);
  const all = (words, s) => words.every((w) => s.includes(w));

  const hit = (c) => all(parts(), text(c));
  function nameFirst(cards) {
    const words = parts();
    if (!words.length) return cards;
    const named = (c) => all(words, plain(c.name + ' ' + (c.epithet || '')));
    return cards.filter(named).concat(cards.filter((c) => !named(c)));
  }
  const bar = () => '<label class="mk-search coll-search"><span aria-hidden="true">⌕</span><input type="search" data-coll-q value="' + esc(q) +
    '" placeholder="Search names and texts" aria-label="Search card names and texts" autocomplete="off"></label>';

  const box = (el) => el.querySelector('[data-coll-q]');
  function listen(el, redraw) {
    let typing = null;
    el.oninput = (ev) => {
      if (!ev.target.matches('[data-coll-q]')) return;
      q = ev.target.value.trim();
      clearTimeout(typing);
      typing = setTimeout(() => { if (box(el)) redraw(); }, 150);
    };
  }
  function hold(el) {
    const was = box(el);
    if (!was || document.activeElement !== was) return () => {};
    const { value, selectionStart: a, selectionEnd: b } = was;
    return () => { const i = box(el); if (i) { i.value = value; i.focus({ preventScroll: true }); i.setSelectionRange(a, b); } };
  }

  global.MosjesCollSearch = { bar, hit, nameFirst, now: () => q, clear: () => { q = ''; }, listen, hold };
})(window);
