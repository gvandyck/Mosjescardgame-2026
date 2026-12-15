/* Bench v2 app shell: the Login screen. Local only: a name, no password. Saved profiles on this device
   show as tiles (tap = continue as them); "New player" adds one. After login → #dashboard. */
(function (global, Shell, Save, E, R) {
  'use strict';
  const esc = Shell.esc;
  /* Three Mosjes from deck.json as a decorative fan (aria-hidden). */
  const FAN = ['jeffrey-strongman', 'gandoe-cloude-wizard', 'michelle-iron-tuk'];

  function ago(ms) {
    const days = Math.floor((Date.now() - ms) / 86400000);
    return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
  }

  function fan() {
    return '<div class="fan" aria-hidden="true">' + FAN.map((id) => {
      const d = E.def(id);
      return R.renderCard(d, { art: global.UI.art(d) });
    }).join('') + '</div>';
  }

  const lookOf = (p) => global.MosjesFlexShare.look(global.MosjesFlexShare.summary(p));
  function profileTile(p) {
    return '<button class="profile" data-do="use" data-id="' + esc(p.id) + '">' +
      global.MosjesPics.html(lookOf(p), p.name) +
      '<span class="pname"><b>' + esc(p.name) + '</b><small>Last here ' + ago(p.lastSeen) + '</small></span>' +
      '<span class="go" aria-hidden="true">›</span></button>';
  }

  function render(el) {
    if (Save.mode === 'cloud') return renderCloud(el);
    const list = Save.profiles();
    const who = list.length
      ? '<h2>Who’s playing?</h2><div class="profiles">' + list.map(profileTile).join('') + '</div>' +
        '<p class="or"><span>or a new player</span></p>'
      : '<h2>What’s your name?</h2>';
    el.innerHTML = '<div class="shell-page login">' + hero() +
      '<section class="glass login-panel">' + who +
      '<form class="newplayer" novalidate><label class="fld">' + (list.length ? 'New player' : 'Your name') +
      '<input id="name" name="name" maxlength="' + Save.NAME_MAX * 2 + '" autocomplete="nickname" autocapitalize="words" enterkeyhint="go" placeholder="Your name"></label>' +
      '<p class="err" role="alert" hidden></p>' +
      '<button class="btn ' + (list.length ? '' : 'primary') + '" type="submit">' + (list.length ? 'Add and play' : 'Let’s go') + '</button></form>' +
      '<p class="note">Saved on this device only. No password, no account.</p></section></div>';

    el.onsubmit = (ev) => {
      ev.preventDefault();
      const res = Save.create(el.querySelector('#name').value);
      if (res.error) {
        const err = el.querySelector('.err');
        err.textContent = res.error; err.hidden = false;
        el.querySelector('#name').focus();
        return;
      }
      Shell.go('dashboard');
    };
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do=use]');
      if (!b) return;
      if (Save.use(b.dataset.id)) Shell.go('dashboard');
    };
  }

  /* Cloud mode: the same hero, the sign-in panel (js/app/cloud/signin-panel.js). */
  function renderCloud(el) {
    el.innerHTML = '<div class="shell-page login">' + hero() + '<section class="glass login-panel"></section></div>';
    global.MosjesSigninPanel.render(el, el.querySelector('.login-panel'));
  }
  function hero() {
    return '<section class="login-hero"><p class="eyebrow">Bench v2 · playtest prototype</p><h1 class="title">MOSJES</h1>' +
      '<p class="tagline">The card game about one real friend group.</p>' + fan() + '</section>';
  }

  Shell.route('login', { render, guestOnly: true });
})(window, window.Shell, window.MosjesSave, window.MosjesEngine, window.MosjesCards);
