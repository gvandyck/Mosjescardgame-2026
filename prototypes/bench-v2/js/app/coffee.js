/* Bench v2: the "Buy me a spliff" button (Gandalf, 22 Dec 2026: "instead of doing the bar and coffee, can we make it 'buy me
   a spliff' with a weed emoji? and the pay will be 4,20"). It was "Buy me a coffee" with a running-costs bar (21 Dec); the
   bar is gone (js/app/coffee-fund.js is no longer loaded). The file keeps its old name, like the Fuzzy finish kept "dubbel".
   One small button, just the leaf: the top bar (top-bar.js) and your own Profile (profile.js). It opens Gandalf's PayPal.me
   page in a new tab with €4,20 already filled in (PayPal.me/<name>/4.20EUR).
   The link lives HERE only: while PAYPAL is empty the button is shown nowhere.
   Looks: css/coffee.css. Test: tests/proto-bench-v2/coffee.spec.js. */
(function (global) {
  'use strict';
  const api = {
    /* Gandalf's PayPal.me name: the part after paypal.me/ (e.g. 'GandalfVanDyck'). Empty = no button anywhere. */
    PAYPAL: 'eightytwentyNL',   // his business profile (22 Dec); a business profile ignores the /4.20EUR, the payer types it
    AMOUNT: '4.20',
    LABEL: 'Buy me a spliff',
    /* Test hook: a whole link instead of the PayPal.me name. */
    URL: '',
    link() {
      const own = String(api.URL || '').trim();
      if (own) return /^https:\/\//.test(own) ? own : '';
      const name = String(api.PAYPAL || '').trim();
      return /^[A-Za-z0-9_-]{1,40}$/.test(name) ? 'https://paypal.me/' + name + '/' + api.AMOUNT + 'EUR' : '';
    },
    /* where: 'top' (the top bar) or 'profile'. Same button everywhere. */
    html(where) {
      const url = api.link();
      if (!url) return '';
      const esc = global.Shell ? global.Shell.esc : (s) => s;
      const btn = '<a class="btn small coffee" data-coffee="' + esc(where) + '" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="' +
        api.LABEL + '" title="' + api.LABEL + ' (€4,20)"><span class="coffee-cup" aria-hidden="true">🌿</span></a>';
      return where === 'top' ? '<span class="coffee-box top" data-coffee-box="top">' + btn + '</span>'
        : '<div class="coffee-box coffee-row" data-coffee-box="' + esc(where) + '">' + btn + '</div>';
    }
  };
  api.row = (where) => api.html(where);
  global.MosjesCoffee = api;
})(window);
