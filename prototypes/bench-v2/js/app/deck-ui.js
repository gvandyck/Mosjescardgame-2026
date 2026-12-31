/* Bench v2: the deck-builder screens inside the Collection (Gandalf, 2 Dec 2026). The rules live in js/app/deck.js;
   What a row says about its card: js/app/deck-row.js. This only draws: the deck panel (desktop: the left column; phone: a drawer at the bottom) and the +/− under each grid card.
   Which copy goes in: tap a card, the viewer's Condition block has the swap buttons (js/app/slabs.js condMarkup). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const D = () => global.MosjesDeck;
  const CARDS = global.MOSJES_DECK.cards;
  /* The quiet line under a name: a Mosje's title; a Piecie's type as its card prints it ("Tool · Pet", js/mosjes-cards.js support; Gandalf, 15 Dec). */
  const line2 = (c) => (c.kind === 'piecie' ? c.subtype + (c.altOf ? ' · Alt Art' : '') : c.epithet) || '';
  const full = (c) => esc(global.MosjesMarketUI.cardName(c.id));   // "Gandoe · The Destroyer": two Mosjes can share a first name (Gandalf, 15 Dec)
  const GROUPS = [['mosje', 'Mosjes'], ['energy', 'Energy'], ['piecie', 'Piecies'], ['snelle', 'Snelle'], ['place', 'Places']];
  let msg = '';   // why the last + did nothing (shown in the panel)

  const range = (copy) => { const S = global.MosjesSlabs; if (!S || !copy || !copy.scores) return ''; const r = S.guessRange(copy.scores); return r[0] + '–' + r[1]; };
  function deckCopies(p, id) {
    const uids = D().copiesOf(p, id), all = p.copies[id] || [];
    return uids.map((u) => all.find((c) => c.uid === u)).filter(Boolean);
  }

  function summary(p) {
    const k = D().check(p);
    return '<b data-n="deck-size">' + k.size + ' card' + (k.size === 1 ? '' : 's') + '</b> · ' + k.mosjes + ' Mosje' + (k.mosjes === 1 ? '' : 's') +
      (k.ok ? ' <span class="deck-ok">Ready to play</span>' : ' <span class="deck-bad">Can\'t play yet</span>');
  }

  function row(p, c) {
    const n = D().counts(p)[c.id] || 0, cps = deckCopies(p, c.id);
    const tint = c.type ? ' t-' + c.type : '', R = global.MosjesDeckRow;
    return '<li class="deck-row"><button class="dr-card' + tint + '" data-card="' + esc(c.id) + '" aria-label="' + full(c) + ': pick which copies">' +
      '<span class="dr-n">' + n + '×</span>' + R.pic(c) + '<span class="dr-name">' + esc(c.name) + (line2(c) ? ' <small>' + esc(line2(c)) + '</small>' : '') + '</span>' +
      R.look(cps) + R.meta(c) + '</button>' +
      '<button class="dr-btn" data-deck-rm="' + esc(c.id) + '" aria-label="Take one ' + full(c) + ' out">−</button>' +
      '<button class="dr-btn" data-deck-add="' + esc(c.id) + '" aria-label="Add one ' + full(c) + '"' + (D().blocked(p, c.id) ? ' aria-disabled="true"' : '') + '>+</button></li>';
  }

  /* The deck panel. open = the phone drawer is pulled up. */
  function panel(p, open) {
    const k = D().check(p), n = D().counts(p);
    const groups = GROUPS.map(([kind, name]) => {
      const list = global.MosjesDeckRow.sort(CARDS.filter((c) => c.kind === kind && n[c.id]), kind);
      if (!list.length) return '';
      const tot = list.reduce((a, c) => a + n[c.id], 0);
      return '<h4 data-kind="' + kind + '">' + name + ' <small>' + tot + '</small>' + global.MosjesDeckRow.tally(kind, list, n) + '</h4><ul>' + list.map((c) => row(p, c)).join('') + '</ul>';
    }).join('');
    /* Phone (Gandalf, 4 Dec): folded it is a bar above the menu with a clear Show; open it has a clear Hide. */
    return '<details class="deck-panel glass"' + (open ? ' open' : '') + '><summary><span class="dp-head"><span class="dp-title">Your deck</span><span class="dp-sum">' + summary(p) + '</span></span>' +
      '<span class="dp-tog" aria-hidden="true"><span class="dp-show">Show ▴</span><span class="dp-hide">Hide ▾</span></span></summary><div class="dp-body">' +
      (k.reasons.length ? '<ul class="deck-reasons">' + k.reasons.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' : '') +
      (global.MosjesSleevesUI ? global.MosjesSleevesUI.door(p) : '') + '<p class="deck-msg" role="status">' + esc(msg) + '</p>' +
      '<div class="deck-list">' + (groups || '<p class="hint">No cards in your deck. Tap + under a card to add it.</p>') + '</div>' +
      '</div></details>';
  }

  /* Under a grid card in deck mode: − n / max + */
  function cellCtl(p, c) {
    const n = D().counts(p)[c.id] || 0, own = (p.copies[c.id] || []).length, lim = D().limit(c), cap = Math.min(lim - (D().inFamily(p, c.id) - n), own);
    return '<span class="deck-ctl' + (n ? ' in' : '') + '"><button data-deck-rm="' + esc(c.id) + '" aria-label="Take one ' + full(c) + ' out"' + (n ? '' : ' aria-disabled="true"') + '>−</button>' +
      '<b>' + n + '<small> / ' + cap + '</small></b>' +
      '<button data-deck-add="' + esc(c.id) + '" aria-label="Add one ' + full(c) + '"' + (D().blocked(p, c.id) ? ' aria-disabled="true"' : '') + '>+</button></span>';
  }

  /* A click inside the Collection: true when it was a deck button (then the caller redraws). */
  function handle(t) {
    const a = t.closest('[data-deck-add]'), r = t.closest('[data-deck-rm]');
    if (!a && !r) return false;
    if (a) {
      const id = a.dataset.deckAdd, why = D().blocked(Save.me(), id);
      msg = why ? global.MosjesMarketUI.cardName(id) + ': ' + why : '';
      if (!why) Save.changeMe((p) => { D().ensure(p); D().add(p, id); });
    } else {
      msg = '';
      Save.changeMe((p) => { D().ensure(p); D().removeOne(p, r.dataset.deckRm); });
    }
    return true;
  }
  const clearMsg = () => { msg = ''; };

  global.MosjesDeckUI = { panel, cellCtl, handle, clearMsg, range, deckCopies };
})(window, window.Shell, window.MosjesSave);
