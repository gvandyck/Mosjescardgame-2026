/* Bench v2: the Profile card (Gandalf, 24 Dec 2026: "combine our name + lvl with the stats card"): your banner with picture, name,
   level and worth on it, the numbers in one row, and the trophy cabinet. Yours and a friend's (no coins, no XP).
   Draws only: profile.js fills it. Looks: css/screens/profile.css (.pf-panel). */
(function (global) {
  'use strict';
  const esc = (s) => global.Shell.esc(s);
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const int = (n) => Math.max(0, Math.round(+n || 0));

  const stat = (key, label, big) => '<div class="pf-stat" data-k="' + key + '"><small>' + label + '</small><b>' + big + '</b></div>';
  /* Packs opened (7 Dec): not coins. A friend's profile from before that day has no number yet: a dash. */
  const packs = (n) => stat('packs', 'Packs opened', Number.isInteger(n) ? num(n) : '–');
  const owned = (n, all) => stat('owned', 'Different cards', num(n) + ' / ' + num(all));
  const record = (r) => stat('record', 'Wins · losses', int(r.wins) + ' · ' + int(r.losses));

  /* The banner: a playmat behind the name. Yours is a link to Looks, where you choose it. */
  const fire = (mat) => (mat === 'mat-fire' ? global.MosjesEmbers.BANNER : '');   // embers over the Fire playmat (Gandalf, 30 Dec)
  const art = (mat, own) => {
    const src = global.MosjesPics.banner(mat), css = src ? ' style="background-image:' + esc(src) + '"' : '';
    return (own ? '<a class="pf-ban" href="#looks" aria-label="Change your banner"' + css + '></a>' : '<span class="pf-ban" aria-hidden="true"' + css + '></span>') + fire(mat);
  };
  /* A friend's banner comes in after their profile. */
  function setBanner(root, mat) {
    const el = root.querySelector('.pf-ban');
    if (!el) return;
    el.style.backgroundImage = global.MosjesPics.banner(mat);
    el.parentNode.querySelectorAll('.pf-fire, canvas[data-fire=banner]').forEach((x) => x.remove());
    el.insertAdjacentHTML('afterend', fire(mat));
  }

  /* o = { pic: html, name, level, under: html, mat, own, label, total, stats: [html] }. No total: no worth (a friend who hides
     their prices). */
  function html(o) {
    const ring = o.level && global.MosjesLevelUI ? global.MosjesLevelUI.ring(o.level, 46) : '';
    return '<section class="glass pf-panel" aria-label="Profile"><div class="pf-hero">' + art(o.mat, o.own) + o.pic +
      '<div class="pf-who"><div class="pf-name-row"><h2>' + esc(o.name) + '</h2>' + ring + '</div>' + (o.under || '') + '</div>' +
      (o.total ? '<div class="pf-total"><small>' + o.label + '</small><b data-k="total">' + o.total + '</b></div>' : '') + '</div>' +
      '<div class="pf-low"><div class="pf-stats">' + o.stats.join('') + '</div><div class="sc-slot" data-sc="cabinet"></div></div></section>';
  }

  global.MosjesProfilePanel = { html, stat, packs, owned, record, setBanner };
})(window);
