/* Bench v2 Auto battle: whose decks you can fight, and their win/loss records (Gandalf, 3 Dec 2026).
   One door, two backends, like the market:
   - Signed in (the cloud save): every player's playable deck is published to Firestore benchDecks/{uid}
     { name, deckName, cards {cardId: n}, size, updatedAt, wins, losses }. Everyone signed in reads them; you write your own;
     a friend may only add exactly 1 to your wins or losses (firestore.rules). Friends' honour, like the rest.
   - ?local (one device, the Playwright specs): the other players on this device are the friends; records in localStorage.
   Plus the two starter decks, played by the bot, so there is always someone to fight. */
(function (global, Save) {
  'use strict';
  const R = global.MosjesAutoRules;
  const KEY = 'mosjes.benchv2.autobattle';
  let lastSig = null;   // what we published last (cloud), so an unchanged deck is not written again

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
    return Save.profiles().map((p) => { const d = deckOf(Object.assign(Save.defaults(), p)); return d && Object.assign({ key: p.id }, d, recs[p.id] || {}); }).filter(Boolean);
  }

  /* ----- Firestore ----- */
  function ref(uid) { const a = Save.cloud.api(); return a.fs.doc(a.db, 'benchDecks', uid); }
  async function cloudFriends() {
    const a = Save.cloud.api(), snap = await a.fs.getDocs(a.fs.collection(a.db, 'benchDecks'));
    const out = [];
    snap.forEach((x) => {
      const d = x.data(), cards = global.MosjesRecall.deckList(d.cards || {});
      if (!global.MosjesClean.deck(cards)) return;   // a broken deck is nobody's opponent
      out.push({ key: x.id, name: d.name, deckName: d.deckName, cards, wins: d.wins || 0, losses: d.losses || 0,
        sleeve: d.sleeve || '', mat: d.mat || '', pic: d.pic || '', frame: d.frame || '' });
    });
    return out;
  }

  const Pool = {
    /* { opponents: [{ key, kind: 'friend' | 'starter', name, deckName, cards, size, wins, losses }] (friends first),
         mine: your deck's { wins, losses } }. Never rejects. */
    async list() {
      let friends = [];
      try { friends = cloud() ? await cloudFriends() : localFriends(); } catch (e) { console.warn('[autobattle] friends\' decks did not load', e); }
      const k = myKey(), me = friends.find((d) => d.key === k) || (cloud() ? null : readLocal()[k]);
      return { opponents: R.pool(friends, starters(), k), mine: { wins: (me && me.wins) || 0, losses: (me && me.losses) || 0 } };
    },
    /* Put your deck online (cloud only) when it can be played and changed since the last time. */
    async publish() {
      if (!cloud()) return false;
      const d = deckOf(Save.me()), sig = d && R.sig(d.cards) + '|' + d.name + '|' + d.deckName + '|' + [d.sleeve, d.mat, d.pic, d.frame].join(',');
      if (!d || sig === lastSig) return false;
      try {
        await global.MosjesFlexShare.putLook(ref(Save.cloud.uid()), Object.assign(d, { size: R.size(d.cards), updatedAt: Date.now() }), { merge: true });
        lastSig = sig;
        return true;
      } catch (e) { console.warn('[autobattle] publish failed', e); return false; }
    },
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
})(window, window.MosjesSave);
