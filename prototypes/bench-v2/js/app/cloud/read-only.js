/* Bench v2: the database, reading only (31 Dec 2026, "look around" while the usage brake has closed the game: js/app/look-only.js).
   The brake closes the game because the free reads or writes of the day are used up, so looking must never write. Every part
   of the game that saves something by itself (your shared profile, your card counts, the Market's jobs) goes through
   Save.cloud.api(); while you look they get this one, and a write is refused here, before it leaves the device.
   MosjesReadOnly.of(api) → the same api whose fs only reads. */
(function (G) {
  'use strict';
  const WRITES = ['setDoc', 'updateDoc', 'deleteDoc', 'addDoc', 'runTransaction'];
  const refuse = () => Promise.reject(Object.assign(new Error('Just looking: nothing is saved.'), { code: 'look-only' }));
  let from = null, made = null;
  function of(api) {
    if (!api || from === api) return api && made;
    const no = { writeBatch: () => { throw Object.assign(new Error('Just looking: nothing is saved.'), { code: 'look-only' }); } };
    WRITES.forEach((k) => { no[k] = refuse; });
    from = api;
    made = Object.assign({}, api, { fs: Object.assign({}, api.fs, no), savePlayer: refuse });
    return made;
  }
  G.MosjesReadOnly = { of };
})(typeof window !== 'undefined' ? window : globalThis);
