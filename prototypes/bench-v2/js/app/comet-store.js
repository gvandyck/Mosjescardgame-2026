/* Bench v2: how many slabs may wear comets (Gandalf, 22 Dec 2026: the gift for a spliff, "1 slab per spliff").
   It lives beside the fast tickets, so one read gives both: tickets/{uid} { ..., comets }.
     comets   how many spliffs this player paid = how many slabs may wear comets at the same time. Online only the PayPal
              check (tools/paypal/spliffs.cjs, a service account) adds one; firestore.rules refuse it from every browser.
   Nothing is used up (the field cometsUsed of the first build is no longer read): which slabs wear them is in the
   player's own save (js/app/comets.js).
   On this device (local play): the same field in the tickets entry of localStorage; grant() only works there.
   MosjesCometStore.read() → { got } | null · grant(n) → {} | { error }. */
(function (global, Save) {
  'use strict';
  const DOWN = 'That did not work. Try again in a moment.';
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api();
  const count = (t) => ({ got: Math.max(0, (t && t.comets) | 0) });

  /* ---------- this device ---------- */
  const KEY = () => global.MosjesTicketStore.KEY;
  const mine = () => { try { return JSON.parse(global.localStorage.getItem(KEY()) || '{}') || {}; } catch (e) { return {}; } };
  const keep = (t) => { try { global.localStorage.setItem(KEY(), JSON.stringify(t)); } catch (e) { /* private mode */ } };
  const local = {
    read: async () => count(mine()),
    grant: async (n) => { const t = mine(); t.comets = count(t).got + Math.max(1, n | 0); keep(t); return {}; }
  };

  /* ---------- online ---------- */
  const A = () => Save.cloud.api(), ref = () => A().fs.doc(A().db, 'tickets/' + Save.cloud.uid());
  const online = {
    async read() { const d = await A().fs.getDoc(ref()); return count(d.exists() ? d.data() : null); },
    grant: async () => ({ error: 'A Comets boost comes with a spliff.' })   // never from the game
  };

  const safe = (fn) => async (...a) => { try { return await (cloud() ? online : local)[fn](...a); } catch (e) { console.warn('[comets]', e); return fn === 'read' ? null : { error: DOWN }; } };
  global.MosjesCometStore = { read: safe('read'), grant: safe('grant') };
})(window, window.MosjesSave);
