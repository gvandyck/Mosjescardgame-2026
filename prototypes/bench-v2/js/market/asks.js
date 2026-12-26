/* Bench v2 "Ask for a card" (Gandalf, 26 Dec 2026: "Gandoe is looking for [card - grade / rarity]", and which No.). One ask
   per player. Online: swapAsks/{uid} { name, cardId, grade, finish, no, at }, everyone signed in reads them, only you write
   yours (firestore.rules). ?local: swapAsks [] in the device's market world, with the owner's id.
   grade: 'any' | 'raw' | '7' | '8' | '9' (that or better) | '10'. finish: 'any' or a version. no: 0 = any (only a 10 has one).
   An ask moves nothing. A friend who has the card puts it up for trade the normal way (js/market/swap-*.js), and every post
   that fits stands under "Found for you" with the one who asked. It goes away by itself once you have the card, or after DAYS.
   MosjesAsks: list() → Promise<asks> (read at most once a minute), now() → the asks last read, others() / mine(), put(ask),
   drop(), fits(ask, thing), text(ask). MarketService.getSwaps() also gives { ask, asks, found }. Screens: js/app/ask-ui.js. */
(function (global, Save) {
  'use strict';
  const GRADES = [['any', 'Any'], ['raw', 'Raw card'], ['7', '7 or better'], ['8', '8 or better'], ['9', '9 or better'], ['10', '10']];
  const FINISHES = ['any', 'normal', 'holo', 'confetti', 'wavey', 'dubbel'];
  const DAYS = 14, AGAIN = 60 * 1000, MAX_NO = 9999;
  const S = () => global.MosjesSwap;
  const W = () => global.MosjesMarketWorld;
  const F = () => global.MosjesFire;
  const online = () => Save.mode === 'cloud';
  const myId = () => (online() ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id);
  const time = () => global.MarketService.now();

  /* Friends write these records: one the screens can't draw is left unseen. */
  const sound = (a) => !!a && typeof a.name === 'string' && !!a.name && a.name.length <= 20 && global.MosjesClean.card(a.cardId)
    && GRADES.some((g) => g[0] === a.grade) && FINISHES.indexOf(a.finish) >= 0 && Number.isInteger(a.no) && a.no >= 0 && a.no <= MAX_NO && Number.isFinite(a.at);
  const fresh = (a) => time() - a.at < DAYS * 24 * 3600 * 1000;

  let read = [], readAt = 0, readFor = null, busy = null;
  function local() { const w = W().load(); return w.swapAsks || (w.swapAsks = []); }
  async function fetchAll() {
    const f = F(), id = myId();
    try {
      const snap = await f.fs().getDocs(f.col('swapAsks'));
      read = snap.docs.map((d) => Object.assign({}, d.data(), { owner: d.id }));
    } catch (e) { console.warn('[asks] not readable', e); read = []; }
    readAt = Date.now(); readFor = id;
    return now();
  }
  const now = () => (online() ? (readFor === myId() ? read : []) : local()).filter((a) => sound(a) && fresh(a)).sort((a, b) => b.at - a.at);
  function list() {
    if (!online() || !myId() || (readFor === myId() && Date.now() - readAt < AGAIN)) return Promise.resolve(now());
    if (!busy) busy = fetchAll().finally(() => { busy = null; });
    return busy;
  }
  const mine = () => now().find((a) => a.owner === myId()) || null;
  const others = () => now().filter((a) => a.owner !== myId());

  /* Your ask, in place of the one you had. → { ask } | { error } */
  async function put(o) {
    const p = Save.me(), id = myId();
    if (!p || !id) return { error: 'Sign in first.' };
    const a = { name: p.name, cardId: o.cardId, grade: o.grade, finish: o.finish, no: o.grade === '10' ? o.no || 0 : 0, at: time() };
    if (!sound(a)) return { error: 'Pick a card first.' };
    if (online()) {
      try { await F().fs().setDoc(F().ref('swapAsks/' + id), a); } catch (e) { console.warn('[asks]', e); return { error: 'Your ask did not go up. Try again later.' }; }
      read = read.filter((x) => x.owner !== id).concat(Object.assign({ owner: id }, a));
    } else {
      W().load().swapAsks = local().filter((x) => x.owner !== id).concat(Object.assign({ owner: id }, a));
      W().save();
    }
    return { ask: a };
  }
  async function drop() {
    const id = myId();
    if (!id) return {};
    if (online()) {
      try { await F().fs().deleteDoc(F().ref('swapAsks/' + id)); } catch (e) { console.warn('[asks]', e); return { error: 'That did not work. Try again later.' }; }
      read = read.filter((x) => x.owner !== id);
    } else { W().load().swapAsks = local().filter((x) => x.owner !== id); W().save(); }
    return {};
  }

  /* Is this slab or raw card exactly what is asked? */
  function fits(a, x) {
    if (!a || !x || x.cardId !== a.cardId) return false;
    if (a.finish !== 'any' && S().finishOf(x) !== a.finish) return false;
    if (a.grade === 'any') return true;
    if (a.grade === 'raw') return S().isCard(x);
    return !S().isCard(x) && x.grade >= +a.grade && (!a.no || !!(x.topper && x.topper.no === a.no));
  }
  /* "Grade 10 · Fuzzy · No. 2"; '' when anything goes. */
  function text(a) {
    const g = a.grade === 'any' ? '' : a.grade === 'raw' ? 'Raw card' : 'Grade ' + (GRADES.find((x) => x[0] === a.grade) || [])[1];
    return [g, a.finish === 'any' ? '' : global.MosjesCopies.NAMES[a.finish], a.no ? 'No. ' + a.no : ''].filter(Boolean).join(' · ');
  }
  /* Up for trade and right for your ask: exactly it, or the same card put up since you asked (a friend's answer to it). */
  const found = (a, posts) => (a ? (posts || []).filter((p) => { const t = S().thing(p); return t && t.cardId === a.cardId && (fits(a, t) || p.at >= a.at); }) : []);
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
      const p = Save.me(), a = p && !d.error ? mine() : null;
      if (a && got(a, p, d.news)) drop();
      d.asks = others(); d.ask = p ? mine() : null;
      const seen = online() ? (F().me || {}).seen || {} : (W().load().seen || {})[myId()] || {};
      d.found = found(d.ask, d.posts).map((x) => Object.assign(x, { isNew: !seen[seenKey(x)] }));
      d.fresh += d.found.filter((x) => x.isNew).length;
      return d;
    };
  });

  global.MosjesAsks = { GRADES, FINISHES, MAX_NO, list, now, mine, others, put, drop, fits, text, found, got, seenKey };
})(window, window.MosjesSave);
