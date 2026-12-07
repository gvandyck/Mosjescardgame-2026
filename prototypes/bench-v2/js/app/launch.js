/* Bench v2: when the "Take a break" page opens by itself (Gandalf, 7 Dec 2026: "go live at exactly 19.45").
   site/status.closed = true closes the game until OPENS; site/status.shut = true closes it with no end (the way to close it
   again). firestore.rules judge the same two by their own clock. Here the time is the web server's, never the phone's:
   without it the game stays closed. */
(function (global) {
  'use strict';
  const OPENS = Date.UTC(2026, 11, 7, 18, 45, 0);   // 19:45 Dutch time; the same moment is in firestore.rules
  let offset = null;                                // server clock minus this device's clock

  const now = () => (offset === null ? null : Date.now() + offset);
  /* The Date header only has whole seconds, so this runs at most a second late, never early. */
  async function sync() {
    try {
      const asked = Date.now();
      const r = await global.fetch(global.location.pathname + '?clock=' + asked, { method: 'HEAD', cache: 'no-store' });
      const server = Date.parse(r.headers.get('date'));
      if (server) offset = server - (asked + Date.now()) / 2;
    } catch (e) { console.warn('[launch] no server time', e && e.message); }
  }
  const isClosed = (site) => site.shut === true || (site.closed === true && !(now() >= OPENS));
  /* Milliseconds left on the countdown, or null when there is none to show. */
  const left = (site) => (site.shut === true || now() === null || now() >= OPENS ? null : OPENS - now());
  const known = () => offset !== null;

  global.MosjesLaunch = { sync, isClosed, left, known };
})(window);
