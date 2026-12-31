/* Bench v2: sends your save to the database, and never over a newer one (16 Dec 2026: Coert's phone or PC opened with last
   night's copy and wrote it over this morning's save: 824 cards, 9 slabs and 815 packs gone).
   Every save carries rev { id, was }: its own id and the id of the save it was made from. firestore.rules refuse a save
   whose `was` is not the one in the database, so an old copy can never win, whatever device or game version sends it.
   One save is on its way at a time; changes made meanwhile go together in the next one. What has not arrived yet is also
   kept on this device (localStorage), and goes on at the next start, but only when the database still has the save it was made from.
   MosjesSaveSync.create({ send(uid, doc), read(uid), onNewer(data), onState() }) → start, peek, put, take, busy, failed. No DOM. */
(function (G) {
  'use strict';
  const KEY = 'mosjes.benchv2.unsent.';
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const idOf = (d) => (d && d.rev && typeof d.rev.id === 'string' ? d.rev.id : null);
  /* The stamp for a save made from p as the database has it. */
  const stamp = (p) => ({ id: newId(), was: idOf(p) });

  /* was: the saves the database may have when this one can go on (the last one, and the one still on its way). */
  function keep(uid, was, doc) {
    try { G.localStorage.setItem(KEY + uid, JSON.stringify({ was, doc })); } catch (e) { drop(uid); /* full or private mode */ }
  }
  function drop(uid) { try { G.localStorage.removeItem(KEY + uid); } catch (e) { /* ignore */ } }
  function kept(uid) { try { return JSON.parse(G.localStorage.getItem(KEY + uid)); } catch (e) { return null; } }

  function create(o) {
    /* base: the id of the save in the database, as far as we know; mine: every id we sent since we last took one over. */
    let uid = null, base = null, mine = new Set(), next = null, sending = null, failed = false, round = 0;

    function reset(data) { round += 1; base = idOf(data); mine = new Set([base]); next = null; sending = null; failed = false; }

    /* A save came in at sign-in (null: a new player). Returns the save to go on with: what had not been sent yet, or data. */
    function start(who, data) {
      uid = who; reset(data);
      const k = kept(uid);
      if (k && k.doc && base && Array.isArray(k.was) && k.was.includes(base)) return k.doc;
      drop(uid);
      return data;
    }
    /* The save start() would give, without starting: nothing is dropped, sent or remembered (js/app/look-only.js). */
    function peek(who, data) {
      const k = kept(who), at = idOf(data);
      return k && k.doc && at && Array.isArray(k.was) && k.was.includes(at) ? k.doc : data;
    }
    function put(doc) { next = doc; keep(uid, sending ? [base, sending.rev.id] : [base], doc); pump(); }

    async function pump() {
      if (sending || !next) return;
      const doc = next, who = uid, mark = round;
      sending = doc; next = null;
      doc.rev = { id: newId(), was: base };
      mine.add(doc.rev.id);
      keep(who, [base], doc);
      o.onState();
      let error = null, newer = null;
      try { await o.send(who, doc); } catch (e) {
        error = e;
        /* Refused: is there a newer save in the database, or is something wrong with this one? */
        try { const now = await o.read(who); if (now && idOf(now) !== base && idOf(now) !== doc.rev.id) newer = now; } catch (x) { /* not reachable */ }
      }
      if (mark !== round) return;   // signed out, or another save was taken over meanwhile
      sending = null;
      if (newer) { reset(newer); drop(who); o.onNewer(newer); }
      else if (error) { failed = true; if (!next) drop(who); console.error('[cloud] save failed', error); }
      else { base = doc.rev.id; failed = false; if (next) keep(who, [base], next); else drop(who); }
      o.onState();
      pump();
    }

    /* A save from the database: another device's, or one a Market transaction wrote. true = take it over as yours.
       watched: it only came by; while a change of ours is on its way, that save finds out by itself which one is newer. */
    function take(data, watched) {
      if (mine.has(idOf(data)) && idOf(data) !== null) return false;
      if (watched && (sending || next)) return false;
      reset(data); drop(uid); o.onState();
      return true;
    }
    return { start, peek, put, take, busy: () => !!(sending || next), failed: () => failed };
  }

  G.MosjesSaveSync = { create, stamp };
})(typeof window !== 'undefined' ? window : globalThis);
