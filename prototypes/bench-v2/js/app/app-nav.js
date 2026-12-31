/* Bench v2: the main menu (Play, Decks, Collection, Shop, Vault, Market) on every screen (Gandalf, 4 Dec 2026:
   "the bottom menu disappears on all pages except homepage"). Phone: a bar along the bottom. Desktop (7 Dec): the whole top
   bar (top-bar.js) above every screen; the Lobby draws it inside its own page (dashboard.js). */
(function (global) {
  'use strict';
  const NAV = [
    { label: 'Home', href: '#dashboard', routes: ['dashboard', 'autobattle'] },
    { label: 'Decks', href: '#deck', routes: ['deck'] },
    { label: 'Collection', href: '#collection', routes: ['collection'] },
    { label: 'Shop', href: '#store', routes: ['store', 'packs', 'looks'] },
    { label: 'Vault', href: '#slabs', routes: ['slabs', 'slab', 'slabs-grade', 'slab-sell'] },
    { label: 'Market', href: '#market', routes: ['market', 'market-deals', 'market-card', 'market-trades', 'market-history', 'market-swap', 'swap-pick', 'trader', 'trader-pick', 'trader-sign'] }
  ];
  /* Looking around while the game is closed (js/app/look-only.js): only the pages you can see. */
  const looking = () => !!(global.MosjesLook && global.MosjesLook.on());
  const LOOK = [{ label: 'Profile', href: '#profile', routes: ['profile'] }].concat(NAV.filter((n) => ['Collection', 'Vault'].indexOf(n.label) >= 0));
  const HOUR = 3600000;
  const NO_NAV = ['game', 'login', 'starter'];   // and the casino, a page of its own

  /* Unopened packs: a gold count on Shop, in both menus (Gandalf, 14 Dec 2026: Home keeps only the play buttons). */
  function packs() {
    const S = global.MosjesSave, me = S && S.current() && S.me();
    return me ? Object.keys(me.packs || {}).reduce((n, k) => n + Math.max(0, +me.packs[k] || 0), 0) : 0;
  }
  const count = (n) => (n ? '<i class="mk-dot nav-packs" title="' + n + (n === 1 ? ' pack' : ' packs') + ' to open">' + n + '</i>' : '');
  /* The count follows the page: a pack bought, opened or won while the menu is up. */
  function paint() {
    const n = packs();
    global.document.querySelectorAll('.dnav a[href="#store"]').forEach((a) => {
      const dot = a.querySelector('.nav-packs');
      if ((dot ? +dot.textContent : 0) === n) return;
      if (dot) dot.remove();
      a.insertAdjacentHTML('beforeend', count(n));
    });
    paintVault();
    paintMarket();
  }
  /* Slabs back from grading, their grade not revealed yet: the same gold count on Vault (Gandalf, 25 Dec: "this way i can
     see when its back"). A timer paints it the moment the next one is done, also when nothing on the page changes. */
  let nextBack = 0;
  function graded() {
    const S = global.MosjesSave, G = global.MosjesSlabs, me = G && S && S.current() && S.me();
    const times = ((me && me.slabVault && me.slabVault.grading) || []).map((g) => G.backAt(g)), now = Date.now();
    const away = times.filter((t) => t > now);
    global.clearTimeout(nextBack);
    if (away.length) nextBack = global.setTimeout(paint, Math.min(Math.min(...away) - now + 50, HOUR));
    return times.length - away.length;
  }
  const backCount = (n) => (n ? '<i class="mk-dot nav-graded" title="' + n + ' back from grading">' + n + '</i>' : '');
  function paintVault() {
    const n = graded();
    global.document.querySelectorAll('.dnav a[href="#slabs"]').forEach((a) => {
      const dot = a.querySelector('.nav-graded');
      if ((dot ? +dot.textContent : 0) === n) return;
      if (dot) dot.remove();
      a.insertAdjacentHTML('beforeend', backCount(n));
    });
  }
  /* Offers waiting for you (Gandalf, 22 Dec): a gold count on Market in both menus. Set by Trades and the Market board. */
  const trades = () => +global.MosjesTradesBadge || 0;
  function paintMarket() {
    const n = trades();
    global.document.querySelectorAll('.dnav a[href="#market"]').forEach((a) => {
      if (a.querySelector('.mk-dot:not(.nav-trades)')) return;   // the Lobby's own count (dashboard.js) is already there
      const dot = a.querySelector('.nav-trades');
      if (dot && +dot.textContent === n) return;
      if (dot) dot.remove();
      if (n) a.insertAdjacentHTML('beforeend', '<i class="mk-dot nav-trades" data-market-news title="' + n + ' waiting for you">' + n + '</i>');
    });
  }
  global.MosjesNavPaint = paintMarket;
  let due = false;
  function later() {
    if (due) return;
    due = true;
    global.setTimeout(() => { due = false; paint(); }, 100);
  }
  const page = global.document.getElementById('screen');
  if (page && global.MutationObserver) new global.MutationObserver(later).observe(page, { childList: true, subtree: true, characterData: true });
  global.document.addEventListener('visibilitychange', later);   // back on the tab or phone: timers may have slept
  if (global.MosjesSave && global.MosjesSave.cloud && global.MosjesSave.cloud.onChange) global.MosjesSave.cloud.onChange(later);

  /* The menu as HTML, with the tab for this route marked. */
  function html(route, cls) {
    return '<nav class="dnav' + (cls ? ' ' + cls : '') + '" aria-label="Main">' + (looking() ? LOOK : NAV).map((n) => {
      const here = n.routes.indexOf(route) >= 0;
      return '<a class="dnav-i' + (here ? ' here' : '') + '" href="' + n.href + '"' + (here ? ' aria-current="page"' : '') + '>' + n.label + (n.href === '#store' ? count(packs()) : n.href === '#slabs' ? backCount(graded()) : '') + '</a>';
    }).join('') + '</nav>';
  }

  /* After a screen is drawn (router.js): the menu in its own #app-nav, outside #screen, so a screen that redraws itself
     (the Market after loading) never wipes it. The Lobby draws its own (in its top bar on desktop). */
  const OWN = ['dashboard'];
  const wide = global.matchMedia ? global.matchMedia('(min-width: 1100px)') : null;
  let last = null;
  function mount(route, def) {
    last = [route, def];
    const doc = global.document;
    let host = doc.getElementById('app-nav');
    if (!host) { host = doc.createElement('div'); host.id = 'app-nav'; doc.body.appendChild(host); }
    const want = !!(def && def.needsPlayer && !def.game && NO_NAV.indexOf(route) < 0 && route.indexOf('casino') !== 0 && OWN.indexOf(route) < 0);
    const desk = !!(want && wide && wide.matches && global.MosjesTopBar);
    host.innerHTML = !want ? '' : desk ? global.MosjesTopBar.html(route) : html(route, 'app-nav');
    /* Desktop: before the page, so it can stick to the top. Phone: at the end, where it always was. */
    const screen = doc.getElementById('screen');
    if (desk) { if (host.nextElementSibling !== screen) doc.body.insertBefore(host, screen); }
    else if (host.nextElementSibling === screen) doc.body.appendChild(host);
    host.onclick = desk ? onBar : null;
    doc.body.classList.toggle('has-nav', want || OWN.indexOf(route) >= 0);
    doc.body.classList.toggle('has-top', desk);
    if (global.MosjesTrackUI) global.MosjesTrackUI.paint();   // tracked cards for sale: a count on Market
    if (global.MosjesTrack) global.MosjesTrack.onRoute();
  }
  function onBar(ev) {
    const a = ev.target.closest('a[href]');
    if (a && a.getAttribute('href') === global.location.hash) { ev.preventDefault(); global.Shell.showNow(global.location.hash.slice(1)); }   // the page you're on: back to its start
  }
  if (wide && wide.addEventListener) wide.addEventListener('change', () => { if (last) mount(last[0], last[1]); });
  if (global.addEventListener) global.addEventListener('scroll', () => global.document.body.classList.toggle('scrolled', global.scrollY > 4), { passive: true });

  global.MosjesNav = { html, mount, NAV };
})(window);
