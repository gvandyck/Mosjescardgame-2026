/* Bench v2: how much of the year's running cost the coffees cover (Gandalf, 21 Dec 2026: "show the current COST of running
   the page / what has been donated, so if it's covered or not. small simple green/red/orange bar").
   The numbers live in the database document site/coffee { cost, raised } (euros, for the whole year). Gandalf types them in
   the Firebase console; PayPal.me can't tell the game. Anyone may read it, no browser can write it (firestore.rules).
   No cost in it = no bar, the button alone. Read once per visit. Drawn by js/app/coffee.js; looks: css/coffee.css. */
(function (global) {
  'use strict';
  let fund = null, asked = false;
  const eur = (n) => '€' + String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* { cost, raised } in, what the bar shows out (pure). null = nothing to show. */
  function view(d) {
    const cost = d && +d.cost, raised = Math.max(0, (d && +d.raised) || 0);
    if (!(cost > 0)) return null;
    const pct = Math.min(100, Math.round((raised / cost) * 100));
    const level = raised >= cost ? 'ok' : pct >= 50 ? 'mid' : 'low';
    const text = eur(raised) + ' of ' + eur(cost) + ' this year' + (level === 'ok' ? ' · covered, thank you!' : '');
    return { pct, level, text };
  }

  /* The bar: thin inside the top bar's button, with its line of text under the button on Home and Profile. */
  function bar(where) {
    const v = view(fund);
    if (!v) return '';
    return '<span class="coffee-fund ' + v.level + '" data-fund="' + v.level + '" role="img" aria-label="Running costs: ' + v.text + '">' +
      '<span class="coffee-fill" style="width:' + v.pct + '%"></span></span>' + (where === 'top' ? '' : '<small class="coffee-fund-t">' + v.text + '</small>');
  }

  /* After the numbers come in: every coffee button on the page gets its bar. */
  function paint() {
    const C = global.MosjesCoffee;
    if (!C) return;
    global.document.querySelectorAll('[data-coffee-box]').forEach((box) => {
      const html = C.html(box.dataset.coffeeBox, true);
      if (html && box.outerHTML !== html) box.outerHTML = html;
    });
  }
  function set(d) { fund = d || null; paint(); }
  /* Once per visit, when the database is there (local play: never). */
  function load() {
    const S = global.MosjesSave, api = S && S.mode === 'cloud' && S.cloud && S.cloud.api && S.cloud.api();
    if (asked || !api) return;
    asked = true;
    api.fs.getDoc(api.fs.doc(api.db, 'site', 'coffee'))
      .then((s) => set(s.exists() ? s.data() : null))
      .catch((e) => console.warn('[coffee] running costs', e && e.code));
  }

  global.MosjesCoffeeFund = { view, bar, set, load, text: () => (view(fund) || {}).text || '' };
})(window);
