/* Bench v2: the main menu (Play, Decks, Collection, Shop, Vault, Market) on every screen (Gandalf, 4 Dec 2026:
   "the bottom menu disappears on all pages except homepage"). Phone: a bar along the bottom. Desktop: the Lobby shows it
   in its top bar (dashboard.js); the other screens keep their own Back buttons there (css/app-nav.css hides the bar). */
(function (global) {
  'use strict';
  const NAV = [
    { label: 'Play', href: '#dashboard', routes: ['dashboard', 'autobattle'] },
    { label: 'Decks', href: '#deck', routes: ['deck'] },
    { label: 'Collection', href: '#collection', routes: ['collection'] },
    { label: 'Shop', href: '#store', routes: ['store', 'packs'] },
    { label: 'Vault', href: '#slabs', routes: ['slabs', 'slab', 'slabs-grade', 'slab-sell'] },
    { label: 'Market', href: '#market', routes: ['market', 'market-card', 'market-trades', 'market-history'] }
  ];
  const NO_NAV = ['game', 'login', 'starter'];

  /* The menu as HTML, with the tab for this route marked. */
  function html(route, cls) {
    return '<nav class="dnav' + (cls ? ' ' + cls : '') + '" aria-label="Main">' + NAV.map((n) => {
      const here = n.routes.indexOf(route) >= 0;
      return '<a class="dnav-i' + (here ? ' here' : '') + '" href="' + n.href + '"' + (here ? ' aria-current="page"' : '') + '>' + n.label + '</a>';
    }).join('') + '</nav>';
  }

  /* After a screen is drawn (router.js): the menu in its own #app-nav, outside #screen, so a screen that redraws itself
     (the Market after loading) never wipes it. The Lobby draws its own (in its top bar on desktop). */
  const OWN = ['dashboard'];
  function mount(route, def) {
    const doc = global.document;
    let host = doc.getElementById('app-nav');
    if (!host) { host = doc.createElement('div'); host.id = 'app-nav'; doc.body.appendChild(host); }
    const want = !!(def && def.needsPlayer && !def.game && NO_NAV.indexOf(route) < 0 && OWN.indexOf(route) < 0);
    host.innerHTML = want ? html(route, 'app-nav') : '';
    doc.body.classList.toggle('has-nav', want || OWN.indexOf(route) >= 0);
  }

  global.MosjesNav = { html, mount, NAV };
})(window);
