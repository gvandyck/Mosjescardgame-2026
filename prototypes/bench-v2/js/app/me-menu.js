/* Bench v2: your menu, under your picture on every screen and in a battle (18 Dec; since 25 Dec 2026 the one place for
   settings. Gandalf: "i want as little buttons on a page as possible, so this menu should contain all/many options for
   certain pages or settings for battles", then "perfect. build!" on the mockup).
   Main: My profile, the friends who are online (me-friends.js), Nice or Ice (js/app/vote/), Settings (me-settings.js), Admin (me-admin.js, owner only), Leave battle, Sign out.
   The picture: top-bar.js (desktop and the Lobby), app-head.js (phone), js/ui/board.js and desk-top.js (battle).
   Filters and sorting never come in here: they stay on their pages. Looks: css/me-menu.css. */
(function (global) {
  'use strict';
  const doc = global.document, ID = 'me-menu';
  const ARROW = '<svg class="me-go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 1.5 8.5 6 4 10.5"/></svg>';
  const BACK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1.5 3.5 6 8 10.5"/></svg>';
  let tab = '';         // the Settings part on show, 'admin' or 'changes' (me-admin.js); '' = the main menu
  let paused = false;   // the bot of a running game waits while the menu is open

  const el = () => doc.getElementById(ID);
  const player = () => global.MosjesSave.current();
  const looking = () => !!(global.MosjesLook && global.MosjesLook.on());   // the game is closed: only your profile and Sign out
  const inBattle = () => doc.body.dataset.route === 'game' && !!global.UI.st.g;

  /* The picture that opens it. o: { name: show your name, here: you are on your own pages, cls } */
  function chip(o) {
    const p = player(), name = p ? p.name : '';
    return '<button type="button" class="' + (o.cls || 'who') + (o.here ? ' here" aria-current="page' : '') + '" data-me-menu aria-expanded="' + !!el() + '" aria-controls="' + ID + '"' +
      ' aria-label="Your menu' + (name ? ': ' + global.Shell.esc(name) : '') + '">' + global.MosjesPics.mine(name || '?', o.pic) +
      (o.name ? '<span class="who-name"><b>' + global.Shell.esc(name) + '</b></span>' : '') + '</button>';
  }

  function main() {
    const p = player(), cloud = global.MosjesSave.mode === 'cloud';
    return (p ? '<a class="me-item me-head" href="#profile" data-me-link>' + global.MosjesPics.mine(p.name, 'av-me') + '<span><b>' + global.Shell.esc(p.name) + '</b><small>My profile</small></span></a>' +
        (looking() ? '' : '<div class="me-part" id="me-friends">' + global.MosjesMeFriends.html() + '</div>') : '') +
      (looking() ? '' : '<div class="me-part">' + (p && !inBattle() ? '<button type="button" class="me-item" data-me="vote">Nice or Ice</button>' : '') + '<button type="button" class="me-item" data-me="settings">Settings' + ARROW + '</button>' +
        (global.MosjesMeAdmin.canSee() ? '<button type="button" class="me-item" data-me="admin">Admin' + ARROW + '</button>' : '') +
        (inBattle() ? '<button type="button" class="me-item" data-me="leave">Leave battle</button>' : '') + '</div>') +
      (p ? '<div class="me-part"><button type="button" class="me-item me-quiet" data-me="out">' + (cloud ? 'Sign out' : 'Switch player') + '</button></div>' : '') +
      (global.MosjesMeAdmin.canSee() ? '<div class="me-use" id="me-usage">' + global.MosjesMeAdmin.usage() + '</div>' : '');
  }
  const backRow = (to, title, where) => '<button type="button" class="me-item me-back" data-me="' + to + '" aria-label="Back to ' + where + '">' + BACK + title + '</button>';
  const VIEW = {
    admin: () => backRow('back', 'Admin', 'the menu') + global.MosjesMeAdmin.html(ARROW),
    changes: () => backRow('admin', 'Changelist', 'Admin') + '<div class="me-log" tabindex="0" role="region" aria-label="Changelist">' + global.MosjesMeAdmin.changes() + '</div>'
  };
  function settings() {
    const S = global.MosjesMeSettings;
    return backRow('back', 'Settings', 'the menu') +
      '<div class="me-tabs" role="group" aria-label="Settings">' + S.TABS.map(([k, t]) =>
        '<button type="button" data-me-tab="' + k + '" aria-pressed="' + (k === tab) + '">' + t + '</button>').join('') + '</div>' +
      '<div class="me-sets">' + S.html(tab) + '</div>';
  }
  /* Draw it again; focus: what gets the focus (what had it is gone from the page). */
  function draw(focus) {
    const m = el();
    if (!m) return;
    m.innerHTML = VIEW[tab] ? VIEW[tab]() : tab ? settings() : main();
    m.classList.toggle('me-wide', tab === 'changes');
    const on = m.querySelector('.me-tabs [aria-pressed=true]'), row = on && on.parentElement;
    if (row) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;   // the tabs swipe when they don't fit: keep yours in sight
    const f = focus && m.querySelector(focus);
    if (f) f.focus({ preventScroll: true });
  }

  const chips = () => Array.from(doc.querySelectorAll('[data-me-menu]'));
  const mark = (on) => chips().forEach((b) => b.setAttribute('aria-expanded', String(on)));

  function close(focus) {
    const m = el();
    if (!m) return;
    m.remove(); tab = '';
    mark(false);
    global.MosjesMeFriends.stop();
    if (paused) {
      paused = false;
      const st = global.UI.st;
      if (st.sheetOpen === 'sheet' && !doc.getElementById('layer').innerHTML) st.sheetOpen = null;
      if (st.g) global.UI.tick();
    }
    const b = focus && chips().find((x) => x.getClientRects().length);
    if (b) b.focus({ preventScroll: true });
  }
  /* On the body, not beside the picture: a page or board that draws itself again never takes the menu with it. */
  function open(b) {
    close();
    const st = global.UI.st, r = b.getBoundingClientRect();
    if (inBattle() && !st.sheetOpen) { st.sheetOpen = 'sheet'; paused = true; }
    doc.body.insertAdjacentHTML('beforeend', '<div class="me-menu" id="' + ID + '" role="group" aria-label="Your menu"></div>');
    el().style.setProperty('--me-top', Math.round(r.bottom + 10) + 'px');
    el().style.setProperty('--me-right', Math.max(12, Math.round(doc.documentElement.clientWidth - r.right)) + 'px');
    mark(true);
    if (player() && !looking()) global.MosjesMeFriends.start(() => {
      const box = doc.getElementById('me-friends'), at = box && box.contains(doc.activeElement) && doc.activeElement.dataset.meKey;
      if (!box) return;
      box.innerHTML = global.MosjesMeFriends.html();
      const again = at && Array.from(box.querySelectorAll('[data-me-key]')).find((x) => x.dataset.meKey === at);
      if (again && !again.disabled) again.focus({ preventScroll: true }); else if (at) box.querySelector('a').focus({ preventScroll: true });
    });
    draw('.me-item');
  }

  /* Close, then do something. leaves: it takes you off this screen, so a running game asks first (js/app/boot.js). */
  function then(job, leaves) {
    close();
    if (leaves && inBattle()) global.UI.leaveFor(job); else job();
  }
  const visit = (route) => (global.Shell.current() === route ? global.Shell.showNow(route) : global.Shell.go(route));

  const DO = {
    settings: () => { tab = global.MosjesMeSettings.start(); draw('.me-tabs [aria-pressed=true]'); },
    back: () => { const from = tab === 'admin' ? 'admin' : 'settings'; tab = ''; draw('[data-me=' + from + ']'); },
    admin: () => { const from = tab; tab = 'admin'; draw(from === 'changes' ? '[data-me=changes]' : '.me-item:not(.me-back)'); },
    changes: () => {
      tab = 'changes'; draw('.me-back');
      global.MosjesMeAdmin.load().then(() => { const log = tab === 'changes' && doc.querySelector('#' + ID + ' .me-log'); if (log) log.innerHTML = global.MosjesMeAdmin.changes(); });
    },
    vote: () => then(() => global.MosjesVoteUI.open('vote')),
    leave: () => then(() => global.UI.battleLeave()),
    out: () => then(() => { global.MosjesSave.logout(); global.Shell.go('login'); }, true)
  };
  function tap(ev) {
    const t = ev.target, link = t.closest('[data-me-link]'), b = t.closest('button');
    if (link) { ev.preventDefault(); then(() => visit(link.getAttribute('href').slice(1)), true); return; }
    if (!b || b.disabled) return;
    if (b.dataset.me) DO[b.dataset.me]();
    else if (b.dataset.meTab) { tab = b.dataset.meTab; draw('.me-tabs [aria-pressed=true]'); }
    else if (!global.MosjesMeFriends.tap(b, then)) global.MosjesMeSettings.tap(b, then);
  }

  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-me-menu]'), m = el();
    if (b) { if (m) close(true); else open(b); return; }
    if (!m) return;
    if (m.contains(ev.target)) tap(ev); else if (ev.target.isConnected) close();
  });
  ['input', 'change'].forEach((t) => doc.addEventListener(t, (ev) => {
    if (ev.target.matches('#' + ID + ' [data-me-volume]')) global.MosjesMeSettings.slide(ev.target, t === 'change');
  }));
  doc.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && el()) { ev.preventDefault(); ev.stopImmediatePropagation(); close(true); }
  }, true);
  /* Tabbing out of the menu closes it; the "you sure?" of a challenge (me-friends.js) lies on top of it and does not. */
  doc.addEventListener('focusin', (ev) => {
    const m = el();
    if (m && !m.contains(ev.target) && !ev.target.closest('[data-me-menu], .mk-confirm')) close();
  });
  global.addEventListener('hashchange', () => close());
  global.addEventListener('resize', () => { if (global.matchMedia('(min-width: 1100px)').matches) close(); });   // a phone's address bar also "resizes"

  global.MosjesMeMenu = { chip, close, visit };
})(window);
