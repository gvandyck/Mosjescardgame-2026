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
  const FIN = { holo: '✦ Holo', confetti: '✦ Confetti' };

  function stat(key, label, big, sub) {
    return '<div class="glass pf-stat" data-k="' + key + '"><small>' + label + '</small><b>' + coin() + num(big) + '</b><span>' + sub + '</span></div>';
  }
  function topRow(x) {
    const d = def(x.cardId), what = [x.kind === 'slab' ? 'Slab · grade ' + esc(x.grade) : 'Card', FIN[x.finish]].filter(Boolean).join(' · ');
    return '<li><span class="pf-thumb">' + (d && d.art ? '<img src="' + ART(d.art) + '" alt="">' : '') + '</span>' +
      '<span class="pf-name"><b>' + esc(d ? d.name : x.cardId) + '</b><small>' + what + '</small></span>' +
      '<span class="pf-worth">' + coin() + num(x.coins) + '</span></li>';
  }

  /* Your 3 most valuable slabs on top, with the holo tilt on hover (Gandalf, 6 Dec 2026: "have the top 3 slabs showcased
     in the top with the cool hover"). A tap opens the slab as a pop-up (js/app/slabs.js peek). */
  function showcase(me) {
    const S = global.MosjesSlabs, W = global.MosjesWorth;
    if (!S || !me.slabs || !me.slabs.length) return '';
    const top = me.slabs.filter((s) => def(s.cardId)).map((s) => ({ s, v: W.slab(s) })).sort((a, b) => b.v - a.v).slice(0, 3);
    return '<section class="pf-show" aria-label="Your top slabs">' + top.map((x, i) =>
      '<button class="pf-slab' + (i === 0 ? ' first' : '') + '" data-pf-slab="' + esc(x.s.id) + '" aria-label="' + esc((def(x.s.cardId) || {}).name || '') + ', grade ' + esc(x.s.grade) + '">' +
      S.slab(x.s, { width: 'var(--pf-sw)', holo: true }) + '<span class="pf-slab-worth">' + coin() + num(x.v) + '</span></button>').join('') + '</section>';
  }

  function render(el) {
    const p = Save.current(), me = Save.me(), w = global.MosjesWorth.of(me);
    const all = (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
    const owned = all.filter((c) => (me.collection[c.id] || 0) > 0).length;
    const st = me.stats || {};
    const record = st.games ? plural(st.wins | 0, 'win', 'wins') + ' · ' + plural(st.losses | 0, 'loss', 'losses') : 'No games played yet';
    el.innerHTML = '<div class="shell-page profile-page">' + global.MosjesHead.bar({ title: 'Profile', cls: 'pf-bar', coins: me.coins }) +
      '<section class="glass pf-hero"><span class="avatar you pf-avatar">' + esc(Shell.initials(p.name)) + '</span>' +
      '<div class="pf-who"><h2>' + esc(p.name) + '</h2><p>' + owned + ' / ' + all.length + ' different cards · ' + record + '</p></div>' +
      '<div class="pf-total"><small>Estimated worth</small><b data-k="total">' + coin() + num(w.total) + '</b><span>cards + slabs + coins</span></div></section>' +
      showcase(me) +
      '<div class="pf-stats">' +
      stat('cards', 'Cards', w.cards.coins, plural(w.cards.n, 'loose copy', 'loose copies')) +
      stat('slabs', 'Slabs', w.slabs.coins, plural(w.slabs.n, 'slab', 'slabs')) +
      stat('coins', 'Coins', w.coins, 'in your wallet') + '</div>' +
      '<section class="glass pf-top"><h3>Most valuable</h3>' +
      (w.top.length ? '<ol>' + w.top.map(topRow).join('') + '</ol>' : '<p class="pf-empty">Nothing yet. Open a pack!</p>') + '</section>' +
      '<p class="pf-note">Loose cards count at what the shop pays for them now. Slabs count at their Market price for their grade and finish, without today’s Heat or Trending.</p>' +
      '</div>';
    el.onclick = (ev) => { const b = ev.target.closest('[data-pf-slab]'); if (b && global.MosjesSlabs.peek) global.MosjesSlabs.peek(b.dataset.pfSlab); };
  }

  Shell.route('profile', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
