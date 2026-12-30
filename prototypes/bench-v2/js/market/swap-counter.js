/* Bench v2 Swap: counter offers, back and forth (Gandalf, 21 Dec 2026: "a friend wants to trade his Gandoe 8020 for 3 slabs
   of mine + money. Make that possible."). Pure; used by js/market/swap-local.js and swap-fire.js.
   An offer is a conversation between the one who put a slab up (the owner) and the one who offered (from). Whose turn it is:
   - offer.turn 'owner' (or none): the offer as it is waits for the owner: Swap, Counter or No thanks.
   - offer.turn 'from': the owner countered. offer.ask = { slabs: [slab ids of the offerer's], cards: keep the offered raw
     cards?, coins: what the offerer puts in, topUp: what the owner adds }. The offerer says Yes, No or counters back.
   The offerer's side is always held on the offer (slabs, cards, coins). A counter from the offerer changes what is held
   (reshape, below). "Yes" to the owner's counter is the same move, shaped exactly like the ask and marked agreed: the
   owner's own game then finishes the swap at once (the owner pays topUp then; only you write your own save).
   So the owner can pick from the offerer's slabs, an offer carries offer.vault: the offerer's slabs that can be swapped now
   (most recent first, owner marks left out). It is only shown; every move checks the real save.
   Both sides (Gandalf, 21 Dec: "pick from my collection AND theirs"): a post carries post.vault (the owner's slabs, seen by
   everyone who offers), a counter of the owner refreshes it as offer.ownerVault. offer.more = ids of the owner's slabs the
   offerer wants on top of the post; ask.more = the same in the owner's counter. Nothing of the owner's moves until the
   owner's yes: then those slabs leave the owner's save onto the offer (offer.moreSlabs) and the offerer collects them. */
(function (global) {
  'use strict';
  const S = () => global.MosjesSwap;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const OWNERS = ['listing', 'isNew', 'inAt', 'heldUntil', 'undo', 'kind', 'price', 'owner', 'ownerName', 'markup', 'rival', 'rivalName', 'takeAt', 'pday', 'paid', 'own'];
  const SHOWN = 400;   // the whole vault (Gandalf, 21 Dec: "see someone's entire collection"); firestore.rules: <= 400
  const whole = (n) => (Number.isInteger(n) && n > 0 ? n : 0);

  /* What the owner adds on top when they say yes. */
  const topUpOf = (o) => whole(o && o.topUp);
  /* Your slabs that could go into a swap now, to show the owner. ups: your own open posts; their slabs come first, marked
     up: <postId> (21 Dec: a slab that is up can be asked for too). */
  /* keep: ids that must be in it whatever their age (Gandalf, 21 Dec: "I'm missing the Gym": the slabs a counter gives went
     past the 60 newest, so the other side never saw them). They come first. */
  function vaultOf(p, now, ups, keep) {
    const bare = (s) => { const c = clone(s); OWNERS.forEach((k) => { delete c[k]; }); return c; };
    const up = (ups || []).filter((x) => x && x.slab && (x.status || 'open') === 'open').map((x) => Object.assign(bare(x.slab), { up: x.id }));
    const must = keep || [], free = ((p && p.slabs) || []).filter((s) => !S().why(s, now));
    const first = must.map((id) => free.find((s) => s.id === id)).filter(Boolean);
    const rest = free.filter((s) => must.indexOf(s.id) < 0).sort((a, b) => (b.at || 0) - (a.at || 0));
    return first.map(bare).concat(up, rest.map(bare)).slice(0, SHOWN);
  }
  /* The owner's extra slabs wanted on top of the post: ids, at most maxSlabs - 1 (the post is one thing). */
  const ids = (l) => (Array.isArray(l) ? Array.from(new Set(l.filter((id) => typeof id === 'string'))).slice(0, S().cfg().maxSlabs - 1) : []);
  const moreOf = (o) => ids(o && o.more);
  /* The owner's slabs as the offerer may pick from them. */
  const ownerVault = (o, post) => (o && o.ownerVault) || (post && post.vault) || [];
  /* The owner's counter as the screens may trust it, or null. Others write these records. */
  function askOf(o) {
    const a = o && o.turn === 'from' && o.ask;
    if (!a || typeof a !== 'object' || !Array.isArray(a.slabs)) return null;
    const slabs = Array.from(new Set(a.slabs.filter((id) => typeof id === 'string'))).slice(0, S().cfg().maxSlabs);
    return { slabs, cards: a.cards === true, coins: whole(a.coins), topUp: whole(a.topUp), more: ids(a.more) };
  }
  const has = (o) => !!((o && o.cards) || []).length;
  /* Is the offer now exactly what the owner asked for? */
  function matches(o) {
    const a = askOf(o), ids = ((o && o.slabs) || []).concat(S().postSlabs(o)).map((s) => s.id).sort();
    return !!a && JSON.stringify(ids) === JSON.stringify(a.slabs.slice().sort()) && has(o) === (a.cards && has(o))
      && S().coinsOf(o) === a.coins && topUpOf(o) === a.topUp && JSON.stringify(moreOf(o).slice().sort()) === JSON.stringify(a.more.slice().sort());
  }
  /* A post may ask one friend for something at once (Gandalf, 30 Dec 2026: "ask for slabs from their vault as extras"):
     post.wish = { to: their id, want: [ids of their slabs], give: [ids of the owner's extra slabs], coins: they add, topUp: the
     owner adds }. It moves nothing. Their yes is a normal offer that is exactly the wish (wishMet), which the owner's own game
     accepts by itself, like a counter that got a yes. Others write these records: null when it can't be used. */
  function wishOf(post, to) {
    const w = post && post.wish;
    if (!w || typeof w !== 'object' || typeof w.to !== 'string' || (to && w.to !== to) || !Array.isArray(w.want)) return null;
    const want = Array.from(new Set(w.want.filter((id) => typeof id === 'string'))).slice(0, S().cfg().maxSlabs);
    const out = { to: w.to, want, give: ids(w.give), coins: whole(w.coins), topUp: whole(w.topUp) };
    return want.length || out.coins ? out : null;
  }
  const same = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
  function wishMet(o, post) {
    const w = o && o.from && wishOf(post, o.from);
    return !!w && !has(o) && same((o.slabs || []).concat(S().postSlabs(o)).map((s) => s.id), w.want) && S().coinsOf(o) === w.coins
      && topUpOf(o) === w.topUp && same(moreOf(o), w.give);
  }
  /* The owner's extra slabs out of their save, for a yes: { slabs } or { error }. stored(id) as in reshape. */
  function giveMore(p, o, now, stored) {
    const out = [];
    for (const id of moreOf(o)) {
      const s = ((p && p.slabs) || []).find((x) => x.id === id);
      if (!s) return { error: 'One of your slabs they asked for is not in your vault any more. Counter instead.' };
      const no = S().why(s, now);
      if (no) return { error: no };
      const copy = stored ? stored(id) : clone(s);
      if (!copy) return { error: 'That slab is not saved yet. Try again.' };
      out.push(copy);
    }
    return { slabs: out };
  }
  /* What the offerer gets: the post and the owner's extras (from the vault they saw, or as held after a yes). */
  const moreSlabs = (o, post) => (o && o.moreSlabs) || moreOf(o).map((id) => ownerVault(o, post).find((s) => s.id === id)).filter(Boolean);
  /* The slabs of an ask, found in the offer or in the offerer's vault (as the owner sees them). */
  const askSlabs = (o, a) => (a ? a.slabs : []).map((id) => (o.slabs || []).concat(S().postSlabs(o), o.vault || []).find((s) => s && s.id === id)).filter(Boolean);

  /* The offerer's offer changes to these slab ids (held now or from the vault), raw cards kept or sent home.
     stored(id): the slab exactly as the database has it (online), or from the save. ups: your own open posts (a slab that is
     up joins the offer by name, it stays in its post). → { slabs, cards, add, back, cardsBack, postSlabs, postIds } | { error } */
  function reshape(p, o, ids, now, keepCards, stored, ups, coins) {
    const want = Array.from(new Set(ids || [])), held = o.slabs || [], heldIds = held.map((s) => s.id);
    const add = [], postSlabs = [], postIds = [];
    const open = (ups || []).filter((x) => x && x.slab && (x.status || 'open') === 'open');
    for (const id of want.filter((x) => heldIds.indexOf(x) < 0)) {
      const up = open.find((x) => x.slab.id === id);
      if (up) { postSlabs.push(clone(up.slab)); postIds.push(up.id); continue; }
      const s = ((p && p.slabs) || []).find((x) => x.id === id);
      if (!s) return { error: 'One of those slabs is not in your vault any more.' };
      const no = S().why(s, now);
      if (no) return { error: global.MosjesMarketUI ? global.MosjesMarketUI.cardName(s.cardId) + ': ' + no : no };
      const copy = stored ? stored(id) : clone(s);
      if (!copy) return { error: 'That slab is not saved yet. Try again.' };
      add.push(copy);
    }
    const cards = keepCards ? (o.cards || []) : [];
    const slabs = held.filter((s) => want.indexOf(s.id) >= 0).concat(add);
    const n = slabs.length + cards.length + postSlabs.length, most = S().cfg().maxSlabs;
    if (!n && !(coins > 0)) return { error: 'Pick a slab first.' };
    if (n > most) return { error: 'An offer holds at most ' + most + ' things.' };
    if (postSlabs.length > S().MAX_POSTED) return { error: 'At most ' + S().MAX_POSTED + ' slabs that are up in one offer.' };
    return { slabs, cards, add, back: held.filter((s) => want.indexOf(s.id) < 0), cardsBack: keepCards ? [] : (o.cards || []), postSlabs, postIds };
  }
  /* Your save after a reshape: the new slabs leave it; the ones no longer offered come back exactly as they were held
     (firestore.rules find them by their exact contents); coins: the difference. */
  function applyReshape(p, r, coinsBefore, coinsAfter) {
    S().take(p, r.add.map((s) => s.id));
    if (r.back.length) {
      p.slabs = (p.slabs || []).concat(r.back.map(clone));
      const v = (p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault));
      if (!v.featured) v.featured = r.back[0].id;
    }
    S().addCards(p, r.cardsBack);
    const d = coinsAfter - coinsBefore;
    if (d > 0) S().pay(p, d); else if (d < 0) S().earn(p, -d);
  }
  /* Seen-marks: a counter counts as new for the offerer until they look. */
  const askKey = (o) => 'c:' + o.id + ':' + (o.askAt || 0);

  global.MosjesSwapCounter = { topUpOf, vaultOf, askOf, matches, askSlabs, reshape, applyReshape, askKey, SHOWN, moreOf, ownerVault, wishOf, wishMet, giveMore, moreSlabs, ids };
})(typeof window !== 'undefined' ? window : globalThis);
