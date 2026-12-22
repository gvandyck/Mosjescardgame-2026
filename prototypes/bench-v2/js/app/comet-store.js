/* Bench v2: where the Comets boosts are counted (Gandalf, 22 Dec 2026: the gift for a spliff, one boost per paid spliff).
   They live beside the fast tickets, so one read gives both: tickets/{uid} { ..., comets, cometsUsed }.
     comets      how many boosts this player ever got. Online only the PayPal check (tools/paypal/spliffs.cjs, a service
                 account) adds one; firestore.rules refuse it from every browser, the admin's too.
     cometsUsed  how many were put on a slab. A player can only add 1 at a time, never more than `comets`.
   Taking the comets off a slab changes nothing here: that boost stays used.
   On this device (local play): the same two fields in the tickets entry of localStorage; grant() only works there.
   MosjesCometStore.read() → { got, used } | null · use() → {} | { error } · grant(n) → {} | { error }. */
(function (global, Save) {
  'use strict';
  const NONE = 'You have no Comets boost left.', DOWN = 'That did not work. Try again in a moment.';
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api();
  const count = (t) => { const got = Math.max(0, (t && t.comets) | 0); return { got, used: Math.min(got, Math.max(0, (t && t.cometsUsed) | 0)) }; };

  /* ---------- this device ---------- */
  const KEY = () => global.MosjesTicketStore.KEY;
  const mine = () => { try { return JSON.parse(global.localStorage.getItem(KEY()) || '{}') || {}; } catch (e) { return {}; } };
  const keep = (t) => { try { global.localStorage.setItem(KEY(), JSON.stringify(t)); } catch (e) { /* private mode */ } };
  const local = {
    read: async () => count(mine()),
    use: async () => { const t = mine(), c = count(t); if (c.used >= c.got) return { error: NONE }; t.cometsUsed = c.used + 1; keep(t); return {}; },
    grant: async (n) => { const t = mine(); t.comets = count(t).got + Math.max(1, n | 0); keep(t); return {}; }
  };

  /* ---------- online ---------- */
  const A = () => Save.cloud.api(), ref = () => A().fs.doc(A().db, 'tickets/' + Save.cloud.uid());
  const online = {
    async read() { const d = await A().fs.getDoc(ref()); return count(d.exists() ? d.data() : null); },
    use() {
      return A().fs.runTransaction(A().db, async (tx) => {
        const d = await tx.get(ref()), c = count(d.exists() ? d.data() : null);
        if (c.used >= c.got) return { error: NONE };
        tx.update(ref(), { cometsUsed: c.used + 1 });
        return {};
      });
    },
    grant: async () => ({ error: 'A Comets boost comes with a spliff.' })   // never from the game
  };

  const safe = (fn) => async (...a) => { try { return await (cloud() ? online : local)[fn](...a); } catch (e) { console.warn('[comets]', e); return fn === 'read' ? null : { error: DOWN }; } };
  global.MosjesCometStore = { read: safe('read'), use: safe('use'), grant: safe('grant') };
})(window, window.MosjesSave);
