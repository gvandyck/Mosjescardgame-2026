/* Bench v2: the copy buttons in the Collection's card viewer (Gandalf, 19 Dec: with 192 copies the pop-up was a wall of
   "Copy 1 … Copy 192" taller than the screen). A few copies: one row of "Copy 2 ✦ · deck" buttons, as before.
   Many copies: their own scroll box, the useful ones first, in small groups: In your deck, Special finish, Plain.
   The buttons there are just the copy's number and its finish marks; the group says the rest (aria-label says all of it).
   MosjesCopyList.markup(list, i, inDeck) → html; data-copy is the copy's own index, so every action stays the same. */
(function (global) {
  'use strict';
  const MARK = { holo: ' ✦', confetti: ' ✦✦', wavey: ' ✦✦✦', dubbel: ' ✦✦✦✦' };
  const NAME = { holo: 'Holo', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const RANK = { dubbel: 4, wavey: 3, confetti: 2, holo: 1 };
  const MANY = 9;   // from 9 copies on, the groups

  function chip(s, n, i, deck, short) {
    const fin = s.finish || 'normal';
    const label = 'Copy ' + (n + 1) + (NAME[fin] ? ', ' + NAME[fin] : '') + (deck ? ', in your deck' : '');
    return '<button class="chip' + (n === i ? ' on' : '') + (deck ? ' in-deck' : '') + '" data-copy="' + n + '" aria-pressed="' + (n === i) +
      '" aria-label="' + label + '">' + (short ? '' : 'Copy ') + (n + 1) + (MARK[fin] || '') + (deck && !short ? ' · deck' : '') + '</button>';
  }
  function markup(list, i, inDeck) {
    if (list.length < 2) return '';
    const all = list.map((s, n) => ({ s, n, deck: !!inDeck(s), rank: RANK[s.finish] || 0 }));
    if (list.length < MANY) {
      return '<div class="cond-copies" role="group" aria-label="Your copies">' + all.map((x) => chip(x.s, x.n, i, x.deck, false)).join('') + '</div>';
    }
    const best = (a, b) => b.rank - a.rank || a.n - b.n;
    const groups = [
      ['In your deck', all.filter((x) => x.deck).sort(best)],
      ['Special finish', all.filter((x) => !x.deck && x.rank).sort(best)],
      ['Plain', all.filter((x) => !x.deck && !x.rank)],
    ].filter((g) => g[1].length);
    return '<div class="cond-copies cc-many" role="group" aria-label="Your ' + list.length + ' copies">' + groups.map((g) =>
      '<p class="cc-h">' + g[0] + ' <span>' + g[1].length + '</span></p><div class="cc-row">' +
      g[1].map((x) => chip(x.s, x.n, i, x.deck, true)).join('') + '</div>').join('') + '</div>';
  }
  /* Keep the box where it was after a redraw; the first time, scroll the picked copy into the box (never the page). */
  function keep(box, top) {
    if (!box) return;
    if (top != null) { box.scrollTop = top; return; }
    const on = box.querySelector('.chip.on');
    if (on && (on.offsetTop + on.offsetHeight > box.clientHeight)) box.scrollTop = on.offsetTop - box.clientHeight / 2;
  }
  global.MosjesCopyList = { markup, keep };
})(window);
