/* Bench v2 Swap on this device (?local: other profiles are the other players). Same methods as js/market/swap-fire.js:
     getSwaps() swapPost(slabId) swapUnpost(postId) swapOffer(postId, slabIds) swapWithdraw(offerId)
     swapDecline(offerId) swapAccept(offerId, at)
   Counter offers (21 Dec, js/market/swap-counter.js): swapCounter(offerId, ask) by the owner, swapReoffer(offerId, slabIds,
   coins, topUp, keepCards, agree) by the one who offered (a counter back, or with agree: Yes to the owner's counter; on this
   device the swap is then done at once).    Everything lives in the device's market world: swapPosts [], swapOffers [], swapNews { playerId: [] }. Nothing here
   has a clock, so it never catches the world up (W.tick): the Vault asks for swaps and must not start the Market. */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const Local = global.LocalMarketService;
  const S = () => global.MosjesSwap;
  const K = () => global.MosjesSwapCounter;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const ok = (v) => Promise.resolve(v);
  const fail = (error) => Promise.resolve({ error });
  const me = () => Save.me();
  const posts = () => W.load().swapPosts || (W.load().swapPosts = []);
  const offers = () => W.load().swapOffers || (W.load().swapOffers = []);
  const newsOf = (id) => { const all = W.load().swapNews || (W.load().swapNews = {}); return all[id] || []; };
  const tell = (id, entry) => { const now = W.now(), list = S().news(newsOf(id), entry, now); W.load().swapNews[id] = list; };
  const drop = (list, x) => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); };

  /* Change any profile on this device. */
  function edit(id, fn) {
    const cur = Save.current();
    if (cur && cur.id === id) return Save.changeMe(fn);
    const prof = Save.profiles().find((x) => x.id === id);
    if (!prof) return null;
    const p = Object.assign(Save.defaults(), clone(prof));
    fn(p);
    return Save.update(id, { slabs: p.slabs, slabVault: p.slabVault, coins: p.coins, ledger: p.ledger, copies: p.copies, collection: p.collection });   // raw cards too (20 Dec)
  }
  /* An offer goes back to who made it, with a word why. */
  function giveBack(o, kind) {
    drop(offers(), o);
    edit(o.from, (p) => { S().back(p, o.slabs); S().addCards(p, o.cards); S().earn(p, S().coinsOf(o)); });
    if (kind) tell(o.from, { kind, who: o.ownerName, got: S().things(o).map(S().brief), want: o.want, gotCoins: S().coinsOf(o) });
  }
  /* The offers on a post go home; so do the owner's own offers elsewhere that name it (its slab leaves or comes back). */
  function postGone(post, keep) {
    offers().filter((o) => o.post === post.id).forEach((o) => giveBack(o, 'gone'));
    offers().filter((o) => o !== keep && S().postIds(o).indexOf(post.id) >= 0).forEach((o) => giveBack(o, keep ? 'gone' : null));
  }
  /* The owner takes a slab back: the offers on it go home too. */
  function endPost(post) {
    drop(posts(), post);
    edit(post.owner, (p) => { if (post.slab) S().back(p, [post.slab]); S().addCards(p, post.card ? [post.card] : []); S().earn(p, S().coinsOf(post)); });
    postGone(post);
  }
  const mineUp = (uid) => S().upSlabs(posts(), uid);
  /* The offerer's slabs that are up, as the offer names them: each still in its open post, exactly. */
  const postedOk = (o) => S().postIds(o).every((id, i) => { const x = posts().find((y) => y.id === id); return !!x && x.owner === o.from && !!x.slab && x.slab.id === (S().postSlabs(o)[i] || {}).id; });

  /* The swap itself: the owner gets the offer (and pays any top-up), the offerer the post (and the top-up). */
  function deal(o, post) {
    const now = W.now(), top = K().topUpOf(o);
    drop(offers(), o);
    drop(posts(), post);
    /* The offerer's own posts whose slabs go along: down, their coins home, the offers on them home. */
    const own = S().postIds(o).map((id) => posts().find((x) => x.id === id)).filter(Boolean);
    own.forEach((x) => drop(posts(), x));
    const theirs = S().coinsOf(o), mine = S().coinsOf(post) + top, extra = o.moreSlabs || [], ownCoins = own.reduce((t, x) => t + S().coinsOf(x), 0);
    const up = S().thing(post), got = S().things(o).map(S().brief), gave = [S().brief(up)].concat(extra.map(S().brief));
    edit(o.owner, (x) => { global.MosjesBuyHold.close(x); S().take(x, extra.map((s) => s.id)); S().receive(x, o.slabs.concat(S().postSlabs(o)), now); S().addCards(x, o.cards); S().earn(x, theirs); S().pay(x, top); });
    edit(o.from, (x) => { if (post.slab) S().receive(x, [post.slab], now); S().receive(x, extra, now); S().addCards(x, post.card ? [post.card] : []); S().earn(x, mine + ownCoins); });
    own.forEach((x) => postGone(x, o));
    tell(o.owner, { kind: 'swapped', who: o.fromName, got, gave, gotCoins: theirs, gaveCoins: mine });
    tell(o.from, { kind: 'swapped', who: post.ownerName, got: gave, gave: got, gotCoins: mine, gaveCoins: theirs });
    postGone(post, o);
    return o.slabs.concat(S().postSlabs(o)).map((s) => S().arrived(s, now)).concat(o.cards || []);
  }

  /* The owner said yes before you did (your counter, or a wish on the post): done now, when they still can. */
  function finish(o, post) {
    const owner = Save.profiles().find((x) => x.id === o.owner);
    const m = owner ? K().giveMore(Object.assign(Save.defaults(), clone(owner)), o, W.now()) : { error: 'gone' };
    if (m.error || (owner.coins || 0) + S().coinsOf(o) < K().topUpOf(o) || !postedOk(o)) return false;
    o.moreSlabs = m.slabs;
    deal(o, post);
    return true;
  }

  Object.assign(Local, {
    getSwaps() {
      const p = me(), now = W.now();
      if (!p) return ok({ now, posts: [], mine: [], offers: [], news: [], fresh: 0 });
      const seen = W.load().seen[p.id] || {};
      const mine = posts().filter((x) => x.owner === p.id).map((x) => Object.assign(clone(x), {
        offers: offers().filter((o) => o.post === x.id).map((o) => Object.assign(clone(o), { isNew: !seen[S().seenKey(o)] })) }));
      const made = offers().filter((o) => o.from === p.id).map((o) => Object.assign(clone(o), { target: clone(posts().find((x) => x.id === o.post) || null) }));
      const open = posts().filter((x) => x.owner !== p.id).map((x) => Object.assign(clone(x), { offered: (made.find((o) => o.post === x.id) || {}).id || null }));
      const news = newsOf(p.id).map((n) => Object.assign(clone(n), { isNew: !seen[n.id] }));
      made.forEach((o) => { o.askNew = o.turn === 'from' && !seen[K().askKey(o)]; });
      const fresh = mine.reduce((a, x) => a + x.offers.filter((o) => o.isNew).length, 0) + news.filter((n) => n.isNew).length + made.filter((o) => o.askNew).length;
      return ok({ now, posts: open.sort((a, b) => b.at - a.at), mine, offers: made, news, fresh });
    },
    swapPost(slabId, extra, wish) {   // wish: what you ask one friend for it (swap-counter.js wishOf); a slab id, or a raw card's pick (MosjesSwap.rawPick)
      const p = me(), add = extra || 0;
      if (!p) return fail('Sign in first.');
      const r = S().pick(p, [slabId], W.now(), 1);
      if (r.error) return fail(r.error);
      const most = S().cfg().maxUp;
      if (posts().filter((x) => x.owner === p.id).length >= most) return fail('You have ' + most + ' slabs up. Take one back first.');
      const post = Object.assign({ id: 'w' + W.now().toString(36) + Math.random().toString(36).slice(2, 6), owner: p.id, ownerName: p.name },
        r.slabs.length ? { slab: clone(r.slabs[0]) } : { card: clone(r.cards[0]) }, { at: W.now(), status: 'open' });
      const poor = S().coinsWhy(p, add);
      if (poor) return fail(poor);
      if (add) Object.assign(post, { coins: add });
      const w = wish && K().wishOf({ wish });
      if (w && w.topUp > (p.coins || 0) - add) return fail('You do not have that many coins.');
      if (w && w.give.some((id) => id === slabId || !(p.slabs || []).some((s) => s.id === id))) return fail('Pick from your own slabs.');
      if (w) post.wish = w;
      Save.changeMe((x) => { S().take(x, r.slabs.map((s) => s.id)); S().takeCards(x, r.cards); S().pay(x, add); post.vault = K().vaultOf(x, W.now(), null, w ? w.give : null); });
      posts().push(post);
      W.save();
      return ok({ post: clone(post) });
    },
    swapUnpost(postId) {
      const p = me(), post = posts().find((x) => x.id === postId);
      if (!post || !p || post.owner !== p.id) return fail('That slab is not up any more.');
      endPost(post);
      W.save();
      return ok({ back: true });
    },
    /* topUp: coins you ask from the owner (30 Dec). Exactly what the owner's wish asks for: the swap is done at once. */
    swapOffer(postId, slabIds, extra, more, topUp) {
      const top = topUp || 0, add = extra || 0, p = me(), post = posts().find((x) => x.id === postId);
      if (!p) return fail('Sign in first.');
      if (!post) return fail('That slab is not up any more.');
      if (post.owner === p.id) return fail('That is your own slab.');
      if (offers().some((o) => o.post === postId && o.from === p.id)) return fail('You already made an offer for it.');
      const r = S().pick(p, slabIds, W.now(), S().cfg().maxSlabs, mineUp(p.id), add);
      if (r.error) return fail(r.error);
      const offer = { id: postId + '_' + p.id, post: postId, owner: post.owner, ownerName: post.ownerName, from: p.id, fromName: p.name,
        slabs: clone(r.slabs), want: S().brief(S().thing(post)), at: W.now(), status: 'open' };
      if (r.cards.length) offer.cards = clone(r.cards);
      if (r.postIds.length) Object.assign(offer, { postIds: r.postIds, postSlabs: r.postSlabs });
      const poor = S().coinsWhy(p, add);
      if (poor) return fail(poor);
      if (add) Object.assign(offer, { coins: add });
      offer.turn = 'owner';
      const want = K().ids(more), seen = (post.vault || []).map((s) => s.id);
      if (want.some((id) => seen.indexOf(id) < 0)) return fail('Pick from their slabs.');
      if (want.length) offer.more = want;
      if (top) offer.topUp = top;
      Save.changeMe((x) => { S().take(x, r.slabs.map((s) => s.id)); S().takeCards(x, r.cards); S().pay(x, add); offer.vault = K().vaultOf(x, W.now(), mineUp(p.id)); });
      offers().push(offer);
      if (K().wishMet(offer, post) && finish(offer, post)) { W.save(); return ok({ offer: clone(offer), swapped: true }); }
      W.save();
      return ok({ offer: clone(offer) });
    },
    swapWithdraw(offerId) {
      const p = me(), o = offers().find((x) => x.id === offerId);
      if (!o || !p || o.from !== p.id) return fail('That offer is gone.');
      giveBack(o);
      W.save();
      return ok({ back: true });
    },
    swapDecline(offerId) {
      const p = me(), o = offers().find((x) => x.id === offerId);
      if (!o || !p || o.owner !== p.id) return fail('That offer is gone.');
      giveBack(o, 'declined');
      W.save();
      return ok({ declined: true });
    },
    swapAccept(offerId, at) {
      const p = me(), o = offers().find((x) => x.id === offerId), post = o && posts().find((x) => x.id === o.post);
      if (!o || !p || o.owner !== p.id || !post) return fail('That offer is gone.');
      if (o.turn === 'from') return fail('Wait for ' + o.fromName + '’s answer to your counter.');
      if (at && o.at !== at) return fail('The offer just changed. Look again.');
      if (K().topUpOf(o) > (p.coins || 0) + S().coinsOf(o)) return fail('You do not have that many coins.');
      if (!postedOk(o)) return fail('One of ' + o.fromName + '’s slabs in it is not up any more.');
      const m = K().giveMore(p, o, W.now());
      if (m.error) return fail(m.error);
      o.moreSlabs = m.slabs;
      const got = deal(o, post);
      W.save();
      return ok({ got });
    },
    /* The owner asks for something else: some of the offerer's slabs (held or in their vault) and coins either way. */
    swapCounter(offerId, ask) {
      const p = me(), o = offers().find((x) => x.id === offerId);
      if (!o || !p || o.owner !== p.id) return fail('That offer is gone.');
      if (o.turn === 'from') return fail('You already countered. Wait for ' + o.fromName + '.');
      const a = K().askOf({ turn: 'from', ask });
      const known = (o.slabs || []).concat(S().postSlabs(o), o.vault || []).map((s) => s.id);
      if (!a || a.slabs.some((id) => known.indexOf(id) < 0)) return fail('Pick from their slabs.');
      if (!a.slabs.length && !a.coins && !(a.cards && (o.cards || []).length)) return fail('Pick a slab first.');
      if (a.topUp > (p.coins || 0)) return fail('You do not have that many coins.');
      if (a.more.some((id) => !(p.slabs || []).some((s) => s.id === id))) return fail('Pick from your own slabs.');
      Object.assign(o, { ask: a, turn: 'from', askAt: W.now(), ownerVault: K().vaultOf(p, W.now(), null, a.more) });
      W.save();
      return ok({ countered: true });
    },
    /* The one who offered changes the offer: a counter back, No to a counter (the same slabs), or Yes (agree). */
    swapReoffer(offerId, slabIds, extra, topUp, keepCards, agree, more) {
      const p = me(), o = offers().find((x) => x.id === offerId), post = o && posts().find((x) => x.id === o.post);
      if (!o || !p || o.from !== p.id || !post) return fail('That offer is gone.');
      const coins = extra || 0, top = topUp || 0;
      if (agree && !(o.turn === 'from' && o.ask)) return fail('There is no counter to say yes to.');
      const r = K().reshape(p, o, slabIds, W.now(), keepCards !== false, null, mineUp(p.id), coins);
      if (r.error) return fail(r.error);
      if (coins - S().coinsOf(o) > (p.coins || 0)) return fail('You do not have that many coins.');
      const ask = o.ask, want = agree ? K().askOf(o).more : K().ids(more !== undefined ? more : o.more);
      const seen = K().ownerVault(o, post).map((s) => s.id);
      if (!agree && want.some((id) => seen.indexOf(id) < 0)) return fail('Pick from their slabs.');
      Save.changeMe((x) => { K().applyReshape(x, r, S().coinsOf(o), coins); o.vault = K().vaultOf(x, W.now(), mineUp(p.id)); });
      Object.assign(o, { slabs: clone(r.slabs), at: W.now(), turn: 'owner' });
      if (r.cards.length) o.cards = clone(r.cards); else delete o.cards;
      if (r.postIds.length) Object.assign(o, { postIds: r.postIds, postSlabs: r.postSlabs }); else { delete o.postIds; delete o.postSlabs; }
      if (coins) o.coins = coins; else delete o.coins;
      if (top) o.topUp = top; else delete o.topUp;
      if (want.length) o.more = want; else delete o.more;
      delete o.ask; delete o.askAt; delete o.agreed;
      if (agree) {
        Object.assign(o, { ask, agreed: true });
        if (K().matches(Object.assign({}, o, { turn: 'from' })) && finish(o, post)) {
          W.save();
          return ok({ swapped: true });
        }
        delete o.agreed;
      }
      W.save();
      return ok({ countered: true });
    }
  });

  const newsBefore = Local.getNews;
  Local.getNews = function (since) {
    return Local.getSwaps().then((s) => newsBefore.call(Local, since).then((n) => Object.assign(n, { newSwaps: s.fresh })));
  };
})(window, window.MosjesSave);
