/* Bench v2: the Eclipse booster pack face (Store tile + opening screen). Styles: css/eclipse.css.
   Layers, bottom to top, all clipped to the pack outline (MosjesRipGeom.outline):
   art image (base foil + card back art) → text (HTML, from data/packs.json "booster") → crinkle image (soft-light)
   → top image (pillow, pinch, creases, crimps) → sheen (follows --mx, set by the holo springs or by rip.js).
   The images come from tools/make-eclipse-pack.cjs. window.MosjesEclipse: face(pk), pill(pk). */
(function (global, G) {
  'use strict';
  const P = global.MOSJES_PACKS, B = (P && P.booster) || { set: 'Set 1', showPrice: false, flavour: '' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // The outline is the same for every pack: one rule, written once.
  const css = document.createElement('style');
  css.textContent = '.ep-clip{clip-path:' + G.clip(G.outline()) + ';}';
  document.head.appendChild(css);

  /* "5 CARDS · SET 1" (+ the price only when the config says so); the free daily pack says "3 CARDS · FREE" (PACKS-UPDATE 30 Nov). */
  function pill(pk) {
    if (pk.free) return pk.slots.length + ' CARDS · FREE';
    return pk.slots.length + ' CARDS · ' + String(B.set).toUpperCase() + (B.showPrice && pk.price ? ' · ' + pk.price + ' COINS' : '');
  }
  /* No rarity row on the pack (30 Nov): rarity is never shown on a card or a pack face. */

  /* The face only (one clipped layer stack). opts.cls: extra classes.
     9 Dec 2026 (PACKS-SPLIT): a booster shows its own name (ECLIPSE, FROSTY, DUURE) over BOOSTER PACK, in its own colours
     (pk.look: eclipse / frost / gold / alt); no flavour line, no pill. A pack may add pk.perk: one short line on the lower part (Duure: "2× CHANCE OF A 10"). The free daily pack keeps its own face. */
  const ART = { eclipse: '', frost: '-frost', gold: '-gold', alt: '-alt' };
  function face(pk, opts) {
    opts = opts || {};
    const look = pk.free ? 'eclipse' : pk.look || 'eclipse', sfx = ART[look] || '';
    return '<span class="ep ep-clip' + (pk.free ? ' ep-free' : ' ep-booster ep-' + look) + (opts.cls ? ' ' + opts.cls : '') + '" data-pack="' + esc(pk.id) + '" aria-hidden="true">' +
      '<img class="ep-l" src="img/eclipse-art' + sfx + '.svg" alt="" draggable="false">' +
      '<span class="ep-text"><i class="ep-tear">◂ TEAR HERE</i>' +
        '<i class="ep-game">OBBY CARD GAME</i><b class="ep-name">' + esc(pk.free ? 'MOSJES' : pk.face || 'MOSJES') + '</b><i class="ep-kind">' + (pk.free ? 'FREE DAILY PACK' : 'BOOSTER PACK') + '</i>' +
        (pk.free ? '<span class="ep-pill">' + esc(pill(pk)) + '</span>' : '') +
        (!pk.free && pk.perk ? '<span class="ep-perk">' + esc(pk.perk) + '</span>' : '') + '</span>' +
      '<img class="ep-l ep-crinkle" src="img/eclipse-crinkle.svg" alt="" draggable="false">' +
      '<img class="ep-l" src="img/eclipse-top' + sfx + '.svg" alt="" draggable="false">' +
      '<i class="ep-sheen"></i></span>';
  }

  global.MosjesEclipse = { face, pill, config: B };
})(window, window.MosjesRipGeom);
