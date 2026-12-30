/* The move to mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md): what a player's device takes along. A browser keeps its storage
   per site, so mosjes.nl starts empty. The online save (cards, slabs, certs, coins, the Market) is in Firebase and needs nothing;
   this is only what lives on the device: settings, the Card index notes and ticks, what you last saw.
   Never taken along: the upload key and godmode (typed again), the ?local saves (test only), changes not sent yet (those are
   sent from the old address first: move.js waits for them).
   MosjesMove: pack(storage, hash) → text for the address after #mv=; unpack(text) → { keys, hash }; apply(storage, keys); waiting(storage). */
(function (G) {
  'use strict';
  const EXACT = ['mosjes.bench.theme', 'mosjes.bench.sound', 'mosjes.bench.volume', 'mosjes.bench.anim', 'mosjes.bench.popups', 'mosjes.push.off',
    'mosjes.bench.cardNotes', 'mosjes.bench.cardTicks', 'mosjes.benchv2.live.seen', 'mosjes.benchv2.friendProfile'];
  const PREFIX = ['mosjes.market.visit.'];
  const UNSENT = 'mosjes.benchv2.unsent.';
  const carried = (k) => EXACT.includes(k) || PREFIX.some((p) => k.startsWith(p));
  const names = (s) => { const l = []; for (let i = 0; i < s.length; i++) l.push(s.key(i)); return l; };

  /* Text ↔ address-safe text (base64url of UTF-8). */
  const enc = (t) => { const b = new TextEncoder().encode(t); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const dec = (t) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))); };

  function pack(storage, hash) {
    const keys = {};
    for (const k of names(storage)) if (carried(k)) keys[k] = storage.getItem(k);
    return enc(JSON.stringify({ v: 1, keys, hash: hash || '' }));
  }
  function unpack(text) {
    const o = JSON.parse(dec(text));
    if (!o || o.v !== 1 || typeof o.keys !== 'object') throw new Error('not a move');
    const keys = {};
    for (const [k, v] of Object.entries(o.keys)) if (carried(k) && typeof v === 'string') keys[k] = v;
    return { keys, hash: typeof o.hash === 'string' && /^#[^\s]*$/.test(o.hash) ? o.hash : '' };
  }
  const json = (t, empty) => { try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : empty; } catch (e) { return empty; } };
  /* What mosjes.nl already has wins; notes and ticks from both are kept (Gandalf may have tried mosjes.nl before the move). */
  function apply(storage, keys) {
    for (let [k, v] of Object.entries(keys)) {
      const here = storage.getItem(k);
      if (k === 'mosjes.bench.cardNotes' && here !== null) v = JSON.stringify(Object.assign(json(v, {}), json(here, {})));
      else if (k === 'mosjes.bench.cardTicks' && here !== null) v = JSON.stringify(Array.from(new Set([].concat(json(v, []), json(here, [])))));
      else if (here !== null) continue;
      try { storage.setItem(k, v); } catch (e) { /* full or private mode: that setting stays as it is */ }
    }
  }
  const waiting = (storage) => names(storage).some((k) => k && k.startsWith(UNSENT));

  G.MosjesMove = { pack, unpack, apply, waiting, carried };
})(typeof window !== 'undefined' ? window : globalThis);
