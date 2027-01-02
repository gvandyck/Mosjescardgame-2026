/* Bench v2: look around while the usage brake has closed the game (Gandalf, 31 Dec 2026: "make players visit their profile as
   'view' only ... so they can still look at stuff just not open/use/play").
   From the "Take a break" page (js/app/closed.js) you open your own Profile, Collection and Slab Vault. Only for the brake
   (site/status brake: true, tools/usage/watch.cjs); a break set by hand stays closed for everyone.
   Nothing is ever written: Save.changeMe drops every change (js/app/cloud/cloud-save.js) and the database only reads
   (js/app/cloud/read-only.js). Buttons that sell, grade, buy or change something are hidden by css/look-only.css; a way to
   another page says "Just looking" and stays. When the game is open again the page goes to OPEN, or loads the game by itself.
   MosjesLook: on(), may(route), blocked(route) → true = stay here (it told the player), start() → { error } or {}. */
(function (global, Save) {
  'use strict';
  const doc = global.document;
  const ROUTES = ['profile', 'collection', 'slabs', 'slab'];
  const cloud = () => (Save.mode === 'cloud' && Save.cloud) || null;
  const on = () => !!(cloud() && cloud().looking());
  const may = (route) => ROUTES.indexOf(route) >= 0 || route === 'closed';
  let timer = 0;

  /* "The game opens at 09:00." in the player's own time. */
  function when() {
    const left = cloud().countdown();
    return left === null ? 'The game opens again soon.' : 'The game opens at ' + new Date(Date.now() + left).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) + '.';
  }
  function blocked(route) {
    if (!on() || may(route)) return false;
    global.UI.toast('Just looking. ' + when());
    return true;
  }
  /* The line on top of every page while you look. The clock ran out: to the break page, where OPEN is. */
  function paint() {
    const here = on() && doc.body.dataset.route !== 'closed';
    let bar = doc.getElementById('look-bar');
    doc.body.classList.toggle('look-only', here);
    if (!here) { if (bar) bar.remove(); return; }
    if (cloud().ready()) { global.Shell.go('closed'); return; }
    if (!bar) { bar = doc.createElement('p'); bar.id = 'look-bar'; bar.setAttribute('role', 'status'); doc.body.prepend(bar); }
    const text = 'Just looking. ' + when();
    if (bar.textContent !== text) bar.textContent = text;
  }

  async function start() {
    const r = await cloud().look(global.Shell.upgradeSave);
    if (r.error) return r;
    if (!timer) timer = global.setInterval(paint, 1000);
    global.Shell.go('profile');
    return {};
  }

  new global.MutationObserver(paint).observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
  /* A link to a page that is closed: say so and stay. Before any screen's own click. */
  doc.addEventListener('click', (ev) => {
    const a = on() && ev.target.closest('a[href^="#"]');
    if (a && blocked(a.getAttribute('href').slice(1))) { ev.preventDefault(); ev.stopPropagation(); }
  }, true);

  global.MosjesLook = { on, may, blocked, start };
})(window, window.MosjesSave);
