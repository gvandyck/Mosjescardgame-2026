/* Bench v2: the second filter row in the Collection and Edit deck (Gandalf, 15 Dec 2026: "in deck builder, give me more
   filter/sort options, like sort on mosje type, substance"). It only shows when Mosjes or Piecies is chosen.
   Substance is not in it: that has its own chip, for every kind of card (collection.js FILTERS).
   Pure. The words are the ones on the card: a Mosje's type, a Piecie's subtype ("Tool · Pet" is a Tool and a Pet).
   MosjesCollFilter.types(cards, kind) = the words to choose from ([] = no second row).
   .is(card, type) = does the card print this word? .bar(types, now) = the row of chips (a tap: [data-cardtype]; '' = All). */
(function (global) {
  'use strict';
  const ORDER = ['Physical', 'Creative', 'Digital', 'Tool', 'Pet', 'Food', 'Gear', 'Attack', 'Trick'];
  const place = (t) => { const i = ORDER.indexOf(t); return i < 0 ? ORDER.length : i; };   // a new word goes last
  const words = (c) => (c.kind === 'mosje' ? [c.type] : c.kind === 'piecie' ? String(c.subtype || '').split(' · ') : []).filter(Boolean);
  const is = (c, type) => words(c).includes(type);
  const types = (cards, kind) => [...new Set(cards.filter((c) => c.kind === kind).flatMap(words))].filter((t) => t !== 'Substance').sort((a, b) => place(a) - place(b));
  const chip = (t, now) => '<button class="chip' + (t === now ? ' on' : '') + '" data-cardtype="' + t + '" aria-pressed="' + (t === now) + '">' + (t || 'All') + '</button>';
  const bar = (list, now) => (list.length ? '<div class="coll-chips coll-types" role="group" aria-label="Type">' + [''].concat(list).map((t) => chip(t, now)).join('') + '</div>' : '');

  global.MosjesCollFilter = { types, is, bar };
})(window);
