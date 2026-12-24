/* Bench v2: #profile (Gandalf, 6 Dec 2026: "a profile page with the estimated value of their total collection, slabs, etc.").
   Opened from your menu in the top bar. Numbers from js/app/profile-worth.js; nothing invented.
   Since 24 Dec 2026 one card on top (js/app/profile-panel.js): your banner, picture, name, level, worth, numbers and trophies;
   then your slabs and the next case step. No "Most valuable" list (Gandalf: "we already have the display case").
   Looks: css/screens/profile.css. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const coin = () => global.MosjesHead.coinIcon;
  const def = (id) => (global.MosjesEngine && global.MosjesEngine.def(id)) || null;

  const P = () => global.MosjesProfilePanel;
  /* Your own numbers that hang on slab prices: '…' until those are in (js/app/profile-worth.js ready). */
  const priced = (n) => coin() + (global.MosjesWorth.ready() ? num(n) : '…');

  /* Prices came in or moved after the page was drawn: the numbers change in place, the slabs keep still. */
  const sig = (w) => [global.MosjesWorth.ready(), w.total, w.slabs.coins, w.cards.coins, w.coins].join('|');
  let stopWorth = null;
  const unfollow = () => { if (stopWorth) { stopWorth(); stopWorth = null; } };
  function followWorth(el) {
    unfollow();
    let shown = sig(global.MosjesWorth.of(Save.me()));
    stopWorth = global.MosjesWorth.follow(() => {
      if (Shell.current() !== 'profile') return;
      const w = global.MosjesWorth.of(Save.me()), now = sig(w);
      if (now === shown) return;
      shown = now;
      const put = (css, html) => { const x = el.querySelector(css); if (x) x.innerHTML = html; };
      put('.pf-total [data-k=total]', priced(w.total));
      put('.pf-stat[data-k=cards] b', coin() + num(w.cards.coins));
      put('.pf-stat[data-k=slabs] b', priced(w.slabs.coins));
      put('.pf-stat[data-k=coins] b', coin() + num(w.coins));
      el.querySelectorAll('.pf-slab-worth').forEach((x) => {
        const b = x.closest('[data-pf-slab]'), s = b && (Save.me().slabs || []).find((y) => y.id === b.dataset.pfSlab);
        if (s) x.innerHTML = priced(global.MosjesWorth.slabNow(s));   // one slab: its Sell price now (20 Dec)
      });
    });
  }

  /* Which slabs the shared profile shows (the first 3): the ones you picked (slabVault.profile), else the most valuable.
     The showcase itself, free row or display case, is js/app/case-ui.js. */
  const mine = (me) => (me.slabs || []).filter((s) => def(s.cardId));
  const picks = (me) => ((me.slabVault && me.slabVault.profile) || []).filter((id) => mine(me).some((s) => s.id === id)).slice(0, 3);
  /* redraw(): your open Profile's cabinet again, after a setting in your menu changed it (js/app/me-menu.js). */
  global.MosjesProfile = { chosen: (me) => chosen(me), openFriend: (key) => openFriend(key),
    redraw: () => { const slot = document.querySelector('#screen .profile-page.own [data-sc=cabinet]'); if (slot && global.MosjesCabinetUI) global.MosjesCabinetUI.mount(slot, () => render(document.getElementById('screen'))); } };
  function chosen(me) {
    const W = global.MosjesWorth, ids = picks(me);
    if (ids.length) return ids.map((id) => { const s = mine(me).find((x) => x.id === id); return { s, v: W.slab(s) }; });
    return mine(me).map((s) => ({ s, v: W.slab(s) })).sort((a, b) => b.v - a.v).slice(0, 3);
  }

  /* The order is the same for you and a friend: the card, the slabs, the next case step. */
  const page = (cls, bar, panel) => '<div class="shell-page profile-page ' + cls + '">' + bar + panel +
    '<div class="sc-slot" data-sc="case"></div><div class="sc-slot" data-sc="more"></div>' +
    (cls === 'own' && global.MosjesCoffee ? global.MosjesCoffee.row('profile') : '') + '</div>';   // Buy me a spliff, on your own Profile (js/app/coffee.js)

  function render(el) {
    const p = Save.current(), me = Save.me(), w = global.MosjesWorth.of(me);
    const all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
    const lvl = global.MosjesLevel ? global.MosjesLevel.info(me) : null, U = global.MosjesLevelUI;
    const panel = P().html({ own: true, mat: global.MosjesFlexShop.bannerMat(me), name: p.name, level: lvl && lvl.level, under: lvl && U ? U.under(lvl, lvl.split) : '',
      pic: '<a href="#looks" class="pf-pic" aria-label="Change your picture">' + global.MosjesPics.mine(p.name, 'av-hero') + '</a>',
      label: 'Estimated worth', total: priced(w.total),
      stats: [P().stat('cards', 'Cards', coin() + num(w.cards.coins)), P().stat('slabs', 'Slabs', priced(w.slabs.coins)), P().stat('coins', 'Coins', coin() + num(w.coins)),
        P().packs(global.MosjesPacksOpened.of(me)), P().owned(global.MosjesOwned.count(me, all), all.length), P().record(global.MosjesWinRecord.of(me))] });
    el.onclick = null;   // the screen before this one may have left its own
    el.innerHTML = page('own', global.MosjesHead.bar({ title: 'Profile', cls: 'pf-bar', coins: me.coins }), panel);
    const at = (k) => el.querySelector('[data-sc=' + k + ']');
    if (global.MosjesCaseUI) global.MosjesCaseUI.mount(at('case'), () => render(el), at('more'));
    if (global.MosjesCabinetUI) global.MosjesCabinetUI.mount(at('cabinet'), () => render(el));
    if (global.MosjesShare) global.MosjesShare.publish();   // friends see your newest numbers
    global.MosjesHeld.load();
    followWorth(el);
  }

  /* ---------- Friends' profiles (Gandalf, 6 Dec 2026: "friends can open it"): js/app/profile-share.js; the list is js/app/friends.js ---------- */
  const SH = () => global.MosjesShare;
  let stopWatch = null;
  const unwatch = () => { if (stopWatch) { stopWatch(); stopWatch = null; } };
  function friendView(el, f, key) {
    const bar = (t) => global.MosjesHead.bar({ title: t, back: 'friends', cls: 'pf-bar' });
    if (!f) { el.innerHTML = '<div class="shell-page profile-page">' + bar('Profile') + '<section class="glass pf-note"><p class="pf-empty">That profile isn’t available.</p></section></div>'; return; }
    const U = global.MosjesLevelUI, level = U ? U.friendLevel(f) : 0, worth = global.MosjesFriends.collection(f);
    const hidden = SH() && SH().pricesHidden(f);   // they hide their prices (19 Dec): no coin number at all
    const panel = P().html({ name: f.name, level, under: level ? U.under(null, f.xpSplit) : '', pic: global.MosjesPics.friend(key, f.name, 'av-hero'),
      label: 'Collection worth', total: hidden ? '' : coin() + num(worth),
      stats: (hidden ? [P().stat('slabs', 'Slabs', num(f.slabs))]
        : [P().stat('cards', 'Cards', coin() + num(f.worth && f.worth.cards)), P().stat('slabs', 'Slabs', coin() + num(f.worth && f.worth.slabs))])
        .concat(P().packs(f.packsOpened), P().owned(f.owned | 0, f.total | 0), P().record(f)) });
    el.onclick = null;
    el.innerHTML = page('friend', bar('Profile'), panel);
    if (global.MosjesCaseUI) global.MosjesCaseUI.friend(el.querySelector('[data-sc=case]'), el.querySelector('[data-sc=cabinet]'), f, key,
      (x) => P().setBanner(el, x.banner || x.mat));
  }
  /* The router has no route parameters: the friend you opened is kept here (and in sessionStorage for a reload). */
  const KEY = 'mosjes.benchv2.friendProfile';
  let viewing = null;
  function openFriend(key) { viewing = key; try { global.sessionStorage.setItem(KEY, key); } catch (e) { /* private mode */ } Shell.go('friend-profile'); }
  function renderFriend(el) {
    let arg = viewing; try { arg = arg || global.sessionStorage.getItem(KEY); } catch (e) { /* ignore */ }
    if (!arg) { Shell.go('friends'); return; }
    el.innerHTML = '<div class="shell-page profile-page">' + global.MosjesHead.bar({ title: 'Profile', back: 'friends', cls: 'pf-bar' }) + '<section class="glass pf-note"><p class="pf-empty">Loading…</p></section></div>';
    if (!SH()) return friendView(el, null);
    unwatch();
    let last;
    stopWatch = SH().watch(arg, (f) => {
      const now = global.MosjesFriends.shown(f);
      if (Shell.current() !== 'friend-profile' || now === last) return;
      last = now;
      friendView(el, f, arg);   // a slab opened big sits outside the screen, so it stays open
    });
  }

  /* What is up for trade came in after the page was drawn: only that number changes. */
  global.MosjesHeld.follow(() => {
    const b = Shell.current() === 'profile' && document.querySelector('#screen .pf-stat[data-k=owned] b'), all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
    if (b) b.textContent = global.MosjesOwned.count(Save.me(), all) + ' / ' + all.length;
  });
  Shell.route('profile', { render, needsPlayer: true, leave: unfollow });
  Shell.route('friend-profile', { render: renderFriend, needsPlayer: true, leave: unwatch });
})(window, window.Shell, window.MosjesSave);
