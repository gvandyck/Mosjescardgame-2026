/* Bench v2: the "new version" bar (Gandalf, 7 Dec 2026: Coert couldn't sell from a tab that still ran the old game).
   The build (tools/build-hosting.cjs) writes the game's version into the page and into version.json next to it. An open
   game asks for version.json when you come back to it and every few minutes; a different one shows a small bar with
   Reload above the bottom menu. × hides it until you next come back. Never during a battle.
   A page that wasn't built (local, tests) carries no version: nothing happens. */
(function (global) {
  'use strict';
  const mine = (document.querySelector('meta[name="build"]') || {}).content;
  if (!mine) return;
  const EVERY = 5 * 60 * 1000;
  let stale = false, closed = false, bar = null;

  const inBattle = () => String(document.body.dataset.route || '').indexOf('game') === 0;

  /* Let a save that is still on its way arrive first. */
  async function reload() {
    const cloud = global.MosjesSave && global.MosjesSave.cloud;
    if (cloud && cloud.flush) await cloud.flush();
    global.location.reload();
  }
  function draw() {
    if (!stale || closed || inBattle()) { if (bar) { bar.remove(); bar = null; } return; }
    if (bar) return;
    bar = document.createElement('div');
    bar.className = 'nv-bar glass';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<span>New version of the game</span><button type="button" class="btn small primary" data-nv="reload">Reload</button>' +
      '<button type="button" class="nv-x" data-nv="close" aria-label="Close">×</button>';
    bar.onclick = (ev) => {
      const b = ev.target.closest('[data-nv]');
      if (!b) return;
      if (b.dataset.nv === 'close') { closed = true; draw(); return; }
      b.disabled = true;
      reload();
    };
    document.body.appendChild(bar);
  }
  async function check() {
    if (!stale) {
      try {
        const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
        const v = r.ok && (await r.json()).v;
        stale = !!v && v !== mine;
      } catch (e) { /* offline: ask again later */ }
    }
    draw();
  }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { closed = false; check(); } });
  setInterval(() => { if (document.visibilityState === 'visible') check(); }, EVERY);
  new MutationObserver(draw).observe(document.body, { attributes: true, attributeFilter: ['data-route'] });
  check();
})(window);
