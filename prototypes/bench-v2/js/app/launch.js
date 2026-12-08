/* Bench v2: when the "Take a break" page closes and opens by itself (Gandalf, 7 Dec 2026: "go live at exactly 19.45";
   8 Dec: the times come from the database, so a new break needs no code).
   site/status: shut = true closes with no end (opens by hand only). closed = true closes from `from` until `opens` (both
   database timestamps; no `from` = at once, no `opens` = the first launch, 7 Dec). Both together: closed, with the countdown
   to `opens`, and it stays closed after that until shut goes off. firestore.rules judge the same by their own clock.
   Here the time is the web server's, never the phone's: without it the game stays closed. */
(function (global) {
  'use strict';
  const FIRST = Date.UTC(2026, 11, 7, 18, 45, 0);   // 19:45 Dutch time, 7 Dec; the same moment is in firestore.rules
  const started = Date.now();                       // when this page was loaded, on this device's clock
  let offset = null;                                // server clock minus this device's clock

  const now = () => (offset === null ? null : Date.now() + offset);
  const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
  const opensAt = (site) => ms(site.opens) || FIRST;
  /* The Date header only has whole seconds, so this runs at most a second late, never early. */
  async function sync() {
    try {
      const asked = Date.now();
      const r = await global.fetch(global.location.pathname + '?clock=' + asked, { method: 'HEAD', cache: 'no-store' });
      const server = Date.parse(r.headers.get('date'));
      if (server) offset = server - (asked + Date.now()) / 2;
    } catch (e) { console.warn('[launch] no server time', e && e.message); }
  }
  /* Inside the planned break? */
  function timed(site) {
    if (site.closed !== true) return false;
    const t = now();
    return t === null || (t >= ms(site.from) && t < opensAt(site));
  }
  const isClosed = (site) => site.shut === true || timed(site);
  /* Milliseconds left on the countdown, or null when there is none to show. */
  const left = (site) => (now() !== null && timed(site) ? opensAt(site) - now() : null);
  /* This page was loaded before a break that has ended since: it may still run the old game (a phone that slept through). */
  function behind(site) {
    const t = now(), o = ms(site.opens);
    return t !== null && o > 0 && t >= o && started + offset < o - 2000 && !isClosed(site);
  }
  const known = () => offset !== null;

  global.MosjesLaunch = { sync, isClosed, left, behind, known };
})(window);
