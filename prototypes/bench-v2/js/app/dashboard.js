/* Bench v2 app shell: PLACEHOLDER dashboard. Screen 2 replaces this file with the real Lobby design.
   It shows who is logged in, a way into the game, and Switch player. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;

  function topbar(p) {
    return '<header class="glass topbar"><div class="who"><span class="avatar you">' + esc(Shell.initials(p.name)) + '</span>' +
      '<span><b>' + esc(p.name) + '</b><small>Bench v2 · playtest</small></span></div>' +
      '<button class="btn ghost" data-do="switch">Switch player</button></header>';
  }

  function render(el) {
    const p = Save.current();
    el.innerHTML = '<div class="shell-page dash">' + topbar(p) +
      '<section class="glass dash-hero"><p class="eyebrow">Dashboard</p><h2>Hi, ' + esc(p.name) + '</h2>' +
      '<p>The real dashboard (decks, collection, shop) is the next screen. For now you can play a game.</p>' +
      '<button class="btn primary big" data-do="play">Play</button></section></div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'play') Shell.go('game');
      if (b.dataset.do === 'switch') { Save.logout(); Shell.go('login'); }
    };
  }

  Shell.route('dashboard', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
