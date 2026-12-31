/* Bench v2: what a play sleeve looks like (Gandalf, 31 Dec 2026: "custom colors/designs"). A look = { front, back, colour, ink }:
   like a real sleeve: the front is a very thin clear film that sticks out a hair around the card (front = which film), the back is
   what you design (back = the print, colour = the plastic, ink = the print's colour, both any #rrggbb). Kept in p.stats.sleeves.look (js/app/sleeves.js).
   html(card, look, opts) = a card in its sleeve; the box is as wide as `width` and 5:7, like a bare card, so it fits wherever a
   card did: draw the card itself at MosjesSleeveLook.inner(width). back(look) = classes + style for any element that shows
   a sleeved card's back. Looks: css/sleeves.css. */
(function (G) {
  'use strict';
  const FRONTS = [['clear', 'Glossy'], ['matte', 'Matte'], ['rainbow', 'Rainbow']];
  const BACKS = [['obby', 'Obby'], ['obbies', 'Obbies'], ['waves', 'Waves'], ['stripes', 'Stripes'], ['rays', 'Rays'], ['split', 'Split'], ['eclipse', 'Eclipse'], ['plain', 'Plain']];
  /* 24 colours, in rows of 6 (phone) and 12 (desktop). First every card type (Gandalf, 31 Dec 2026): the first seven are the
     game's own type colours (--t-... in css/mosjes-ui.css), the Piecie kinds after that got theirs here. Then colours that
     come back most in the card pictures (measured 31 Dec 2026), and neutrals. */
  const COLOURS = [['Physical', '#c2410c'], ['Digital', '#0e7490'], ['Creative', '#a21caf'], ['Special Energy', '#f59e0b'], ['Snelle', '#2dd4bf'], ['Place', '#6d28d9'],
    ['Piecie', '#15803d'], ['Substance', '#93b83a'], ['Food', '#f2c879'], ['Pet', '#a9714b'], ['Gear', '#5a7699'], ['Trick', '#e05a9c'],
    ['Attack', '#ef4a3a'], ['Obby red', '#be1e2c'], ['Burgundy', '#76203a'], ['Gold', '#d6a53a'], ['Blue', '#2b6be0'], ['Sky', '#37a6d4'],
    ['Midnight', '#1d2140'], ['Plum', '#552a6b'], ['Snow', '#e9e8f0'], ['Silver', '#b4b8c4'], ['Smoke', '#6b6f7c'], ['Black', '#17161d']];
  const FIRST = { front: 'clear', back: 'obby', colour: '#be1e2c', ink: '#e9e8f0' };
  const hex = (v, or) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or);
  const one = (list, v, or) => (list.some((x) => x[0] === v) ? v : or);
  /* Whatever is in a save: only known looks and a plain colour ever reach the page. */
  function read(l) {
    l = l && typeof l === 'object' ? l : {};
    return { front: one(FRONTS, l.front, FIRST.front), back: one(BACKS, l.back, FIRST.back),
      colour: hex(l.colour, FIRST.colour), ink: hex(l.ink, FIRST.ink) };
  }
  const cls = (l) => 'slv-f-' + l.front + ' slv-b-' + l.back;
  const inner = (width) => 'calc(' + width + ' * .972)';
  function html(card, look, o) {
    const l = read(look);
    o = o || {};
    return '<span class="slv ' + cls(l) + (o.cls ? ' ' + o.cls : '') + '" style="--slc:' + l.colour + ';--sli:' + l.ink + ';--slw:' + o.width + '">' +
      '<span class="slv-front"><i class="slv-sheet"></i><span class="slv-in">' + card + '</span><i class="slv-film"></i></span>' +
      (o.turn ? '<span class="slv-turned slv-back"></span>' : '') + '</span>';
  }
  const back = (look) => { const l = read(look); return { cls: 'slv-back ' + cls(l), style: '--slc:' + l.colour + ';--sli:' + l.ink }; };
  /* A Mosje on the board: the tile keeps its own drawing, the sleeve is the edge around it and the film over the picture. */
  const tile = (look) => { const l = read(look); return { cls: 'slv-tile slv-f-' + l.front, style: '--slc:' + l.colour }; };
  /* One short text for a friend match ("clear waves #2dd4bf #17161d") and back; anything else is no sleeve. */
  const pack = (look) => { const l = read(look); return [l.front, l.back, l.colour, l.ink].join(' '); };
  function unpack(text) {
    const [front, back, colour, ink] = String(text || '').split(' '), l = read({ front, back, colour, ink });
    return pack(l) === text ? l : null;
  }
  G.MosjesSleeveLook = { FRONTS, BACKS, COLOURS, FIRST, read, html, back, tile, inner, pack, unpack };
})(typeof window !== 'undefined' ? window : globalThis);
