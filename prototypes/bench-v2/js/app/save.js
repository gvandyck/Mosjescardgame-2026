/* Bench v2 app shell: the local save (one localStorage key). Profiles per device, the current player.
   The cloud save (Firebase) swaps these methods in js/app/cloud/cloud-save.js; keep every read and write of the save
   behind this API so both backends work for every screen. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.benchv2.save';
  const NAME_MAX = 20;

  /* The shared player fields every screen uses (docs/proto-bench-v2/screens/PLAN.md, "Shared save").
     Starting values are Gandalf's call, per screen; the rest stay 0/empty until he decides. */
  const DEFAULTS = {
    coins: 500,          // start coins (Gandalf, 29 Nov, via Store). Store spends them, a won game adds them (screen 4)
    collection: {},      // cardId → how many copies you own: the count of copies[cardId], kept by MosjesCopies
    copies: {},          // cardId → [{ finish, scores }]: every copy you own (js/app/copies.js; design package 30 Nov)
    seen: {},            // cardId → true once you have looked at it (the "new" outline in Collection)
    packs: {},           // packId → unopened packs you own (Store adds, Pack opening removes)
    slabs: [],           // [{ id, cardId, grade, at }] graded cards (Slabs)
    stats: { games: 0, wins: 0, losses: 0 },  // finished games (screen 4)
    daily: {}            // per-day things like the Daily Pack: { packClaimed: 'YYYY-MM-DD' } (Store)
  };

  /* v2 (30 Nov 2026): every copy has its own finish and condition. Gandalf chose to start fresh, so an older save is dropped. */
  const VERSION = 2;
  function blank() { return { v: VERSION, current: null, profiles: {} }; }

  function read() {
    try {
      const raw = global.localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : null;
      if (!data || data.v !== VERSION || typeof data.profiles !== 'object') return blank();
      // A foil that got a new name (js/app/finish-names.js): carried over and written back at once.
      if (raw.indexOf('"vissa"') >= 0 && global.MosjesFinishNames && global.MosjesFinishNames.upgrade(data.profiles)) write(data);
      // A card taken back out of the game (js/app/recall.js): old copies move to the hidden backup.
      if (raw.indexOf('"the-protector"') >= 0 && global.MosjesRecall && Object.values(data.profiles).map((p) => global.MosjesRecall.player(p)).some(Boolean)) write(data);
      // A placed Martin set → the West set (js/app/trophy-cabinet.js, 18 Dec 2026).
      if (raw.indexOf('"set-martin"') >= 0 && global.MosjesTrophies && Object.values(data.profiles).map((p) => global.MosjesTrophies.upgrade(p)).some(Boolean)) write(data);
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
    KEY, NAME_MAX, VERSION, cleanName,
    mode: 'local',
    /* A fresh copy of the shared player fields. */
    defaults: () => JSON.parse(JSON.stringify(DEFAULTS)),
    /* Start the app: the local save is ready at once (the cloud save waits for sign-in). */
    start(boot) { boot(); },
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
    /* The logged-in player with every shared field filled in (see DEFAULTS), or null.
       Read-only copy: change it with Save.changeMe. */
    me() {
      const p = Save.current();
      return p ? Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), p) : null;
    },
    /* Change the logged-in player: fn(player) edits the copy; it is saved when fn returns. */
    changeMe(fn) {
      const d = read();
      if (!d.current) return null;
      const p = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), d.profiles[d.current]);
      fn(p);
      p.id = d.current;
      d.profiles[d.current] = p;
      write(d);
      return p;
    },
    /* Tests only: wipe the save. */
    reset() { try { global.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };

  global.MosjesSave = Save;
})(window);
