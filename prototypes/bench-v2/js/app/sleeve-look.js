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
  /* Backs that are one picture, img/card/sleeves/<id>.svg (the print as a see-through stencil): [id, name, level of that title]. */
  const PATTERNS = [['stars', 'Star Valley'], ['contour', 'Map lines'], ['carbon', 'Carbon'], ['camo', 'Camo'], ['circuit', 'Circuit'], ['code', 'Code'], ['cracked', 'Cracked'], ['flag', 'Pit Lane'],
    ['leopard', 'Leopard'], ['smoke', 'Smoke'], ['leaf', 'Leaf'], ['halftone', 'Halftone']];
  const LOGOS = [['crest', 'Crest'], ['stamp', 'Stamp'], ['sunset', 'Sunset'], ['glitch', 'Glitch'], ['twin', 'Playing card'], ['monogram', 'Monogram'], ['huge', 'Close-up'], ['l33t', '1337']];
  const RANKS = [['r-level', 'Your level', 1], ['r-spaarder', 'De Spaarder', 5], ['r-druktemaker', 'De Druktemaker', 5], ['r-allrounder', 'De Allrounder', 15], ['r-kaartenjager', 'De Kaartenjager', 20],
    ['r-schatgraver', 'De Schatgraver', 25], ['r-bottensloper', 'De Bottensloper', 30], ['r-taksert', 'De Taksert', 35], ['r-kampioen', 'De Kampioen', 45], ['r-duizendpoot', 'De Duizendpoot', 45],
    ['r-slabbaron', 'De Slabbaron', 50], ['r-eindbaas', 'De Eindbaas', 60], ['r-vitrinekoning', 'De Vitrinekoning', 60], ['r-grootmeester', 'De Grootmeester', 60], ['r-obbygod', 'De Obby God', 75],
    ['r-huisvolkarton', 'Huis Vol Karton', 75], ['r-geenlevenmeer', 'Geen Leven Meer', 75]];
  const SETS = [['basic', 'Basic', BACKS], ['patterns', 'Patterns', PATTERNS], ['logos', 'Obby', LOGOS], ['ranks', 'Ranks', RANKS]];
  const ALL = [].concat(BACKS, PATTERNS, LOGOS, RANKS);
  /* A whole address: in a CSS variable a short one would count from the stylesheet, not from the page. */
  const ROOT = G.document ? G.document.baseURI.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : '';
  const fill = ' 50% 50% / 100% 100% no-repeat';
  const print = (l) => (BACKS.some((b) => b[0] === l.back) ? '' : ";--print:url('" + ROOT + "img/card/sleeves/" + l.back + ".svg')" + fill +
    (l.back === 'r-level' ? ",url('" + G.MosjesSleeveNumber(l.level) + "')" + fill : ''));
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
    const out = { front: one(FRONTS, l.front, FIRST.front), back: one(ALL, l.back, FIRST.back),
      colour: hex(l.colour, FIRST.colour), ink: hex(l.ink, FIRST.ink) };
    if (out.back === 'r-level') out.level = Math.min(999, Math.max(1, Math.floor(+l.level) || 1));
    return out;
  }
  /* A rank's back opens at the level of its title (Gandalf, 2 Jan 2027); every other back is free. */
  const levelOf = (back) => (RANKS.find((r) => r[0] === back) || [0, 0, 1])[2];
  /* Player p's own look as it is now: with their level on it, and never a back they haven't reached. */
  function mine(p) {
    const level = G.MosjesLevel ? G.MosjesLevel.of(p) : 1, l = read(Object.assign({}, p && p.stats && p.stats.sleeves && p.stats.sleeves.look, { level }));
    return levelOf(l.back) > level ? Object.assign(l, { back: FIRST.back }) : l;
  }
  const cls = (l) => 'slv-f-' + l.front + ' slv-b-' + l.back;
  const inner = (width) => 'calc(' + width + ' * .972)';
  function html(card, look, o) {
    const l = read(look);
    o = o || {};
    return '<span class="slv ' + cls(l) + (o.cls ? ' ' + o.cls : '') + '" style="--slc:' + l.colour + ';--sli:' + l.ink + ';--slw:' + o.width + '">' +
      '<span class="slv-front"><i class="slv-sheet"></i><span class="slv-in">' + card + '</span><i class="slv-film"></i></span>' +
      (o.turn ? '<span class="slv-turned slv-back" style="' + print(l).slice(1) + '"></span>' : '') + '</span>';
  }
  const back = (look) => { const l = read(look); return { cls: 'slv-back ' + cls(l), style: '--slc:' + l.colour + ';--sli:' + l.ink + print(l) }; };
  /* A Mosje on the board: the tile keeps its own drawing, the sleeve is the edge around it and the film over the picture. */
  const tile = (look) => { const l = read(look); return { cls: 'slv-tile slv-f-' + l.front, style: '--slc:' + l.colour }; };
  /* One short text for a friend match ("clear waves #2dd4bf #17161d", and the level after "r-level") and back; anything else is no sleeve. */
  const pack = (look) => { const l = read(look); return [l.front, l.back, l.colour, l.ink].concat(l.level || []).join(' '); };
  function unpack(text) {
    const [front, back, colour, ink, level] = String(text || '').split(' '), l = read({ front, back, colour, ink, level });
    return pack(l) === text ? l : null;
  }
  G.MosjesSleeveLook = { FRONTS, BACKS, SETS, COLOURS, FIRST, read, mine, levelOf, html, back, tile, inner, pack, unpack };
})(typeof window !== 'undefined' ? window : globalThis);
