/* Bench v2: #profile (Gandalf, 6 Dec 2026: "a profile page with the estimated value of their total collection, slabs, etc.").
   Opened by tapping your name/avatar in the Lobby's top bar. Numbers from js/app/profile-worth.js; nothing invented.
   Looks: css/screens/profile.css. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const ART = (p) => (global.UI ? global.UI.ART_BASE : '../../') + p;
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const coin = () => global.MosjesHead.coinIcon;
  const def = (id) => (global.MosjesEngine && global.MosjesEngine.def(id)) || null;
  const FIN = { holo: '✦ Holo', confetti: '✦ Confetti', wavey: '✦ Wavey', dubbel: '✦ Dubbel zien' };

  function stat(key, label, big, sub) {
    return tile(key, label, coin() + num(big), sub);
  }
  const tile = (key, label, big, sub) => '<div class="glass pf-stat" data-k="' + key + '"><small>' + label + '</small><b>' + big + '</b><span>' + sub + '</span></div>';
  /* Packs opened (7 Dec): not coins. A friend's profile from before that day has no number yet: a dash. */
  const packsTile = (n) => tile('packs', 'Packs opened', Number.isInteger(n) ? num(n) : '–', Number.isInteger(n) ? 'boosters + free packs' : 'not shared yet');
  function topRow(x) {
    const d = def(x.cardId), what = [x.kind === 'slab' ? 'Slab · grade ' + esc(x.grade) : 'Card', FIN[x.finish]].filter(Boolean).join(' · ');
    return '<li><span class="pf-thumb">' + (d && d.art ? '<img src="' + ART(d.art) + '" alt="">' : '') + '</span>' +
      '<span class="pf-name"><b>' + esc(d ? d.name : x.cardId) + '</b><small>' + what + '</small></span>' +
      '<span class="pf-worth">' + coin() + num(x.coins) + '</span></li>';
  }

  /* Your 3 showcase slabs on top, with the holo tilt on hover (Gandalf, 6 Dec 2026: "have the top 3 slabs showcased
     in the top with the cool hover"). A tap opens the slab as a pop-up (js/app/slabs.js peek).
     Which 3: the ones you picked (slabVault.profile, "select for showcase … based on user pick"), else the most valuable.
     Your first pick stands in the middle. */
  let picking = false;
  const mine = (me) => (me.slabs || []).filter((s) => def(s.cardId));
  const picks = (me) => ((me.slabVault && me.slabVault.profile) || []).filter((id) => mine(me).some((s) => s.id === id)).slice(0, 3);
  global.MosjesProfile = { chosen: (me) => chosen(me) };
  function chosen(me) {
    const W = global.MosjesWorth, ids = picks(me);
    if (ids.length) return ids.map((id) => { const s = mine(me).find((x) => x.id === id); return { s, v: W.slab(s) }; });
    return mine(me).map((s) => ({ s, v: W.slab(s) })).sort((a, b) => b.v - a.v).slice(0, 3);
  }
  function picker(me) {
    const S = global.MosjesSlabs, ids = picks(me);
    return '<section class="glass pf-pick" aria-label="Choose your showcase slabs"><div class="pf-pick-hd"><h3>Choose up to 3 slabs</h3>' +
      '<span><button class="btn" data-pf="value">By value</button><button class="btn primary" data-pf="done">Done</button></span></div>' +
      '<div class="pf-pick-grid">' + mine(me).map((s) => {
        const n = ids.indexOf(s.id) + 1;
        return '<button class="pf-pick-one' + (n ? ' on' : '') + '" data-pf-pick="' + esc(s.id) + '" aria-pressed="' + !!n + '">' +
          S.slab(s, { width: '120px' }) + (n ? '<b class="pf-pick-n">' + n + '</b>' : '') + '</button>';
      }).join('') + '</div></section>';
  }
  function showcase(me) {
    const S = global.MosjesSlabs;
    if (!S || !mine(me).length) return '';
    if (picking) return picker(me);
    const top = chosen(me);
    return '<div class="pf-show-hd"><small>' + (picks(me).length ? 'Your showcase' : 'Your most valuable slabs') + '</small>' +
      '<button class="btn pf-choose" data-pf="pick">Choose slabs</button></div>' +
      '<section class="pf-show" aria-label="Your showcase slabs">' + top.map((x, i) =>
      '<button class="pf-slab' + (i === 0 ? ' first' : '') + '" data-pf-slab="' + esc(x.s.id) + '" aria-label="' + esc((def(x.s.cardId) || {}).name || '') + ', grade ' + esc(x.s.grade) + '">' +
      S.slab(x.s, { width: 'var(--pf-sw)', holo: true }) + '<span class="pf-slab-worth">' + coin() + num(x.v) + '</span></button>').join('') + '</section>';
  }

  /* The battle menu's Animations switch (js/ui/fx-settings.js, saved per device), findable without a game (7 Dec).
     Last on the page, so it pushes nothing down. */
  function animBox() {
    const U = global.UI;
    return '<section class="glass pf-anim" aria-label="Animations"><small>Animations</small>' + U.seg('anim', U.ANIM_NAMES, U.animSetting()) +
      (U.reducedMotion() ? '<p>Stays off: your device asks for reduced motion.</p>' : '') + '</section>';
  }

  /* Dark or Light (js/app/theme.js, 7 Dec). Beside Animations, saved per device. */
  function themeBox() {
    const T = global.MosjesTheme;
    return '<section class="glass pf-theme" aria-label="Look"><small>Look</small>' + global.UI.seg('theme', T.NAMES, T.setting()) + '</section>';
  }

  /* Sound on / off (js/app/sfx.js, 8 Dec). Under Animations and Look, same styling. */
  function soundBox() {
    const S = global.MosjesSfx;
    return '<section class="glass pf-sound" aria-label="Sound"><small>Sound</small>' + global.UI.seg('sound', S.NAMES, S.setting()) + '</section>';
  }

  /* Your level and play style (design-level.md). */
  function levelBox(me) {
    const U = global.MosjesLevelUI;
    if (!U) return '';
    const v = global.MosjesLevel.info(me);
    return U.card(v.level, v) + U.style(v.split);
  }

  function render(el, fresh) {
    const p = Save.current(), me = Save.me(), w = global.MosjesWorth.of(me);
    const all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
    const owned = global.MosjesOwned.count(me, all);
    const st = me.stats || {};
    const record = st.games ? plural(st.wins | 0, 'win', 'wins') + ' · ' + plural(st.losses | 0, 'loss', 'losses') : 'No games played yet';
    el.innerHTML = '<div class="shell-page profile-page">' + global.MosjesHead.bar({ title: 'Profile', cls: 'pf-bar', coins: me.coins }) +
      '<div class="pf-main"><section class="glass pf-hero"><span class="avatar you pf-avatar">' + esc(Shell.initials(p.name)) + '</span>' +
      '<div class="pf-who"><h2>' + esc(p.name) + '</h2><p>' + owned + ' / ' + all.length + ' different cards · ' + record + '</p></div>' +
      '<div class="pf-total"><small>Estimated worth</small><b data-k="total">' + coin() + num(w.total) + '</b><span>cards + slabs + coins</span></div></section>' +
      showcase(me) + levelBox(me) +
      '<div class="pf-stats">' +
      stat('cards', 'Cards', w.cards.coins, plural(w.cards.n, 'loose copy', 'loose copies')) +
      stat('slabs', 'Slabs', w.slabs.coins, plural(w.slabs.n, 'slab', 'slabs')) +
      stat('coins', 'Coins', w.coins, 'in your wallet') + packsTile(global.MosjesPacksOpened.of(me)) + '</div></div>' +
      '<div class="pf-side"><section class="glass pf-top"><h3>Most valuable</h3>' +
      (w.top.length ? '<ol>' + w.top.map(topRow).join('') + '</ol>' : '<p class="pf-empty">Nothing yet. Open a pack!</p>') + '</section>' +
      '<div data-pf-friends></div>' + animBox() + themeBox() + soundBox() +
      '</div>' +
      '</div>';
    fillFriends(el, fresh === true);
    el.onclick = (ev) => {
      const an = ev.target.closest('.pf-anim [data-v], .pf-theme [data-v], .pf-sound [data-v]');
      if (an) {   // only the buttons change: redrawing the page would restart the slabs
        if (an.closest('.pf-theme')) global.MosjesTheme.setting(an.dataset.v);
        else if (an.closest('.pf-sound')) global.MosjesSfx.setting(an.dataset.v);
        else global.UI.animSetting(an.dataset.v);
        an.parentNode.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === an); x.setAttribute('aria-pressed', String(x === an)); });
        return;
      }
      const fr = ev.target.closest('[data-pf-friend]');
      if (fr) { openFriend(fr.dataset.pfFriend); return; }
      const b = ev.target.closest('[data-pf-slab]'), act = ev.target.closest('[data-pf]'), pk = ev.target.closest('[data-pf-pick]');
      if (b && global.MosjesSlabs.peek) { global.MosjesSlabs.peek(b.dataset.pfSlab); return; }
      if (act) {
        const a = act.dataset.pf;
        if (a === 'pick') picking = true;
        if (a === 'done') picking = false;
        if (a === 'value') { Save.changeMe((q) => { if (q.slabVault) delete q.slabVault.profile; }); picking = false; }
        render(el);
        return;
      }
      if (pk) {
        const id = pk.dataset.pfPick;
        Save.changeMe((q) => {
          q.slabVault = Object.assign({ featured: null, open: null }, q.slabVault);
          const l = picks(q);
          q.slabVault.profile = l.includes(id) ? l.filter((x) => x !== id) : l.length >= 3 ? l.slice(0, 2).concat(id) : l.concat(id);   // a 4th pick replaces the 3rd
        });
        render(el);
      }
    };
  }

  /* ---------- Friends' profiles (Gandalf, 6 Dec 2026: "friends can open it"): js/app/profile-share.js ---------- */
  const SH = () => global.MosjesShare;
  function friendsBox(list) {
    if (!list.length) return '<section class="glass pf-friends"><h3>Friends</h3><p class="pf-empty">No friends’ profiles yet. They show up here once they open the game.</p></section>';
    return '<section class="glass pf-friends"><h3>Friends</h3><ul>' + list.map(friendRow).join('') + '</ul></section>';
  }
  /* A friend who has not opened the game since the level exists has no ring and no title. */
  function friendRow(f) {
    const U = global.MosjesLevelUI, level = U ? U.friendLevel(f) : 0, title = level && U.titleOf(f.xpSplit);
    return '<li><button class="pf-friend' + (level ? ' has-level' : '') + '" data-pf-friend="' + esc(f.key) + '"><span class="avatar pf-fav">' + esc(Shell.initials(f.name)) + '</span>' +
      '<span class="pf-name"><b>' + esc(f.name) + '</b>' + (title ? '<small class="pf-title">' + esc(title) + '</small>' : '') +
      '<small>' + plural(f.slabs | 0, 'slab', 'slabs') + ' · ' + (f.owned | 0) + ' / ' + (f.total | 0) + ' cards' +
      (Number.isInteger(f.packsOpened) ? ' · ' + plural(f.packsOpened, 'pack', 'packs') + ' opened' : '') + '</small></span>' +
      (level ? U.ring(level, 32) : '') +
      '<span class="pf-worth">' + coin() + num(f.worth && f.worth.total) + '</span></button></li>';
  }
  let friends = null, friendsOf = null;   // the last list we got: picking a showcase slab re-renders the page, which shows it again at once
  /* The live listener of the page that is open (your friends list, or one friend); gone when you leave it. */
  let stopWatch = null;
  const unwatch = () => { if (stopWatch) { stopWatch(); stopWatch = null; } };
  /* What a profile shows: a new updatedAt alone is no reason to redraw. */
  const shown = (f) => JSON.stringify(f, (k, v) => (k === 'updatedAt' ? undefined : v));
  function fillFriends(el, again) {
    const box = el.querySelector('[data-pf-friends]');
    if (!box || !SH()) return;
    const who = Save.current() && Save.current().id;
    if (friendsOf !== who) { friends = null; friendsOf = who; }
    if (friends) box.innerHTML = friendsBox(friends);
    if (stopWatch && !again) return;
    unwatch();
    let order = null;   // rows stay where they are while you look: a friend who plays must not jump under your finger
    SH().publish();
    stopWatch = SH().watchList((l) => {
      if (Shell.current() !== 'profile') return;
      if (order) l.sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key));
      order = l.map((x) => x.key);
      const b = el.querySelector('[data-pf-friends]'), same = friends && shown(friends) === shown(l);
      friends = l;
      if (b && !(same && b.firstChild)) b.innerHTML = friendsBox(l);
    });
  }
  function friendLevelBox(f) {
    const U = global.MosjesLevelUI, level = U ? U.friendLevel(f) : 0;
    return level ? U.card(level) + U.style(f.xpSplit) : '';
  }
  function friendView(el, f, key) {
    const S = global.MosjesSlabs;
    if (!f) { el.innerHTML = '<div class="shell-page profile-page">' + global.MosjesHead.bar({ title: 'Profile', back: 'profile', cls: 'pf-bar' }) + '<section class="glass pf-top"><p class="pf-empty">That profile isn’t available.</p></section></div>'; return; }
    const record = f.games ? plural(f.wins, 'win', 'wins') + ' · ' + plural(f.losses, 'loss', 'losses') : 'No games played yet';
    // their No. comes as `no` (js/app/profile-share.js); it is outside data, so only a whole number gets through
    const show = (f.showcase || []).filter((s) => def(s.cardId)).map((s, i) => Object.assign({ id: 'fs' + i }, s,
      { topper: Number.isInteger(s.no) && s.no > 0 ? { no: s.no } : undefined }));
    el.innerHTML = '<div class="shell-page profile-page friend">' + global.MosjesHead.bar({ title: f.name, back: 'profile', cls: 'pf-bar' }) +
      '<section class="glass pf-hero"><span class="avatar pf-avatar">' + esc(Shell.initials(f.name)) + '</span>' +
      '<div class="pf-who"><h2>' + esc(f.name) + '</h2><p>' + (f.owned | 0) + ' / ' + (f.total | 0) + ' different cards · ' + record + '</p></div>' +
      '<div class="pf-total"><small>Estimated worth</small><b data-k="total">' + coin() + num(f.worth && f.worth.total) + '</b><span>cards + slabs + coins</span></div></section>' +
      '<div class="pf-stats">' + stat('cards', 'Cards', f.worth && f.worth.cards, 'loose copies') + stat('slabs', 'Slabs', f.worth && f.worth.slabs, plural(f.slabs | 0, 'slab', 'slabs')) +
      stat('coins', 'Coins', f.worth && f.worth.coins, 'in their wallet') + packsTile(f.packsOpened) + '</div>' +
      (S && show.length ? '<div class="pf-show-hd"><small>Their showcase</small></div><section class="pf-show" aria-label="Their showcase slabs">' + show.map((s, i) =>
        '<button class="pf-slab' + (i === 0 ? ' first' : '') + '" data-pf-fslab="' + i + '" aria-label="' + esc((def(s.cardId) || {}).name || '') + ', grade ' + esc(s.grade) + '">' +
        S.slab(s, { width: 'var(--pf-sw)', holo: true }) + '</button>').join('') + '</section>' : '') +
      friendLevelBox(f) + '</div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-pf-fslab]');
      if (b && global.MosjesMarketLook) global.MosjesMarketLook.open(show[+b.dataset.pfFslab], { title: f.name + '’s showcase' });
    };
  }
  /* The router has no route parameters: the friend you opened is kept here (and in sessionStorage for a reload). */
  const KEY = 'mosjes.benchv2.friendProfile';
  let viewing = null;
  function openFriend(key) { viewing = key; try { global.sessionStorage.setItem(KEY, key); } catch (e) { /* private mode */ } Shell.go('friend-profile'); }
  function renderFriend(el) {
    let arg = viewing; try { arg = arg || global.sessionStorage.getItem(KEY); } catch (e) { /* ignore */ }
    if (!arg) { Shell.go('profile'); return; }
    el.innerHTML = '<div class="shell-page profile-page">' + global.MosjesHead.bar({ title: 'Profile', back: 'profile', cls: 'pf-bar' }) + '<section class="glass pf-top"><p class="pf-empty">Loading…</p></section></div>';
    if (!SH()) return friendView(el, null);
    unwatch();
    let last;
    stopWatch = SH().watch(arg, (f) => {
      if (Shell.current() !== 'friend-profile' || shown(f) === last) return;
      last = shown(f);
      friendView(el, f, arg);   // a slab opened big sits outside the screen, so it stays open
    });
  }

  Shell.route('profile', { render: (el) => render(el, true), needsPlayer: true, leave: unwatch });
  Shell.route('friend-profile', { render: renderFriend, needsPlayer: true, leave: unwatch });
})(window, window.Shell, window.MosjesSave);
