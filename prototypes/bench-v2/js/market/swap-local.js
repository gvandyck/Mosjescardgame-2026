/* Bench v2 Swap on this device (?local: other profiles are the other players). Same methods as js/market/swap-fire.js:
     getSwaps() swapPost(slabId) swapUnpost(postId) swapOffer(postId, slabIds) swapWithdraw(offerId)
     swapDecline(offerId) swapAccept(offerId)
   Everything lives in the device's market world: swapPosts [], swapOffers [], swapNews { playerId: [] }. Nothing here
   has a clock, so it never catches the world up (W.tick): the Vault asks for swaps and must not start the Market. */
(function (global, Save) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const Local = global.LocalMarketService;
  const S = () => global.MosjesSwap;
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
  /* The owner takes a slab back: the offers on it go home too. */
  function endPost(post) {
    drop(posts(), post);
    edit(post.owner, (p) => { if (post.slab) S().back(p, [post.slab]); S().addCards(p, post.card ? [post.card] : []); S().earn(p, S().coinsOf(post)); });
    offers().filter((o) => o.post === post.id).forEach((o) => giveBack(o, 'gone'));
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
      const fresh = mine.reduce((a, x) => a + x.offers.filter((o) => o.isNew).length, 0) + news.filter((n) => n.isNew).length;
      return ok({ now, posts: open.sort((a, b) => b.at - a.at), mine, offers: made, news, fresh });
    },
    swapPost(slabId, extra) {   // a slab id, or a raw card's pick (MosjesSwap.rawPick)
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
      Save.changeMe((x) => { S().take(x, r.slabs.map((s) => s.id)); S().takeCards(x, r.cards); S().pay(x, add); });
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
    swapOffer(postId, slabIds, extra) {
      const add = extra || 0, p = me(), post = posts().find((x) => x.id === postId);
      if (!p) return fail('Sign in first.');
      if (!post) return fail('That slab is not up any more.');
      if (post.owner === p.id) return fail('That is your own slab.');
      if (offers().some((o) => o.post === postId && o.from === p.id)) return fail('You already made an offer for it.');
      const r = S().pick(p, slabIds, W.now(), S().cfg().maxSlabs);
      if (r.error) return fail(r.error);
      const offer = { id: postId + '_' + p.id, post: postId, owner: post.owner, ownerName: post.ownerName, from: p.id, fromName: p.name,
        slabs: clone(r.slabs), want: S().brief(S().thing(post)), at: W.now(), status: 'open' };
      if (r.cards.length) offer.cards = clone(r.cards);
      const poor = S().coinsWhy(p, add);
      if (poor) return fail(poor);
      if (add) Object.assign(offer, { coins: add });
      Save.changeMe((x) => { S().take(x, r.slabs.map((s) => s.id)); S().takeCards(x, r.cards); S().pay(x, add); });
      offers().push(offer);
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
    swapAccept(offerId) {
      const p = me(), o = offers().find((x) => x.id === offerId), post = o && posts().find((x) => x.id === o.post);
      if (!o || !p || o.owner !== p.id || !post) return fail('That offer is gone.');
      const now = W.now();
      drop(offers(), o);
      drop(posts(), post);
      const theirs = S().coinsOf(o), mine = S().coinsOf(post);
      const up = S().thing(post), got = S().things(o).map(S().brief);
      Save.changeMe((x) => { global.MosjesBuyHold.close(x); S().receive(x, o.slabs, now); S().addCards(x, o.cards); S().earn(x, theirs); });
      edit(o.from, (x) => { if (post.slab) S().receive(x, [post.slab], now); S().addCards(x, post.card ? [post.card] : []); S().earn(x, mine); });
      tell(p.id, { kind: 'swapped', who: o.fromName, got, gave: [S().brief(up)], gotCoins: theirs, gaveCoins: mine });
      tell(o.from, { kind: 'swapped', who: post.ownerName, got: [S().brief(up)], gave: got, gotCoins: mine, gaveCoins: theirs });
      offers().filter((x) => x.post === post.id).forEach((x) => giveBack(x, 'gone'));
      W.save();
      return ok({ got: o.slabs.map((s) => S().arrived(s, now)).concat(o.cards || []) });
    }
  });

  const newsBefore = Local.getNews;
  Local.getNews = function (since) {
    return Local.getSwaps().then((s) => newsBefore.call(Local, since).then((n) => Object.assign(n, { newSwaps: s.fresh })));
  };
})(window, window.MosjesSave);
