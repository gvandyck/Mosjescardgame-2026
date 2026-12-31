/* Bench v2: what a play sleeve looks like (Gandalf, 31 Dec 2026: "custom colors/designs"). A look = { front, back, colour }:
   front = the plastic, back = the print on the back, colour = any #rrggbb. Kept in p.stats.sleeves.look (js/app/sleeves.js).
   html(card, look, opts) = a card in its sleeve; the box is as wide as `width` and 5:7, like a bare card, so it fits wherever a
   card did: draw the card itself at MosjesSleeveLook.inner(width). back(look) = classes + style for any element that shows
   a sleeved card's back. Looks: css/sleeves.css. */
(function (G) {
  'use strict';
  const FRONTS = [['clear', 'Clear'], ['colour', 'Colour'], ['matte', 'Matte'], ['rainbow', 'Rainbow']];
  const BACKS = [['obby', 'Obby'], ['obbies', 'Obbies'], ['waves', 'Waves'], ['stripes', 'Stripes'], ['eclipse', 'Eclipse'], ['plain', 'Plain']];
  const COLOURS = [['Obby red', '#be1e2c'], ['Midnight', '#1d2140'], ['Smoke', '#6b6f7c'], ['Snow', '#e9e8f0'], ['Gold', '#d6a53a'],
    ['Forest', '#1f7a4d'], ['Blue', '#2b6be0'], ['Purple', '#7a3fd0'], ['Pink', '#e0559f']];
  const FIRST = { front: 'colour', back: 'obby', colour: COLOURS[0][1] };
  const one = (list, v, or) => (list.some((x) => x[0] === v) ? v : or);
  /* Whatever is in a save: only known looks and a plain colour ever reach the page. */
  function read(l) {
    l = l && typeof l === 'object' ? l : {};
    return { front: one(FRONTS, l.front, FIRST.front), back: one(BACKS, l.back, FIRST.back),
      colour: /^#[0-9a-f]{6}$/i.test(l.colour) ? l.colour.toLowerCase() : FIRST.colour };
  }
  const cls = (l) => 'slv-f-' + l.front + ' slv-b-' + l.back;
  const inner = (width) => 'calc(' + width + ' * .94)';
  function html(card, look, o) {
    const l = read(look);
    o = o || {};
    return '<span class="slv ' + cls(l) + (o.cls ? ' ' + o.cls : '') + '" style="--slc:' + l.colour + ';--slw:' + o.width + '">' +
      '<span class="slv-front"><i class="slv-sheet"></i><span class="slv-in">' + card + '</span><i class="slv-film"></i></span>' +
      (o.turn ? '<span class="slv-turned slv-back"></span>' : '') + '</span>';
  }
  const back = (look) => { const l = read(look); return { cls: 'slv-back ' + cls(l), style: '--slc:' + l.colour }; };
  G.MosjesSleeveLook = { FRONTS, BACKS, COLOURS, FIRST, read, html, back, inner };
})(typeof window !== 'undefined' ? window : globalThis);
