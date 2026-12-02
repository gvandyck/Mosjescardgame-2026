/* Bench v2: every card you own is a COPY with its own finish and condition (design package 30 Nov 2026,
   docs/design/card-face-final; Gandalf's answers in BUILD-DECISIONS.md).
   Save: p.copies = { cardId: [{ finish: 'normal'|'holo'|'confetti', scores: { centering, corners, surface, print } }] }.
   p.collection = { cardId: count } stays as the count of those copies (many screens read it); only change
   copies through add/take/sync here, so the two never drift.
   The condition (four part scores; since 2 Dec every flaw costs 1 point, see spread) is rolled once, when the copy becomes yours.
   2 Dec: every copy has a fixed uid (the deck stores those, js/app/deck.js); old saves get them through ids(p). */
(function (global) {
  'use strict';
  const FINISHES = ['normal', 'holo', 'confetti'];
  const FINISH_RANK = { normal: 0, holo: 1, confetti: 2 };
  /* Out of 100 copies: how many get each grade. 2 Dec (Gandalf): a pulled card is always a 7 or better, 10s stay rare (about 6 in 100).
     Lower grades now only come from wear: played cards can get damaged (js/app/wear.js). */
  const ODDS = [[10, 6], [9, 18], [8, 44], [7, 32]];
  const PARTS = ['centering', 'corners', 'surface', 'print'];

  function rollGrade(rng) {
    let r = rng() * 100;
    for (const [g, w] of ODDS) { if ((r -= w) < 0) return g; }
    return 8;
  }
  /* Condition v2 (Gandalf, 2 Dec): a perfect card is a 10; every flaw costs 1 point. A flaw is one step on one part:
     a bit off-centre, a dinged corner, a crease, a paint scrape. Part score = 10 - its flaws; grade = 10 - all flaws (at least 1).
     So a 9 has exactly one flaw. Flaws like to pile up on the same part (half the time the next one goes where the last went),
     so a 7 is often one thing quite wrong, not three things at once. */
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
  function rollScores(rng) { const s = spread(10 - rollGrade(rng), rng); s.v = 2; return s; }
  const gradeOf = (s) => Math.max(1, 10 - PARTS.reduce((a, k) => a + (10 - Math.max(1, Math.min(10, s[k] | 0))), 0));
  /* Scores from before 2 Dec (grade = the lowest of four) become flaws that keep the same grade. Seeded by the old scores, so it's the same everywhere. */
  function upgrade(s) {
    if (!s || s.v === 2) return s;
    const g = Math.min(s.centering, s.corners, s.surface, s.print);
    let x = (s.centering * 7 + s.corners * 13 + s.surface * 29 + s.print * 31) % 997 + 1;
    const rng = () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
    return Object.assign(spread(10 - g, rng), { v: 2 });
  }
  /* In a changeMe: upgrade every copy and slab of an old save. Returns true when something changed. */
  function upgradeAll(p) {
    let n = 0;
    Object.values(p.copies || {}).forEach((l) => l.forEach((c) => { if (c.scores && c.scores.v !== 2) { c.scores = upgrade(c.scores); n++; } }));
    (p.slabs || []).forEach((sl) => { if (sl.scores && sl.scores.v !== 2) { sl.scores = upgrade(sl.scores); n++; } });
    return n > 0;
  }
  const needsUpgrade = (p) => Object.values(p.copies || {}).some((l) => l.some((c) => c.scores && c.scores.v !== 2)) || (p.slabs || []).some((sl) => sl.scores && sl.scores.v !== 2);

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
  function add(p, id, finish, rng) {
    const c = { uid: newUid(), finish: FINISH_RANK[finish] != null ? finish : 'normal', scores: rollScores(rng || Math.random) };
    ensure(p, id, rng).push(c);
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

  global.MosjesCopies = { FINISHES, FINISH_RANK, ODDS, PARTS, rollGrade, rollScores, gradeOf, add, take, sync, list, foil, best, ids, spread, upgrade, upgradeAll, needsUpgrade };
})(window);
