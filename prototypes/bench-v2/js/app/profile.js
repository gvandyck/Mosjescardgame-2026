/* Bench v2: #profile (Gandalf, 6 Dec 2026: "a profile page with the estimated value of their total collection, slabs, etc.").
   Opened from your menu in the top bar. Numbers from js/app/profile-worth.js; nothing invented.
   Redesign (Gandalf, 19 Dec 2026: "cleaner, more focussed on the cards, the stats all in one part"): who you are, your
   slabs big, then one stats panel (js/app/profile-panel.js), then the next case step and the trophy cabinet.
   Looks: css/screens/profile.css. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const ART = (p) => (global.UI ? global.UI.ART_BASE : '../../') + p;
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const coin = () => global.MosjesHead.coinIcon;
  const def = (id) => (global.MosjesEngine && global.MosjesEngine.def(id)) || null;
  const FIN = { holo: '✦ Holo', confetti: '✦ Confetti', wavey: '✦ Wavey', dubbel: '✦ Fuzzy' };

  const P = () => global.MosjesProfilePanel;
  /* Your own numbers that hang on slab prices: '…' until those are in (js/app/profile-worth.js ready). */
  const priced = (n) => coin() + (global.MosjesWorth.ready() ? num(n) : '…');
  function topRow(x) {
    const d = def(x.cardId), what = [d && d.epithet ? esc(d.epithet) : '', x.kind === 'slab' ? 'Slab · grade ' + esc(x.grade) : 'Card', FIN[x.finish]].filter(Boolean).join(' · ');
    /* A tap shows it (Gandalf, 19 Dec: "should be clickable to show details"): a slab its pop-up, a card the card big. */
    const tap = x.kind === 'slab' ? 'data-pf-top-slab="' + esc(x.id) + '"' : 'data-pf-top-card="' + esc(x.cardId) + '" data-finish="' + esc(x.finish) + '"';
    return '<li><button type="button" class="pf-top-row" ' + tap + ' aria-label="Show ' + esc(d ? d.name : x.cardId) + '"><span class="pf-thumb">' + (d && d.art ? '<img src="' + ART(d.art) + '" alt="">' : '') + '</span>' +
      '<span class="pf-name"><b>' + esc(d ? d.name : x.cardId) + '</b><small>' + what + '</small></span>' +
      '<span class="pf-worth">' + (x.kind === 'slab' ? priced(x.coins) : coin() + num(x.coins)) + '</span></button></li>';
  }
  const topList = (w) => (w.top.length ? '<ol>' + w.top.map(topRow).join('') + '</ol>' : '<p class="pf-empty">Nothing yet. Open a pack!</p>');

  /* A loose card from Most valuable, big (the Collection's zoom, js/app/card-zoom.js). */
  function showCard(id, finish) {
    const c = ((global.MOSJES_DECK && global.MOSJES_DECK.cards) || []).find((x) => x.id === id);
    if (!c || !global.MosjesCards || !global.MosjesCardZoom) return;
    const fin = finish || 'normal', art = global.UI && global.UI.art ? global.UI.art(c) : (c.art ? ART(c.art) : null);
    const h = global.MosjesCards.renderCard(c, { art, width: 'min(94vw, calc(84vh * 5 / 7))', finish: fin, anim: fin !== 'normal' });
    global.MosjesCardZoom.open(global.MosjesHolo ? global.MosjesHolo.card(h, c.id) : h, c.name);
  }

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
      const list = el.querySelector('.pf-top ol, .pf-top .pf-empty');
      if (list) list.outerHTML = topList(w);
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

  /* Your level and play style (design-level.md), as lines in the stats panel. */
  function levelBox(me) {
    const U = global.MosjesLevelUI;
    if (!U) return '';
    const v = global.MosjesLevel.info(me);
    return U.card(v.level, v, true) + U.style(v.split, true);
  }
  /* Top: your picture, name and level, right above your slabs (the cards are the star, Gandalf 19 Dec). */
  const hero = (pic, name, level) => '<section class="pf-hero">' + pic + '<div class="pf-who"><h2>' + esc(name) + '</h2></div>' +
    (level && global.MosjesLevelUI ? global.MosjesLevelUI.ring(level, 44) : '') + '</section>';
  /* The order is the same for you and a friend: who, slabs, the stats panel, the next step, the trophy cabinet. */
  const page = (cls, bar, top, panel) => '<div class="shell-page profile-page ' + cls + '">' + bar + top +
    '<div class="sc-slot" data-sc="case"></div>' + panel + '<div class="sc-slot" data-sc="more"></div><div class="sc-slot" data-sc="cabinet"></div>' +
    (cls === 'own' && global.MosjesCoffee ? global.MosjesCoffee.row('profile') : '') + '</div>';   // Buy me a spliff, on your own Profile (js/app/coffee.js)

  function render(el) {
    const p = Save.current(), me = Save.me(), w = global.MosjesWorth.of(me);
    const all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
    const lvl = global.MosjesLevel ? global.MosjesLevel.info(me).level : 0;
    const panel = P().html({ label: 'Estimated worth', total: priced(w.total), sub: 'cards + slabs + coins',
      stats: [P().stat('cards', 'Cards', coin() + num(w.cards.coins), plural(w.cards.n, 'loose copy', 'loose copies')),
        P().stat('slabs', 'Slabs', priced(w.slabs.coins), plural(w.slabs.n, 'slab', 'slabs')),
        P().stat('coins', 'Coins', coin() + num(w.coins), 'in your wallet'), P().packs(global.MosjesPacksOpened.of(me))],
      owned: global.MosjesOwned.count(me, all), all: all.length, record: global.MosjesWinRecord.text(global.MosjesWinRecord.of(me)),
      level: levelBox(me), top: '<div class="pf-top"><h3>Most valuable</h3>' + topList(w) + '</div>' });
    el.innerHTML = page('own', global.MosjesHead.bar({ title: 'Profile', cls: 'pf-bar', coins: me.coins }),
      hero('<a href="#looks" class="pf-pic" aria-label="Change your picture">' + global.MosjesPics.mine(p.name, 'av-hero') + '</a>', p.name, lvl), panel);
    const at = (k) => el.querySelector('[data-sc=' + k + ']');
    if (global.MosjesCaseUI) global.MosjesCaseUI.mount(at('case'), () => render(el), at('more'));
    if (global.MosjesCabinetUI) global.MosjesCabinetUI.mount(at('cabinet'), () => render(el));
    if (global.MosjesShare) global.MosjesShare.publish();   // friends see your newest numbers
    global.MosjesHeld.load();
    followWorth(el);
    el.onclick = (ev) => {   // Friends see my prices: in your menu in the top bar (js/app/me-menu.js, 19 Dec)
      const s = ev.target.closest('[data-pf-top-slab]'), c = ev.target.closest('[data-pf-top-card]');
      if (s && global.MosjesSlabs && global.MosjesSlabs.peek) global.MosjesSlabs.peek(s.dataset.pfTopSlab);
      else if (c) showCard(c.dataset.pfTopCard, c.dataset.finish);
    };
  }

  /* ---------- Friends' profiles (Gandalf, 6 Dec 2026: "friends can open it"): js/app/profile-share.js; the list is js/app/friends.js ---------- */
  const SH = () => global.MosjesShare;
  let stopWatch = null;
  const unwatch = () => { if (stopWatch) { stopWatch(); stopWatch = null; } };
  function friendView(el, f, key) {
    const bar = (t) => global.MosjesHead.bar({ title: t, back: 'friends', cls: 'pf-bar' });
    if (!f) { el.innerHTML = '<div class="shell-page profile-page">' + bar('Profile') + '<section class="glass pf-panel"><p class="pf-empty">That profile isn’t available.</p></section></div>'; return; }
    const U = global.MosjesLevelUI, level = U ? U.friendLevel(f) : 0, worth = global.MosjesFriends.collection(f);
    const hidden = SH() && SH().pricesHidden(f);   // they hide their prices (19 Dec): no coin number at all
    const panel = P().html({ label: 'Collection worth', total: hidden ? '' : coin() + num(worth), sub: 'cards + slabs',
      stats: hidden ? [P().stat('slabs', 'Slabs', num(f.slabs), 'prices hidden'), P().packs(f.packsOpened)]
        : [P().stat('cards', 'Cards', coin() + num(f.worth && f.worth.cards), 'loose copies'),
          P().stat('slabs', 'Slabs', coin() + num(f.worth && f.worth.slabs), plural(f.slabs | 0, 'slab', 'slabs')), P().packs(f.packsOpened)],
      owned: f.owned | 0, all: f.total | 0, record: global.MosjesWinRecord.text(f),
      level: level ? U.card(level, null, true) + U.style(f.xpSplit, true) : '' });
    el.innerHTML = page('friend' + (hidden ? ' no-prices' : ''), bar('Profile'), hero(global.MosjesPics.friend(key, f.name, 'av-hero'), f.name, level), panel);
    el.onclick = null;
    if (global.MosjesCaseUI) global.MosjesCaseUI.friend(el.querySelector('[data-sc=case]'), el.querySelector('[data-sc=cabinet]'), f, key);
  }
  /* The router has no route parameters: the friend you opened is kept here (and in sessionStorage for a reload). */
  const KEY = 'mosjes.benchv2.friendProfile';
  let viewing = null;
  function openFriend(key) { viewing = key; try { global.sessionStorage.setItem(KEY, key); } catch (e) { /* private mode */ } Shell.go('friend-profile'); }
  function renderFriend(el) {
    let arg = viewing; try { arg = arg || global.sessionStorage.getItem(KEY); } catch (e) { /* ignore */ }
    if (!arg) { Shell.go('friends'); return; }
    el.innerHTML = '<div class="shell-page profile-page">' + global.MosjesHead.bar({ title: 'Profile', back: 'friends', cls: 'pf-bar' }) + '<section class="glass pf-panel"><p class="pf-empty">Loading…</p></section></div>';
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
    const b = Shell.current() === 'profile' && document.querySelector('#screen .pf-fact[data-k=owned] b'), all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
    if (b) b.textContent = global.MosjesOwned.count(Save.me(), all) + ' / ' + all.length;
  });
  Shell.route('profile', { render, needsPlayer: true, leave: unfollow });
  Shell.route('friend-profile', { render: renderFriend, needsPlayer: true, leave: unwatch });
})(window, window.Shell, window.MosjesSave);
