/* Bench v2 "Ask for a card" (Gandalf, 26 Dec 2026: "Gandoe is looking for [card - grade / rarity]", and which No.). As many
   asks at once as things up for trade (swap.maxUp, 6). Online: swapAsks/{uid}_1 … _6 (and {uid}, from the first day) { name, cardId, grade, finish, no, at }, everyone signed in reads them, only you write
   yours (firestore.rules). ?local: swapAsks [] in the device's market world, with the owner's id.
   grade: 'any' | 'raw' | '7' | '8' | '9' (that or better) | '10'. finish: the versions that are fine, [] = any (Gandalf, 26 Dec: "ask for multiple foils, they can pick which they have to offer"). no: 0 = any (only a 10 has one).
   An ask moves nothing. A friend who has the card puts it up for trade the normal way (js/market/swap-*.js), and every post
   that fits stands under "Found for you" with the one who asked. It goes away by itself once you have the card, or after DAYS.
   MosjesAsks: list() → Promise<asks> (read at most once a minute), now() → the asks last read, others() / mine() → lists, put(ask),
   drop(ask id), fits(ask, thing), text(ask), most(). MarketService.getSwaps() also gives { myAsks, asks, found }. Screens: js/app/ask-ui.js. */
(function (global, Save) {
  'use strict';
  const GRADES = [['any', 'Any'], ['raw', 'Raw card'], ['7', '7 or better'], ['8', '8 or better'], ['9', '9 or better'], ['10', '10']];
  const FINISHES = ['normal', 'holo', 'woozy', 'grinna', 'confetti', 'wavey', 'coderegen', 'dubbel'];
  const DAYS = 14, AGAIN = 60 * 1000, MAX_NO = 9999;
  const S = () => global.MosjesSwap;
  const W = () => global.MosjesMarketWorld;
  const F = () => global.MosjesFire;
  const online = () => Save.mode === 'cloud';
  const myId = () => (online() ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id);
  const time = () => global.MarketService.now();

  /* Friends write these records: one the screens can't draw is left unseen. */
  const sound = (a) => !!a && typeof a.name === 'string' && !!a.name && a.name.length <= 20 && global.MosjesClean.card(a.cardId)
    && GRADES.some((g) => g[0] === a.grade) && Array.isArray(a.finish) && a.finish.every((f) => FINISHES.indexOf(f) >= 0) && Number.isInteger(a.no) && a.no >= 0 && a.no <= MAX_NO && Number.isFinite(a.at);
  /* The first hours an ask had one version, as text ('any' or a name). */
  const whole = (a) => (a && typeof a.finish === 'string' ? Object.assign({}, a, { finish: a.finish === 'any' ? [] : [a.finish] }) : a);
  const fresh = (a) => time() - a.at < DAYS * 24 * 3600 * 1000;

  let read = [], readAt = 0, readFor = null, busy = null;
  function local() { const w = W().load(); return w.swapAsks || (w.swapAsks = []); }
  async function fetchAll() {
    const f = F(), id = myId();
    try {
      const snap = await f.fs().getDocs(f.col('swapAsks'));
      read = snap.docs.map((d) => Object.assign({}, d.data(), { id: d.id, owner: d.id.replace(/_\d$/, '') }));
    } catch (e) { console.warn('[asks] not readable', e); read = []; }
    readAt = Date.now(); readFor = id;
    return now();
  }
  const now = () => (online() ? (readFor === myId() ? read : []) : local()).map(whole).filter((a) => sound(a) && fresh(a)).sort((a, b) => b.at - a.at);
  function list() {
    if (!online() || !myId() || (readFor === myId() && Date.now() - readAt < AGAIN)) return Promise.resolve(now());
    if (!busy) busy = fetchAll().finally(() => { busy = null; });
    return busy;
  }
  const mine = () => now().filter((a) => a.owner === myId());
  const most = () => S().cfg().maxUp;
  const others = () => now().filter((a) => a.owner !== myId());

  /* One more ask of yours. → { ask } | { error } */
  async function put(o) {
    const p = Save.me(), id = myId();
    if (!p || !id) return { error: 'Sign in first.' };
    if (o.finish.length === FINISHES.length) o = Object.assign({}, o, { finish: [] });   // all of them = any
    const a = { name: p.name, cardId: o.cardId, grade: o.grade, finish: FINISHES.filter((f) => o.finish.indexOf(f) >= 0), no: o.grade === '10' ? o.no || 0 : 0, at: time() };
    if (!sound(a)) return { error: 'Pick a card first.' };
    await list();
    const up = mine();
    if (up.some((x) => ['cardId', 'grade', 'finish', 'no'].every((k) => String(x[k]) === String(a[k])))) return { error: 'You already ask for this.' };
    if (up.length >= most()) return { error: 'You have ' + most() + ' asks up. Take one down first.' };
    /* The first free place; an ask that ran out (DAYS) or can't be drawn does not hold one. */
    const at = Array.from({ length: most() }, (_, i) => id + '_' + (i + 1)).find((x) => !up.some((y) => y.id === x));
    const row = Object.assign({ id: at, owner: id }, a);
    global.MosjesSwapVaults.share(true);   // friends who have it can ask for your slabs (30 Dec 2026)
    if (online()) {
      try { await F().fs().setDoc(F().ref('swapAsks/' + at), a); } catch (e) { console.warn('[asks]', e); return { error: 'Your ask did not go up. Try again later.' }; }
      read = read.filter((x) => x.id !== at).concat(row);
    } else {
      W().load().swapAsks = local().filter((x) => x.id !== at).concat(row);
      W().save();
    }
    return { ask: row };
  }
  async function drop(id) {
    if (!mine().some((a) => a.id === id)) return {};
    if (online()) {
      try { await F().fs().deleteDoc(F().ref('swapAsks/' + id)); } catch (e) { console.warn('[asks]', e); return { error: 'That did not work. Try again later.' }; }
      read = read.filter((x) => x.id !== id);
    } else { W().load().swapAsks = local().filter((x) => x.id !== id); W().save(); }
    return {};
  }

  /* No to what a friend asked for your card (post.wish, js/market/swap-counter.js): kept on your ask, so they see it (30 Dec 2026). */
  const saidNo = (a, postId) => !!a && Array.isArray(a.said) && a.said.indexOf(postId) >= 0;
  async function sayNo(post) {
    const t = S().thing(post), a = mine().find((x) => t && x.cardId === t.cardId);
    if (!a) return {};
    const said = (a.said || []).concat(post.id).slice(-20);
    if (online()) {
      try { await F().fs().setDoc(F().ref('swapAsks/' + a.id), { said }, { merge: true }); } catch (e) { console.warn('[asks]', e); return { error: 'That did not work. Try again later.' }; }
      read = read.map((x) => (x.id === a.id ? Object.assign({}, x, { said }) : x));
    } else { W().load().swapAsks = local().map((x) => (x.id === a.id ? Object.assign({}, x, { said }) : x)); W().save(); }
    return {};
  }
  /* The friend a post of yours waits for: { name } while their ask is up and they did not say no. */
  function waitsFor(post) {
    const w = global.MosjesSwapCounter.wishOf(post), t = S().thing(post);
    const a = w && t && others().find((x) => x.owner === w.to && x.cardId === t.cardId);
    return a ? { name: a.name, no: saidNo(a, post.id) } : null;
  }

  /* Is this slab or raw card exactly what is asked? */
  function fits(a, x) {
    if (!a || !x || x.cardId !== a.cardId) return false;
    if (a.finish.length && a.finish.indexOf(S().finishOf(x)) < 0) return false;
    if (a.grade === 'any') return true;
    if (a.grade === 'raw') return S().isCard(x);
    return !S().isCard(x) && x.grade >= +a.grade && (!a.no || !!(x.topper && x.topper.no === a.no));
  }
  const orList = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1] : l.join(''));
  /* "Grade 10 · Holo or Fuzzy · No. 2"; '' when anything goes. */
  function text(a) {
    const g = a.grade === 'any' ? '' : a.grade === 'raw' ? 'Raw card' : 'Grade ' + (GRADES.find((x) => x[0] === a.grade) || [])[1];
    return [g, orList(a.finish.map((f) => global.MosjesCopies.NAMES[f])), a.no ? 'No. ' + a.no : ''].filter(Boolean).join(' · ');
  }
  /* Up for trade and right for one of your asks: exactly it, or the same card put up since you asked (a friend's answer to it). */
  const found = (asks, posts) => (posts || []).filter((p) => { const t = S().thing(p); return t && asks.some((a) => t.cardId === a.cardId && (fits(a, t) || p.at >= a.at)); });
  /* Did you get it since you asked? A new slab or copy in your save, or a raw card out of a swap (it keeps its old date). */
  function got(a, p, news) {
    const copies = global.MosjesCopies.list(p, a.cardId).map((copy) => ({ cardId: a.cardId, copy }));
    return (p.slabs || []).some((s) => s.at >= a.at && fits(a, s)) || copies.some((c) => c.copy.got >= a.at && fits(a, c))
      || (news || []).some((n) => n.kind === 'swapped' && n.t >= a.at && (n.got || []).some((b) => b.raw && fits(a, { cardId: b.cardId, copy: { finish: b.finish } })));
  }
  const seenKey = (p) => 'ask:' + p.id;

  /* The board's answer with the asks: your own, the others', and what is up for yours (new ones count as news). */
  [global.LocalMarketService, global.FirestoreMarketService].filter(Boolean).forEach((M) => {
    const before = M.getSwaps;
    M.getSwaps = async function () {
      const [d] = await Promise.all([before.call(M), list()]);
      const p = Save.me(), up = p ? mine() : [], done = d.error ? [] : up.filter((a) => got(a, p, d.news));
      done.forEach((a) => drop(a.id));
      d.asks = others(); d.myAsks = up.filter((a) => done.indexOf(a) < 0);
      const seen = online() ? (F().me || {}).seen || {} : (W().load().seen || {})[myId()] || {};
      d.found = found(d.myAsks, d.posts).map((x) => Object.assign(x, { isNew: !seen[seenKey(x)] }));
      d.fresh += d.found.filter((x) => x.isNew).length;
      if (d.myAsks.length) global.MosjesSwapVaults.share();
      return d;
    };
  });

  global.MosjesAsks = { GRADES, FINISHES, MAX_NO, list, now, most, mine, others, put, drop, fits, text, found, got, seenKey, saidNo, sayNo, waitsFor };
})(window, window.MosjesSave);
