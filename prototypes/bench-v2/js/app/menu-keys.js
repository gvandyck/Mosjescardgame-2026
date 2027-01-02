/* Bench v2: a letter for every menu page (Gandalf, 2 Jan 2027): H Home, D Deck, C Collection, S Shop, V Vault, M Market, P Profile.
   Same as a click on the menu, so only where the menu is (body.has-nav, app-nav.js): never in a battle, the casino, the login
   or the starter deck, and not while a battle is still wiping in. Ignored: a held key, Ctrl/Alt/Cmd, a text field or list with
   the focus, and any pop-up on top (aria-modal). The packs page has its own keys: Space, A and Z (pack-keys.js). */
(function (global) {
  'use strict';
  const doc = global.document;
  const PAGE = { h: 'dashboard', d: 'deck', c: 'collection', s: 'store', v: 'slabs', m: 'market', p: 'profile' };
  const NOT_TEXT = /^(checkbox|radio|range|button|submit|reset|color|file)$/;
  const typing = (t) => !!t && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && !NOT_TEXT.test(t.type)));
  const menuHere = () => doc.body.classList.contains('has-nav') && !/^#game/.test(global.location.hash);
  const popup = () => !!doc.querySelector('[aria-modal="true"]');

  global.addEventListener('keydown', (ev) => {
    const to = PAGE[(ev.key || '').toLowerCase()];
    if (!to || ev.defaultPrevented || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || typing(ev.target) || !menuHere() || popup()) return;
    ev.preventDefault();
    global.MosjesMeMenu.visit(to);
  });
})(window);
