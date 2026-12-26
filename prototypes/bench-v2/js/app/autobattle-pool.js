/* Bench v2 Auto battle: whose decks you can fight, and their win/loss records (Gandalf, 3 Dec 2026).
   One door, two backends, like the market:
   - Signed in (the cloud save): every player's playable deck is published to Firestore benchDecks/{uid}
     { name, deckName, cards {cardId: n}, size, updatedAt, wins, losses }. Everyone signed in reads them; you write your own;
     a friend may only add exactly 1 to your wins or losses (firestore.rules). Friends' honour, like the rest.
     It follows your deck (24 Dec): every change goes online after a few seconds, and a deck that can't be played goes
     online as cards {} (the rules want a size of at least 1), so nobody fights the one you had before.
   - ?local (one device, the Playwright specs): the other players on this device are the friends; records in localStorage.
   Plus the two starter decks, played by the bot, so there is always someone to fight. */
(function (global, Save) {
  'use strict';
  const R = global.MosjesAutoRules;
  const KEY = 'mosjes.benchv2.autobattle';
  const DELAY = 3000;   // several cards in a row are one write
  let lastSig = null;   // what we published last (cloud), so an unchanged deck is not written again
  let timer = null;
  let sending = false, again = false;   // a write is on its way; your deck may have changed meanwhile

  const D = () => global.MosjesDeck;
  const starters = () => (global.MOSJES_DECK.decks || []).filter((d) => d.starter);
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid();
  const myKey = () => (Save.mode === 'cloud' ? Save.cloud && Save.cloud.uid() : Save.current() && Save.current().id);
  const deckNameOf = (p) => (p.starterDeck && p.starterDeck.name) || 'Own deck';
  /* A player's deck as published: null when it can't be played. */
  function deckOf(p) {
    if (!p || !Array.isArray(p.deck) || !D() || !D().check(p).ok) return null;
    /* Coin sinks (8 Dec): your sleeve, playmat, picture and frame go with your deck ('' = default). Only once you have p.flex. */
    const look = p.flex && global.MosjesFlexShop ? global.MosjesFlexShop.worn(p) : null;
    return Object.assign({ name: p.name, deckName: deckNameOf(p), cards: D().counts(p) }, look);
  }

  /* ----- this device ----- */
  const readLocal = () => { try { return JSON.parse(global.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const writeLocal = (d) => { try { global.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } };
  function localFriends() {
    const recs = readLocal();
    return Save.profiles().filter((p) => Array.isArray(p.deck)).map((x) => {
      const p = Object.assign(Save.defaults(), x);
      return Object.assign({ key: p.id }, deckOf(p) || { name: p.name, deckName: deckNameOf(p), cards: {}, off: R.off({}) }, recs[p.id] || {});
    });
  }

  /* ----- Firestore ----- */
  function ref(uid) { const a = Save.cloud.api(); return a.fs.doc(a.db, 'benchDecks', uid); }
  async function cloudFriends() {
    const a = Save.cloud.api(), snap = await a.fs.getDocs(a.fs.collection(a.db, 'benchDecks'));
    const out = [];
    snap.forEach((x) => out.push(friendOf(x)));
    return out.filter(Boolean);
  }
  /* A published deck → an opponent; null when it is broken (nobody's opponent). */
  function friendOf(x) {
    const d = x.data(), cards = global.MosjesRecall.deckList(d.cards || {});
    const empty = !!d.cards && typeof d.cards === 'object' && !Object.keys(d.cards).length;
    if (!empty && !global.MosjesClean.deck(cards)) return null;
    return { key: x.id, name: d.name, deckName: d.deckName, cards, off: R.off(cards, d.size), wins: d.wins || 0, losses: d.losses || 0,
      sleeve: d.sleeve || '', mat: d.mat || '', pic: d.pic || '', frame: d.frame || '' };
  }
  /* Your deck can't be played: take the cards of the last one that could offline. Your record stays. */
  async function withdraw(r) {
    const fs = Save.cloud.api().fs, s = await fs.getDoc(r);
    if (s.exists() && R.size(s.data().cards)) await fs.updateDoc(r, { cards: {}, size: 1, updatedAt: Date.now() });
  }

  /* One write of your deck as it is now. false = nothing new, or it didn't arrive (the next call tries again). */
  async function send() {
    const me = cloud() && Save.me();
    if (!me || !Array.isArray(me.deck)) return false;
    const d = deckOf(me);
    const sig = Save.cloud.uid() + '|' + (d ? R.sig(d.cards) + '|' + d.name + '|' + d.deckName + '|' + [d.sleeve, d.mat, d.pic, d.frame].join(',') : 'off');
    if (sig === lastSig) return false;
    try {
      const r = ref(Save.cloud.uid());
      if (!d) await withdraw(r);
      else {
        Object.assign(d, { size: R.size(d.cards), updatedAt: Date.now() });
        /* mergeFields, never merge: merge also merges inside cards, so a card you took out would stay. Your record stays. */
        await global.MosjesFlexShare.putLook(r, d, { mergeFields: Object.keys(d) });
      }
      lastSig = sig;
      return true;
    } catch (e) { console.warn('[autobattle] publish failed', e); return false; }
  }

  const Pool = {
    /* { opponents: [{ key, kind: 'friend' | 'starter', name, deckName, cards, size, wins, losses }] (friends first),
         mine: your deck's { wins, losses } }. A friend with off = why they can't be fought now. Never rejects. */
    async list() {
      let friends = [];
      try { friends = cloud() ? await cloudFriends() : localFriends(); } catch (e) { console.warn('[autobattle] friends\' decks did not load', e); }
      const k = myKey(), me = friends.find((d) => d.key === k) || (cloud() ? null : readLocal()[k]);
      return { opponents: R.pool(friends, starters(), k), mine: { wins: (me && me.wins) || 0, losses: (me && me.losses) || 0 } };
    },
    /* The friend's deck as it is right now (the list may have been open for a while). null = gone or broken.
       No connection: the one from the list. */
    async fresh(opp) {
      if (opp.kind !== 'friend') return opp;
      try {
        let d;
        if (cloud()) { const s = await Save.cloud.api().fs.getDoc(ref(opp.key)); d = s.exists() ? friendOf(s) : null; }
        else d = localFriends().find((x) => x.key === opp.key);
        return R.pool([d], [], null)[0] || null;
      } catch (e) { console.warn('[autobattle] the newest deck did not load', e); return opp; }
    },
    /* Put your deck online (cloud only) when it changed since the last time. One write at a time (26 Dec: on a slow connection
       "can't play" landed after the fixed deck and stayed there): a call while one is on its way returns at once, and the
       deck as it is then goes after it. */
    async publish() {
      if (sending) { again = true; return false; }
      sending = true;
      try {
        let sent;
        do { again = false; sent = await send(); } while (again);
        return sent;
      } finally { sending = false; }
    },
    /* Your save changed: put the deck online in a moment. */
    soon() { if (!timer) timer = global.setTimeout(() => { timer = null; Pool.publish(); }, DELAY); },
    /* Leaving the tab: what waits goes now. */
    leave() { if (timer) { global.clearTimeout(timer); timer = null; Pool.publish(); } },
    /* After a fight: your own deck's record and (a friend's deck) theirs. result is from your side. Starter decks keep none. */
    async record(opp, result) {
      if (result === 'draw') return;
      const jobs = [[myKey(), result]];
      if (opp && opp.kind === 'friend') jobs.push([opp.key, R.flip(result)]);
      if (!cloud()) {
        const d = readLocal();
        jobs.forEach(([k, r]) => { if (k) d[k] = R.record(d[k], r); });
        writeLocal(d);
        return;
      }
      const a = Save.cloud.api();
      await Promise.all(jobs.map(([k, r]) => a.fs.updateDoc(ref(k), { [r === 'win' ? 'wins' : 'losses']: a.fs.increment(1) })
        .catch((e) => console.warn('[autobattle] record failed for', k, e))));
    },
    myKey,
    /* Tests only. */
    reset() { lastSig = null; try { global.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };
  global.MosjesAutoPool = Pool;
  if (Save.cloud && Save.cloud.onChange) Save.cloud.onChange(Pool.soon);
  if (global.document) global.document.addEventListener('visibilitychange', () => { if (global.document.hidden) Pool.leave(); });
})(window, window.MosjesSave);
