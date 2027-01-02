/* Bench v2 Trofeeënkast: which tier of each trophy a player has reached (docs/coin-sinks/PLAN.md phase 3 and Gandalf's
   answers of 8 Dec). 0 = none, 1 Brons, 2 Zilver, 3 Goud. Numbers in js/app/sinks-config.js. Pure.
   - packs, wins (Vs bot + Auto battle), graded, tycoon (coins from sales to the shop),
     casino-won and casino-lost (coins won and lost in the ObbyCasino, Gandalf 29 Dec): a number.
   - collection: every card (any version) / every card as a Holo / every card as a Confetti.
   - toptier: you have a Top Tier card as Holo / Confetti / Wavey.
   - set-<friend>: a grade 10 slab of every Mosje of that friend: any / all shiny / all Confetti or better /
     all Wavey or better (Platina, tier 4: Gandalf 20 Dec; the casino ones have it too, 29 Dec). */
(function (g) {
  'use strict';
  const C = () => g.MosjesSinks.flex.trophies;
  const finishOf = (s) => s.finish || (s.holo ? 'holo' : 'normal');
  const cards = () => ((g.MOSJES_DECK && g.MOSJES_DECK.cards) || []).filter((c) => !c.altOf);   // without the Alt Arts (29 Dec 2026): nobody loses a trophy they have
  const NUMBERS = {
    packs: (p) => g.MosjesPacksOpened.of(p),
    wins: (p) => ((p.stats && p.stats.wins) || 0) + ((p.stats && p.stats.auto && p.stats.auto.wins) || 0),
    graded: (p) => g.MosjesTrophyCount.graded(p),
    tycoon: (p) => (p.stats && p.stats.salesCoins) || 0,
    'casino-won': (p) => g.MosjesTrophyCount.casino(p).won,
    'casino-lost': (p) => g.MosjesTrophyCount.casino(p).lost
  };
  const SHINE = [() => true, (f) => f !== 'normal', (f) => f !== 'normal' && f !== 'holo', (f) => f === 'wavey' || f === 'dubbel' || f === 'coderegen'];
  const TOP = { holo: 1, confetti: 2, wavey: 3 };

  /* The highest tier a trophy has: 4 (Platina) for a set, for a number as many as it has steps, 3 (Goud) for the rest. */
  const top = (id) => (String(id).indexOf('set-') === 0 ? 4 : (C().at[id] || [1, 2, 3]).length);
  const ids = () => ['packs', 'wins', 'graded', 'collection', 'toptier', 'tycoon', 'casino-won', 'casino-lost']
    .concat(Object.keys(C().friends).map((f) => 'set-' + f));

  /* Every card you have, with its finish: loose copies, slabs and cards at the grader. */
  function holdings(p) {
    const out = [];
    Object.keys(p.copies || {}).forEach((id) => (p.copies[id] || []).forEach((c) => out.push({ cardId: id, finish: c.finish || 'normal' })));
    const away = ((p.slabVault && p.slabVault.grading) || []).map((x) => x.slab).filter(Boolean);
    (p.slabs || []).concat(away).forEach((s) => out.push({ cardId: s.cardId, finish: finishOf(s) }));
    return out;
  }

  /* The cards one tier asks for: [{ cardId, have }]. null = a trophy that counts a number. Top Tier: any one of them is enough. */
  function needs(p, id, tier) {
    const t = tier - 1;
    if (NUMBERS[id]) return null;
    if (id === 'collection') {
      const want = [null, 'holo', 'confetti'][t];
      const got = new Set(holdings(p).filter((x) => !want || x.finish === want).map((x) => x.cardId));
      return cards().map((c) => ({ cardId: c.id, have: got.has(c.id) || (!want && (p.collection || {})[c.id] > 0) }));
    }
    if (id === 'toptier') {
      const mine = holdings(p);
      return g.MosjesMarketConfig.topTier.cards.map((c) => ({ cardId: c, have: mine.some((x) => x.cardId === c && (TOP[x.finish] || 0) >= tier) }));
    }
    const mosjes = C().friends[id.replace(/^set-/, '')] || [];
    const tens = (p.slabs || []).filter((s) => +s.grade === 10 && SHINE[t](finishOf(s)));   // at the grader: the grade is still secret
    return mosjes.map((m) => ({ cardId: m, have: tens.some((s) => s.cardId === m) }));
  }

  /* { have, need } toward one tier (1 to top(id)), for the screens' progress bars. */
  function progress(p, id, tier) {
    const list = needs(p, id, tier);
    if (!list) { const need = C().at[id][tier - 1]; return { have: Math.min(NUMBERS[id](p), need), need }; }
    const have = list.filter((x) => x.have).length;
    return id === 'toptier' ? { have: have ? 1 : 0, need: 1 } : { have, need: list.length || 1 };
  }

  /* The highest tier reached right now. */
  function reached(p, id) {
    for (let tier = top(id); tier > 0; tier--) {
      const x = progress(p, id, tier);
      if (x.need > 0 && x.have >= x.need) return tier;
    }
    return 0;
  }

  g.MosjesTrophyRules = { ids, top, needs, progress, reached };
})(typeof window !== 'undefined' ? window : globalThis);
