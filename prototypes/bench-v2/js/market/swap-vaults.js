/* Bench v2: the slabs you could trade, for a friend who has the card you ask for (Gandalf, 30 Dec 2026: "when I send an offer
   'you have it', I want to already ask for slabs from their vault as extras"). Whoever asks for a card shows their slabs.
   Online: swapVaults/{uid} { vault, at }: everyone signed in reads it, only you write yours (firestore.rules); written when
   you ask, and once per visit while you have an ask up. It is only shown: every move checks the real save.
   ?local: read straight from the other profile. MarketService.swapVault(playerId) → Promise<[slab]>. */
(function (global, Save) {
  'use strict';
  const K = () => global.MosjesSwapCounter;
  const S = () => global.MosjesSwap;
  const W = global.MosjesMarketWorld, F = global.MosjesFire;
  const Local = global.LocalMarketService, Fire = global.FirestoreMarketService;

  Local.swapVault = function (id) {
    const p = Save.profiles().find((x) => x.id === id);
    return Promise.resolve(p ? K().vaultOf(p, W.now(), S().upSlabs(W.load().swapPosts, id)) : []);
  };
  let shown = null;   // whose vault went out this visit
  async function share(again) {
    if (Save.mode !== 'cloud' || !F || !F.uid || !Save.me() || (!again && shown === F.uid)) return;
    const uid = shown = F.uid;
    try { await F.fs().setDoc(F.ref('swapVaults/' + uid), { vault: K().vaultOf(Save.me(), F.now(), S().upSlabs(F.swapPosts, uid)), at: F.now() }); } catch (e) { console.warn('[swap vault]', e); }
  }
  if (Fire) Fire.swapVault = async function (id) {
    try {
      const s = await F.fs().getDoc(F.ref('swapVaults/' + id)), v = s.exists() && s.data().vault;
      return Array.isArray(v) ? v.filter((x) => global.MosjesClean.slab(x)) : [];
    } catch (e) { console.warn('[swap vault] not readable', e); return []; }
  };
  global.MosjesSwapVaults = { share };
})(window, window.MosjesSave);
