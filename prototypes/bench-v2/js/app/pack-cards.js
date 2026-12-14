/* Bench v2: which cards a booster can give (back on 14 Dec 2026, players asked; hidden since the 9 Dec Shop redesign).
   Names only, no chances (Gandalf, 7 Dec), grouped by kind in card-number order. A foil-only card says so.
   Used by the buy popup (js/app/buy-pop.js) and the pack opening screen (js/app/packs.js, also the free pack).
   MosjesPackCards: html(pk) → the list; show(pk) → the list in its own popup. */
(function (global, Shell, Store) {
  'use strict';
  const KINDS = [['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['place', 'Places'], ['snelle', 'Snelle'], ['energy', 'Energy']];
  const esc = Shell.esc;
  /* Mosjes carry their title: several share a first name (Jeffrey, Alyssa, ...). */
  const pill = (c) => '<li data-card="' + esc(c.id) + '">' + esc(c.name) + (c.kind === 'mosje' && c.epithet ? ' <small>' + esc(c.epithet) + '</small>' : '') +
    (c.foilOnly ? ' <em>✦ only Holo, Confetti or Wavey</em>' : '') + '</li>';

  function html(pk) {
    const cards = Store.cardsIn(pk);
    return '<div class="pc-list" tabindex="0">' + KINDS.map(([kind, label]) => {
      const list = cards.filter((c) => c.kind === kind);
      return list.length ? '<h4>' + label + '</h4><ul>' + list.map(pill).join('') + '</ul>' : '';
    }).join('') + '</div>';
  }

  /* One button, Close (the game's confirm popup without its Cancel). */
  function show(pk) {
    return global.MosjesConfirm.open({ title: pk.name, html: html(pk), ok: 'Close', onOpen: (el) => el.classList.add('cards-pop') });
  }

  global.MosjesPackCards = { html, show };
})(window, window.Shell, window.MosjesStore);
