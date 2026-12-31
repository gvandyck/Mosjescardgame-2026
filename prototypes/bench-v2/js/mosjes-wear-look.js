/* A copy's condition drawn on the card: look v4 (Gandalf signed off 19 Dec 2026; spec docs/proto-bench-v2/card-wear-v4/README.md).
   js/mosjes-cards.js renderCard(card, { condition }) calls MosjesWearLook.draw(card, scores, finish) and gets
   { style, layers }: style goes on the <article> (centering --cx/--cy, rounded corners, colour ghost --ghost),
   layers go after the .print wrapper. Styles and blend modes: css/condition.css.
   The seed is wearKey (card id + four flaw values): a copy looks the same in its slab, the Market and a friend's profile.
   The shared filters sit ONCE in a hidden <svg id="mw-defs"> on the page; no layer carries its own ids. */
(function (global) {
  'use strict';
  var M = global.MosjesWearMarks, W = M.W, H = M.H, f1 = M.f1;
  var FOIL = { holo: 1, woozy: 1, grinna: 1, coderegen: 1, confetti: 1, wavey: 1, dubbel: 1 };

  function flaws(score) { return Math.max(0, Math.min(9, 10 - Math.round((+score || 0) * 2) / 2)); }
  function wearKey(card, sc) { return [card.id, flaws(sc.centering), flaws(sc.corners), flaws(sc.surface), flaws(sc.print)].join('|'); }
  function cornerOrder(rnd) {   // which corner dings first: 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left
    var o = [0, 1, 2, 3];
    for (var i = 3; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; }
    return o;
  }

  /* The shared filters, once per page (added the first time a worn card is drawn). Not display:none: a filter inside a
     hidden SVG stops working in some browsers. */
  function ensureDefs() {
    var d = global.document;
    if (!d || d.getElementById('mw-defs')) return;
    var add = function () {
      if (d.getElementById('mw-defs')) return;
      var box = d.createElement('div');
      box.innerHTML = '<svg id="mw-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + M.DEFS + '</defs></svg>';
      d.body.appendChild(box.firstChild);
    };
    if (d.body) add(); else d.addEventListener('DOMContentLoaded', add);
  }

  function layer(cls, body, style) {
    return body ? '<div class="mw ' + cls + '" aria-hidden="true"' + (style ? ' style="' + style + '"' : '') + '><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' + body + '</svg></div>' : '';
  }
  function svgBg(body) {
    return "background-image:url('data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none">' + body + '</svg>') + "')";
  }
  var g = function (o, body) { return body ? '<g opacity="' + o + '">' + body + '</g>' : ''; };

  function draw(card, sc, finish) {
    ensureDefs();
    var key = wearKey(card, sc), rng = function (part) { return global.MosjesWearRandom(key + '|' + part); };
    var nCe = Math.min(6, flaws(sc.centering)), nCo = flaws(sc.corners), nSu = flaws(sc.surface), nPr = flaws(sc.print);
    // centering at any angle (19 Dec: "truly random, like IRL"); how far still comes from the score
    var ang = rng('centering')() * Math.PI * 2;
    var style = '--cx:' + f1(Math.cos(ang) * nCe * 1.5) + '%;--cy:' + f1(Math.sin(ang) * nCe * 1.2) + '%;';
    var co = M.corners(nCo, rng, cornerOrder(rng('corners'))), bc = M.bentCorner(co.bent, co.bentSize, rng);
    var su = M.surface(nSu, rng), pr = M.ink(nPr, rng), foil = !!FOIL[finish];
    if (co.svg) style += 'border-radius:' + co.radii.map(function (r) { return 'calc(1.5em + ' + (r / W * 27.5).toFixed(3) + 'em)'; }).join(' ') + ';';
    var gh = (pr.ghost / 14).toFixed(3) + 'em';   // the prototype's px on a ~14px-per-em card
    if (pr.ghost) style += '--ghost:drop-shadow(' + gh + ' 0 0 rgba(0,220,255,.28)) drop-shadow(-' + gh + ' 0 0 rgba(255,40,140,.22));';
    // edge chips come from the corners score; at 4 and lower the card is worn all round
    var edgeN = Math.max(Math.max(0, nCo - 1) * 0.6, (Math.max(nCo, nSu, nPr) - 5.5) * 2.6);
    var rub = su.rub, rubBody = rub ? g(rub.opacity, rub.body) : '', rubMask = rub ? '-webkit-mask-image:' + rub.mask + ';mask-image:' + rub.mask : '';
    var layers =
      layer('w-sat', pr.fade) + layer('w-rubsat', rubBody, rubMask) +       // colour drains a little (saturation)
      layer('w-dodge', pr.dodge) + layer('w-rubdodge', rubBody, rubMask) +  // lifts the art's own colour (colour-dodge)
      layer('w-rub', rubBody, rubMask) +                                     // only a touch of grey on dark parts (screen)
      layer('w-grime', pr.grime) +
      layer('w-dark', su.dark + pr.dark + bc.dark) +
      layer('w-lit', pr.lit + bc.lit + (foil ? su.spark : '') + M.chips(edgeN, rng) + co.svg) +
      (su.crease ? '<i class="w-crease" aria-hidden="true" style="' + svgBg(su.crease.crease + su.crease.ridge) + '"></i><i class="w-rim" aria-hidden="true" style="' + svgBg(su.crease.rim) + '"></i>' : '') +
      layer('w-scrdodge', su.scr) + layer('w-scr', su.scr) +
      (nCe || nCo || nSu || nPr ? '<i class="w-light" aria-hidden="true"></i>' : '<i class="gem" aria-hidden="true"></i>');
    return { key: key, style: style, layers: layers };
  }

  /* Hover light: a soft light follows the pointer over a worn card (own variables: js/holo.js owns --lx/--ly). */
  if (global.document) global.document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;   // a finger has no hover; don't restyle the card on every touch move
    var a = e.target && e.target.closest && e.target.closest('.mc-cond');
    if (!a) return;
    var r = a.getBoundingClientRect();
    a.style.setProperty('--wx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    a.style.setProperty('--wy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  global.MosjesWearLook = { draw: draw, flaws: flaws, wearKey: wearKey };
})(window);
