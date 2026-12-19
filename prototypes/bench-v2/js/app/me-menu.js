/* Bench v2: your menu under your picture and name in the top bar (Gandalf, 18 Dec 2026: "remove the settings and move them
   to the top Profile icon, like a simple menu"). Profile, Friends, the settings (Animations, Look, Sound, Friends see my
   prices) and Sign out.
   Desktop: the top bar on every screen (top-bar.js). Phone: the Lobby's top bar, the only one with your picture.
   The settings save as they always did (js/ui/fx-settings.js, js/app/theme.js, js/app/sfx.js). Looks: css/me-menu.css. */
(function (global) {
  'use strict';
  const doc = global.document;
  const ID = 'me-menu';

  /* The chip: a real button that opens the menu (the panel is drawn when it opens). */
  function chip(name, pic, here) {
    const esc = global.Shell.esc;
    return '<span class="me-wrap"><button type="button" class="who' + (here ? ' here" aria-current="page' : '') + '" data-me-menu aria-expanded="false" aria-controls="' + ID + '"' +
      ' aria-label="Your profile and settings: ' + esc(name) + '">' + pic + '<span class="who-name"><b>' + esc(name) + '</b></span></button></span>';
  }

  const row = (label, seg, note) => '<div class="me-set" role="group" aria-label="' + label + '"><small>' + label + '</small>' + seg + (note || '') + '</div>';
  function panel() {
    const U = global.UI, T = global.MosjesTheme, S = global.MosjesSfx, cloud = global.MosjesSave.mode === 'cloud';
    return '<div class="glass me-menu" id="' + ID + '" role="group" aria-label="Your menu">' +
      '<a class="me-item" href="#profile" data-me-close>Profile</a>' +
      '<a class="me-item" href="#friends" data-me-close>Friends</a>' +   // their profiles (js/app/friends.js); was a box on Profile until 19 Dec
      row('Animations', U.seg('anim', U.ANIM_NAMES, U.animSetting()), U.reducedMotion() ? '<p>Stays off: your device asks for reduced motion.</p>' : '') +
      row('Look', U.seg('theme', T.NAMES, T.setting())) +
      (S ? row('Sound', U.seg('sound', S.NAMES, S.setting())) : '') +
      (mosOwned() ? row('De Gouden Mos', U.seg('mos', [['show', 'Show'], ['hide', 'Hide']],   // was Hide Mos on the Profile (19 Dec)
        global.MosjesTrophies.mosHidden(global.MosjesSave.me()) ? 'hide' : 'show')) : '') +
      (global.MosjesShare ? row('Friends see my prices', U.seg('prices', [['show', 'Show'], ['hide', 'Hide']],   // 19 Dec, from the Profile
        global.MosjesShare.hidesPrices(global.MosjesSave.me()) ? 'hide' : 'show')) : '') +
      '<button type="button" class="me-item" data-do="switch">' + (cloud ? 'Sign out' : 'Switch player') + '</button></div>';
  }

  const openBtn = () => doc.querySelector('[data-me-menu][aria-expanded=true]');
  function close(focus) {
    const b = openBtn(), m = doc.getElementById(ID);
    if (m) m.remove();
    if (!b) return;
    b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus();
  }
  function open(b) {
    close();
    b.setAttribute('aria-expanded', 'true');
    b.insertAdjacentHTML('afterend', panel());
    const first = doc.querySelector('#' + ID + ' .me-item');
    if (first) first.focus();
  }

  /* Friends see my prices (Gandalf, 19 Dec): p.stats.hidePrices; your shared profile is published again at once. */
  function prices(hide) {
    global.MosjesSave.changeMe((x) => { x.stats = x.stats || {}; if (hide) x.stats.hidePrices = true; else delete x.stats.hidePrices; });
    if (global.MosjesShare) global.MosjesShare.publish();
  }

  /* De Gouden Mos in your cabinet, shown or hidden (9 Dec; in this menu since 19 Dec). Only once you own it. */
  const mosOwned = () => { const me = global.MosjesSave.me(); return !!(global.MosjesTrophies && me && me.flex && me.flex.mos); };
  function mosShown(show) {
    global.MosjesSave.changeMe((q) => global.MosjesTrophies.setMosHidden(q, !show));
    if (global.MosjesProfile && global.MosjesProfile.redraw) global.MosjesProfile.redraw();   // the cabinet on an open Profile
  }

  /* A setting: saved and applied at once; the menu stays open. */
  function pick(btn) {
    const v = btn.dataset.v, what = btn.dataset.do;
    if (what === 'prices') prices(v === 'hide');
    else if (what === 'mos') mosShown(v === 'show');
    else if (what === 'theme') global.MosjesTheme.setting(v);
    else if (what === 'sound') global.MosjesSfx.setting(v);
    else global.UI.animSetting(v);
    btn.parentNode.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === btn); x.setAttribute('aria-pressed', String(x === btn)); });
  }

  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-me-menu]');
    if (b) { if (b.getAttribute('aria-expanded') === 'true') close(true); else open(b); return; }
    const m = doc.getElementById(ID);
    if (!m) return;
    if (!m.contains(ev.target)) { close(); return; }
    const set = ev.target.closest('.me-set [data-v]');
    if (set) { pick(set); return; }
    if (ev.target.closest('[data-me-close], [data-do=switch]')) close();   // Profile / Sign out: the bar's own handler does the rest
  });
  doc.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && doc.getElementById(ID)) { ev.preventDefault(); close(true); }
  });
  /* Tabbing out of the menu closes it. */
  doc.addEventListener('focusin', (ev) => {
    const m = doc.getElementById(ID);
    if (m && !m.contains(ev.target) && !ev.target.closest('[data-me-menu]')) close();
  });
  global.addEventListener('hashchange', () => close());

  global.MosjesMeMenu = { chip, close };
})(window);
