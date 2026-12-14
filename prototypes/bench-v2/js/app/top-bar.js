/* Bench v2: the desktop top bar, the same on every main screen (Gandalf, 7 Dec 2026: "on desktop when clicking on the
   top menu, it disappears on other pages"): logo, main menu, Card index, coins, you, Sign out. The Lobby draws it inside
   its own page (dashboard.js); every other screen gets it in #app-nav (app-nav.js). Phones keep the bottom menu.
   Looks: .dash-top in css/screens/dashboard.css, plus css/desktop-nav.css. */
(function (global, Shell, Save) {
  'use strict';
  const doc = global.document;
  const COIN = '<svg class="coin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v10M9 9.5h4.5a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3H15"></path></svg>';
  /* Dutch thousands dot, like the design (1.250). */
  const num = (n) => String(Math.max(0, Math.floor(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const coinChip = (n) => '<span class="coins" data-k="coins" aria-label="' + num(n) + ' coins">' + COIN + num(n) + '</span>';

  /* The picture you chose in Looks (js/app/pics.js), by id; '' = none, so your initials. */
  function myPic() {
    const me = Save.me(), Shop = global.MosjesFlexShop;
    const id = me && Shop && global.MosjesPics ? Shop.worn(me).pic : '';
    return id && global.MosjesPics.art(id) ? id : '';
  }
  /* The picture lies over the initials, so these show while it loads and stay when it does not load. */
  function face() {
    const id = myPic();
    return '<span class="avatar you" data-pic="' + Shell.esc(id) + '">' + Shell.esc(Shell.initials(Save.current().name)) +
      (id ? '<img src="' + encodeURI(global.MosjesPics.art(id)) + '" alt="" draggable="false">' : '') + '</span>';
  }
  doc.addEventListener('error', (ev) => { if (ev.target.matches && ev.target.matches('.avatar > img')) ev.target.remove(); }, true);

  /* The bar for this route: the page you are on is marked (a menu tab, your name, or Card index). */
  function html(route) {
    const esc = Shell.esc, p = Save.current(), index = global.MosjesCardIndex;
    const me = route === 'profile' || route === 'friend-profile';
    return '<header class="glass topbar dash-top">' +
      '<a class="dash-logo" href="#dashboard" aria-label="MOSJES: go to Home"><img src="img/card/obby-mark.svg" alt="" width="33" height="48"></a>' + global.MosjesNav.html(route) + (index ? index.link(route === 'card-index') : '') + (global.MosjesBattlesPage ? global.MosjesBattlesPage.link(route === 'battles') : '') +
      coinChip(Save.me().coins) +
      '<a class="who' + (me ? ' here" aria-current="page' : '') + '" href="#profile" aria-label="Your profile: ' + esc(p.name) + '">' + face() +
      '<span class="who-name"><b>' + esc(p.name) + '</b><small>Profile · collection worth</small></span></a>' +
      '<button class="btn link" data-do="switch">' + (Save.mode === 'cloud' ? 'Sign out' : 'Switch player') + '</button></header>';
  }

  /* The bar outside the page keeps its coins up to date with every change on the page below it. */
  const barChip = () => doc.querySelector('#app-nav .dash-top .coins');
  function sync() {
    /* Your picture, in either bar, after a change in Looks or on another device. */
    const av = doc.querySelector('.dash-top .who .avatar');
    if (av && Save.me() && av.dataset.pic !== myPic()) av.outerHTML = face();
    const chip = barChip(), me = chip && Save.me();
    if (me && chip.getAttribute('aria-label') !== num(me.coins) + ' coins') chip.outerHTML = coinChip(me.coins);
  }
  /* The coin counter you can see on this screen: where coins fly from and what pops after a sale. */
  function counter(root) {
    sync();
    return barChip() || (root && root.querySelector('.coins')) || null;
  }
  let pending = false;
  function later() {
    if (pending || !doc.querySelector('.dash-top')) return;
    pending = true;
    global.setTimeout(() => { pending = false; sync(); }, 100);
  }
  if (Save.cloud && Save.cloud.onChange) Save.cloud.onChange(later);
  const screen = doc.getElementById('screen');
  if (screen && global.MutationObserver) {
    new global.MutationObserver(later).observe(screen, { childList: true, subtree: true, characterData: true });
  }

  global.MosjesTopBar = { html, coinChip, counter, COIN };
})(window, window.Shell, window.MosjesSave);
