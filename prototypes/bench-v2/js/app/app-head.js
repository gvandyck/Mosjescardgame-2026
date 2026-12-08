/* Bench v2: ONE header on every screen (Gandalf, 4 Dec 2026: "fix all of it"): ‹ back · title · coins.
   The home screen is called Play everywhere (like the main menu). Buttons that only repeat the main menu are gone on the phone;
   desktop has the top menu above it (7 Dec: there this is just the page title; css/desktop-nav.css), and a screen may pass
   page actions as `wide` (shown from 1100px up). Looks: css/app-head.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const backIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  const coinIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="var(--ui-coin-fill, var(--ui-coin))"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0d0b14" stroke-width="1.6" opacity=".35"/></svg>';
  const NAMES = { dashboard: 'Home', store: 'the Shop', slabs: 'the Slab Vault', slab: 'the slab', market: 'the Market', collection: 'your Collection', trader: 'Daggoe Van Obby', 'market-swap': 'Swap' };

  /* Your coins as a chip; <b data-k="coins"> is what a screen updates. */
  const coins = (n) => '<span class="chip coins head-coins" aria-label="' + n + ' coins">' + coinIcon + '<b data-k="coins">' + n + '</b></span>';

  /* o: { title, back: route (default 'dashboard' = Play), cls: the screen's own class, right: html instead of the coins,
          coins: number, wide: html shown on desktop only (in the bar, before the coins) } */
  function bar(o) {
    const back = o.back || 'dashboard', label = 'Back to ' + (NAMES[back] || back);
    const right = o.right != null ? '<span class="count">' + o.right + '</span>' : coins(o.coins != null ? o.coins : (global.MosjesSave.me() || {}).coins || 0);
    return '<header class="glass topbar app-head' + (back === 'dashboard' ? ' at-root' : '') + (o.cls ? ' ' + o.cls : '') + '">' +
      '<a class="btn ghost icon app-back" href="#' + esc(back) + '" aria-label="' + esc(label) + '">' + backIcon + '</a>' +
      '<h1 class="app-title">' + esc(o.title) + '</h1>' +
      '<span class="app-head-r">' + (o.wide ? '<span class="wide-only">' + o.wide + '</span>' : '') + right + '</span></header>';
  }

  global.MosjesHead = { bar, coins, coinIcon, backIcon };
})(window, window.Shell);
