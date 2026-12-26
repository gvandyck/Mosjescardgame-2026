/* Bench v2: which cards the filter chips show, and the second chip row, in the Collection and Edit deck (Gandalf, 15 Dec
   2026: "in deck builder, give me more filter/sort options, like sort on mosje type, substance"; 26 Dec: several at once,
   "Substance + energy"). The second row only shows when Mosjes or Piecies is chosen.
   Substance is in it as a Piecie subtype (Gandalf, 26 Dec) and has its own chip too, for every kind of card (collection.js FILTERS).
   One rule for all chips: you see the cards that are everything you picked. No such card exists (Energy and Snelle, Attack
   and Trick)? Then you see each group. A type only narrows its own kind: Energy + Mosjes + Digital = all Energy and the Digital Mosjes.
   Pure. The words are the ones on the card: a Mosje's type, a Piecie's subtype ("Tool · Pet" is a Tool and a Pet).
   MosjesCollFilter.types(cards, kinds) = the words to choose from ([] = no second row).
   .is(card, type) = does the card print this word? .bar(types, picked) = the row of chips (a tap: [data-cardtype]; '' = All).
   .toggle(list, x) = the list with x added or taken out. .pick(cards, kinds, types, substance) = the cards that fit. */
(function (global) {
  'use strict';
  const ORDER = ['Physical', 'Creative', 'Digital', 'Substance', 'Tool', 'Pet', 'Food', 'Gear', 'Attack', 'Trick'];
  const place = (t) => { const i = ORDER.indexOf(t); return i < 0 ? ORDER.length : i; };   // a new word goes last
  const words = (c) => (c.kind === 'mosje' ? [c.type] : c.kind === 'piecie' ? String(c.subtype || '').split(' · ') : []).filter(Boolean);
  const is = (c, type) => words(c).includes(type);
  const types = (cards, kinds) => [...new Set(cards.filter((c) => kinds.includes(c.kind)).flatMap(words))].sort((a, b) => place(a) - place(b));
  const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : list.concat(x));

  function ofKind(cards, kind, picked) {
    const mine = cards.filter((c) => c.kind === kind), want = picked.filter((t) => mine.some((c) => is(c, t)));
    const both = mine.filter((c) => want.every((t) => is(c, t)));
    return both.length ? both : mine.filter((c) => want.some((t) => is(c, t)));
  }
  function pick(cards, kinds, picked, substance) {
    const base = kinds.length ? kinds.flatMap((k) => ofKind(cards, k, picked)) : cards;
    if (!substance) return base;
    const both = base.filter((c) => c.substance);
    return both.length ? both : base.concat(cards.filter((c) => c.substance));
  }

  const chip = (t, on) => '<button class="chip' + (on ? ' on' : '') + '" data-cardtype="' + t + '" aria-pressed="' + on + '">' + (t || 'All') + '</button>';
  const bar = (list, now) => (list.length ? '<div class="coll-chips coll-types" role="group" aria-label="Type">' + chip('', !now.length) + list.map((t) => chip(t, now.includes(t))).join('') + '</div>' : '');

  global.MosjesCollFilter = { types, is, bar, toggle, pick };
})(window);
