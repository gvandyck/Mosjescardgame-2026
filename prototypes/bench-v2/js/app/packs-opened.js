/* Bench v2: how many packs a player has opened (Gandalf, 7 Dec 2026). Saved in p.stats.packsOpened; Store.open adds 1.
   Packs from before that day were never written down, so they are counted once from the cards still owned (his pick):
   a copy's uid holds the moment it became yours (js/app/copies.js), and the cards of one pack share that moment.
   Can be a bit low (a pack whose cards are all sold or slabbed leaves no trace), never made up.
   MosjesPacksOpened: of(p), fromCards(p), ensure(p) (in a changeMe). No DOM, no save: the unit test loads it in a vm. */
(function (global) {
  'use strict';
  const PACK_MAX = 5;      // cards in the biggest pack (data/packs.json)
  const STARTER = 30;      // cards in a starter deck
  const SAME_MS = 150;     // cards of one pack are made within a few ms of each other; two openings are seconds apart

  const momentOf = (uid) => (/^c[0-9a-z]{14}$/.test(uid || '') ? parseInt(uid.slice(1, 9), 36) : null);

  function fromCards(p) {
    const times = Object.values((p && p.copies) || {}).flat().map((c) => momentOf(c && c.uid)).filter(Boolean).sort((a, b) => a - b);
    const groups = [];
    times.forEach((t) => {
      const g = groups[groups.length - 1];
      if (g && t - g.last <= SAME_MS) { g.n += 1; g.last = t; } else groups.push({ first: t, last: t, n: 1 });
    });
    const picked = p && p.starterDeck && p.starterDeck.at;
    return groups.reduce((sum, g) => {
      if (picked && Math.abs(g.first - picked) <= 1000) return sum;   // the starter deck is not a pack
      // A bigger group than a pack: cards from before 2 Dec got their uid all at once, the starter deck among them.
      if (g.n > PACK_MAX) return sum + Math.round(Math.max(0, g.n - STARTER) / PACK_MAX);
      return sum + 1;
    }, 0);
  }

  const saved = (p) => { const n = p && p.stats && p.stats.packsOpened; return Number.isInteger(n) && n >= 0 ? n : null; };
  const of = (p) => (saved(p) != null ? saved(p) : fromCards(p));
  /* Write the old count down once, so selling cards later does not lower it. Returns true when it wrote. */
  function ensure(p) {
    if (saved(p) != null) return false;
    p.stats = Object.assign({}, p.stats, { packsOpened: fromCards(p) });
    return true;
  }

  global.MosjesPacksOpened = { of, fromCards, ensure, has: (p) => saved(p) != null };
})(globalThis);
