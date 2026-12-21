/* Bench v2: profile numbers every half hour, not live (Gandalf, 21 Dec 2026: "have the profile numbers (like packs opened)
   have interval checks each like 30mins instead of doing it live, it seems useless and expensive").
   Before: your profile was written ~3 s after every change (each pack, each sale) and the Friends list and a friend's page
   kept a live Firestore listener open, so every friend's write was a read for everyone looking.
   Now: at most one write per half hour (js/app/profile-share.js), and a screen asks once when it opens, then every half
   hour while it stays open and the tab is visible; a tab you come back to after the half hour asks again.
   MosjesProfilePoll: EVERY (ms), wait(lastAt, now, every, delay) → ms until the next write may go,
   every(ask, cb, ms) → stop. ask() → Promise of the answer; cb(answer). */
(function (global) {
  'use strict';
  const EVERY = 30 * 60 * 1000;

  /* The first change after a quiet half hour goes out after `delay`; one sooner waits until the half hour is up. */
  const wait = (lastAt, now, every, delay) => Math.max(delay, (lastAt || 0) + every - now);

  function every(ask, cb, ms) {
    let stopped = false, at = 0, timer = null;
    const doc = global.document;
    const run = () => { at = Date.now(); Promise.resolve(ask()).then((a) => { if (!stopped) cb(a); }, () => {}); };
    const tick = () => { if (!stopped && !(doc && doc.hidden)) run(); };
    const back = () => { if (!stopped && doc && !doc.hidden && Date.now() - at >= ms) run(); };
    run();
    timer = global.setInterval(tick, ms);
    if (doc) doc.addEventListener('visibilitychange', back);
    return () => { stopped = true; global.clearInterval(timer); if (doc) doc.removeEventListener('visibilitychange', back); };
  }

  global.MosjesProfilePoll = { EVERY, wait, every };
})(window);
