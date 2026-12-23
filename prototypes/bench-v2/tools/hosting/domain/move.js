/* The old address hands each player over to mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md). Only in the copy for
   eightytwenty.nl/MCG/, only once tools/hosting/domain.json says "move": true; the build puts it first in the page.
   - Nothing waiting to be saved: straight on, the same page and ?… part, the device settings after #mv= (js: move-data.js).
     The part after # never reaches a server.
   - A change not sent yet (mosjes.benchv2.unsent.*): the game here starts as always and sends it. Gone within 15 s: on we go.
     Later (the player was already playing again): a bar with a button, so nobody is pulled out of a pack opening.
   - The small /MCG/ (22 Dec 2026, data-wait="no"): no game here any more, so straight on, also with a change not sent.
   data-from: the hosts that hand over · data-to: the new site · data-base: this copy's folder. */
(function (G, D) {
  'use strict';
  const me = D.currentScript, M = G.MosjesMove;
  if (!me || !M || !new RegExp(me.dataset.from).test(G.location.hostname)) return;
  const base = me.dataset.base || '/', to = me.dataset.to.replace(/\/$/, '');
  const where = () => {
    const p = G.location.pathname, rest = p.startsWith(base) ? p.slice(base.length).replace(/^index\.html$/, '') : '';
    return to + '/' + rest + G.location.search;
  };
  let ls = null;
  try { ls = G.localStorage; ls.getItem('x'); } catch (e) { ls = null; }
  if (!ls) { G.location.replace(where() + G.location.hash); return; }   // nothing on this device to take along
  const go = () => G.location.replace(where() + '#mv=' + M.pack(ls, G.location.hash));
  if (me.dataset.wait === 'no' || !M.waiting(ls)) { go(); return; }   // wait=no: the small /MCG/, no game here to send it

  const started = Date.now();
  let bar = null;
  function show(done) {
    if (!D.body) return;
    if (!bar) {
      bar = D.createElement('div');
      bar.className = 'glass';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 16px;flex-wrap:wrap';
      bar.innerHTML = '<span></span><button type="button" class="btn small"></button>';
      bar.querySelector('button').addEventListener('click', go);
      D.body.appendChild(bar);
    }
    bar.querySelector('span').textContent = done ? 'All saved. The game lives at mosjes.nl now.' : 'The game moved to mosjes.nl. Saving your last changes here first…';
    const b = bar.querySelector('button');
    b.textContent = done ? 'Go to mosjes.nl' : 'Go now';
    b.className = done ? 'btn small primary' : 'btn small';
  }
  const tick = G.setInterval(() => {
    if (M.waiting(ls)) return;
    G.clearInterval(tick);
    if (Date.now() - started < 15000) go(); else show(true);
  }, 1000);
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => show(false)); else show(false);
})(window, document);
