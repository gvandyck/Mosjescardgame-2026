/* Bench v2 playtest godmode (Gandalf, 30 Nov: "give me like 9999 coins so i can keep trying").
   Turn on:  open the app with ?godmode   (e.g. http://localhost:5510/prototypes/bench-v2/?godmode)
   Turn off: open it once with ?godmode=0
   It stays on for this device (localStorage). While on: coins are topped up to 9999 on every screen change,
   and the free weekly pack can be claimed again and again. Nothing else changes. */
(function (global, Save, Store) {
  'use strict';
  const KEY = 'mosjes.bench.godmode', COINS = 9999;
  const q = new URLSearchParams(global.location.search);
  try {
    if (q.has('godmode')) {
      if (q.get('godmode') === '0') localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1');
    }
  } catch (e) { /* private mode: godmode only for this visit */ }

  /* Online (cloud save) only Gandalf's account may use it (his answer, 2 Dec): allowlist/{his email} has admin: true. */
  const allowed = () => Save.mode !== 'cloud' || Save.cloud.isAdmin();
  const on = () => allowed() && (() => { try { return localStorage.getItem(KEY) === '1' || (q.has('godmode') && q.get('godmode') !== '0'); } catch (e) { return false; } })();
  global.MosjesGodmode = { on, COINS };
  if (!on() && Save.mode !== 'cloud') return;   // cloud: the account is only known after sign-in, so check on every use

  const topUp = () => { if (on() && Save.current() && Save.me().coins < COINS) Save.changeMe((p) => { global.MosjesLedger.change(p, COINS - p.coins, 'godmode'); }); };
  const freeReady = Store.freeReady;
  Store.freeReady = function () { return on() ? true : freeReady.apply(Store, arguments); };
  topUp();
  global.addEventListener('hashchange', topUp);
  global.addEventListener('pageshow', topUp);
})(window, window.MosjesSave, window.MosjesStore);
