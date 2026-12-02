/* Bench v2 app shell: #starter, pick your starter deck (Gandalf, 2 Dec). Shown once, right after sign-up, before anything else.
   Each deck: its name, its two types, a fan of 3 of its Mosjes and one line on how it plays; "See all 30 cards" shows the list.
   One pick, for good: those 30 cards go into your collection; the other deck's cards come from packs. Decks: deck.json "decks". */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const DECK = global.MOSJES_DECK;
  const R = global.MosjesCards;
  const ART = (p) => (global.UI ? global.UI.ART_BASE : '../../') + p;
  const byId = (id) => DECK.cards.find((c) => c.id === id);
  const starters = () => (DECK.decks || []).filter((d) => d.starter);
  const KIND = [['mosje', 'Mosjes'], ['energy', 'Energy'], ['piecie', 'Piecies'], ['snelle', 'Snelle'], ['place', 'Places']];
  const card = (c, w) => R.renderCard(c, { art: c.art ? ART(c.art) : null, width: w });

  function list(d) {
    return KIND.map(([k, label]) => {
      const ids = Object.keys(d.cards).filter((id) => byId(id).kind === k);
      const n = ids.reduce((s, id) => s + d.cards[id], 0);
      return '<div class="st-group"><h4>' + label + ' <small>' + n + '</small></h4><ul>' +
        ids.map((id) => '<li><b>' + d.cards[id] + '×</b> ' + esc(byId(id).name + (byId(id).epithet ? ', ' + byId(id).epithet : '')) + '</li>').join('') + '</ul></div>';
    }).join('');
  }

  function deckBox(d, open) {
    const fan = d.show.map((id, i) => '<span class="st-card c' + i + '">' + card(byId(id), '150px') + '</span>').join('');
    const types = d.types.map((t) => '<span class="st-type t-' + t + '">' + t + '</span>').join('');
    return '<section class="glass st-deck" data-deck="' + d.id + '">' +
      '<div class="st-fan" aria-hidden="true">' + fan + '</div>' +
      '<h3>' + esc(d.name) + '</h3><div class="st-types">' + types + '</div>' +
      '<p class="st-plan">' + esc(d.plan) + '</p>' +
      '<button class="btn ghost st-all" data-do="all" data-deck="' + d.id + '" aria-expanded="' + open + '">' + (open ? 'Hide the list' : 'See all 30 cards') + '</button>' +
      (open ? '<div class="st-list">' + list(d) + '</div>' : '') +
      '<button class="btn primary big" data-do="pick" data-deck="' + d.id + '">Pick ' + esc(d.name) + '</button></section>';
  }

  function render(el) {
    const p = Save.current();
    let open = null, sure = null;
    const draw = () => {
      const d = sure && starters().find((x) => x.id === sure);
      el.innerHTML = '<div class="shell-page starter">' +
        '<header class="st-head"><p class="eyebrow">Welcome, ' + esc(p.name) + '</p><h2>Pick your starter deck</h2>' +
        '<p class="dmuted">You get one. Its 30 cards go into your collection, and you play with it. The other deck’s cards you can pull from booster packs.</p></header>' +
        '<div class="st-decks">' + starters().map((x) => deckBox(x, open === x.id)).join('') + '</div>' +
        (d ? '<div class="st-sure" role="dialog" aria-modal="true" aria-label="Confirm"><section class="glass"><h3>Pick ' + esc(d.name) + '?</h3>' +
          '<p>You can’t change it later.</p><div class="row"><button class="btn primary" data-do="yes">Yes, ' + esc(d.name) + '</button>' +
          '<button class="btn ghost" data-do="no">Back</button></div></section></div>' : '') + '</div>';
    };
    draw();
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      const a = b.dataset.do;
      if (a === 'all') { open = open === b.dataset.deck ? null : b.dataset.deck; draw(); }
      if (a === 'pick') { sure = b.dataset.deck; draw(); const y = el.querySelector('[data-do=yes]'); if (y) y.focus(); }
      if (a === 'no') { sure = null; draw(); }
      if (a === 'yes') { global.MosjesCollection.giveStarter(sure); Shell.go('dashboard'); }
    };
  }

  Shell.route('starter', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
