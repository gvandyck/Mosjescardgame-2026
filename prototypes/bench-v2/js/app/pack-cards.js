/* Bench v2: which cards a booster can give (back on 14 Dec 2026, players asked; hidden since the 9 Dec Shop redesign).
   Names only, no chances (Gandalf, 7 Dec), grouped by kind in card-number order. A foil-only card says so.
   Only in the buy popup (js/app/buy-pop.js): not on the unpacking screens (Gandalf, 14 Dec). MosjesPackCards.html(pk) → the list. */
(function (global, Shell, Store) {
  'use strict';
  const KINDS = [['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['place', 'Places'], ['snelle', 'Snelle'], ['energy', 'Energy']];
  const esc = Shell.esc;
  /* Mosjes carry their title: several share a first name (Jeffrey, Alyssa, ...). */
  const pill = (c) => '<li data-card="' + esc(c.id) + '">' + esc(c.name) + (c.kind === 'mosje' && c.epithet ? ' <small>' + esc(c.epithet) + '</small>' : '') +
    (c.foilOnly ? ' <em>✦ only ' + c.foils.map((f) => global.MosjesCopies.NAMES[f]).join(', ').replace(/, (?=[^,]*$)/, ' or ') + '</em>' : '') + '</li>';

  function html(pk) {
    const cards = Store.cardsIn(pk);
    const alts = cards.filter((c) => c.altOf);
    return '<div class="pc-list" tabindex="0">' + (alts.length ? '<h4>Alt Arts</h4><ul>' + alts.map(pill).join('') + '</ul>' : '') + KINDS.map(([kind, label]) => {
      const list = cards.filter((c) => c.kind === kind && !c.altOf);
      return list.length ? '<h4>' + label + '</h4><ul>' + list.map(pill).join('') + '</ul>' : '';
    }).join('') + '</div>';
  }

  global.MosjesPackCards = { html };
})(window, window.Shell, window.MosjesStore);
