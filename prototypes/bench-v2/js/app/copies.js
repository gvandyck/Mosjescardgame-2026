/* Bench v2: every card you own is a COPY with its own finish and condition (design package 30 Nov 2026,
   docs/design/card-face-final; Gandalf's answers in BUILD-DECISIONS.md).
   Save: p.copies = { cardId: [{ finish: 'normal'|'holo'|'confetti'|'wavey'|'dubbel', scores: { centering, corners, surface, print } }] }.
   p.collection = { cardId: count } stays as the count of those copies (many screens read it); only change
   copies through add/take/sync here, so the two never drift.
   The condition (four part scores, one mark per flaw; grade = lowest part, +0.5 if the other three are higher, see gradeOf) is rolled once, when the copy becomes yours.
   2 Dec: every copy has a fixed uid (the deck stores those, js/app/deck.js); old saves get them through ids(p). */
(function (global) {
  'use strict';
  const FINISHES = ['normal', 'holo', 'woozy', 'grinna', 'confetti', 'wavey', 'coderegen', 'dubbel'];
  /* What a player reads (Gandalf, 7 Dec: every card comes in every version; the plain copy is "Common"). */
  /* 'dubbel' is shown as "Fuzzy" (renamed from "Dubbel zien", 8 Dec); saves and the online rules keep the id. */
  const NAMES = { normal: 'Common', holo: 'Holo', woozy: 'Trippy', grinna: 'Grinna', coderegen: 'Elite', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const FINISH_RANK = { normal: 0, holo: 1, woozy: 2, grinna: 3, confetti: 4, wavey: 5, coderegen: 5.5, dubbel: 6 };   // Fuzzy is the top foil (Gandalf, 7 Dec)
  /* The whole ladder (Gandalf, 7 Dec): Common, Holo, Confetti, Wavey, Fuzzy (substance cards only), and above those the
     Holo, Confetti and Wavey of a foil-only card, each a tier of its own. For sorting and reveal order. */
  const foilOnly = (id) => !!(((global.MOSJES_DECK || {}).cards || []).find((c) => c.id === id) || {}).foilOnly;
  const rank = (cardId, finish) => (FINISH_RANK[finish] || 0) + (FINISH_RANK[finish] && foilOnly(cardId) ? FINISH_RANK.dubbel : 0);
  /* Does a slab for sale match the Market's Grade / Finish filter? (w.onlyGrade / w.onlyFinish; empty = any) */
  const like = (x, w) => (!w.onlyGrade || +x.grade === w.onlyGrade) && (!w.onlyFinish || (x.finish || 'normal') === w.onlyFinish);
  /* Pull odds (weights) live in the market config (js/market/config.js, Gandalf 2 Dec: one file to tune).
     Half grades (Slab Market, 2 Dec): pulled copies are 7 or better, in steps of 0.5; lower grades only come from wear (js/app/wear.js). */
  const CFG = global.MosjesMarketConfig || {};
  const ODDS = CFG.gradeOdds || [[10, 6], [9.5, 5], [9, 9], [8.5, 12], [8, 18], [7.5, 12], [7, 16]];
  const ODDS_TOTAL = ODDS.reduce((a, o) => a + o[1], 0);
  const PARTS = ['centering', 'corners', 'surface', 'print'];

  /* A foil never comes out below its floor (Gandalf, 7 Dec: config.finishMinGrade); the odds above the floor keep their ratios. */
  function rollGrade(rng, finish) {
    const min = (CFG.finishMinGrade || {})[finish] || 0, odds = min ? ODDS.filter((o) => o[0] >= min) : ODDS;
    let r = rng() * (min ? odds.reduce((a, o) => a + o[1], 0) : ODDS_TOTAL);
    for (const [g, w] of odds) { if ((r -= w) < 0) return g; }
    return odds[odds.length - 1][0];
  }
  /* Condition v2 (2 Dec): every part score is 10 minus that part's flaws, and each flaw is one mark on the card
     (a bit off-centre, a dinged corner, a scratch or crease, an ink flaw).
     Half grades (Slab Market plan, 2 Dec): grade = the lowest part score, +0.5 if the other three are all higher.
     A 10 needs four 10s; 9·10·10·10 = 9.5; 8·9·9·9 = 8.5; 8·8·9·9 = 8. */
  /* Condition v3, 20 steps (Gandalf, 6 Dec 2026: "make the damages 20 step instead of 10, more fine detail"):
     part scores go in steps of ½ (a half flaw is a smaller mark: a slight shift, a light corner scuff, a faint crease or
     scrape), and the grade is simply the lowest part. Copies from before (v 2, whole scores) keep the rule below. */
  const half = (x) => Math.max(1, Math.min(10, Math.round((+x || 0) * 2) / 2));
  /* A report can come from another player (a bought copy or slab): only numbers 0..10 are ever kept or shown. A good
     report is handed back untouched; anything else becomes `fallback` (the printed grade; 1 for a loose copy). */
  const isScore = (x) => typeof x === 'number' && x >= 0 && x <= 10;
  function report(s, fallback) {
    if (s && PARTS.every((k) => isScore(s[k]))) return s;
    const out = { v: s && s.v === 3 ? 3 : 2 };
    PARTS.forEach((k) => { out[k] = s && isScore(s[k]) ? s[k] : half(fallback); });
    return out;
  }
  function gradeOf(s) {
    if (s && s.v === 3) return Math.min.apply(null, PARTS.map((k) => half(s[k])));
    const v = PARTS.map((k) => Math.max(1, Math.min(10, s[k] | 0))), lo = Math.min.apply(null, v);
    return lo < 10 && v.filter((x) => x === lo).length === 1 ? lo + 0.5 : lo;
  }
  /* Four part scores (v 3, steps of ½) that make exactly grade g. The weak part is random; the others lean toward 10. */
  function scoresFor(g, rng) {
    const s = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
    if (g >= 10) return s;
    g = half(g);
    const order = PARTS.slice(), steps = (10 - g) * 2;
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    s[order[0]] = g;
    order.slice(1).forEach((k) => { s[k] = Math.min(10, g + Math.floor((1 - rng() * rng()) * (steps + 1)) / 2); });   // g..10, mostly 10
    return s;
  }
  /* Before half grades (2 Dec): grade = 10 minus all flaws. Kept for the old-save upgrade below. */
  function spread(n, rng) {
    const s = { centering: 10, corners: 10, surface: 10, print: 10 };
    let last = null;
    for (let i = 0; i < n; i++) {
      const open = PARTS.filter((k) => s[k] > 1);
      if (!open.length) break;
      const k = last && s[last] > 1 && rng() < 0.5 ? last : open[Math.floor(rng() * open.length)];
      s[k] -= 1; last = k;
    }
    return s;
  }
  /* "½ flaw", "1 flaw", "1½ flaws", "3 flaws". */
  function flawWord(n) {
    const w = Math.floor(n), h = n - w >= 0.5 ? '½' : '';
    return (w || !h ? String(w) : '') + h + ' flaw' + (n > 1 ? 's' : '');
  }
  /* The chance (0 to 1) that the best of n grade rolls is a 10. */
  function tenChance(finish, n) {
    const min = (CFG.finishMinGrade || {})[finish] || 0, sum = (l) => l.reduce((a, o) => a + o[1], 0);
    return 1 - Math.pow(1 - sum(ODDS.filter((o) => o[0] === 10)) / sum(ODDS.filter((o) => o[0] >= min)), n);
  }
  /* bestOf (the Duure Booster, 9 Dec 2026): roll the grade that many times, the highest counts.
     tenPct (a shiny Mosje from a Duure, 15 Dec 2026): a 10 at least this % of the time. A roll that missed the 10 gets just
     enough of a second chance to reach it; else it keeps its grade, so no version is ever worse than without the rule. */
  function rollScores(rng, finish, bestOf, tenPct) {
    const n = bestOf || 1;
    let g = rollGrade(rng, finish);
    for (let i = 1; i < n; i++) g = Math.max(g, rollGrade(rng, finish));
    if (tenPct && g < 10) {
      const now = tenChance(finish, n);
      if (rng() < (tenPct / 100 - now) / (1 - now)) g = 10;
    }
    return scoresFor(g, rng);
  }
  /* Scores from before condition v2 (grade = the lowest of four) keep their part scores: under the half-grade rule
     the lowest part still sets the grade (sometimes +0.5). Slabs keep the grade printed on them. */
  function upgrade(s) {
    if (!s || s.v >= 2) return s;
    return Object.assign({}, s, { v: 2 });
  }
  /* In a changeMe: upgrade every copy and slab of an old save. Returns true when something changed. */
  function upgradeAll(p) {
    let n = 0;
    Object.values(p.copies || {}).forEach((l) => l.forEach((c) => { if (c.scores && !(c.scores.v >= 2)) { c.scores = upgrade(c.scores); n++; } }));
    (p.slabs || []).forEach((sl) => { if (sl.scores && !(sl.scores.v >= 2)) { sl.scores = upgrade(sl.scores); n++; } });
    return n > 0;
  }
  const needsUpgrade = (p) => Object.values(p.copies || {}).some((l) => l.some((c) => c.scores && !(c.scores.v >= 2))) || (p.slabs || []).some((sl) => sl.scores && !(sl.scores.v >= 2));

  const newUid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /* Give every copy a uid (old saves). In a changeMe. */
  function ids(p) { Object.values(p.copies || {}).forEach((l) => l.forEach((c) => { if (!c.uid) c.uid = newUid(); })); return p; }
  const listOf = (p, id) => ((p.copies || (p.copies = {}))[id] || (p.copies[id] = []));
  /* A count set some other way (a test, an old field) gets its missing copies first, as Normal ones. */
  function ensure(p, id, rng) {
    const l = listOf(p, id), n = Math.max(0, (p.collection || {})[id] | 0);
    while (l.length < n) l.push({ uid: newUid(), finish: 'normal', scores: rollScores(rng || Math.random) });
    return l;
  }
  const count = (p) => (id) => { p.collection[id] = listOf(p, id).length; if (!p.collection[id]) { delete p.collection[id]; delete p.copies[id]; } };

  /* Add one copy (in a changeMe). Returns it. */
  function add(p, id, finish, rng, bestOf, tenPct) {
    // got: when it became yours (6 Dec): a copy you got in the last 24 hours sells for less (js/app/sell-raw.js)
    const c = { uid: newUid(), finish: FINISH_RANK[finish] != null ? finish : 'normal', scores: rollScores(rng || Math.random, finish, bestOf, tenPct), got: Date.now() };
    ensure(p, id, rng).push(c);
    count(p)(id);
    return c;
  }
  /* Put an existing copy in (in a changeMe), e.g. a loose card bought on the Market: its scores stay as they are. */
  function put(p, id, copy) {
    const l = ensure(p, id), c = Object.assign({}, copy);
    c.scores = report(c.scores, 1);
    if (!c.uid || l.some((x) => x.uid === c.uid)) c.uid = newUid();
    l.push(c);
    count(p)(id);
    return c;
  }
  /* Take copy i out (in a changeMe), e.g. to seal it in a slab. Returns it, or null. */
  function take(p, id, i) {
    const list = ensure(p, id);
    if (!list.length) { count(p)(id); return null; }
    const c = list.splice(Math.min(Math.max(0, i | 0), list.length - 1), 1)[0];
    count(p)(id);
    return c;
  }
  /* Make the copies match p.collection (a count set some other way, e.g. by a test): extra copies are Normal. */
  function sync(p, rng) {
    Object.keys(p.collection || {}).forEach((id) => {
      const list = ensure(p, id, rng);
      list.length = Math.max(0, p.collection[id] | 0);
      count(p)(id);
    });
    Object.keys(p.copies || {}).forEach((id) => { if (!p.collection[id]) delete p.copies[id]; });
    return p;
  }
  /* Read-only helpers (work on Save.me()). */
  const list = (p, id) => ((p.copies || {})[id] || []);
  const foil = (p, id) => list(p, id).filter((c) => c.finish !== 'normal').length;
  /* The shiniest finish you own of a card (the Collection grid shows that one). */
  const best = (p, id) => list(p, id).reduce((b, c) => (FINISH_RANK[c.finish] > FINISH_RANK[b] ? c.finish : b), 'normal');
  /* Your best copy of a card (Gandalf, 6 Dec): the shiniest finish first (Fuzzy > Wavey > Confetti > Holo > plain), then the highest grade.
     Returns its index in list(p, id), or -1 if you own none. The Collection tile and its viewer start on this copy. */
  const gradeOfCopy = (c) => (c && c.scores ? gradeOf(upgrade(c.scores)) : 0);
  function bestIndex(p, id) {
    let bi = -1, bf = -1, bg = -1;
    list(p, id).forEach((c, i) => {
      const f = FINISH_RANK[c.finish] || 0, g = gradeOfCopy(c);
      if (f > bf || (f === bf && g > bg)) { bi = i; bf = f; bg = g; }
    });
    return bi;
  }
  const bestCopy = (p, id) => list(p, id)[bestIndex(p, id)] || null;

  global.MosjesCopies = { like, FINISHES, NAMES, FINISH_RANK, rank, ODDS, PARTS, rollGrade, rollScores, scoresFor, gradeOf, half, report, flawWord, add, put, take, sync, list, foil, best, bestIndex, bestCopy, gradeOfCopy, ids, spread, upgrade, upgradeAll, needsUpgrade };
})(window);
