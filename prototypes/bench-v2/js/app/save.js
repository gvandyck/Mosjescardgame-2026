/* Bench v2 app shell: the local save (one localStorage key). Profiles per device, the current player.
   Firebase comes later; keep every read and write of the save in this file so it can be swapped. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.benchv2.save';
  const NAME_MAX = 20;

  function blank() { return { v: 1, current: null, profiles: {} }; }

  function read() {
    try {
      const raw = global.localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : null;
      if (!data || data.v !== 1 || typeof data.profiles !== 'object') return blank();
      if (data.current && !data.profiles[data.current]) data.current = null;
      return data;
    } catch (e) { return blank(); }
  }
  function write(data) {
    try { global.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: keep going without saving */ }
  }

  /* A name as typed → the saved form (trimmed, single spaces), or an error message. */
  function cleanName(text) {
    const name = String(text || '').replace(/\s+/g, ' ').trim();
    if (!name) return { error: 'Type your name first.' };
    if (name.length > NAME_MAX) return { error: 'Keep it to ' + NAME_MAX + ' letters.' };
    return { name };
  }

  const Save = {
    KEY, NAME_MAX, cleanName,
    /* All profiles on this device, last played first. */
    profiles() {
      const p = read().profiles;
      return Object.keys(p).map((id) => p[id]).sort((a, b) => b.lastSeen - a.lastSeen);
    },
    current() { const d = read(); return d.current ? d.profiles[d.current] : null; },
    findByName(name) {
      const low = String(name).toLowerCase();
      return Save.profiles().find((p) => p.name.toLowerCase() === low) || null;
    },
    /* New player → saved and logged in. Returns { profile } or { error }. */
    create(text) {
      const c = cleanName(text);
      if (c.error) return c;
      if (Save.findByName(c.name)) return { error: c.name + ' is already on this device: tap the name above.' };
      const d = read(), now = Date.now();
      const id = 'p' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      d.profiles[id] = { id, name: c.name, createdAt: now, lastSeen: now };
      d.current = id;
      write(d);
      return { profile: d.profiles[id] };
    },
    /* Log in as a saved profile. */
    use(id) {
      const d = read();
      if (!d.profiles[id]) return null;
      d.profiles[id].lastSeen = Date.now();
      d.current = id;
      write(d);
      return d.profiles[id];
    },
    /* Switch player: forget who is logged in, keep every profile. */
    logout() { const d = read(); d.current = null; write(d); },
    /* Merge fields into a profile (later screens: coins, collection…). */
    update(id, patch) {
      const d = read();
      if (!d.profiles[id]) return null;
      Object.assign(d.profiles[id], patch, { id });
      write(d);
      return d.profiles[id];
    },
    /* Tests only: wipe the save. */
    reset() { try { global.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };

  global.MosjesSave = Save;
})(window);
