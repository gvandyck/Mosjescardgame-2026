/* Bench v2: the cloud backend of MosjesSave (FIREBASE-PLAN.md §5, step F2/F5). Same API as the local save, so no screen changes:
   at sign-in the player document is loaded once into memory; me() reads memory; changeMe() changes memory at once
   and sends the whole document in the background (a small chip shows "Saving…" / "Offline").
   Cloud mode = a Firebase config (cloud/config.js) or ?emulator, and no ?local. Otherwise nothing here runs. */
(function (global, Save) {
  'use strict';
  const q = new URLSearchParams(global.location.search);
  /* On the real sites ?local and ?emulator do nothing: they would walk around the "Take a break" page. */
  const live = /(^|\.)(eightytwenty|mosjes)\.nl$|^mosjes-bench\.(web\.app|firebaseapp\.com)$/.test(global.location.hostname);   // mosjes.nl: 21 Dec 2026
  const emulator = !live && q.has('emulator');
  Save.mode = live || (!q.has('local') && (emulator || !!global.MosjesCloudConfig)) ? 'cloud' : 'local';
  if (Save.mode !== 'cloud') return;

  /* The fields a player document may have (firestore.rules allows exactly these). */
  const KEYS = ['name', 'createdAt', 'lastSeen', 'coins', 'collection', 'copies', 'seen', 'packs', 'slabs', 'stats', 'daily', 'starterDeck', 'slabVault', 'saveVersion', 'deck', 'recalled', 'ledger', 'xp', 'flex', 'rev'];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  /* A foil that got a new name (js/app/finish-names.js): carried over whenever the player document comes in. */
  const upgraded = (d) => {   // and old cards out (js/app/recall.js), a placed Martin set into the West set (trophy-cabinet.js)
    global.MosjesFinishNames.upgrade(d);
    if (global.MosjesTrophies) global.MosjesTrophies.upgrade(d);
    return global.MosjesRecall.mark(d);
  };
  /* state: loading → signed-out | new (signed in, no player yet) | ready; error = Firebase didn't load.
     Anyone with a Google account can play (Gandalf, 2 Dec); the allowlist only marks the admin (godmode). */
  const st = { api: null, user: null, invite: null, player: null, state: 'loading', unwatch: null, closed: false, site: {} };
  const Launch = global.MosjesLaunch;
  /* "Take a break": closed, and this account is not on the allowlist. Such a visitor's save is not even loaded. */
  const shut = () => st.closed && !st.invite;
  /* "Look around" (js/app/look-only.js, 31 Dec 2026): the usage brake closed the game, and this player may see their own
     things. looking() = they do. Then nothing is saved: not here (write, changeMe) and not in the database (read-only.js). */
  const canLook = () => shut() && !st.paused && st.site.brake === true && st.site.shut !== true;
  const looking = () => !!st.looking && canLook();
  /* 20 Dec 2026 (Gandalf: "set the game to 'take a break' until the firebase opens"): the free Firestore reads ran out at night
     and come back at 09:00 Dutch time. Until then every visitor gets the break page and Firebase is not even loaded (no read,
     no write, no sign-in). The clock is the web server's (js/app/launch.js), so this needs no database. At 09:00 the countdown
     ends, OPEN appears and the game loads as normal: nothing to undo. Only on the real sites (or ?pause, for the tests). */
  const PAUSE_UNTIL = Date.UTC(2026, 11, 20, 8, 0, 0);
  const PAUSED = { closed: true, opens: { toMillis: () => PAUSE_UNTIL } };
  const pausable = (live || q.has('pause')) && Date.now() < PAUSE_UNTIL + 24 * 3600 * 1000;
  /* The break page without Firebase: the same countdown and OPEN as a planned break (siteChanged below). */
  function pause(go) {
    st.paused = true; st.site = PAUSED; st.closed = true; st.counted = true; st.state = 'closed';
    go();
    let tries = 0;
    global.setInterval(() => {
      if (!Launch.known() && ++tries % 20 === 0) Launch.sync();
      siteChanged(st.site);
    }, 250);
  }

  function toDoc(p) {
    const d = {};
    KEYS.forEach((k) => { if (p[k] !== undefined) d[k] = p[k]; });
    d.saveVersion = Save.VERSION;
    d.rev = global.MosjesSaveSync.stamp(p);   // which save this one was made from (js/app/cloud/save-sync.js)
    return clone(d);
  }
  function chip() {
    let el = document.getElementById('cloud-chip');
    if (!el) { el = document.createElement('div'); el.id = 'cloud-chip'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const text = !global.navigator.onLine ? 'Offline · saved on this device' : sync.failed() ? 'Not saved · reload to try again' : sync.busy() ? 'Saving…' : '';
    el.textContent = text; el.hidden = !text; el.className = sync.failed() ? 'bad' : '';
  }
  /* Whoever shows your save to others (js/app/profile-share.js) hears about every change of it, however it came in. */
  const listeners = [];
  const changed = () => listeners.forEach((fn) => fn());
  function write() {
    if (!st.user || !st.player || st.looking) return;
    if (st.held) { st.dirty = true; return; }   // batch() writes once when it is done
    changed();
    sync.put(toDoc(st.player));
  }
  const own = (data) => { st.player = Object.assign(upgraded(data), { id: st.user.uid }); changed(); };
  function toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 8000);
  }
  const sync = global.MosjesSaveSync.create({
    send: (uid, doc) => st.api.savePlayer(uid, doc),
    read: (uid) => st.api.loadPlayer(uid),
    onState: chip,
    onNewer(data) { own(data); toast('The game is open somewhere else too. You now see your newest save.'); }
  });
  function watch() {
    if (st.unwatch) st.unwatch();
    st.unwatch = st.api.watchPlayer(st.user.uid, (data) => { if (sync.take(data, true)) own(data); });
  }

  /* The first read after a fresh sign-in can fail while the connection is still coming up (Gandalf, 5 Dec: cleared cookies,
     signed in on his phone, got "Can't reach the save" until he reloaded). Try again after 1, 2, 4 and 8 seconds first. */
  async function patient(read) {
    for (const wait of [1000, 2000, 4000, 8000]) {
      try { return await read(); } catch (e) { console.warn('[cloud] read failed, trying again', e && e.code); }
      await new Promise((r) => setTimeout(r, wait));
    }
    return read();
  }
  function connectUser(user) {
    return onUser(user).catch((e) => { console.error('[cloud]', e); st.state = 'error'; });
  }

  async function onUser(user) {
    if (st.unwatch) { st.unwatch(); st.unwatch = null; }
    st.user = user; st.player = null; st.invite = null; st.looking = false;
    if (!user) { st.state = 'signed-out'; return; }
    const invite = () => st.api.invite(user.email);   // { admin } or null: everyone may play (while open)
    st.invite = await (st.closed ? patient(invite) : invite()).catch(() => null);
    if (shut()) { st.state = 'closed'; return; }
    const data = await patient(() => st.api.loadPlayer(user.uid));
    if (!data) { sync.start(user.uid, null); st.state = 'new'; return; }
    st.player = Object.assign(upgraded(sync.start(user.uid, data)), { id: user.uid, lastSeen: Date.now() });
    if (global.MosjesGifts) global.MosjesGifts.announce(global.MosjesGifts.apply(st.player));   // one-time presents (js/app/gifts.js)
    st.state = 'ready';
    write(); watch();
  }

  /* Read the save once, to look at. fix(): old saves brought up to date, on this copy only. → {} or { error } */
  async function look(fix) {
    if (!canLook() || !st.user) return { error: 'Sign in first.' };
    const user = st.user;
    let data;
    try { data = await st.api.loadPlayer(user.uid); } catch (e) { console.warn('[cloud] look', e && e.code); return { error: 'That did not work. Try again.' }; }
    if (st.user !== user || !canLook()) return { error: 'Try again.' };
    if (!data) return { error: 'You have no cards yet.' };
    st.player = Object.assign(upgraded(clone(sync.peek(user.uid, data))), { id: user.uid });
    st.looking = st.fixing = true;
    try { if (fix) fix(); } finally { st.fixing = false; }
    return {};
  }

  const waiting = () => !!st.counted && !st.pressed && st.site.closed === true && st.site.shut !== true;
  /* Load the page again (once), so it runs the newest game. */
  function renew(wait) {
    if (st.renewing) return;
    st.renewing = true;
    Save.cloud.flush().then(() => global.setTimeout(() => global.location.reload(), wait || 0));
  }
  /* The switch or the clock changed while this page is open. Closing: reload, so nothing of the game keeps running.
     Opening: reload too, so everyone starts on the new game at the same time (8 Dec 2026). */
  function siteChanged(site) {
    st.site = site;
    if (st.looking && !canLook()) { st.looking = false; st.player = null; if (Launch.isClosed(site)) global.Shell.go('closed'); }   // a break by hand: no looking
    const closed = Launch.isClosed(site);
    if (closed && Launch.left(site) !== null) st.counted = true;
    if (closed === st.closed) {
      if (!closed && Launch.behind(site)) renew();
      return;
    }
    if (!closed && waiting()) return;   // the countdown is over: the player presses OPEN first (js/app/closed.js)
    st.closed = closed;
    if (st.invite) return;
    if (closed) { renew(); return; }
    if (st.pressed) { try { global.sessionStorage.setItem('mosjes.party', '1'); } catch (e) { /* private mode: no confetti */ } }
    renew(st.pressed ? 1200 : 0);   // a moment's wait: the new page must agree that it is past the opening time
  }

  /* Load Firebase, read the switch, then the signed-in player. */
  function connect(go) {
    import(new URL('js/app/cloud/cloud.js', document.baseURI).href)
      .then((m) => m.connect({ config: global.MosjesCloudConfig, emulator }))
      .then(async (api) => {
        st.api = api;
        /* Not readable = closed: better a break page than a way in. The watcher below corrects it. */
        const read = patient(api.siteStatus).catch(() => ({ shut: true }));
        [st.site] = await Promise.all([read, Launch.sync()]);
        st.closed = Launch.isClosed(st.site);
        api.onAuth((u) => connectUser(u).then(go));
        api.watchSite(siteChanged);
        /* A closing or opening time passes while the page is open: nothing in the database changes, so look at the clock. */
        let tries = 0;
        global.setInterval(() => {
          if (!Launch.known() && ++tries % 20 === 0) Launch.sync();
          siteChanged(st.site);
        }, 250);
      }, (e) => { console.error('[cloud] Firebase did not load', e); st.state = 'error'; go(); });
  }

  Object.assign(Save, {
    profiles: () => [],
    current: () => st.player,
    findByName: () => null,
    use: () => null,
    reset() { /* the cloud save is never wiped from the game */ },
    /* Signed in, no player yet → the first (and only) player of this account. */
    create(text) {
      const c = Save.cleanName(text);
      if (c.error) return c;
      if (st.state !== 'new') return { error: 'Sign in first.' };
      const now = Date.now();
      st.player = Object.assign(Save.defaults(), { id: st.user.uid, name: c.name, createdAt: now, lastSeen: now });
      st.state = 'ready';
      write(); watch();
      return { profile: st.player };
    },
    logout() { st.player = null; st.state = 'signed-out'; st.api.signOut(); },
    update(id, patch) { if (!st.player || st.looking) return null; Object.assign(st.player, patch, { id: st.user.uid }); write(); return st.player; },
    me: () => (st.player ? Object.assign(Save.defaults(), clone(st.player)) : null),
    changeMe(fn) {
      if (!st.player) return null;
      const p = Object.assign(Save.defaults(), clone(st.player));
      fn(p);
      p.id = st.user.uid;
      if (st.looking && !st.fixing) {   // dropped, but for which slab is open and which cards you have seen
        st.player.seen = p.seen;
        if (p.slabVault) st.player.slabVault = Object.assign({}, st.player.slabVault, { open: p.slabVault.open });
        return p;
      }
      st.player = p;
      write();
      return p;
    },
    /* Wait for Firebase and the signed-in player, then boot(). Later sign-ins / sign-outs re-route. */
    start(boot) {
      let booted = false;
      const go = () => { if (!booted) { booted = true; boot(); } else global.Shell.go(global.Shell.home()); };
      document.getElementById('screen').hidden = false;
      /* The start-up loader (18 Dec 2026): the Obby mark in the middle of the window, whatever the page column does (css/shell.css). */
      document.getElementById('screen').innerHTML = '<div class="boot-wait" role="status"><span class="boot-mark"><img src="img/card/obby-mark.svg" alt="" width="44" height="64"></span>' +
        '<span class="boot-bar"></span><p>Connecting…</p></div>';
      /* Still here after 8 seconds: say so. The error page ("Can't reach the save" + Try again) still comes as before. */
      global.setTimeout(() => { const p = document.querySelector('#screen .boot-wait p'); if (p) p.textContent = 'Still connecting…'; }, 8000);
      global.addEventListener('online', chip); global.addEventListener('offline', chip);
      if (!pausable) { connect(go); return; }
      Launch.sync().then(() => (Launch.isClosed(PAUSED) ? pause(go) : connect(go)));
    },
    cloud: {
      paused: () => !!st.paused,
      state: () => st.state,
      shut, canLook, looking, look,
      countdown: () => Launch.left(st.site),
      ready: () => st.closed && waiting() && !Launch.isClosed(st.site),
      open() { st.pressed = true; siteChanged(st.site); },
      email: () => (st.user ? st.user.email : ''),
      isAdmin: () => !!(st.invite && st.invite.admin),
      /* On the admin list, switched on or off: only shows the Card index (js/app/card-index.js). Powers need isAdmin(). */
      onAdminList: () => !!st.invite,
      saving: () => (sync.busy() ? 1 : 0),
      failed: () => sync.failed(),
      /* Several changes in one go, one write at the end (js/app/auto-run.js). fn must not be async. */
      batch(fn) {
        st.held = true;
        try { return fn(); } finally {
          st.held = false;
          if (st.dirty) { st.dirty = false; write(); }
        }
      },
      signIn: () => st.api.signIn(),
      /* "Try again" on the error message: read the save once more, no reload. */
      retry() {
        if (!st.api) { global.location.reload(); return Promise.resolve(); }
        st.state = 'loading';
        return connectUser(st.user).then(() => global.Shell.go(global.Shell.home()));
      },
      signOut: () => Save.logout(),
      /* Tests on the emulator only. */
      testSignIn: (email) => st.api.testSignIn(email),
      /* The shared Slab Market (js/market/fire-*.js) changes the player document inside a Firestore transaction. */
      api: () => (st.looking ? global.MosjesReadOnly.of(st.api) : st.api),
      uid: () => (st.user ? st.user.uid : null),
      toDoc,
      /* Wait (max 8 s) until our own background saves reached the server, so a transaction starts from the latest save. */
      flush() {
        const until = Date.now() + 8000;
        return new Promise((res) => { const chk = () => (sync.busy() && Date.now() < until ? setTimeout(chk, 50) : res()); chk(); });
      },
      /* After a market transaction: take the player document it wrote as the one in memory (no extra write). */
      adopt(data) { if (st.user && data && sync.take(data)) { st.player = Object.assign(clone(data), { id: st.user.uid }); changed(); } },
      /* fn() after every change of the player in memory: loaded, changed here, a market trade, or another device. */
      onChange(fn) { listeners.push(fn); }
    }
  });
})(window, window.MosjesSave);
