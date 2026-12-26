/* Bench v2: the Collection's sort (Gandalf, 6 Dec 2026: "sort on value" and "sort on rarity, Holo > rare > uncommon etc").
   Pure: cards + player in, a new ordered list out. Cards you don't own always go last, in card-number order.
   - number: the card number (#001 first), the old order.
   - value:  your best copy's worth (js/app/profile-worth.js: what the shop pays now), highest first.
   - rarity: your best copy's finish first (Wavey > Confetti > Holo > Common), then the card that is hardest to pull.
   A second tap on the chosen sort turns it round (Gandalf, 7 Dec): # goes last card first (missing cards in their places),
   Value and Rarity go low first. Ties stay in card-number order.
   - name:   A to Z, two cards with one name by their title (the Collection and Edit deck; Gandalf, 15 Dec). Turned: Z to A.
   The Slab Vault sorts its slabs with the same chips (Gandalf, 8 Dec), plus Grade (highest first), and New (newest
   first, its order from before, where it starts). Ties stay in card-number order, then the newest slab first.
   Only the Slab Vault also has Name (A to Z) and Category (Mosjes, Piecies, Places, Snelle, Energy; A to Z within; Gandalf, 26 Dec).
   MosjesCollSort.SORTS = [[key, label]] (.CARD_SORTS: with Name), .order(cards, p, key, turned), .flips(key).
   .SLAB_SORTS, .orderSlabs(slabs, key, turned). .next(key, now, turned) = does this tap turn the order round?
   .bar(sorts, now, turned) = the row of chips (a tap: [data-sort]). */
(function (global) {
  'use strict';
  const SORTS = [['number', '#'], ['value', 'Value'], ['rarity', 'Rarity']];
  const CARD_SORTS = [...SORTS, ['name', 'Name']];
  /* The harder a card is to pull, the higher it ranks (its pull weight, js/market/card-values.js). */
  const foilOnly = (id) => !!(((global.MOSJES_DECK || {}).cards || []).find((c) => c.id === id) || {}).foilOnly;
  const pullRank = (id) => { const v = (global.MosjesCardValues || {})[id]; return v && !foilOnly(id) ? -v.weight : 0; };   // a foil-only card is the hardest of all
  /* No loose copy: the slab (or the card at the grader) stands for it. */
  const cased = (p, id) => (global.MosjesCopies.list(p, id).length ? null : global.MosjesOwned.cased(p, id));
  const bestFinish = (p, id) => { const x = cased(p, id); return x ? x.finish : global.MosjesCopies.best(p, id); };
  const finRank = (p, id) => global.MosjesCopies.rank(id, bestFinish(p, id));   // the ladder (js/app/copies.js)
  const worth = (p, id) => {
    const W = global.MosjesWorth, x = cased(p, id);
    if (!W) return 0;
    return x && x.slab ? W.slabNow(x.slab) : W.copy(id, global.MosjesCopies.bestCopy(p, id) || bestFinish(p, id));
  };
  const KEYS = {
    value: (p, c) => [worth(p, c.id), pullRank(c.id)],
    rarity: (p, c) => [finRank(p, c.id), pullRank(c.id), worth(p, c.id)]
  };

  /* The same three for slabs: each one is its own copy, with its own finish and worth. */
  const SLAB_SORTS = [['new', 'New'], ...SORTS, ['grade', 'Grade'], ['no', 'No.']];   // No.: the numbered 10s, No. 1 first (Gandalf, 22 Dec)
  /* The Slab Vault's own list. Finish was one too (20 Dec) and is gone again (Gandalf, 21 Dec: "remove finish, since
     grading is kind of the same"); orderSlabs still knows it. */
  const VAULT_SORTS = [...SLAB_SORTS, ['name', 'Name'], ['category', 'Category']];
  const CATEGORIES = ['mosje', 'piecie', 'place', 'snelle', 'energy'];   // the Collection's filter order
  const abc = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
  const byName = (a, b) => abc(a.name || '', b.name || '') || abc(a.epithet || '', b.epithet || '');
  const FIN_ORDER = ['normal', 'holo', 'confetti', 'wavey', 'dubbel'];
  const slabFinish = (s) => s.finish || (s.holo ? 'holo' : 'normal');
  const slabRank = (s) => global.MosjesCopies.rank(s.cardId, slabFinish(s));
  const slabWorth = (s) => (global.MosjesWorth ? global.MosjesWorth.slabNow(s) : 0);   // the Sell price now (20 Dec)
  const SLAB_KEYS = {
    value: (s) => [slabWorth(s), pullRank(s.cardId)],
    rarity: (s) => [slabRank(s), pullRank(s.cardId), slabWorth(s)],
    grade: (s) => [+s.grade || 0, slabRank(s), slabWorth(s)],
    finish: (s) => [FIN_ORDER.indexOf(slabFinish(s)), slabWorth(s)]
  };
  /* Highest first (turned: lowest first); 0 = a tie. */
  function compare(sa, sb, turned) {
    for (let i = 0; i < sa.length; i++) if (sb[i] !== sa[i]) return (turned ? -1 : 1) * (sb[i] - sa[i]);
    return 0;
  }

  function orderSlabs(slabs, key, turned) {
    const k = SLAB_KEYS[key], dir = turned ? -1 : 1;
    const cardOf = (s) => ((global.MOSJES_DECK || {}).cards || []).find((c) => c.id === s.cardId) || {};
    const num = (s) => cardOf(s).number || 0;
    const newest = (a, b) => (b.at || 0) - (a.at || 0);
    if (key === 'number') return slabs.slice().sort((a, b) => dir * (num(a) - num(b)) || newest(a, b));
    if (key === 'name' || key === 'category') {
      const cards = new Map(slabs.map((s) => [s, cardOf(s)])), cat = (s) => (key === 'category' ? CATEGORIES.indexOf(cards.get(s).kind) : 0);
      const names = (a, b) => byName(cards.get(a), cards.get(b));
      return slabs.slice().sort((a, b) => dir * (cat(a) - cat(b)) || (key === 'name' ? dir : 1) * names(a, b) || num(a) - num(b) || newest(a, b));
    }
    if (key === 'no') {   // numbered slabs by their No. (1 first; turned: highest first), the rest after them, newest first
      const no = (s) => (s.topper && +s.topper.no) || 0;
      return slabs.slice().sort((a, b) => !!no(b) - !!no(a) || dir * (no(a) - no(b)) || newest(a, b));
    }
    if (!k) return slabs.slice().sort((a, b) => dir * newest(a, b));
    const score = new Map(slabs.map((s) => [s, k(s)]));
    return slabs.slice().sort((a, b) => compare(score.get(a), score.get(b), turned) || num(a) - num(b) || newest(a, b));
  }

  const flips = (key) => key === 'number' || key === 'no' || key === 'new' || key === 'name' || key === 'category' || !!KEYS[key] || !!SLAB_KEYS[key];
  const next = (key, now, turned) => key === now && flips(key) && !turned;
  /* The arrow on the chosen chip: # starts low first, Name with A, Category with Mosjes, the others high (New: newest) first. */
  function arrow(key, turned) {
    const low = (key === 'number' || key === 'no' || key === 'name' || key === 'category') !== !!turned;
    const says = key === 'new' ? ['oldest first', 'newest first'] : key === 'name' ? ['A to Z', 'Z to A'] : key === 'category' ? ['Mosjes first', 'Mosjes last'] : ['low first', 'high first'];
    return ' <i class="sort-dir" role="img" aria-label="' + says[low ? 0 : 1] + '">' + (low ? '↑' : '↓') + '</i>';
  }
  const bar = (sorts, now, turned) => '<div class="coll-sort" role="group" aria-label="Sort"><span>Sort</span>' + sorts.map(([k, label]) =>
    '<button class="chip' + (k === now ? ' on' : '') + '" data-sort="' + k + '" aria-pressed="' + (k === now) + '"' + (k === 'number' ? ' aria-label="Sort by card number"' : '') + '>' +
    label + (k === now && flips(k) ? arrow(k, turned) : '') + '</button>').join('') + '</div>';

  function order(cards, p, key, turned) {
    const k = KEYS[key];
    const own = (c) => global.MosjesOwned.has(p, c.id);
    const num = (c) => c.number || 0;
    if (key === 'name') {
      return cards.slice().sort((a, b) => !!own(b) - !!own(a) ||
        (own(a) ? (turned ? -1 : 1) * byName(a, b) : 0) || num(a) - num(b));
    }
    if (!k) return turned ? cards.slice().sort((a, b) => num(b) - num(a)) : cards.slice();
    const score = {};
    cards.forEach((c) => { score[c.id] = own(c) ? k(p, c) : null; });
    return cards.slice().sort((a, b) => {
      const sa = score[a.id], sb = score[b.id];
      if (!sa || !sb) return (sa ? -1 : sb ? 1 : 0) || num(a) - num(b);
      return compare(sa, sb, turned) || num(a) - num(b);
    });
  }

  global.MosjesCollSort = { SORTS, CARD_SORTS, SLAB_SORTS, VAULT_SORTS, order, orderSlabs, pullRank, flips, next, bar };
})(window);
