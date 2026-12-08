/* Bench v2: "Notify this device" for tracked cards (Gandalf, 7 Dec 2026: phone; 8 Dec: desktop too). Web Push, online only.
   This device's address goes in benchPush/{uid}.subs (only you read it); the sender (tools/push/send.cjs) uses it.
   The public key comes from site/push, which the sender writes: until it has run once, none of this shows.
   The browser's permission is only asked from a tap (choose, called by the Track sheet's button, js/app/track-ui.js). */
(function (global, Shell, Save, Track) {
  'use strict';
  const nav = global.navigator, OFF = 'mosjes.push.off';
  const able = () => 'serviceWorker' in nav && 'PushManager' in global && 'Notification' in global;
  const ios = () => /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  const homeScreen = () => nav.standalone === true || (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches);
  const off = () => { try { return !!global.localStorage.getItem(OFF); } catch (e) { return false; } };
  const remember = (no) => { try { if (no) global.localStorage.setItem(OFF, '1'); else global.localStorage.removeItem(OFF); } catch (e) { /* private mode */ } };
  const api = () => Save.cloud.api();
  const ref = (path) => api().fs.doc(api().db, path);

  let key = '';
  async function publicKey() {
    if (!key) {
      try { const s = await api().fs.getDoc(ref('site/push')); key = (s.exists() && s.data().key) || ''; } catch (e) { /* offline */ }
    }
    return key;
  }
  const subscription = async () => { const reg = await nav.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; };

  /* For the Track sheet: null = nothing to show; 'on' | 'off' | 'blocked' | 'ios' (add to the home screen first). */
  async function status() {
    if (Save.mode !== 'cloud' || !Save.current() || !(await publicKey())) return null;
    if (ios() && !homeScreen()) return 'ios';
    if (!able()) return null;
    if (global.Notification.permission === 'denied') return 'blocked';
    return off() ? 'off' : 'on';
  }
  function row(state) {
    if (state === 'ios') return '<p class="trk-note">iPhone: add the game to your home screen for alerts.</p>';
    if (state === 'blocked') return '<p class="trk-note">Your browser blocks notifications for this game.</p>';
    return '<div class="trk-row"><label class="trk-chip wide"><input type="checkbox" name="push"' + (state === 'on' ? ' checked' : '') + '><span>' + global.MosjesTrackUI.marks + 'Notify this device</span></label></div>';
  }

  const bytes = (s) => Uint8Array.from(global.atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const short = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return 'd' + h.toString(16); };

  async function subscribe() {
    const k = await publicKey(), uid = Save.cloud.uid();
    if (!k || !uid) return;
    await nav.serviceWorker.register('sw.js');
    const reg = await nav.serviceWorker.ready, want = bytes(k);
    let sub = await reg.pushManager.getSubscription();
    const had = sub && sub.options.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
    if (had && had.join() !== want.join()) { await sub.unsubscribe(); sub = null; }   // the key was changed
    sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
    const doc = await api().fs.getDoc(ref('benchPush/' + uid)), subs = (doc.exists() && doc.data().subs) || {};
    const j = sub.toJSON();
    subs[short(j.endpoint)] = { endpoint: j.endpoint, keys: j.keys, at: Date.now() };
    /* Five devices at most (firestore.rules): the oldest drops off. */
    const keep = Object.entries(subs).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 5);
    await api().fs.setDoc(ref('benchPush/' + uid), { subs: Object.fromEntries(keep) });
  }
  async function unsubscribe() {
    const sub = able() && await subscription();
    if (sub) await sub.unsubscribe();   // the sender drops the dead address on its next try
  }
  const quiet = (p) => p.catch((e) => console.warn('[push]', e && (e.name || e.code)));

  /* The player's choice, from the tap itself. */
  function choose(on) {
    if (!able() || (ios() && !homeScreen())) return;
    remember(!on);
    if (!on) { quiet(unsubscribe()); return; }
    quiet(global.Notification.requestPermission().then((p) => (p === 'granted' ? subscribe() : null)));
  }

  /* Allowed before (and not switched off): keep this device's address up to date, once per sign-in. No question asked. */
  let synced = null;
  Track.onChange(() => {
    const uid = Save.mode === 'cloud' && Save.current() ? Save.cloud.uid() : null;
    if (!uid || synced === uid || !Track.list().length || off() || !able() || global.Notification.permission !== 'granted') return;
    synced = uid;
    quiet(subscribe());
  });
  /* Signing out stops this device's messages, so the next player never gets yours. */
  if (Save.mode === 'cloud') {
    const logout = Save.logout;
    Save.logout = function () { synced = null; quiet(unsubscribe()); return logout.apply(this, arguments); };
  }

  /* A tapped message: ?card=… on a fresh start, or told by sw.js when the game is already open. Never out of a battle. */
  const known = (id) => !!(id && global.MosjesEngine.def(id));
  const q = new URLSearchParams(global.location.search), asked = q.get('card');
  if (known(asked)) {
    global.MosjesMarketScreens.ui.card = asked;
    q.delete('card');
    global.history.replaceState(null, '', global.location.pathname + (q.toString() ? '?' + q : '') + '#market-card');
  }
  if ('serviceWorker' in nav) {
    nav.serviceWorker.addEventListener('message', (ev) => {
      const id = ev.data && ev.data.card;
      if (known(id) && Save.current() && String(Shell.current() || '').indexOf('game') !== 0) global.MosjesMarketScreens.open(id);
    });
  }

  global.MosjesPush = { status, row, choose };
})(window, window.Shell, window.MosjesSave, window.MosjesTrack);
