/* Bench v2 Swap: players trade slabs for slabs (Gandalf, 8 Dec 2026), and either side may put coins on top (14 Dec). The
   rules both markets share (js/market/swap-local.js, swap-fire.js). Pure.
   The coins leave your save together with the slab and are held on the board; they come back or go across with it.
   A slab you put up, or offer, LEAVES your save and is held by the swap board until a deal or until you take it back
   (there is no time limit). So it can't be sold, listed, graded, signed or handed to Daggoe meanwhile: you don't have it
   (the Slab Vault still shows it, tagged "For trade"). Everything on it (cert, No., case colour, autograph) stays on it,
   also `ruil`: a Traded Slab may be swapped; the Market never buys it from its new owner either.
   A slab you get in a swap is marked `swapped`: it never gives XP (level.js) and does not count as graded by you.
   Raw cards too (Gandalf, 20 Dec: "i wanna be able to offer a raw card up for trade"): a loose copy goes up or into an offer
   the same way, as { cardId, copy } (post.card, offer.cards next to offer.slabs). Others see the card and its finish, never
   its scores. A copy in your deck can't go (take it out first). It arrives exactly as it left (firestore.rules compare it).
   A pick is a slab id, or 'raw|<cardId>|<uid>' for a copy. */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig.swap;
  const MIN = 60 * 1000;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  /* What belongs to one owner, not to the slab. firestore.rules (swapSame) lets exactly these differ on arrival. */
  const OWNERS = ['listing', 'isNew', 'inAt', 'heldUntil', 'undo', 'kind', 'price', 'owner', 'ownerName', 'markup', 'rival', 'rivalName', 'takeAt', 'pday', 'paid', 'own'];

  /* Why this slab can't be swapped now, or null. */
  function why(s, now) {
    if (!s) return 'That slab is not in your vault.';
    if (s.listing) return 'Listed for players. Cancel the listing first.';
    const B = global.MosjesBuyHold, left = B ? B.waitLeft(s, now) : 0;
    if (left) return 'Bought recently. You can swap it in ' + Math.ceil(left / MIN) + ' min.';
    return null;
  }
  /* ---------- raw cards ---------- */
  const RAW = 'raw|';
  const isCard = (x) => !!(x && x.copy && typeof x.copy === 'object');
  const rawPick = (cardId, uid) => RAW + cardId + '|' + uid;
  const parse = (id) => { const [, cardId, uid] = String(id).split('|'); return { cardId, uid }; };
  const copyOf = (p, cardId, uid) => (global.MosjesCopies.list(p || {}, cardId) || []).find((c) => c.uid === uid) || null;
  /* Why this copy can't be swapped now, or null. */
  function whyCard(p, cardId, uid) {
    if (!copyOf(p, cardId, uid)) return 'That card is not in your collection.';
    if (cardId === 'the-protector') return 'This card is out of the game.';
    if (global.MosjesDeck && global.MosjesDeck.inDeck(p, uid)) return 'In your deck. Take it out first.';
    return null;
  }
  /* ---------- slabs you have up, in an offer (Gandalf, 21 Dec: "pick from your current slabs up for swap") ----------
     A slab of yours that is up can go into an offer on someone else's post too. It stays in its own post (and in nobody's
     save) while the offer is open: the offer names it in postIds / postSlabs (side by side, the slab exactly as the post
     holds it). On a yes it leaves its own post in the same move: that post is done (offer: the winning offer) and the
     offers on it go home. Taking the offer back leaves it up. A pick is 'post|<postId>'. */
  const POST = 'post|';
  const MAX_POSTED = 3;   // firestore.rules checks each one on a yes
  const postPick = (postId) => POST + postId;
  const postSlabs = (o) => (o && Array.isArray(o.postSlabs) ? o.postSlabs : []);
  const postIds = (o) => (o && Array.isArray(o.postIds) ? o.postIds : []);
  /* Is this slab (by id) held in one of the offer's posts? */
  const isPosted = (o, slabId) => postSlabs(o).some((s) => s && s.id === slabId);
  /* Your open posts that can go into an offer: a slab, not a raw card, still open. */
  const upSlabs = (posts, uid) => (posts || []).filter((x) => x && x.owner === uid && x.slab && (x.status || 'open') === 'open');
  /* What is up (a post) or offered, slabs and raw cards in one list. */
  const thing = (post) => (post && (post.slab || post.card)) || null;
  const things = (o) => ((o && o.slabs) || []).concat(postSlabs(o), (o && o.cards) || []);
  const finishOf = (x) => (isCard(x) ? x.copy.finish : x.finish) || 'normal';

  /* coins: what goes with it; with coins an offer may hold no slab at all (Gandalf, 30 Dec 2026).
     The slabs and raw cards of these picks, or { error }. most: how many are allowed. mine: your own open posts (for 'post|' picks). */
  function pick(p, ids, now, most, mine, coins) {
    const all = Array.from(new Set(ids || []));
    const ups = all.filter((id) => String(id).indexOf(POST) === 0);
    const raws = all.filter((id) => String(id).indexOf(RAW) === 0), slabIds = all.filter((id) => raws.indexOf(id) < 0 && ups.indexOf(id) < 0);
    const posted = ups.map((id) => (mine || []).find((x) => x && x.slab && (x.status || 'open') === 'open' && POST + x.id === id) || null);
    if (posted.some((x) => !x)) return { error: 'That slab is not up any more.' };
    if (posted.length > MAX_POSTED) return { error: 'At most ' + MAX_POSTED + ' slabs that are up in one offer.' };
    const list = slabIds.map((id) => ((p && p.slabs) || []).find((s) => s.id === id) || null);
    if (!all.length && !(coins > 0)) return { error: 'Pick a slab or a card first.' };
    if (all.length > most) return { error: 'You can offer at most ' + most + ' things.' };
    const bad = list.map((s) => why(s, now)).find(Boolean) || raws.map((id) => { const r = parse(id); return whyCard(p, r.cardId, r.uid); }).find(Boolean);
    if (bad) return { error: bad };
    return { slabs: list, cards: raws.map((id) => { const r = parse(id); return { cardId: r.cardId, copy: clone(copyOf(p, r.cardId, r.uid)) }; }),
      postSlabs: posted.map((x) => clone(x.slab)), postIds: posted.map((x) => x.id) };
  }
  /* Raw copies out of a save (by uid), or back in, exactly as they are. */
  function takeCards(p, cards) {
    (cards || []).forEach((x) => {
      const i = global.MosjesCopies.list(p, x.cardId).findIndex((c) => c.uid === x.copy.uid);
      if (i >= 0) { p.collection = Object.assign({}, p.collection); global.MosjesCopies.take(p, x.cardId, i); }
    });
  }
  function addCards(p, cards) {
    (cards || []).forEach((x) => {
      p.copies = Object.assign({}, p.copies);
      p.copies[x.cardId] = (p.copies[x.cardId] || []).concat([clone(x.copy)]);
      p.collection = Object.assign({}, p.collection, { [x.cardId]: p.copies[x.cardId].length });
    });
  }
  /* The coins on a post or an offer. Others write these records: anything but a whole number above 0 is none. */
  const coinsOf = (x) => (x && Number.isInteger(x.coins) && x.coins > 0 ? x.coins : 0);
  /* Why you can't add this many coins, or null. */
  function coinsWhy(p, coins) {
    if (!Number.isInteger(coins) || coins < 0) return 'Coins must be a whole number.';
    return coins > ((p && p.coins) || 0) ? 'You do not have that many coins.' : null;
  }
  /* Coins onto the board (pay) or back into a save (earn). Every coin change goes through the ledger. */
  const pay = (p, coins) => { if (coins) global.MosjesLedger.change(p, -coins, 'swap-coins'); };
  const earn = (p, coins) => { if (coins) global.MosjesLedger.change(p, coins, 'swap-coins'); };

  /* Take slabs out of a vault. Like a sale: your open buys become final. */
  function take(p, ids) {
    const gone = new Set(ids);
    if (global.MosjesBuyHold) global.MosjesBuyHold.close(p);
    p.slabs = p.slabs.filter((s) => !gone.has(s.id));
    const v = (p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault));
    if (gone.has(v.featured)) v.featured = null;
    if (gone.has(v.open)) v.open = null;
  }
  function add(p, slabs) {
    p.slabs = (p.slabs || []).concat(slabs);
    const v = (p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault));
    if (!v.featured && slabs.length) v.featured = slabs[0].id;
  }
  /* Your own slab coming back: as you gave it, without an old undo. */
  const back = (p, slabs) => add(p, slabs.map((s) => { const c = clone(s); delete c.undo; delete c.listing; return c; }));
  /* A slab from another player, as it lands in your vault. */
  function arrived(s, now) {
    const c = clone(s);
    OWNERS.forEach((k) => { delete c[k]; });
    c.at = now; c.swapped = now;
    return c;
  }
  const receive = (p, slabs, now) => add(p, slabs.map((s) => arrived(s, now)));

  /* A short note of a slab or a raw card, for the news. */
  const brief = (s) => (isCard(s) ? { cardId: s.cardId, finish: finishOf(s), raw: true } : { cardId: s.cardId, grade: s.grade, finish: s.finish || (s.holo ? 'holo' : 'normal') });
  /* The news list with one more on top. kind: 'swapped' | 'declined' | 'gone'. */
  const news = (old, entry, now) => [Object.assign({ id: 'sw' + now.toString(36) + Math.random().toString(36).slice(2, 6), t: now }, entry)]
    .concat(old || []).slice(0, C().newsKept);
  /* An offer counts as new again when it is made again. */
  const seenKey = (o) => o.id + ':' + o.at;

  global.MosjesSwap = { cfg: C, why, pick, take, back, receive, arrived, brief, news, seenKey, coinsOf, coinsWhy, pay, earn,
    RAW, isCard, rawPick, whyCard, thing, things, finishOf, takeCards, addCards, POST, MAX_POSTED, postPick, postSlabs, postIds, isPosted, upSlabs };
})(typeof window !== 'undefined' ? window : globalThis);
