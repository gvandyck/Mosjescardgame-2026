/* Bench v2: where the fast tickets live (Gandalf, 21 Dec 2026: "1 eu = 25 grades", paid by a free ING/Tikkie link, and he
   presses Paid by hand). Online: tickets/{uid} { bought, used } and ticketAsks/{uid} { name, euros, at } (firestore.rules:
   only the admin adds tickets; a player can only use one at a time). On this device (local play): one localStorage entry.
   MosjesTicketStore.read() → { bought, used } · use() → {} | { error } · ask(name, euros) · asks() (admin) · paid(uid, euros).
   The screens: js/app/fast-tickets.js. */
(function (global, Save) {
  'use strict';
  const KEY = 'mosjes.bench.tickets', NONE = 'You have no fast tickets.', DOWN = 'That did not work. Try again in a moment.';
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api();
  const per = () => global.MosjesMarketConfig.tickets.per;

  /* ---------- this device ---------- */
  const mine = () => { try { return Object.assign({ bought: 0, used: 0, asks: [] }, JSON.parse(global.localStorage.getItem(KEY) || '{}')); } catch (e) { return { bought: 0, used: 0, asks: [] }; } };
  const keep = (t) => { try { global.localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { /* private mode */ } };
  const local = {
    read: async () => { const t = mine(); return { bought: t.bought, used: t.used }; },
    use: async () => { const t = mine(); if (t.used >= t.bought) return { error: NONE }; t.used++; keep(t); return {}; },
    ask: async (name, euros) => { const t = mine(); t.asks = [{ uid: 'me', name, euros, at: Date.now() }]; keep(t); return {}; },
    asks: async () => mine().asks,
    paid: async (uid, euros) => { const t = mine(); t.bought += euros * per(); t.asks = []; keep(t); return {}; }
  };

  /* ---------- online ---------- */
  const A = () => Save.cloud.api(), ref = (path) => A().fs.doc(A().db, path), uid = () => Save.cloud.uid();
  const online = {
    async read() {
      const d = await A().fs.getDoc(ref('tickets/' + uid()));
      return d.exists() ? { bought: d.data().bought | 0, used: d.data().used | 0 } : { bought: 0, used: 0 };
    },
    use() {
      return A().fs.runTransaction(A().db, async (tx) => {
        const r = ref('tickets/' + uid()), d = await tx.get(r), t = d.exists() ? d.data() : { bought: 0, used: 0 };
        if (t.used >= t.bought) return { error: NONE };
        tx.update(r, { used: t.used + 1 });
        return {};
      });
    },
    ask: (name, euros) => A().fs.setDoc(ref('ticketAsks/' + uid()), { name, euros, at: A().fs.serverTimestamp() }).then(() => ({})),
    async asks() {
      const s = await A().fs.getDocs(A().fs.collection(A().db, 'ticketAsks'));
      return s.docs.map((d) => ({ uid: d.id, name: d.data().name, euros: d.data().euros, at: d.data().at && d.data().at.toMillis ? d.data().at.toMillis() : 0 }));
    },
    paid(who, euros) {
      return A().fs.runTransaction(A().db, async (tx) => {
        const r = ref('tickets/' + who), d = await tx.get(r);
        if (d.exists()) tx.update(r, { bought: (d.data().bought | 0) + euros * per() });
        else tx.set(r, { bought: euros * per(), used: 0 });
        tx.delete(ref('ticketAsks/' + who));
        return {};
      });
    }
  };

  const safe = (fn) => async (...a) => { try { return await (cloud() ? online : local)[fn](...a); } catch (e) { console.warn('[tickets]', e); return fn === 'read' ? null : fn === 'asks' ? [] : { error: DOWN }; } };
  global.MosjesTicketStore = { read: safe('read'), use: safe('use'), ask: safe('ask'), asks: safe('asks'), paid: safe('paid'), KEY };
})(window, window.MosjesSave);
