/* MOSJES card renderer — Bench v2 prototype · card face signed off 30 Nov 2026
   Plain JS, no build step. Turns a card from deck.json into card HTML that
   matches mosjes-ui.css exactly. Port it to your framework if you like,
   but keep the markup and class names the same. */
(function (global) {
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var TYPE_LETTER = { Physical: 'P', Digital: 'D', Creative: 'C' };

  /* Pip letters are vector glyphs (docs/design/card-face-final/assets/pips), so they sit dead centre in every browser. */
  var GLYPH = {
    P: '<svg aria-hidden="true" viewBox="74 -736 586 736"><path transform="scale(1 -1)" fill="currentColor" d="M240 194V354H360Q394 354 419.0 367.5Q444 381 458.0 406.0Q472 431 472 465Q472 500 458.0 525.0Q444 550 419.0 563.0Q394 576 360 576H240V736H355Q449 736 517.5 704.5Q586 673 623.0 614.0Q660 555 660 473V457Q660 376 623.0 317.0Q586 258 517.5 226.0Q449 194 355 194ZM74 0V736H260V0Z"/></svg>',
    D: '<svg aria-hidden="true" viewBox="74 -736 676 740"><path transform="scale(1 -1)" fill="currentColor" d="M240 -4V170H360Q407 170 444.5 183.5Q482 197 508.0 222.5Q534 248 548.0 284.5Q562 321 562 367Q562 415 548.0 451.5Q534 488 508.0 512.5Q482 537 444.5 549.5Q407 562 360 562H240V736H352Q451 736 525.5 708.0Q600 680 650.0 630.5Q700 581 725.0 516.0Q750 451 750 378V356Q750 289 725.0 224.5Q700 160 650.0 108.5Q600 57 525.5 26.5Q451 -4 352 -4ZM74 -4V736H260V-4Z"/></svg>',
    C: '<svg aria-hidden="true" viewBox="38 -752 740 772"><path transform="scale(1 -1)" fill="currentColor" d="M415 -20Q316 -20 245.0 14.5Q174 49 128.0 105.5Q82 162 60.0 228.0Q38 294 38 356V378Q38 447 60.5 513.5Q83 580 129.5 634.0Q176 688 246.0 720.0Q316 752 410 752Q510 752 587.5 714.5Q665 677 712.0 609.5Q759 542 767 453H581Q574 491 551.0 519.0Q528 547 492.0 562.5Q456 578 410 578Q367 578 332.5 563.0Q298 548 274.5 520.5Q251 493 238.5 454.0Q226 415 226 366Q226 317 238.5 278.0Q251 239 275.5 211.0Q300 183 335.0 168.5Q370 154 415 154Q485 154 533.5 188.0Q582 222 592 279H778Q769 197 723.0 129.0Q677 61 599.0 20.5Q521 -20 415 -20Z"/></svg>',
    S: '<svg aria-hidden="true" viewBox="22 -752 615 772"><path transform="scale(1 -1)" fill="currentColor" d="M334 -20Q232 -20 162.5 12.0Q93 44 57.5 99.5Q22 155 22 227H202Q202 201 216.5 179.5Q231 158 260.0 146.0Q289 134 334 134Q373 134 400.5 144.0Q428 154 442.5 172.0Q457 190 457 215Q457 247 430.0 264.5Q403 282 339 287L292 291Q179 301 112.0 362.0Q45 423 45 524Q45 596 78.5 647.0Q112 698 173.0 725.0Q234 752 317 752Q407 752 469.5 722.0Q532 692 565.0 637.5Q598 583 598 511H418Q418 535 406.0 555.0Q394 575 371.5 586.5Q349 598 317 598Q287 598 266.5 588.5Q246 579 235.5 562.0Q225 545 225 524Q225 496 244.0 476.0Q263 456 310 452L357 448Q439 441 502.0 412.5Q565 384 601.0 335.0Q637 286 637 215Q637 144 600.5 91.0Q564 38 496.5 9.0Q429 -20 334 -20Z"/></svg>'
  };
  var PIP_NAME = { P: 'Physical', D: 'Digital', C: 'Creative', S: 'Special' };
  function pip(sym) {
    if (sym === '*') return '<span class="pip any" role="img" title="Any Energy" aria-label="Any Energy"></span>';
    var name = PIP_NAME[sym];
    return '<span class="pip ' + sym + '" role="img" title="' + name + ' Energy" aria-label="' + name + ' Energy">' + GLYPH[sym] + '</span>';
  }

  /* Finish layers (Holo, Confetti, Wavey, Dubbel zien) live inside .art, under the fades, so they blend with the artwork (card-face.css). */
  var FINISH = {
    holo: '<div class="foil"></div><div class="prism"></div>' +
      '<span class="glint" style="left:18%;top:14%;animation-delay:0s"></span><span class="glint" style="right:14%;top:30%;animation-delay:1.1s"></span>' +
      '<span class="glint" style="left:52%;top:7%;animation-delay:2.1s"></span>',
    confetti: '<div class="pat-base"></div><div class="pat-glow"></div><div class="pat-lit"></div><div class="pat-glow b"></div><div class="pat-lit b"></div><div class="foil"></div>'
  };
  FINISH.wavey = FINISH.confetti;   // same layers; css/finish.css swaps the tile for the seigaiha scales (.fin-wavey)
  /* Dubbel zien (7 Dec): two more copies of the art, which css/finish-dubbel.css turns into its red and its cyan. */
  FINISH.dubbel = function (card, artUrl) {
    if (!artUrl) return '';   // no art yet: nothing to double
    /* A " in the path would end the url: write it as %22. */
    var pic = esc('background-image:url("' + String(artUrl).replace(/"/g, '%22') + '");background-position:' + (card.artPos || '50% 30%'));
    return '<i class="dz dz-red" style="' + pic + '" aria-hidden="true"></i><i class="dz dz-cyan" style="' + pic + '" aria-hidden="true"></i>';
  };
  /* Trippy (29 Dec 2026, "Golfje" in the foil library): one copy of the art that css/finish-woozy.css bends with the filters in the page. */
  FINISH.woozy = function (card, artUrl) {
    if (!artUrl) return '';
    var pic = esc('background-image:url("' + String(artUrl).replace(/"/g, '%22') + '");background-position:' + (card.artPos || '50% 30%'));
    return '<i class="gf" aria-hidden="true"><b style="' + pic + '"></b></i>';
  };
  /* Grinna ("Korrel" there): the art in dots, drawn by js/foil-grinna.js (loaded before this file). */
  FINISH.grinna = function (card, artUrl) { return global.MosjesFoilGrinna ? global.MosjesFoilGrinna.layer(card, artUrl) : ''; };
  /* Elite: the code, drawn by js/foil-elite.js (loaded before this file). */
  FINISH.coderegen = function (card, artUrl) { return global.MosjesFoilElite ? global.MosjesFoilElite.layer(card, artUrl) : ''; };
  function artLayer(card, artUrl, opts) {
    /* No art yet (Gandalf, 2 Dec): the plain pattern with a small "Art coming" label; Basic Energy never has art. */
    var soon = card.kind === 'energy' && card.energy === 'basic' ? '' : '<span class="soon">Art coming</span>';
    var img = artUrl ? '<img src="' + esc(artUrl) + '" alt="" style="object-position:' + esc(card.artPos || '50% 30%') + '">' : '<div class="waves"></div>' + soon;
    var fin = FINISH[opts && opts.finish] || '';
    return '<div class="art">' + img + (typeof fin === 'function' ? fin(card, artUrl) : fin) + '<div class="fade-top"></div><div class="fade-bottom"></div></div>';
  }

  function nameBlock(card) {
    var second = card.altOf ? card.title : card.epithet;   // an Alt Art says it on its left edge (edges), not here
    var len = card.name.length + (card.nameFit || 0);   // nameFit: extra letters for a wide name (Grip-schoenen, 9 Dec)
    var long = len > 18 ? ' long xlong xxlong' : len > 15 ? ' long xlong' : len > 13 ? ' long' : '';   // xlong: e.g. 'Jammertje Gepakt!' next to a cost (Gandalf 6 Dec: no '…')
    return '<div class="names"><div class="n1' + long + '">' + esc(card.name) + '</div>' +
      (second ? '<div class="n2">' + esc(second) + '</div>' : '') + '</div>';
  }

  function costBlock(cost) {
    if (!cost) return '';
    return '<div class="cost"><b>' + cost + '</b><i>COST</i></div><div class="sep"></div>';
  }

  /* Kind line (in the black frame; a Mosje never has one, in any finish: Gandalf, 15 Dec) and the two edge labels:
     left reading up = kind · subtype, right reading down = OBBY CARD GAME · #number (+ ✦ on a foil copy). */
  function num(card) { return card.no ? ' · #' + card.no.replace(' Alt', '') : card.number ? ' · #' + String(card.number).padStart(3, '0') : ''; }
  function edges(card, left, opts) {
    var foil = !!FINISH[opts.finish];
    return (card.kind !== 'mosje' ? '<div class="fline"></div>' : '') +
      '<div class="elab l"><span>' + esc(left) + (card.altOf ? ' · <b class="altm">Alt Art</b>' : '') + '</span></div>' +
      '<div class="elab r"><span>obby card game' + num(card) + (foil ? ' ✦' : '') + '</span></div>';
  }
  /* An Alt Art has its card's #number, and "Alt Art" on the left edge behind the kind (Gandalf, 29 Dec 2026, pinned there). */
  /* An ability with a name ("Kattenknuffel. Once during your turn: ...") shows the name bold, like an attack's name. */
  function abilityText(text) {
    var named = /^([^.:,]{2,30}\.) (?=[A-Z])/.exec(text);
    return named ? '<b>' + esc(named[1]) + '</b> ' + esc(text.slice(named[0].length)) : esc(text);
  }

  function mosje(card, artUrl, opts) {
    var attacks = (card.attacks || []).map(function (a) {
      return '<div class="atk"><span class="pips">' + a.cost.map(pip).join('') + '</span>' +
        '<span class="an">' + esc(a.name) + '</span><span class="dmg">' + esc(a.damage) + '</span>' +
        (a.text ? '<p class="at">' + esc(a.text) + '</p>' : '') + '</div>';
    }).join('');
    /* The ability box is OFF the face by default (Gandalf, 23 Dec: faces too busy). Zoom and look-closer views pass opts.ability = true; the data keeps the text. */
    var ability = (opts.ability && card.ability) ? '<div class="ability"><span class="lab">Ability</span><p>' + abilityText(card.ability) + '</p></div>' : '';
    var retreat = card.retreat > 0 ? new Array(card.retreat + 1).join(pip('*')) : '<span class="none">Free</span>';
    return artLayer(card, artUrl, opts) +
      '<div class="hd">' + nameBlock(card) + '<div class="hp"><b>' + card.hp + '</b><i>HP</i></div></div>' +
      '<div class="mbody">' + ability + attacks +
      '<div class="mft"><span>Weak ' + pip(TYPE_LETTER[card.weakness]) + ' +20</span><span>Retreat ' + retreat + '</span></div></div>' +
      edges(card, card.type + ' mosje', opts);
  }

  /* Basic Energy (Gandalf, 3 Dec): full-art space scenes from the "Energy finals" canvas; no art = the old big pip. */
  function energy(card, artUrl, opts) {
    return artLayer(card, artUrl, opts) +
      '<div class="hd">' + nameBlock({ name: card.type, epithet: 'Energy' }) + '</div>' +
      (artUrl ? '' : '<div class="bigpip">' + pip(TYPE_LETTER[card.type]) + '</div>') +
      '<div class="body"><p class="rule">Attach 1 Energy to each Mosje per turn. Pays the ' + esc(card.type) + ' part or the any part of a cost.</p></div>' +
      '<div class="tag">Energy</div>' + edges(card, 'energy', opts);
  }

  /* A Special Energy or Snelle that is a Substance says so, as a Piecie does with its subtype (Gandalf, 26 Dec 2026: "yes print it"). */
  function sub(card) { return card.substance ? ' · Substance' : ''; }

  function specialEnergy(card, artUrl, opts) {
    return artLayer(card, artUrl, opts) +
      '<div class="hd">' + nameBlock(card) + '</div>' +
      '<div class="body">' + (card.fans ? '<p class="fans">Favourite of: ' + esc(card.fans) + '</p>' : '') +
      '<p>' + esc(card.text) + '</p>' +
      '<p class="rule">' + (card.paysAll ? 'After that it counts as 1 Energy of any type.' : 'Counts as 1 Energy, but only pays the any part of a cost.') + '</p></div>' +
      '<div class="tag">Special Energy' + sub(card) + ' · max ' + card.limit + '</div>' + edges(card, 'special energy' + sub(card).toLowerCase(), opts);
  }

  function support(card, artUrl, opts) {
    var tag = card.kind === 'piecie' ? 'Piecie · ' + card.subtype
      : card.kind === 'snelle' ? 'Snelle' + sub(card) + (card.limit ? ' · max ' + card.limit : ' · reaction')
      : 'Place · shared';
    var left = card.kind === 'piecie' ? 'piecie · ' + card.subtype : card.kind === 'snelle' ? 'snelle' + sub(card).toLowerCase() + ' · reaction' : 'place';
    return artLayer(card, artUrl, opts) +
      '<div class="hd">' + costBlock(card.cost) + nameBlock(card) + '</div>' +
      '<div class="body"><p>' + esc(card.text) + '</p>' + (card.flavour ? '<p class="flav">' + esc(card.flavour) + '</p>' : '') + '</div>' +
      '<div class="tag">' + esc(tag) + '</div>' + edges(card, left, opts);
  }

  /* A copy's condition (centering, corners, surface, print) is drawn by js/mosjes-wear-look.js (look v4, 19 Dec 2026). */

  /* renderCard(card, { art: url-or-null, width: '220px', draft: bool, finish: 'normal'|'holo'|'confetti'|'wavey'|'dubbel', anim: bool,
                        condition: { centering, corners, surface, print }, ability: bool }) — condition only for a single copy (slabs, close-ups);
                        ability: true shows the Mosje ability box (zoom / detail views only; the face hides it, 23 Dec 2026)
     Card face signed off 30 Nov 2026 (docs/design/card-face-final). Rarity is never on the face. */
  function renderCard(card, opts) {
    opts = opts || {};
    var artUrl = opts.art !== undefined ? opts.art : card.art;
    var kind = card.kind, cls = 'mc k-' + kind;
    var inner;
    if (kind === 'mosje') { inner = mosje(card, artUrl, opts); cls += ' t-' + card.type; }
    else if (kind === 'energy' && card.energy === 'basic') { inner = energy(card, artUrl, opts); cls = 'mc k-energy t-' + card.type; }
    else if (kind === 'energy') { inner = specialEnergy(card, artUrl, opts); cls = 'mc k-special'; }
    else inner = support(card, artUrl, opts);
    if (FINISH[opts.finish]) cls += ' fin-' + opts.finish;
    if (opts.anim) cls += ' anim';   // the finish moves on its own: only for a card that is zoomed or inspected, never a whole hand
    if (opts.draft) cls += ' draft';
    var worn = opts.condition ? global.MosjesWearLook.draw(card, opts.condition, opts.finish) : null;
    var vars = (opts.width ? '--cw:' + esc(opts.width) + ';' : '') + (worn ? worn.style : '');
    var style = vars ? ' style="' + vars + '"' : '';
    if (worn) { cls += ' mc-cond'; inner = '<div class="print">' + inner + '</div>' + worn.layers; }
    var label = card.kind === 'mosje' && card.epithet ? card.name + ', ' + card.epithet : card.name;
    if (card.altOf) label += ', Alt Art';
    return '<article class="' + cls + '"' + style + ' aria-label="' + esc(label) + '">' + inner + '</article>';
  }

  var ECOL = { P: 'var(--t-physical)', D: 'var(--t-digital)', C: 'var(--t-creative)', S: 'var(--t-special)' };
  function energyBar(syms) {
    if (!syms || !syms.length) return '<span class="ebar none">No Energy</span>';
    return '<span class="ebar" aria-label="' + syms.length + ' Energy attached"><span class="seg">' +
      syms.map(function (s) { return '<i style="background:' + ECOL[s] + '"></i>'; }).join('') + '</span><b>' + syms.length + '</b></span>';
  }

  /* renderTile(card, state) — a Mosje on the board.
     state: { damage, energy: ['P','D','C','S'], tools: number, active, them, target, status, art, width, uid, tilt }
     The HP bar sits under the name and is always the type colour, so it shows the type too (Gandalf, 24 Dec). Energy is a segmented bar (one pill per Energy, in its colour) with the total; tools are a green badge with the count.
     The tile is full art (5:7 like the cards); name, HP and Energy sit over a dark fade at the bottom.
     Tapping the tile opens the inspect sheet with everything attached (the board stays clean). */
  function renderTile(card, state) {
    state = state || {};
    var hpLeft = card.hp - (state.damage || 0);
    var pct = Math.max(0, Math.round(hpLeft / card.hp * 100));
    var cls = 'tile' + (state.active ? ' active' : '') + (state.them ? ' them' : '') + (state.target ? ' target' : '') + (state.dim ? ' dim' : '') + (state.sleeve ? ' ' + state.sleeve.cls : '');   // sleeve: js/ui/sleeved.js
    var tilt = +state.tilt ? 'rotate:' + (+state.tilt) + 'deg;' : '';   // a tiny fixed tilt on the board (js/ui/tilt.js)
    var style = state.width || tilt || state.sleeve ? ' style="' + tilt + (state.sleeve ? state.sleeve.style + ';' : '') + (state.width ? '--tw:' + esc(state.width) : '') + '"' : '';
    var artUrl = state.art !== undefined ? state.art : card.art;
    var tools = state.tools || 0;
    var label = card.name + (card.epithet ? ', ' + card.epithet : '') + ' (' + card.type + '), ' + hpLeft + ' of ' + card.hp + ' HP, ' + (state.energy || []).length + ' Energy' + (tools ? ', ' + tools + ' tool' + (tools > 1 ? 's' : '') : '') + (state.subs ? ', a Substance works ' + state.subs + ' more turn' + (state.subs > 1 ? 's' : '') : '');
    return '<button class="' + cls + '"' + style + (state.uid ? ' data-mos="' + esc(state.uid) + '"' : '') + ' aria-label="' + esc(label) + '">' +
      (state.damage ? '<span class="dmgc">' + state.damage + '</span>' : '') +
      (tools ? '<span class="toolbadge" title="Tools attached">' + TOOL_ICON + tools + '</span>' : '') +
      (state.subs ? '<span class="subbadge' + (tools ? ' below' : '') + '" title="A Substance works on it: turns left">' + CLOCK_ICON + state.subs + '</span>' : '') +
      (state.status ? '<span class="status">' + esc(state.status) + '</span>' : '') +
      '<span class="tart">' + (artUrl ? '<img src="' + esc(artUrl) + '" alt="" style="object-position:' + esc(card.artPos || '50% 25%') + tileFit(card) + '">' : '<span class="noart t-' + card.type + '"></span>') + '</span>' +
      '<span class="tbar"><span class="tname">' + esc(card.name) + '</span>' +
      '<span class="hpbar" style="--tc:var(--t-' + card.type.toLowerCase() + ')"><span style="width:' + pct + '%"></span></span>' +
      '<span class="hpline"><span>' + hpLeft + '</span><i>/ ' + card.hp + ' HP</i></span>' +
      energyBar(state.energy) + '</span>' +
      '</button>';
  }
  /* The field tile shows the whole picture (same 5:7 as the art), so artPos can't move it. tileZoom (e.g. 1.3) and tileUp
     (percent, e.g. 12) zoom the picture in and move it up on the tile only, so a low face clears the name (Gandalf, 6 Dec). */
  function tileFit(card) {
    var z = +card.tileZoom || 1, up = +card.tileUp || 0;
    if (z === 1 && !up) return '';
    up = Math.min(up, (z - 1) / 2 * 100);   // never past the zoomed edge (no empty strip at the bottom)
    return ';transform:translateY(-' + up + '%) scale(' + z + ')';
  }
  /* 19 Dec 2026: an hourglass with the turns a Substance still works on this Mosje (substance-ticks.js). */
  var CLOCK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" aria-hidden="true"><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/></svg>';
  var TOOL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" aria-hidden="true"><path d="M21 12l-9 9-7-7 9-9h7z"/><circle cx="16" cy="8" r="1.6" fill="#fff"/></svg>';

  global.MosjesCards = { renderCard: renderCard, renderTile: renderTile, pip: pip };
})(window);
