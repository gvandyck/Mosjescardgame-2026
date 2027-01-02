/* Bench v2 Swap online. Same methods as js/market/swap-local.js; shared rules: js/market/swap.js.
   - swapPosts/{id} { owner, ownerName, slab, coins?, at, status: 'open' | 'done', offer }: a slab that is up. Everyone reads them.
   - swapOffers/{postId}_{from} { post, owner, ownerName, from, fromName, slabs, want, at, status: 'open' | 'accepted' |
     'declined', coins? }: the slabs offered. Only the two players read it.
   A held slab is in one of these and in nobody's save. Every move is ONE transaction (js/market/fire-act.js) that takes it
   out of one place and puts it in the other, and firestore.rules check both halves, so a slab is never in two places or in
   none. Nobody writes another player's save: after a yes the offerer's own game collects the slab (F.keep, below).
   Counter offers (21 Dec, js/market/swap-counter.js): offer.turn / ask / askAt / vault / topUp / agreed. The owner counters
   (only the offer changes), the offerer answers by reshaping what they hold; with agreed the owner's own game says yes
   by itself as soon as it sees it (F.swapSettle). */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const S = () => global.MosjesSwap;
  const K = () => global.MosjesSwapCounter;
  const GONE = 'That offer is gone.';
  const NOT_UP = 'That slab is not up any more.';

  const postRef = (id) => F.ref('swapPosts/' + id);
  const offerRef = (id) => F.ref('swapOffers/' + id);
  const meRef = () => F.ref('marketPlayers/' + F.uid);
  const doc = async (tx, ref) => { const s = await tx.get(ref); return s.exists() ? Object.assign({}, s.data(), { id: s.id }) : null; };
  const data = (x) => { const d = Object.assign({}, x); delete d.id; return d; };
  /* Your slabs exactly as the database has them: what goes on the board must be those (firestore.rules). */
  const stored = async (tx) => { const s = await tx.get(F.ref('players/' + F.uid)); return (s.exists() && s.data().slabs) || []; };
  const asStored = (c, ids) => ids.map((id) => c.stored.find((s) => s.id === id)).filter(Boolean);
  /* The coins of a move, with their row in the Market's own log. */
  const coins = (c, delta, ref) => {
    if (!delta) return;
    (delta > 0 ? S().earn : S().pay)(c.p, Math.abs(delta));
    F.ledger(c, delta, 'swap', ref);
  };
  const tell = (c, entry) => c.tx.set(meRef(), { swapNews: S().news(c.mp && c.mp.swapNews, entry, c.now) }, { merge: true });
  const move = (reads, apply, player) => F.act({ world: false, player }, reads, apply);

  function toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 5000);
  }
  const name = (slab) => global.MosjesMarketUI.cardName(slab.cardId);
  /* Others write these records: one the screens can't draw is left unseen (js/market/clean.js), or it stops the tab. */
  /* The grade report as the database checks it on the Market (soundScores): numbers 0..10, a missing part is fine. */
  const report = (c) => c == null || (typeof c === 'object' && ['centering', 'corners', 'surface', 'print']
    .every((k) => c[k] === undefined || (typeof c[k] === 'number' && c[k] >= 0 && c[k] <= 10)));
  const drawable = (slab) => global.MosjesClean.slab(slab) && report(slab.scores) && !global.MosjesRecall.about(slab);
  const dated = (d) => Number.isFinite(d.at) && typeof d.ownerName === 'string';
  /* A raw card (20 Dec): a card we know, its copy a map with a text finish. Its scores are never shown. */
  const drawableCard = (x) => !!x && global.MosjesClean.card(x.cardId) && !!x.copy && typeof x.copy === 'object' && !Array.isArray(x.copy)
    && (x.copy.finish == null || typeof x.copy.finish === 'string') && x.cardId !== 'the-protector';
  const drawableAny = (x) => (S().isCard(x) ? drawableCard(x) : drawable(x));
  const drawableWant = (w) => !!w && (w.raw ? global.MosjesClean.card(w.cardId) : drawable(w));
  const soundPost = (x) => dated(x) && !!S().thing(x) && drawableAny(S().thing(x));
  const soundOffer = (o) => dated(o) && typeof o.fromName === 'string' && Array.isArray(o.slabs) && (o.cards == null || Array.isArray(o.cards))
    && (S().things(o).length >= 1 || S().coinsOf(o) > 0) && S().things(o).every(drawableAny) && drawableWant(o.want);
  const nameOf = (x) => name(x) + (S().isCard(x) ? ' (raw)' : '');
  /* Your own open posts, as the board shows them (a slab that is up may go into an offer: postIds / postSlabs, swap.js). */
  const mineUp = () => S().upSlabs(F.swapPosts, F.uid);
  /* The posts an offer names, read in the move: [doc | null]. */
  const readPosted = async (tx, o) => Promise.all(S().postIds(o).map((id) => doc(tx, postRef(id))));
  /* Each named slab still up in its open post, exactly as named, by the one who offered. */
  const postedOk = (o, list) => list.every((x, i) => !!x && x.status === 'open' && x.owner === o.from && !!x.slab && x.slab.id === (S().postSlabs(o)[i] || {}).id);
  /* A named post is no longer this offer's to give: taken back, or gone in another swap. */
  const postedGone = (o, id) => S().postIds(o).some((pid) => { const x = F.swapPosts.find((y) => y.id === pid); return !x || (x.status === 'done' && x.offer !== id); });

  /* After a yes: the slab you swapped for comes to you, and both documents go. */
  const collect = (offerId) => move(async (tx) => {
    const o = await doc(tx, offerRef(offerId));
    return { o, post: o && await doc(tx, postRef(o.post)), own: o ? await readPosted(tx, o) : [], mp: await doc(tx, meRef()) };
  }, (c) => {
    if (!c.o || c.o.from !== c.uid || c.o.status !== 'accepted' || !c.post) F.stop(GONE);
    /* Your own posts whose slabs went along: down now, their coins home. */
    const own = c.own.filter((x) => x && x.owner === c.uid && x.status === 'done' && x.offer === offerId);
    own.forEach((x) => { coins(c, S().coinsOf(x), x.id); c.tx.delete(postRef(x.id)); });
    const got = S().coinsOf(c.post) + K().topUpOf(c.o), up = S().thing(c.post), extra = c.o.moreSlabs || [];
    if (c.post.slab) S().receive(c.p, [c.post.slab], c.now);
    S().receive(c.p, extra, c.now);
    S().addCards(c.p, c.post.card ? [c.post.card] : []);
    coins(c, got, c.post.id);
    c.tx.delete(postRef(c.post.id));
    c.tx.delete(offerRef(offerId));
    tell(c, { kind: 'swapped', who: c.post.ownerName, got: [S().brief(up)].concat(extra.map(S().brief)), gave: S().things(c.o).map(S().brief),
      gotCoins: got, gaveCoins: S().coinsOf(c.o) });
    return { done: 'Swapped! You got ' + [up].concat(extra).map(nameOf).join(', ') + (got ? ' and ' + got + ' coins' : '') + ' from ' + c.post.ownerName + '.' };
  });
  /* Your slabs come home: the owner said no, or the slab they were for is not up any more. */
  const reclaim = (offerId) => move(async (tx) => {
    const o = await doc(tx, offerRef(offerId));
    return { o, post: o && await doc(tx, postRef(o.post)), own: o ? await readPosted(tx, o) : [], mp: await doc(tx, meRef()) };
  }, (c) => {
    const o = c.o;
    if (!o || o.from !== c.uid) F.stop(GONE);
    const no = o.status === 'declined';
    const named = c.own.some((x) => !x || x.status !== 'open');   // a slab of yours that is up and in it: taken back or swapped
    const gone = o.status === 'open' && (!c.post || (c.post.status === 'done' && c.post.offer !== offerId) || named);
    if (!no && !gone) F.stop(GONE);
    const home = S().coinsOf(o), n = S().things(o).length;
    S().back(c.p, o.slabs);
    S().addCards(c.p, o.cards);
    coins(c, home, offerId);
    c.tx.delete(offerRef(offerId));
    tell(c, { kind: no ? 'declined' : 'gone', who: o.ownerName, got: S().things(o).map(S().brief), want: o.want, gotCoins: home });
    return { done: (no ? o.ownerName + ' said no' : name(o.want) + ' is not up any more') + ': your offer ' + (n === 1 ? 'is' : 'is all') + ' back' + (home ? ', and your ' + home + ' coins' : '') + '.' };
  });

  const busy = new Set();
  function once(id, run) {
    if (busy.has(id)) return;
    busy.add(id);
    run(id).then((r) => { if (r && r.done) toast(r.done); }).finally(() => busy.delete(id));
  }
  /* Your side of what others did while you were away, or just now. Goes along with the Market's other chores. */
  const tried = new Set();
  F.swapSettle = function () {
    if (!F.uid || !Save.cloud || Save.cloud.uid() !== F.uid || !Save.me()) return;
    /* The offerer said yes to your counter: your game finishes the swap (once per version of the offer). */
    F.swapIn.forEach((o) => {
      if (o.status !== 'open' || !o.agreed || o.turn === 'from' || !K().matches(Object.assign({}, o, { turn: 'from' }))) return;
      const key = o.id + ':' + o.at;
      if (tried.has(key)) return;
      tried.add(key);
      once(o.id, (id) => Fire.swapAccept(id, o.at).then((r) => (r && r.error ? { done: 'The swap with ' + o.fromName + ' did not go through: ' + r.error }
        : { done: 'Swapped! ' + o.fromName + ' said yes to your counter.' })));
    });
    /* An offer that is exactly what you asked that friend for (post.wish): your yes is already in it. */
    F.swapIn.forEach((o) => {
      const post = o.status === 'open' && o.turn !== 'from' && F.swapPosts.find((x) => x.id === o.post);
      if (!post || post.owner !== F.uid || post.status !== 'open' || !K().wishMet(o, post) || tried.has('w:' + o.id + ':' + o.at)) return;
      tried.add('w:' + o.id + ':' + o.at);
      once(o.id, (id) => Fire.swapAccept(id, o.at).then((r) => (r && r.error ? { done: 'The trade with ' + o.fromName + ' did not go through: ' + r.error }
        : { done: 'Traded! ' + o.fromName + ' said yes.' })));
    });
    /* Your counters whose slab list misses a slab you put in: send it again, once. */
    F.swapIn.forEach((o) => {
      const a = o.status === 'open' && K().askOf(o);
      if (!a || !a.more.length || tried.has('ov:' + o.id + ':' + o.askAt)) return;
      const seen = (o.ownerVault || []).map((s) => s.id);
      if (a.more.every((id) => seen.indexOf(id) >= 0)) return;
      tried.add('ov:' + o.id + ':' + o.askAt);
      once('ov:' + o.id, () => Fire.swapFillOwnerVault(o.id).catch(() => null));
    });
    /* Your open posts from before 21 Dec get your vault, once. */
    F.swapPosts.forEach((p) => {
      if (p.owner !== F.uid || p.status !== 'open' || p.vault || tried.has('v:' + p.id)) return;
      tried.add('v:' + p.id);
      once('v:' + p.id, (id) => Fire.swapFillVault(p.id).catch(() => null));
    });
    F.swapOut.forEach((o) => {
      if (o.status === 'accepted') return once(o.id, collect);
      if (o.status === 'declined') return once(o.id, reclaim);
      const post = F.swapPosts.find((x) => x.id === o.post);
      if (!post || (post.status === 'done' && post.offer !== o.id) || postedGone(o, o.id)) once(o.id, reclaim);
    });
  };
  const keep = F.keep;
  F.keep = function () { keep(); F.swapSettle(); };

  async function ready() {
    await F.start();
    try { await F.ensureTicked(); } catch (e) { console.warn('[market] catch-up', e); }
    F.keep();
  }

  Object.assign(Fire, {
    async getSwaps() {
      const empty = { now: F.now(), posts: [], mine: [], offers: [], news: [], fresh: 0 };
      try { await ready(); } catch (e) { console.error('[swap]', e); return Object.assign({ error: 'Swap is not reachable right now.' }, empty); }
      if (F.swapDown) return Object.assign({ error: 'Swap is not reachable right now.' }, empty);
      const uid = F.uid, seen = F.me.seen || {}, up = F.swapPosts.filter((x) => x.status === 'open' && soundPost(x));
      const mine = up.filter((x) => x.owner === uid).map((x) => Object.assign(F.clone(x), {
        offers: F.swapIn.filter((o) => o.post === x.id && o.status === 'open' && soundOffer(o)).map((o) => Object.assign(F.clone(o), { isNew: !seen[S().seenKey(o)] })) }));
      const made = F.swapOut.filter((o) => o.status === 'open' && soundOffer(o)).map((o) => Object.assign(F.clone(o), { target: F.clone(up.find((x) => x.id === o.post) || null) }));
      const posts = up.filter((x) => x.owner !== uid).map((x) => Object.assign(F.clone(x), { offered: (made.find((o) => o.post === x.id) || {}).id || null }));
      const news = (F.me.swapNews || []).map((n) => Object.assign(F.clone(n), { isNew: !seen[n.id] }));
      made.forEach((o) => { o.askNew = o.turn === 'from' && !seen[K().askKey(o)]; });
      mine.forEach((x) => x.offers.forEach((o) => { o.vault = (o.vault || []).filter(drawable); }));
      const shown = (l) => (Array.isArray(l) ? l.filter(drawable) : []);
      posts.forEach((x) => { x.vault = shown(x.vault); });
      made.forEach((o) => { if (o.target) o.target.vault = shown(o.target.vault); if (o.ownerVault) o.ownerVault = shown(o.ownerVault); });
      const fresh = mine.reduce((a, x) => a + x.offers.filter((o) => o.isNew).length, 0) + news.filter((n) => n.isNew).length + made.filter((o) => o.askNew).length;
      return { now: F.now(), posts: posts.sort((a, b) => b.at - a.at), mine, offers: made, news, fresh };
    },
    swapPost(slabId, extra, wish) {
      const add = extra || 0;
      return move(async (tx) => ({ stored: await stored(tx) }), (c) => {
        const r = S().pick(c.p, [slabId], c.now, 1);
        if (r.error) F.stop(r.error);
        const most = S().cfg().maxUp;
        if (F.swapPosts.filter((x) => x.owner === c.uid && x.status === 'open').length >= most) F.stop('You have ' + most + ' things up. Take one back first.');
        const raw = asStored(c, r.slabs.map((s) => s.id));
        if (r.slabs.length && !raw.length) F.stop('That slab is not saved yet. Try again.');
        const poor = S().coinsWhy(c.p, add);
        if (poor) F.stop(poor);
        const w = wish && K().wishOf({ wish });
        if (w && w.topUp > (c.p.coins || 0) - add) F.stop('You do not have that many coins.');
        if (w && w.give.some((id) => id === slabId || !(c.p.slabs || []).some((s) => s.id === id))) F.stop('Pick from your own slabs.');
        const ref = F.fs().doc(F.col('swapPosts'));
        const post = Object.assign({ owner: c.uid, ownerName: c.name }, raw.length ? { slab: raw[0] } : { card: r.cards[0] }, { at: c.now, status: 'open' }, add ? { coins: add } : {});
        S().take(c.p, raw.map((s) => s.id));
        S().takeCards(c.p, r.cards);
        coins(c, -add, ref.id);
        post.vault = K().vaultOf(c.p, c.now, null, w ? w.give : null);
        if (w) post.wish = w;
        c.tx.set(ref, post);
        return { post: Object.assign({ id: ref.id }, post) };
      });
    },
    async swapUnpost(postId) {
      for (const o of F.swapOut.filter((x) => x.status === 'open' && S().postIds(x).indexOf(postId) >= 0)) {
        const r = await Fire.swapWithdraw(o.id);   // your offer that names it comes home first (its slab is coming back)
        if (r && r.error) return r;
      }
      return move(async (tx) => ({ post: await doc(tx, postRef(postId)) }), (c) => {
        if (!c.post || c.post.owner !== c.uid || c.post.status !== 'open') F.stop(NOT_UP);
        if (c.post.slab) S().back(c.p, [c.post.slab]);
        S().addCards(c.p, c.post.card ? [c.post.card] : []);
        coins(c, S().coinsOf(c.post), postId);
        c.tx.delete(postRef(postId));
        return { back: true };
      });
    },
    /* topUp: coins you ask from the owner (30 Dec 2026). Exactly the owner's wish: their game says yes by itself. */
    swapOffer(postId, slabIds, extra, more, topUp) {
      const top = topUp || 0, add = extra || 0, want = K().ids(more);
      const id = () => postId + '_' + F.uid;
      return move(async (tx) => ({ post: await doc(tx, postRef(postId)), old: await doc(tx, offerRef(id())), stored: await stored(tx) }), (c) => {
        if (!c.post || c.post.status !== 'open') F.stop(NOT_UP);
        if (c.post.owner === c.uid) F.stop('That is your own slab.');
        if (c.old) F.stop(c.old.status === 'open' ? 'You already made an offer for it.' : 'Your last offer is still on its way back. Try again in a moment.');
        const r = S().pick(c.p, slabIds, c.now, S().cfg().maxSlabs, mineUp(), add);
        if (r.error) F.stop(r.error);
        const ids = r.slabs.map((s) => s.id), raw = asStored(c, ids);
        if (raw.length !== ids.length) F.stop('That slab is not saved yet. Try again.');
        const poor = S().coinsWhy(c.p, add);
        if (poor) F.stop(poor);
        const offer = Object.assign({ post: postId, owner: c.post.owner, ownerName: c.post.ownerName, from: c.uid, fromName: c.name, slabs: raw },
          r.cards.length ? { cards: r.cards } : {}, r.postIds.length ? { postIds: r.postIds, postSlabs: r.postSlabs } : {},
          { want: S().brief(S().thing(c.post)), at: c.now, status: 'open' }, add ? { coins: add } : {});
        S().take(c.p, ids);
        S().takeCards(c.p, r.cards);
        coins(c, -add, id());
        Object.assign(offer, { turn: 'owner', vault: K().vaultOf(c.p, c.now, mineUp()) });
        const seen = (c.post.vault || []).map((s) => s.id);
        if (want.some((x) => seen.indexOf(x) < 0)) F.stop('Pick from their slabs.');
        if (want.length) offer.more = want;
        if (top) offer.topUp = top;
        c.tx.set(offerRef(id()), offer);
        return { met: K().wishMet(offer, c.post), offer: Object.assign({ id: id() }, offer) };
      });
    },
    /* Always possible while it is not accepted: nothing here runs out by itself. */
    swapWithdraw(offerId) {
      return move(async (tx) => ({ o: await doc(tx, offerRef(offerId)) }), (c) => {
        if (!c.o || c.o.from !== c.uid) F.stop(GONE);
        if (c.o.status === 'accepted') F.stop('Too late: it was just accepted!');
        S().back(c.p, c.o.slabs);
        S().addCards(c.p, c.o.cards);
        coins(c, S().coinsOf(c.o), offerId);
        c.tx.delete(offerRef(offerId));
        return { back: true };
      });
    },
    swapDecline(offerId) {
      return move(async (tx) => ({ o: await doc(tx, offerRef(offerId)) }), (c) => {
        if (!c.o || c.o.owner !== c.uid || c.o.status !== 'open') F.stop(GONE);
        c.tx.set(offerRef(offerId), Object.assign(data(c.o), { status: 'declined' }));
        return { declined: true };
      }, false);
    },
    /* The owner asks for something else (only the offer changes; nothing moves until a yes). */
    /* A post from before 21 Dec has no vault: the owner's game adds it, so others can ask for more of their slabs. */
    swapFillVault(postId) {
      return move(async (tx) => ({ post: await doc(tx, postRef(postId)) }), (c) => {
        const post = c.post;
        if (!post || post.owner !== c.uid || post.status !== 'open' || post.vault) return { same: true };
        c.tx.set(postRef(postId), Object.assign(data(post), { vault: K().vaultOf(Save.me() || {}, c.now) }));
        return { filled: true };
      }, false);
    },
    /* A counter of yours whose slab list misses a slab you put in (sent before 21 Dec's fix): send the list again. */
    swapFillOwnerVault(offerId) {
      return move(async (tx) => ({ o: await doc(tx, offerRef(offerId)) }), (c) => {
        const o = c.o, a = o && K().askOf(o);
        if (!o || o.owner !== c.uid || o.status !== 'open' || !a) return { same: true };
        const seen = (o.ownerVault || []).map((s) => s.id);
        if (a.more.every((id) => seen.indexOf(id) >= 0)) return { same: true };
        c.tx.set(offerRef(offerId), Object.assign(data(o), { ownerVault: K().vaultOf(Save.me() || {}, c.now, null, a.more) }));
        return { filled: true };
      }, false);
    },
    swapCounter(offerId, ask) {
      return move(async (tx) => ({ o: await doc(tx, offerRef(offerId)) }), (c) => {
        const o = c.o;
        if (!o || o.owner !== c.uid || o.status !== 'open') F.stop(GONE);
        if (o.turn === 'from') F.stop('You already countered. Wait for ' + o.fromName + '.');
        const a = K().askOf({ turn: 'from', ask }), known = (o.slabs || []).concat(S().postSlabs(o), o.vault || []).map((s) => s.id);
        if (!a || a.slabs.some((id) => known.indexOf(id) < 0)) F.stop('Pick from their slabs.');
        if (!a.slabs.length && !a.coins && !(a.cards && (o.cards || []).length)) F.stop('Pick a slab first.');
        const mine = Save.me() || {};
        if (a.topUp > (mine.coins || 0)) F.stop('You do not have that many coins.');
        if (a.more.some((id) => !(mine.slabs || []).some((s) => s.id === id))) F.stop('Pick from your own slabs.');
        c.tx.set(offerRef(offerId), Object.assign(data(o), { ask: a, turn: 'from', askAt: c.now, ownerVault: K().vaultOf(mine, c.now, null, a.more) }));
        return { countered: true };
      }, false);
    },
    /* The one who offered changes what they hold: a counter back, No to a counter (same slabs), or Yes (agree). */
    swapReoffer(offerId, slabIds, extra, topUp, keepCards, agree, more) {
      const coinsNow = extra || 0, top = topUp || 0;
      return move(async (tx) => {
        const o = await doc(tx, offerRef(offerId));
        return { o, post: o && await doc(tx, postRef(o.post)), stored: await stored(tx) };
      }, (c) => {
        const o = c.o;
        if (!o || o.from !== c.uid || o.status !== 'open' || !c.post || c.post.status !== 'open') F.stop(GONE);
        if (agree && !(o.turn === 'from' && o.ask)) F.stop('There is no counter to say yes to.');
        const r = K().reshape(c.p, o, slabIds, c.now, keepCards !== false, (id) => asStored(c, [id])[0] || null, mineUp(), coinsNow);
        if (r.error) F.stop(r.error);
        const held = S().coinsOf(o);
        if (coinsNow - held > (c.p.coins || 0)) F.stop('You do not have that many coins.');
        const want = agree ? K().askOf(o).more : K().ids(more !== undefined ? more : o.more), seen = K().ownerVault(o, c.post).map((s) => s.id);
        if (!agree && want.some((x) => seen.indexOf(x) < 0)) F.stop('Pick from their slabs.');
        K().applyReshape(c.p, r, 0, 0);
        coins(c, held - coinsNow, offerId);
        const next = Object.assign(data(o), { slabs: r.slabs, at: c.now, turn: 'owner', vault: K().vaultOf(c.p, c.now, mineUp()) });
        ['cards', 'coins', 'topUp', 'ask', 'askAt', 'agreed', 'more', 'postIds', 'postSlabs'].forEach((k) => { delete next[k]; });
        if (want.length) next.more = want;
        if (r.cards.length) next.cards = r.cards;
        if (r.postIds.length) Object.assign(next, { postIds: r.postIds, postSlabs: r.postSlabs });
        if (coinsNow) next.coins = coinsNow;
        if (top) next.topUp = top;
        if (agree) Object.assign(next, { ask: o.ask, askAt: o.askAt, agreed: true });
        if (agree && !K().matches(Object.assign({}, next, { turn: 'from' }))) F.stop('That is not what was asked. Try again.');
        c.tx.set(offerRef(offerId), next);
        return agree ? { agreed: true } : { countered: true };
      });
    },
    swapAccept(offerId, at) {
      return move(async (tx) => {
        const o = await doc(tx, offerRef(offerId));
        return { o, post: o && await doc(tx, postRef(o.post)), own: o ? await readPosted(tx, o) : [], mp: await doc(tx, meRef()), stored: await stored(tx) };
      }, (c) => {
        const o = c.o;
        if (!o || o.owner !== c.uid || o.status !== 'open' || !c.post || c.post.status !== 'open') F.stop(GONE);
        if (!postedOk(o, c.own)) F.stop('One of ' + o.fromName + '’s slabs in it is not up any more.');
        const m = K().giveMore(c.p, o, c.now, (id) => asStored(c, [id])[0] || null);
        if (m.error) F.stop(m.error);
        if (o.turn === 'from') F.stop('Wait for ' + o.fromName + '’s answer to your counter.');
        if (at && o.at !== at) F.stop('The offer just changed. Look again.');
        const got = S().coinsOf(o), top = K().topUpOf(o);
        if (top > (c.p.coins || 0) + got) F.stop('You do not have that many coins.');
        global.MosjesBuyHold.close(c.p);
        S().take(c.p, m.slabs.map((s) => s.id));
        S().receive(c.p, o.slabs.concat(S().postSlabs(o)), c.now);
        S().addCards(c.p, o.cards);
        coins(c, got - top, offerId);
        c.tx.set(postRef(o.post), Object.assign(data(c.post), { status: 'done', offer: offerId }));
        /* The offerer's slabs that were up leave their own posts in this same move; the offers on those go home. */
        c.own.forEach((x) => c.tx.set(postRef(x.id), Object.assign(data(x), { status: 'done', offer: offerId })));
        c.tx.set(offerRef(offerId), Object.assign(data(o), { status: 'accepted' }, m.slabs.length ? { moreSlabs: m.slabs } : {}));
        tell(c, { kind: 'swapped', who: o.fromName, got: S().things(o).map(S().brief), gave: [S().brief(S().thing(c.post))].concat(m.slabs.map(S().brief)),
          gotCoins: got, gaveCoins: S().coinsOf(c.post) + top });
        return { got: o.slabs.concat(S().postSlabs(o)).map((s) => S().arrived(s, c.now)).concat(o.cards || []) };
      });
    }
  });

  const newsBefore = Fire.getNews;
  Fire.getNews = function (since) {
    return Promise.all([newsBefore.call(Fire, since), Fire.getSwaps()]).then(([n, s]) => Object.assign(n, { newSwaps: s.fresh }));
  };
})(window, window.MosjesSave);
