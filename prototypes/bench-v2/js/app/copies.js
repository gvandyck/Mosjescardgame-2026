/* Bench v2: every card you own is a COPY with its own finish and condition (design package 30 Nov 2026,
   docs/design/card-face-final; Gandalf's answers in BUILD-DECISIONS.md).
   Save: p.copies = { cardId: [{ finish: 'normal'|'holo'|'confetti', scores: { centering, corners, surface, print } }] }.
   p.collection = { cardId: count } stays as the count of those copies (many screens read it); only change
   copies through add/take/sync here, so the two never drift.
   The condition (four scores, the grade is the lowest) is rolled once, when the copy becomes yours.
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
  /* Four scores; one of them (picked at random) is the grade, the others are up to 2 higher. */
  function rollScores(rng) {
    const g = rollGrade(rng), low = Math.floor(rng() * 4), s = {};
    PARTS.forEach((k, i) => { s[k] = i === low ? g : Math.min(10, g + Math.floor(rng() * 3)); });
    return s;
  }
  const gradeOf = (s) => Math.min(s.centering, s.corners, s.surface, s.print);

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

  global.MosjesCopies = { FINISHES, FINISH_RANK, ODDS, PARTS, rollGrade, rollScores, gradeOf, add, take, sync, list, foil, best, ids };
})(window);
