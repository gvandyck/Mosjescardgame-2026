/* Bench v2: the Profile's one stats panel (Gandalf, 19 Dec 2026: "have the stats all displayed in one part instead of all
   over the page"). Total worth big, then cards / slabs / coins / packs, cards collected and record, level and play style,
   and the most valuable cards. Yours and a friend's (no coins, no XP, no top list). Draws only: profile.js fills it.
   Looks: css/screens/profile.css (.pf-panel). */
(function (global) {
  'use strict';
  const esc = (s) => global.Shell.esc(s);
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const coin = () => global.MosjesHead.coinIcon;

  const stat = (key, label, big, sub) => '<div class="pf-stat" data-k="' + key + '"><small>' + label + '</small><b>' + big + '</b><span>' + sub + '</span></div>';
  /* Packs opened (7 Dec): not coins. A friend's profile from before that day has no number yet: a dash. */
  const packs = (n) => stat('packs', 'Packs opened', Number.isInteger(n) ? num(n) : '–', Number.isInteger(n) ? 'boosters + free packs' : 'not shared yet');
  const fact = (key, label, val) => '<div class="pf-fact" data-k="' + key + '"><small>' + label + '</small><b>' + val + '</b></div>';

  /* o = { label, total, sub, stats: [html], owned, all, record, level: html, top: html, after: html }. No total: no worth block
     (a friend who hides their prices). */
  function html(o) {
    const main = '<div class="pf-panel-main">' + (o.total ? '<div class="pf-total"><small>' + o.label + '</small><b data-k="total">' + o.total + '</b><span>' + o.sub + '</span></div>' : '') +
      '<div class="pf-stats">' + o.stats.join('') + '</div>' +
      '<div class="pf-facts">' + fact('owned', 'Different cards', num(o.owned) + ' / ' + num(o.all)) + fact('record', 'Record', esc(o.record)) + '</div>' +
      (o.level || '') + (o.after || '') + '</div>';
    return '<section class="glass pf-panel' + (o.top ? ' has-top' : '') + '" aria-label="Stats">' + main + (o.top || '') + '</section>';
  }

  /* Your switch: do friends see your prices? (19 Dec) Show = on, the default. */
  const prices = (hide) => '<div class="pf-prices" role="group" aria-label="Prices for friends"><small>Friends see my prices</small><span class="seg">' +
    '<button type="button" data-pf-prices="show" aria-pressed="' + !hide + '"' + (hide ? '' : ' class="on"') + '>Show</button>' +
    '<button type="button" data-pf-prices="hide" aria-pressed="' + hide + '"' + (hide ? ' class="on"' : '') + '>Hide</button></span></div>';

  global.MosjesProfilePanel = { html, stat, packs, coin, num, prices };
})(window);
