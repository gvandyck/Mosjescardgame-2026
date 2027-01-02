/* Bench v2 Market board, All cards: the filter state and which cards it shows (Gandalf, 20 Dec 2026, direction B).
   Every card is listed. Kind tab → subtype chip (→ tool row) → friend face → search → the Filters sheet (for sale as,
   works for, finish, slab grade, the grade the tiles price). Counts on a tab ignore the chips, so a tab never shows 0 by
   accident; counts on a chip ignore the other chips. Pure apart from `st`, the screen's one state object.
   The markup: js/app/market-all.js; the sheet: js/app/market-sheet.js. */
(function (global) {
  'use strict';
  const K = () => global.MosjesMarketKinds;
  const E = () => global.MosjesEngine;
  /* The kind tab a card stands under; 'hunt' = "Hunting for", the cards on your own list (js/app/track.js). */
  const inKind = (d, k) => k === 'all' || (k === 'hunt' ? !!(global.MosjesTrack && global.MosjesTrack.get(d.id)) : d.kind === k);
  const SHEET = { sale: 'any', works: 'any', finish: 'any', grade: 'any', show: 10 };
  const DEF = Object.assign({ kind: 'all', sub: '', tool: '', friend: '', q: '', sort: 'num' }, SHEET);
  const st = Object.assign({ shown: 0 }, DEF);
  const OPTS = {
    sale: [['any', 'Anything'], ['slab', 'Slab for sale'], ['loose', 'Loose for sale'], ['none', 'Not for sale']],
    works: [['any', 'Any card'], ['general', 'Any Mosje can use it'], ['set', 'Set card (one friend)']],
    finish: [['any', 'Any'], ['normal', 'Common'], ['holo', 'Holo'], ['woozy', 'Trippy'], ['grinna', 'Grinna'], ['confetti', 'Confetti'], ['wavey', 'Wavey'], ['dubbel', 'Fuzzy'], ['coderegen', 'Elite']],
    grade: [['any', 'Any'], ['9', '9 and up'], ['9.5', '9.5 and up'], ['10', 'Only 10']],
    show: [[10, 'Grade 10'], [9, 'Grade 9'], [8, 'Grade 8'], [6, 'Grade 6']]
  };
  const SORTS = [['num', 'Card number'], ['price-down', 'Price: high first'], ['price-up', 'Price: low first'], ['up', 'Biggest rise today'], ['down', 'Biggest drop today'], ['name', 'Name']];

  /* What is for sale per card: { slabs: [{ grade, finish }], loose: n, looseAt: lowest price, looseFin: [finish] }.
     stock = the Market's slabs (getStock), players = friends' listings (getBoard().players, never your own), loose = getStock().loose. */
  function forSale(stock, players, loose) {
    const ix = {}, at = (id) => ix[id] || (ix[id] = { slabs: [], loose: 0, looseAt: 0, looseFin: [] });
    (stock || []).forEach((o) => at(o.cardId).slabs.push({ grade: +o.grade, finish: o.finish || 'normal' }));
    (players || []).forEach((l) => {
      if (l.slab) return at(l.slab.cardId).slabs.push({ grade: +l.slab.grade, finish: l.slab.finish || 'normal' });
      const R = global.MosjesRawListing, e = at(R.cardIdOf(l));   // a raw card a player sells (21 Dec) counts as a loose card
      e.loose += 1; e.looseAt = e.looseAt ? Math.min(e.looseAt, l.price) : l.price; e.looseFin.push(R.finishOf(l));
    });
    (loose || []).forEach((x) => { const e = at(x.cardId); e.loose += x.count; e.looseAt = e.looseAt ? Math.min(e.looseAt, x.price) : x.price; e.looseFin.push(x.finish || 'normal'); });
    return ix;
  }
  const NONE = { slabs: [], loose: 0, looseAt: 0, looseFin: [] };
  const sub = (kind, id) => (K().SUBS[kind] || []).find((x) => x[0] === id);
  /* Does this card pass? skip: 'kind' (tab counts), 'sub' (chip counts), 'friend' (face counts). r = { d, c, s }. */
  function passes(r, skip, o) {
    o = o || st;
    const d = r.d, s = r.s || NONE;
    if (skip !== 'kind' && !inKind(d, o.kind)) return false;
    if (skip !== 'kind' && skip !== 'sub' && o.sub) {
      const x = sub(o.kind, o.sub);
      if (x && !x[2](d)) return false;
      const t = o.tool && o.sub === 'tool' && K().TOOLS.find((y) => y[0] === o.tool);
      if (t && !t[2](d)) return false;
    }
    if (skip !== 'friend' && o.friend && K().friends(d).indexOf(o.friend) < 0) return false;
    if (o.q && r.w.indexOf(o.q.toLowerCase()) < 0) return false;
    if (o.sale === 'slab' && !s.slabs.length) return false;
    if (o.sale === 'loose' && !s.loose) return false;
    if (o.sale === 'none' && (s.slabs.length || s.loose)) return false;
    if (o.works === 'set' && !K().isSet(d)) return false;
    if (o.works === 'general' && (d.kind === 'mosje' || K().isSet(d))) return false;
    const g = o.grade === 'any' ? 0 : +o.grade, f = o.finish === 'any' ? '' : o.finish;
    if (g || f) {
      const slab = s.slabs.some((x) => x.grade >= g && (!f || x.finish === f));
      if (!slab && !(!g && s.looseFin.indexOf(f) >= 0)) return false;
    }
    return true;
  }
  /* The rows the screen works with: board.cards joined with their definition, search words and what is for sale. */
  const rows = (cards, ix) => cards.map((c) => { const d = E().def(c.cardId); return d && { c, d, s: ix[c.cardId], w: K().words(d) }; }).filter(Boolean);
  const BY = {
    num: (a, b) => (a.d.number || 999) - (b.d.number || 999) || a.d.name.localeCompare(b.d.name),
    name: (a, b) => a.d.name.localeCompare(b.d.name) || String(a.d.epithet || '').localeCompare(String(b.d.epithet || '')),
    'price-down': (a, b) => b.c.sell - a.c.sell, 'price-up': (a, b) => a.c.sell - b.c.sell,
    up: (a, b) => b.c.change - a.c.change, down: (a, b) => a.c.change - b.c.change
  };
  /* On Tracked the ones you can get now come first. */
  const hit = (r) => (global.MosjesTrack.count(r.d.id) ? 1 : 0);
  function shown(all, o) {
    const list = all.filter((r) => passes(r, null, o)).sort(BY[(o || st).sort] || BY.num);
    return (o || st).kind === 'hunt' ? list.sort((a, b) => hit(b) - hit(a)) : list;
  }
  /* Filters from the sheet that are not at their start value (the number on the Filters button). */
  const sheetOn = (o) => Object.keys(SHEET).filter((k) => k !== 'show' && String((o || st)[k]) !== String(SHEET[k])).length;
  const label = (k, v) => ((OPTS[k] || []).find((x) => String(x[0]) === String(v)) || [])[1] || v;
  const reset = (keep) => { Object.assign(st, DEF, keep || {}); st.shown = 0; };

  global.MosjesMarketFilters = { st, DEF, SHEET, OPTS, SORTS, forSale, inKind, passes, rows, shown, sheetOn, label, reset };
})(window);
