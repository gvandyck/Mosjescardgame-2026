/* Bench v2: the "Buy me a coffee" button (Gandalf, 21 Dec 2026: "everywhere but consistent and it must be like one small
   button"). One small button, the same in three places: the top bar (top-bar.js), the bottom of Home (dashboard.js) and the
   Profile page (profile.js). It opens Gandalf's PayPal.me page in a new tab. With it, a small bar: how much of the year's
   running cost the coffees cover (js/app/coffee-fund.js; green covered, orange half, red less).
   The link lives HERE only. While URL is empty the button is shown nowhere.
   Looks: css/coffee.css. Test: tests/proto-bench-v2/coffee.spec.js. */
(function (global) {
  'use strict';
  const F = () => global.MosjesCoffeeFund;
  const api = {
    /* Gandalf's ING / Wero payment request (21 Dec 2026): a fixed €1 a time. It EXPIRES about 21 Dec 2027: make a new one in
       the ING app before then (~Nov 2027) and paste it here. Empty = no button anywhere. */
    URL: '',   // off since 21 Dec (Gandalf: "remove the coffee button, only keep the fast ticket payment"); his ING link was https://www.ing.nl/payreq/m/qYyYOMg6l6jMBu2dBUCSatOBfvpzZMxE
    LABEL: 'Buy me a coffee',
    /* where: 'top' (the top bar), 'home' or 'profile'. Same button everywhere; the top bar on a phone shows only the cup.
       noLoad: a redraw after the numbers came in (no second read). */
    html(where, noLoad) {
      const url = String(api.URL || '').trim();
      if (!/^https:\/\//.test(url)) return '';
      if (F() && !noLoad) F().load();
      const esc = global.Shell ? global.Shell.esc : (s) => s, fund = F() ? F().bar(where) : '', said = F() ? F().text() : '';
      const btn = '<a class="btn small coffee" data-coffee="' + esc(where) + '" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="' + api.LABEL + '"' +
        (said && where === 'top' ? ' title="Running costs: ' + esc(said) + '"' : '') + '>' +
        '<span class="coffee-cup" aria-hidden="true">☕</span><span class="coffee-word">' + api.LABEL + '</span>' + (where === 'top' ? fund : '') + '</a>';
      return where === 'top' ? '<span class="coffee-box top" data-coffee-box="top">' + btn + '</span>'
        : '<div class="coffee-box coffee-row" data-coffee-box="' + esc(where) + '">' + btn + fund + '</div>';
    }
  };
  api.row = (where) => api.html(where);
  global.MosjesCoffee = api;
})(window);
