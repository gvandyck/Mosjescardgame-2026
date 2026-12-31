/* Bench v2: your deck (deck-builder, Gandalf 2 Dec 2026; plan in docs/proto-bench-v2/DECK-BUILDER-PLAN.md).
   One deck per player: p.deck = [copyUid, ...]. Any size, at least 1 Mosje. Max 2 of each card unless the card prints its own
   limit (Kannetje Melk 4, Nog Niet Klaar 1, The Protector 1); Basic Energy has no limit. Only loose copies you own (not slabbed).
   Adding a card puts in your most worn loose copy; you can swap it for another copy. Your starter deck is where it starts.
   Functions that change the deck take p and run inside a Save.changeMe. All the rules live here. */
(function (global) {
  'use strict';
  const C = global.MosjesCopies;
  const defOf = (id) => global.MOSJES_DECK.cards.find((c) => c.id === id);
  const limit = (d) => (d.energy === 'basic' ? Infinity : d.limit || 2);

  /* uid → { id, copy } for every loose copy you own */
  function owned(p) {
    const out = {};
    Object.keys(p.copies || {}).forEach((id) => (p.copies[id] || []).forEach((c) => { if (c.uid) out[c.uid] = { id, copy: c }; }));
    return out;
  }
  const deckOf = (p) => (Array.isArray(p.deck) ? p.deck : []);
  /* card id → how many in the deck (read-only; also feeds the engine) */
  function counts(p) {
    const own = owned(p), n = {};
    deckOf(p).forEach((u) => { if (own[u]) n[own[u].id] = (n[own[u].id] || 0) + 1; });
    return n;
  }
  /* A card and its Alt Art are one card for the limit (29 Dec 2026): how many of the two are in the deck. */
  const family = (id) => (defOf(id) || {}).altOf || id;
  const together = (n, id) => Object.keys(n).reduce((a, x) => a + (family(x) === family(id) ? n[x] : 0), 0);
  /* The deck copies of one card, in deck order. */
  const copiesOf = (p, id) => { const own = owned(p); return deckOf(p).filter((u) => own[u] && own[u].id === id); };
  const inDeck = (p, uid) => deckOf(p).indexOf(uid) >= 0;
  const size = (p) => Object.values(counts(p)).reduce((a, b) => a + b, 0);
  const mosjes = (p) => Object.keys(counts(p)).filter((id) => defOf(id) && defOf(id).kind === 'mosje').reduce((a, id) => a + counts(p)[id], 0);

  /* { ok, size, mosjes, reasons: [plain sentences] } */
  function check(p) {
    const n = counts(p), reasons = [];
    const total = Object.values(n).reduce((a, b) => a + b, 0), m = mosjes(p);
    if (!total) reasons.push('Your deck is empty. Add some cards.');
    else if (!m) reasons.push('Add at least 1 Mosje.');
    Object.keys(n).forEach((id) => { const d = defOf(id); if (d && together(n, id) > limit(d) && (!d.altOf || !n[d.altOf])) reasons.push('Too many ' + d.name + (d.epithet && !d.altOf ? ' · ' + d.epithet : '') + ': max ' + limit(d) + '.'); });
    return { ok: !reasons.length, size: total, mosjes: m, reasons };
  }

  /* Your loose copies of a card that are not in the deck, most worn first. */
  function spare(p, id) {
    const used = deckOf(p);
    return (p.copies && p.copies[id] || []).filter((c) => c.uid && used.indexOf(c.uid) < 0)
      .sort((a, b) => C.gradeOf(a.scores) - C.gradeOf(b.scores));
  }
  /* Why a card can't be added right now, or '' when it can. */
  function blocked(p, id) {
    const d = defOf(id);
    if (!d) return 'Unknown card.';
    if (together(counts(p), id) >= limit(d)) return 'Max ' + limit(d) + ' of this card in a deck.';
    if (!spare(p, id).length) return 'All your copies are already in the deck.';
    return '';
  }

  /* ----- changes (inside Save.changeMe) ----- */
  /* Make sure every copy has an id and the deck exists and only holds copies you still own. First time: your starter deck. */
  function ensure(p) {
    C.ids(p);
    if (!Array.isArray(p.deck)) return fromStarter(p);
    const own = owned(p);
    p.deck = p.deck.filter((u, i) => own[u] && p.deck.indexOf(u) === i);
    return p;
  }
  function fromStarter(p) {
    p.deck = [];
    const d = (global.MOSJES_DECK.decks || []).find((x) => p.starterDeck && x.id === p.starterDeck.id);
    if (d) Object.keys(d.cards).forEach((id) => { for (let i = 0; i < d.cards[id]; i++) { const c = spare(p, id)[0]; if (c) p.deck.push(c.uid); } });
    return p;
  }
  function add(p, id) {
    if (blocked(p, id)) return false;
    p.deck = deckOf(p).concat([spare(p, id)[0].uid]);
    return true;
  }
  /* Put one particular copy in (the copy picker). */
  function addCopy(p, uid) {
    const o = owned(p)[uid];
    if (!o || inDeck(p, uid) || together(counts(p), o.id) >= limit(defOf(o.id))) return false;
    p.deck = deckOf(p).concat([uid]);
    return true;
  }
  function remove(p, uid) {
    const i = deckOf(p).indexOf(uid);
    if (i < 0) return false;
    p.deck.splice(i, 1);
    return true;
  }
  /* Take one copy of a card out (the last one added). */
  function removeOne(p, id) { const l = copiesOf(p, id); return l.length ? remove(p, l[l.length - 1]) : false; }
  function swap(p, oldUid, newUid) {
    const i = deckOf(p).indexOf(oldUid), own = owned(p);
    if (i < 0 || !own[newUid] || inDeck(p, newUid) || own[newUid].id !== own[oldUid].id) return false;
    p.deck[i] = newUid;
    return true;
  }

  /* Outside a changeMe: fix up the current player's deck when it needs it (first visit, old save, a copy slabbed). */
  function sync() {
    const S = global.MosjesSave, me = S && S.current() && S.me();
    if (!me || !(me.starterDeck && me.starterDeck.id)) return;
    const own = owned(me), stale = !Array.isArray(me.deck) || me.deck.some((u) => !own[u]) || Object.values(me.copies || {}).some((l) => l.some((c) => !c.uid));
    if (stale) S.changeMe(ensure);
  }

  global.MosjesDeck = { sync, limit, counts, inFamily: (p, id) => together(counts(p), id), copiesOf, inDeck, size, check, spare, blocked, ensure, fromStarter, add, addCopy, remove, removeOne, swap };
})(window);
