/* Bench v2 "Nice or Ice" (28 Dec 2026): your votes and the results. A vote is on this device at once and goes online a moment
   after your last swipe (one write for many swipes: writes are the tightest part of the free plan), when the box closes or the tab hides.
   Online: cardVotes/{week}/by/{uid} { nice: [card ids], ice: [card ids], at }: only you read and write yours while the week runs,
   everyone reads them when it is over (firestore.rules). ?local: the profiles on this device are the players.
   A finished week never changes, so its count is read once per device.
   MosjesVotes: cards(), mine() → { nice, ice }, put(card id, 'nice'|'ice'|null), pull() = also what you voted on another device,
   send(), results() → Promise<tally|null>, known() = the results if already read, closesAt(), seen(what) / see(what): Home's bar ('vote', 'results'). */
(function (global, Save) {
  'use strict';
  const R = global.MosjesVoteRules, KEY = 'mosjes.bench.votes.', WAIT = 8000;
  const F = () => global.MosjesFire;
  const online = () => Save.mode === 'cloud';
  const myId = () => (online() ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id);
  const now = () => global.MarketService.now();
  const round = () => R.round(now());
  const cards = () => global.MOSJES_DECK.cards;
  const ids = () => cards().map((c) => c.id);

  const read = (k) => { try { return JSON.parse(global.localStorage.getItem(KEY + k)) || null; } catch (e) { return null; } };
  const write = (k, v) => { try { global.localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* full or private: this visit only */ } };
  const place = (r, id) => r + '.' + id;
  /* Weeks before the last one are of no use any more. */
  function tidy() {
    const old = Object.keys(global.localStorage).filter((k) => k.startsWith(KEY) && parseInt(k.slice(KEY.length), 10) < round() - 1);
    old.forEach((k) => global.localStorage.removeItem(k));
  }

  let cur = null;   // { key, nice, ice, dirty }: this week's votes of the player who is signed in
  function mine() {
    const key = place(round(), myId());
    if (!cur || cur.key !== key) cur = Object.assign({ key, nice: [], ice: [], dirty: false }, read(key));
    return cur;
  }
  const keep = () => write(cur.key, cur);
  let timer = 0;
  function put(id, side) {
    const v = mine();
    v.nice = v.nice.filter((x) => x !== id); v.ice = v.ice.filter((x) => x !== id);
    if (side) v[side].push(id);
    v.dirty = true;
    keep();
    global.clearTimeout(timer);
    timer = global.setTimeout(send, WAIT);
  }
  async function send() {
    global.clearTimeout(timer);
    const v = mine();
    if (!online() || !myId() || !v.dirty) return;
    const [r, id] = [round(), myId()];
    v.dirty = false;
    try { await F().fs().setDoc(F().ref('cardVotes/' + r + '/by/' + id), { nice: v.nice, ice: v.ice, at: now() }); } catch (e) { v.dirty = true; console.warn('[votes] kept on this device', e); }
    write(v.key, v);
  }
  const pulled = new Set();
  async function pull() {
    const v = mine();
    if (!online() || !myId() || pulled.has(v.key)) return;
    try {
      const snap = await F().fs().getDoc(F().ref('cardVotes/' + round() + '/by/' + myId()));
      pulled.add(v.key);
      const d = snap.exists() ? snap.data() : {}, have = new Set(v.nice.concat(v.ice));
      ['nice', 'ice'].forEach((s) => { v[s] = v[s].concat((d[s] || []).filter((x) => !have.has(x))); });
      write(v.key, v);
    } catch (e) { console.warn('[votes] not readable', e); }
    send();
  }

  let busy = null;
  const known = () => read(place(round() - 1, 'results'));
  function results() {
    const r = round() - 1, got = known();
    if (got) return Promise.resolve(got);
    if (!myId()) return Promise.resolve(null);
    if (!busy) busy = fetchAll(r).then((l) => { const t = R.tally(l, ids()); write(place(r, 'results'), t); return t; })
      .catch((e) => { console.warn('[votes] no results', e); return null; }).finally(() => { busy = null; });
    return busy;
  }
  async function fetchAll(r) {
    if (online()) return (await F().fs().getDocs(F().col('cardVotes/' + r + '/by'))).docs.map((d) => d.data());
    return Object.keys(global.localStorage).filter((k) => k.startsWith(KEY + r + '.') && !k.endsWith('.results')).map((k) => read(k.slice(KEY.length)));
  }

  const seenKey = (what) => place(round(), 'seen-' + what + '.' + myId());
  const seen = (what) => !!read(seenKey(what));
  const see = (what) => { tidy(); write(seenKey(what), 1); };

  global.document.addEventListener('visibilitychange', () => { if (global.document.visibilityState === 'hidden' && cur && cur.dirty) send(); });
  global.MosjesVotes = { cards, mine, put, pull, send, results, known, closesAt: () => R.closesAt(now()), seen, see };
})(window, window.MosjesSave);
