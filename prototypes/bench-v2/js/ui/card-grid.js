/* Bench v2 battle: a pop-up with a grid of cards: the opened Welloe pile now, and later any card effect that lets a
   player pick a card from a list. Glass like the Mosje pop-up; desktop: a panel in the middle, 5 cards per row;
   phone: a sheet from the bottom, 3 per row. The panel scrolls when there are many cards.
   UI.cardGrid({ title, count (a number next to the title), tabs: [[key, label]], tab,
                 cards: [card instances, in the order to show], onTab(key), onCard(uid, id), scroll }) */
(function (UI, E) {
  'use strict';
  const X = '<button class="x-close" data-do="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

  UI.cardGrid = function (o) {
    const esc = UI.esc;
    const cards = o.cards.map((c) => '<button class="cg-card" data-do="card" data-uid="' + esc(c.uid) + '" data-id="' + esc(E.faceId(c)) + '" aria-label="' + esc(E.nm(c)) + '">' +
      UI.card(c, 'var(--cgw)') + '</button>').join('');
    const h = '<header class="cg-head"><h2>' + esc(o.title) + (o.count === undefined ? '' : ' <small>' + (+o.count) + '</small>') + '</h2>' + X + '</header>' +
      (o.tabs ? UI.seg('tab', o.tabs, o.tab) : '') +
      '<div class="cg-grid" data-n="' + o.cards.length + '">' + cards + '</div>';
    UI.openSheet(h, {
      tab: (el) => o.onTab(el.dataset.v),
      card: (el) => o.onCard(el.dataset.uid, el.dataset.id)
    }, { center: UI.isDesk(), cls: 'cg' });
    UI.leaveCard = () => UI.closeSheet();   // Esc
    const panel = document.querySelector('#layer .panel.cg');
    if (panel) { panel.setAttribute('aria-label', o.title); if (o.scroll) panel.scrollTop = o.scroll; if (window.MosjesDragScroll) window.MosjesDragScroll.attachDown(panel); }
  };
})(window.UI, window.MosjesEngine);
