/* Bench v2: #friends, everyone else who plays, with their level, title and collection worth; a tap opens their profile.
   Was a box on your Profile (6 Dec); its own page since the Profile redesign (Gandalf, 19 Dec 2026), opened from your
   menu in the top bar (js/app/me-menu.js). Data: js/app/profile-share.js. Their profile: js/app/profile.js. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const coin = () => global.MosjesHead.coinIcon;
  const SH = () => global.MosjesShare;
  /* A friend's worth is their collection only, cards + slabs, never their coins (Gandalf, 14 Dec). Added up here, so a
     copy published before that day (coins in its total) shows the same. */
  const collection = (f) => (+(f.worth && f.worth.cards) || 0) + (+(f.worth && f.worth.slabs) || 0);

  function box(list) {
    if (!list.length) return '<section class="glass pf-friends"><p class="pf-empty">No friends’ profiles yet. They show up here once they open the game.</p></section>';
    return '<section class="glass pf-friends"><ul>' + list.map(row).join('') + '</ul></section>';
  }
  /* A friend who has not opened the game since the level exists has no ring and no title. */
  function row(f) {
    const U = global.MosjesLevelUI, level = U ? U.friendLevel(f) : 0, title = level && U.titleOf(f.xpSplit, level);
    return '<li><button class="pf-friend' + (level ? ' has-level' : '') + '" data-pf-friend="' + esc(f.key) + '">' + global.MosjesPics.friend(f.key, f.name) +
      '<span class="pf-name"><b>' + esc(f.name) + '</b>' + (title ? '<small class="pf-title">' + esc(title) + '</small>' : '') +
      '<small>' + plural(f.slabs | 0, 'slab', 'slabs') + ' · ' + (f.owned | 0) + ' / ' + (f.total | 0) + ' cards' +
      (Number.isInteger(f.packsOpened) ? ' · ' + plural(f.packsOpened, 'pack', 'packs') + ' opened' : '') + '</small></span>' +
      (level ? U.ring(level, 32) : '') +
      (SH() && SH().pricesHidden(f) ? '' : '<span class="pf-worth">' + coin() + num(collection(f)) + '<small>collection</small></span>') + '</button></li>';
  }

  let friends = null, friendsOf = null;   // the last list we got: shown at once when you come back
  let stop = null;
  const unwatch = () => { if (stop) { stop(); stop = null; } };
  /* What a profile shows: a new updatedAt alone is no reason to redraw. */
  const shown = (f) => JSON.stringify(f, (k, v) => (k === 'updatedAt' ? undefined : v));

  function render(el) {
    el.innerHTML = '<div class="shell-page profile-page friends-page">' + global.MosjesHead.bar({ title: 'Friends', cls: 'pf-bar' }) + '<div data-pf-friends></div></div>';
    el.onclick = (ev) => { const fr = ev.target.closest('[data-pf-friend]'); if (fr) global.MosjesProfile.openFriend(fr.dataset.pfFriend); };
    const who = Save.current() && Save.current().id;
    if (friendsOf !== who) { friends = null; friendsOf = who; }
    const b = el.querySelector('[data-pf-friends]');
    b.innerHTML = friends ? box(friends) : '<section class="glass pf-friends"><p class="pf-empty">Loading…</p></section>';
    if (!SH()) return;
    unwatch();
    let order = null;   // rows stay where they are while you look: a friend who plays must not jump under your finger
    SH().soon();   // your own numbers go out when the half hour allows (21 Dec), not on every visit
    stop = SH().watchList((l) => {
      if (Shell.current() !== 'friends') return;
      if (order) l.sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key));
      order = l.map((x) => x.key);
      const box2 = el.querySelector('[data-pf-friends]'), same = friends && shown(friends) === shown(l);
      friends = l;
      if (box2 && !(same && box2.querySelector('ul'))) box2.innerHTML = box(l);
    });
  }

  global.MosjesFriends = { collection, shown };
  Shell.route('friends', { render, needsPlayer: true, leave: unwatch });
})(window, window.Shell, window.MosjesSave);
