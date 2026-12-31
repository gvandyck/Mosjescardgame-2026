/* Bench v2: a card taken back out of the game (Gandalf, 7 Dec 2026: every player's copy of The Protector goes, nothing
   back, and it can be undone). The old card was id 'the-protector'; the new, stronger one is its own id, 'protector'. So
   a copy pulled from now on is never touched, and an old one that turns up again (an old open tab, an old Market record)
   goes again. Nothing is thrown away: what leaves a save is kept, hidden, in p.recalled = { copies, slabs, grading, deck }.
   firestore.rules refuse a save that drops that field, and any Market move with the old card.
   To undo: run MosjesRecall.restore(p) in a change of each player (say from cloud-save.js, once): copies of the new card.
   MosjesRecall: player(p), mark(p), restore(p), about(record), records(list), world(marketState), deckList(cards). */
(function (global) {
  'use strict';
  const OLD = 'the-protector', NEW = 'protector', STAND_IN = 'bodyguard';
  const gone = (id) => id === OLD;
  /* Is a Market record (shelf slab, listing, deal, sale) or a Trade offer about the old card? */
  const about = (x) => !!x && (gone(x.cardId) || gone(x.askCard) || (!!x.slab && gone(x.slab.cardId)) || (!!x.get && gone(x.get.cardId)));
  const records = (list) => (list || []).filter((x) => !about(x));
  /* list + the items of more that are not in it yet. */
  function join(list, more, key) {
    const have = new Set((list || []).map(key).filter(Boolean));
    return (list || []).concat(more.filter((x) => !key(x) || !have.has(key(x))));
  }

  /* A deck that held it gets one of your own spare cards in its place (a Snelle first), else it plays with one card less. */
  function refill(p, uids) {
    const D = global.MosjesDeck, cards = global.MOSJES_DECK.cards;
    p.deck = p.deck.filter((u) => uids.indexOf(u) < 0);
    uids.forEach(() => ['snelle', 'piecie', 'energy', 'place', 'mosje'].some((kind) =>
      cards.some((c) => c.kind === kind && !c.foilOnly && !c.altOf && D.add(p, c.id))));
  }

  /* Take every old copy out of a save, in place. true = something moved. (Waits until the deck code is loaded.) */
  function player(p) {
    if (!p || !global.MosjesDeck) return false;
    const v = p.slabVault || {}, copies = ((p.copies || {})[OLD] || []).slice();
    for (let i = copies.length; i < ((p.collection || {})[OLD] | 0); i++) copies.push({ finish: 'normal' });
    const slabs = (p.slabs || []).filter((s) => gone(s.cardId));
    const grading = (v.grading || []).filter((g) => gone(g.slab && g.slab.cardId));
    if (p.daily && p.daily.wheel && gone(p.daily.wheel.card)) p.daily.wheel.card = NEW;   // only the name under today's spin
    if (!copies.length && !slabs.length && !grading.length) return false;
    const was = p.recalled || {}, uids = copies.map((c) => c.uid).filter(Boolean);
    const inDeck = (Array.isArray(p.deck) ? p.deck : []).filter((u) => uids.indexOf(u) >= 0);
    p.recalled = { at: was.at || Date.now(), copies: join(was.copies, copies, (c) => c.uid), slabs: join(was.slabs, slabs, (s) => s.id),
      grading: join(was.grading, grading, (g) => g.id), deck: join(was.deck, inDeck, (u) => u) };
    ['copies', 'collection', 'seen'].forEach((k) => { if (p[k]) delete p[k][OLD]; });
    if (slabs.length) p.slabs = p.slabs.filter((s) => !gone(s.cardId));
    if (grading.length) v.grading = v.grading.filter((g) => !gone(g.slab && g.slab.cardId));
    ['featured', 'open'].forEach((k) => { if (slabs.some((s) => s.id === v[k])) v[k] = null; });
    if (inDeck.length) refill(p, inDeck);
    return true;
  }
  /* Online: every save also gets the field itself, so from then on a tab still on the old game can't write over it. */
  function mark(p) { player(p); if (p && !p.recalled) p.recalled = {}; return p; }

  /* The undo: everything in the backup comes back, as the new card. Returns how many. */
  function restore(p) {
    const r = (p && p.recalled) || {}, copies = r.copies || [], slabs = r.slabs || [], grading = r.grading || [];
    const renamed = (s) => { const x = Object.assign({}, s, { cardId: NEW }); delete x.listing; return x; };
    if (copies.length) {
      p.copies = p.copies || {}; p.collection = p.collection || {};
      p.copies[NEW] = (p.copies[NEW] || []).concat(copies);
      p.collection[NEW] = p.copies[NEW].length;
    }
    if (slabs.length) p.slabs = (p.slabs || []).concat(slabs.map(renamed));
    if (grading.length) {
      p.slabVault = p.slabVault || {};
      p.slabVault.grading = (p.slabVault.grading || []).concat(grading.map((g) => Object.assign({}, g, { slab: renamed(g.slab) })));
    }
    if (p && p.recalled) p.recalled = {};
    return copies.length + slabs.length + grading.length;
  }

  /* The one-device market (js/market/local-world.js): its records about the old card go. */
  function world(s) {
    let changed = false;
    ['stock', 'listings', 'deals', 'sales'].forEach((k) => { if ((s[k] || []).some(about)) { s[k] = records(s[k]); changed = true; } });
    Object.values(s.offers || {}).forEach((o) => { if ((o.list || []).some(about)) { o.list = records(o.list); changed = true; } });
    return changed;
  }
  /* A friend's published deck (Auto battle) may still list it: another Snelle plays in its place. */
  function deckList(cards) {
    if (!cards || !cards[OLD]) return cards;
    const out = Object.assign({}, cards);
    out[STAND_IN] = (out[STAND_IN] || 0) + out[OLD];
    delete out[OLD];
    return out;
  }

  global.MosjesRecall = { player, mark, restore, about, records, world, deckList };
})(typeof window !== 'undefined' ? window : globalThis);
