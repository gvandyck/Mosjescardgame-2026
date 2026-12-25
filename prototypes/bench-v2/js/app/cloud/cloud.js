/* Bench v2 cloud save: the only file that talks to Firebase (docs/proto-bench-v2/FIREBASE-PLAN.md, Level A "friends' honour").
   An ES module, loaded by save.js with import() only in cloud mode, so the local game never downloads Firebase.
   Data: players/{uid} = one player (the same fields as the local save); allowlist/{email} { admin: true } = godmode.
   Gandalf's answers (2 Dec): Google sign-in (anyone can make an account), start fresh, a project just for Bench, godmode only for him. */
const V = '11.10.0', BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';
/* The emulator needs no real project: a "demo-" id never reaches Google's servers. */
const EMULATOR_CONFIG = { apiKey: 'demo-key', authDomain: 'demo-mosjes-bench.firebaseapp.com', projectId: 'demo-mosjes-bench' };

export async function connect({ config, emulator }) {
  const [appMod, authMod, fs] = await Promise.all([
    import(BASE + 'firebase-app.js'), import(BASE + 'firebase-auth.js'), import(BASE + 'firebase-firestore.js')
  ]);
  const app = appMod.initializeApp(emulator ? EMULATOR_CONFIG : config, 'mosjes-bench');
  const auth = authMod.getAuth(app);
  /* No copy of the database on the device (16 Dec 2026): on a bad connection the game opened from that old copy, or sent
     changes still waiting in it, over a newer save. Unsent changes are kept by js/app/cloud/save-sync.js instead. */
  const db = fs.initializeFirestore(app, {});
  if (emulator) {
    authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  const playerRef = (uid) => fs.doc(db, 'players', uid);
  const siteRef = fs.doc(db, 'site', 'status');

  return {
    emulator: !!emulator,
    /* The Firestore module and database, for the shared Slab Market (js/market/fire-*.js). */
    fs, db, uid: () => (auth.currentUser ? auth.currentUser.uid : null),
    /* cb(user or null) on every sign-in / sign-out (also once at start). */
    onAuth: (cb) => authMod.onAuthStateChanged(auth, cb),
    signIn: () => authMod.signInWithPopup(auth, new authMod.GoogleAuthProvider()),
    signOut: () => authMod.signOut(auth),
    /* This login as a token Google can check, for our own picture server (js/app/card-refs.js); null when signed out. */
    idToken: () => (auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null)),
    /* Emulator only (tests): sign in as a fake Google account, no popup. */
    testSignIn(email) {
      if (!emulator) throw new Error('testSignIn is for the emulator only');
      const token = JSON.stringify({ sub: 'g-' + email.replace(/\W/g, ''), email, email_verified: true });
      return authMod.signInWithCredential(auth, authMod.GoogleAuthProvider.credential(token));
    },
    /* { admin } when this email is on the admin list, else null; throws when it could not be read */
    async invite(email) {
      const s = await fs.getDoc(fs.doc(db, 'allowlist', String(email).toLowerCase()));
      return s.exists() ? { admin: s.data().admin === true } : null;
    },
    /* "Take a break" (js/app/closed.js): site/status { closed, shut }. Read before sign-in; no browser can write it. */
    async siteStatus() { const s = await fs.getDoc(siteRef); return s.exists() ? s.data() : {}; },
    /* cb(status) with what the server says, now and on every change. */
    watchSite: (cb) => fs.onSnapshot(siteRef, { includeMetadataChanges: true },
      (s) => { if (!s.metadata.fromCache) cb(s.exists() ? s.data() : {}); },
      (e) => console.warn('[cloud] site status', e && e.code)),
    /* Always the database's own answer, never a copy; throws when it can't be reached. */
    async loadPlayer(uid) { const s = await fs.getDocFromServer(playerRef(uid)); return s.exists() ? s.data() : null; },
    /* The whole player document; resolves when the server has it (stays pending while offline). */
    savePlayer: (uid, data) => fs.setDoc(playerRef(uid), data),
    /* cb(data) when the player changes somewhere else (the other device). Our own pending writes are skipped. */
    watchPlayer: (uid, cb) => fs.onSnapshot(playerRef(uid), (s) => { if (s.exists() && !s.metadata.hasPendingWrites) cb(s.data()); })
  };
}
