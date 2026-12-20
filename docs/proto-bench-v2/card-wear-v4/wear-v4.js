/* Condition look v4 (proposal, 19 Dec 2026) — "real cardboard".
   Same four part scores and the same 20 steps (half flaws) as v3. Same seeded randomness (MosjesWearRandom), so a copy keeps its marks.
   What changes is how a flaw LOOKS:
   - Corners: the corner gets rounder and fuzzy, with frayed white fibres along the curve (no white blob, no chipped polygon).
     Past 4 flaws one corner is bent: a fold line across the corner with light on one side and shade on the other.
   - Edges: whitening hugs the cut edge as thin frayed fibres (no grey static floating inside the frame).
   - Surface: first scratches (hairlines that glint in the light), then creases drawn as a raised ridge
     (shade + light, no bright white crack line); only a deep crease cracks the ink, as broken specks along the fold.
   - Print: print mode "ink" = roller lines, ink specks, a faded patch, past 7 a colour ghost (misregistration).
           print mode "edges" = the print score drives the edge whitening (closest to what v3 meant by scraped paint).
   All marks are one SVG on a 500 x 700 box (the card's own 5:7, so nothing stretches). */
(function (global) {
  'use strict';
  var W = 500, H = 700, R = 27, UID = 0;           // card corner radius in box units (1.5em of 27.5em)
  function flaws(s) { return Math.max(0, Math.min(9, 10 - Math.round((+s || 0) * 2) / 2)); }
  function f1(n) { return Math.round(n * 10) / 10; }
  function rng(key) { return global.MosjesWearRandom(key); }
  function between(r, a, b) { return a + r() * (b - a); }
  function order(r) { var o = [0, 1, 2, 3]; for (var i = 3; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; } return o; }

  /* A point on the card's outline, t 0..1 along one edge (0 top, 1 right, 2 bottom, 3 left), inset d. */
  function edgePt(edge, t, d) {
    if (edge === 0) return [t * W, d];
    if (edge === 1) return [W - d, t * H];
    if (edge === 2) return [W - t * W, H - d];
    return [d, H - t * H];
  }
  function edgeLen(edge) { return edge % 2 ? H : W; }

  var WRECK =
    // rubbed-off ink: big soft blotches cut by a fine scuff grain, pale card stock showing through (like a pocket-worn holo)
    '<filter id="rub" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .011" numOctaves="3" seed="21"/>' +
      '<feColorMatrix values="0 0 0 0 .74 0 0 0 0 .75 0 0 0 0 .78 0 0 0 5 -2.0" result="blob"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".015 .55" numOctaves="3" seed="22"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 2.2 -.45" result="g"/>' +
      '<feComposite in="blob" in2="g" operator="in"/></filter>' +
    '<filter id="grime" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="4" seed="31"/>' +
      '<feColorMatrix values="0 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3 0 0 0 4 -2.3"/></filter>' +
    '<radialGradient id="rubfall"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>';
  // frame scuffs (v4.2, 19 Dec: "too white on the black border, do smudges like v3 but better"): rubbed black goes dull grey,
  // streaked along the edge, fading inward. Two filters so the streaks always run along their edge.
  var SCUFF = function (id, fx, fy, seed) {   // v4.4 (19 Dec: "integrate more"): matte, no fine speckle, softened
    return '<filter id="' + id + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + fx + ' ' + fy + '" numOctaves="3" seed="' + seed + '"/>' +
      '<feColorMatrix values="0 0 0 0 .34 0 0 0 0 .33 0 0 0 0 .32 0 0 0 3 -1.1" result="a"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="' + (seed + 1) + '"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.2 .15" result="g"/>' +
      '<feComposite in="a" in2="g" operator="in" result="c"/><feGaussianBlur in="c" stdDeviation=".8"/></filter>';
  };
  var FADE = function (id, cx, cy) {   // elliptical fade from the edge: soft inward AND at both ends of the strip
    var sx = cx === 0.5 ? 1 : 2, sy = cy === 0.5 ? 1 : 2;
    return '<radialGradient id="g' + id + '" cx="' + cx + '" cy="' + cy + '" r=".5" gradientTransform="translate(' + cx + ' ' + cy + ') scale(' + sx + ' ' + sy + ') translate(' + (-cx) + ' ' + (-cy) + ')">' +
      '<stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<mask id="m' + id + '" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#g' + id + ')"/></mask>';
  };
  var FRAME = SCUFF('scH', '.03', '.2', 41) + SCUFF('scV', '.2', '.03', 43) +
    FADE('T', 0.5, 0) + FADE('B', 0.5, 1) + FADE('L', 0, 0.5) + FADE('R', 1, 0.5) +
    '<radialGradient id="gC"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
    '<mask id="mC" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#gC)"/></mask>';
  var ROLL = ['V', 'H'].map(function (d) {
    return '<filter id="rn' + d + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + (d === 'V' ? '.2 .008' : '.008 .2') + '" numOctaves="2" seed="' + (d === 'V' ? 51 : 52) + '"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 3.5 -1.2"/></filter>' +
      '<mask id="rl' + d + '" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="700"><rect width="500" height="700" filter="url(#rn' + d + ')"/></mask>';
  }).join('');
  var SCRAPE = ['H', 'V'].map(function (d) {   // crisp scraped patches (v3 idea, tighter): hard-ish edges, fine fibres
    return '<filter id="sp' + d + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + (d === 'H' ? '.05 .16' : '.16 .05') + '" numOctaves="4" seed="' + (d === 'H' ? 61 : 62) + '"/>' +
      '<feColorMatrix values="0 0 0 0 .6 0 0 0 0 .58 0 0 0 0 .55 0 0 0 11 -5.6" result="a"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="63"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 2 -.25" result="g"/>' +
      '<feComposite in="a" in2="g" operator="in"/></filter>';
  }).join('') + '<filter id="chip" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="71"/>' +
    '<feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<linearGradient id="hugT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
  var DULL = ['H', 'V'].map(function (d) {   // dulled gloss: smooth charcoal, only low-frequency strength changes, no grain
    return '<filter id="du' + d + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + (d === 'H' ? '.012 .05' : '.05 .012') + '" numOctaves="2" seed="' + (d === 'H' ? 81 : 82) + '"/>' +
      '<feColorMatrix values="0 0 0 0 .2 0 0 0 0 .195 0 0 0 0 .19 0 0 0 2.2 -.55"/><feGaussianBlur stdDeviation="1.5"/></filter>';
  }).join('');
  var DEFS = DULL + SCRAPE + ROLL + FRAME + WRECK +
    // fray: displace a stroke so its edge tears into fibres, then break it up with grain
    // edge whitening (v4.1, 19 Dec: "less white-noisy"): a smooth chalky line that wobbles in width and breaks into long
    // gaps (low-frequency noise), softened a touch; no fine grain
    '<filter id="fray" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="t"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="t" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="11"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 6 -2.6" result="g"/>' +
      '<feComposite in="d" in2="g" operator="in" result="c"/>' +
      '<feGaussianBlur in="c" stdDeviation=".55"/></filter>' +
    '<filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>' +
    '<filter id="soft1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".9"/></filter>' +
    '<filter id="crack"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="5"/>' +
      '<feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<filter id="fade"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="3" seed="8"/>' +
      '<feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 3 -1.3"/></filter>';

  /* ---------- corners ---------- */
  function corners(n, key, style) {
    var r = rng(key + '|corners'), o = order(r), whole = Math.floor(n), half = n - whole;
    var radii = [0, 0, 0, 0], svg = '', bent = -1;
    o.forEach(function (c, i) {
      var amt = i < whole ? 1 : (i === whole && half ? 0.45 : 0);
      if (!amt) return;
      var heavy = (n > 4 + i ? 1.6 : 1) * (1 + Math.max(0, n - 6) * 0.45);          // a corner that has been hit again
      radii[c] = f1(Math.min(60, amt * heavy * between(r, 7, 11)));
      var rr = R + Math.min(radii[c], 60), cx = c === 0 || c === 3 ? rr : W - rr, cy = c < 2 ? rr : H - rr;
      var a0 = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI][c], sw = 1.3 + 1.5 * amt * Math.min(heavy, 1.6);
      var p = function (a, rad) { return f1(cx + Math.cos(a) * rad) + ' ' + f1(cy + Math.sin(a) * rad); };
      var ext = 0.25;  // fibres run a little down both edges
      var arc = 'M' + p(a0 - ext, rr - 1) + ' A' + f1(rr - 1) + ' ' + f1(rr - 1) + ' 0 0 1 ' + p(a0 + Math.PI / 2 + ext, rr - 1);
      svg += (style === 'matte' || !style ? cornerScuff(c, amt * Math.min(heavy, 2)) : '') +
        '<path d="' + arc + '" fill="none" stroke="#8a857c" stroke-width="' + f1(sw) + '" stroke-linecap="round" opacity="' + f1(0.35 + 0.25 * amt) + '" filter="url(#fray)"/>';
    });
    if (n > 4) bent = o[0];
    return { radii: radii, svg: svg, bent: bent, bentSize: n > 4 ? (n - 4) : 0 };
  }

  /* A bent corner: a fold line across the corner; the tip is a touch darker and catches less light. */
  function bentCorner(c, size, key) {
    if (c < 0) return { dark: '', lit: '' };
    var r = rng(key + '|bend'), L = 38 + size * 16, tilt = between(r, -0.18, 0.18);
    var x0 = c === 0 || c === 3 ? 0 : W, y0 = c < 2 ? 0 : H, sx = x0 ? -1 : 1, sy = y0 ? -1 : 1;
    var a = [x0 + sx * L * (1 + tilt), y0], b = [x0, y0 + sy * L * (1 - tilt)];
    var tip = '<path d="M' + x0 + ' ' + y0 + ' L' + f1(a[0]) + ' ' + a[1] + ' L' + b[0] + ' ' + f1(b[1]) + 'Z" fill="#000" opacity=".22"/>';
    var nx = sx * 1.6, ny = sy * 1.6;
    return { dark: tip +
      '<line x1="' + f1(a[0] + nx) + '" y1="' + f1(a[1] + ny) + '" x2="' + f1(b[0] + nx) + '" y2="' + f1(b[1] + ny) + '" stroke="#000" stroke-width="5" opacity=".45" filter="url(#soft1)"/>',
      lit: '<line x1="' + f1(a[0] - nx) + '" y1="' + f1(a[1] - ny) + '" x2="' + f1(b[0] - nx) + '" y2="' + f1(b[1] - ny) + '" stroke="#fff" stroke-width="2.4" opacity=".22" filter="url(#soft1)"/>' +
      '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke="#8a857c" stroke-width="1.4" opacity=".45" filter="url(#crack)"/>' };
  }

  /* ---------- edges: dull grey scuffs on the black frame, streaked along the edge, fading inward ---------- */
  function edges(n, key, style) {
    if (!n) return '';
    n = Math.min(n, 9);
    if (style === 'chips' || !style) return chips(n, key);   // picked by Gandalf, 19 Dec
    if (style === 'scraped') return scraped(n, key);
    if (style === 'dull') return dulled(n, key) + chips(n * 0.35, key);
    var r = rng(key + '|edges'), out = '', count = Math.ceil(n * 1.3), MASK = ['T', 'R', 'B', 'L'];
    for (var i = 0; i < count; i++) {
      var e = Math.floor(r() * 4), s = between(r, 90, 180 + n * 30) / edgeLen(e);
      var t = r() < 0.6 ? (r() < 0.5 ? between(r, 0, 0.1) : 1 - s - between(r, 0, 0.1)) : between(r, 0.08, 0.92 - s);   // corners first
      t = Math.max(0, Math.min(1 - s, t));
      var band = between(r, 14, 22) + n * 2.6, x, y, w, h;
      if (e === 0) { x = t * W; y = 0; w = s * W; h = band; }
      else if (e === 1) { x = W - band; y = t * H; w = band; h = s * H; }
      else if (e === 2) { x = W - (t + s) * W; y = H - band; w = s * W; h = band; }
      else { x = 0; y = H - (t + s) * H; w = band; h = s * H; }
      out += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" filter="url(#' + (e % 2 ? 'scV' : 'scH') +
        ')" mask="url(#m' + MASK[e] + ')" opacity="' + f1(Math.min(1, 0.55 + n * 0.06) * between(r, 0.75, 1)) + '"/>';
    }
    return out;
  }
  /* Chips: tiny light nicks right on the cut edge, more near the corners; a faint broken line where the edge is rubbed. */
  function chips(n, key) {
    var r = rng(key + '|chips'), out = '', line = '', count = Math.round(n * 14);
    for (var i = 0; i < count; i++) {
      var e = Math.floor(r() * 4), u = r(), t = r() < 0.55 ? (u < 0.5 ? Math.pow(r(), 2.2) * 0.18 : 1 - Math.pow(r(), 2.2) * 0.18) : between(r, 0.03, 0.97);
      var pt = edgePt(e, t, Math.pow(r(), 2) * (2 + n * 0.5)), along = between(r, 0.8, 2.4 + n * 0.25), deep = between(r, 0.6, 1.6);
      var rx = e % 2 ? deep : along, ry = e % 2 ? along : deep;
      out += '<ellipse cx="' + f1(pt[0]) + '" cy="' + f1(pt[1]) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="#cfc8bb" opacity="' + f1(between(r, 0.45, 0.9)) + '"/>';
    }
    for (var j = 0, m = n >= 3 ? Math.ceil(n / 2.5) : 0; j < m; j++) {
      var e2 = Math.floor(r() * 4), sl = between(r, 40, 90 + n * 15) / edgeLen(e2), t2 = between(r, 0, 1 - sl), a = edgePt(e2, t2, 0.6), b = edgePt(e2, t2 + sl, 0.6);
      line += '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke="#b9b2a5" stroke-width="' + f1(0.8 + n * 0.12) + '" stroke-dasharray="' + [3, 2, 7, 3, 1, 4, 5, 2].map(function () { return f1(between(r, 1, 8)); }).join(' ') + '" opacity=".45"/>';
    }
    return '<g filter="url(#chip)">' + out + line + '</g>';
  }
  /* Dulled: the black loses its shine near the edge, as a smooth charcoal fade (strongest at the corners). */
  function dulled(n, key) {
    var r = rng(key + '|dull'), out = '', count = Math.ceil(n * 1.2);
    for (var i = 0; i < count; i++) {
      var e = Math.floor(r() * 4), sl = between(r, 120, 220 + n * 30) / edgeLen(e);
      var t = r() < 0.6 ? (r() < 0.5 ? between(r, 0, 0.06) : 1 - sl - between(r, 0, 0.06)) : between(r, 0.05, 0.95 - sl);
      t = Math.max(0, Math.min(1 - sl, t));
      var band = 12 + n * 2, x, y, w, h;
      if (e === 0) { x = t * W; y = 0; w = sl * W; h = band; }
      else if (e === 1) { x = W - band; y = t * H; w = band; h = sl * H; }
      else if (e === 2) { x = W - (t + sl) * W; y = H - band; w = sl * W; h = band; }
      else { x = 0; y = H - (t + sl) * H; w = band; h = sl * H; }
      out += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" filter="url(#du' + (e % 2 ? 'V' : 'H') +
        ')" mask="url(#m' + ['T', 'R', 'B', 'L'][e] + ')" opacity="' + f1(Math.min(1, 0.6 + n * 0.05)) + '"/>';
    }
    return out;
  }
  /* Scraped: small crisp-edged patches where the black ink is scraped off, hugging the edge (v3's idea, tighter). */
  function scraped(n, key) {
    var r = rng(key + '|scraped'), out = '', count = Math.ceil(n * 1.6);
    for (var i = 0; i < count; i++) {
      var e = Math.floor(r() * 4), sl = between(r, 30, 70 + n * 14) / edgeLen(e);
      var t = r() < 0.6 ? (r() < 0.5 ? between(r, 0, 0.08) : 1 - sl - between(r, 0, 0.08)) : between(r, 0.05, 0.95 - sl);
      t = Math.max(0, Math.min(1 - sl, t));
      var band = between(r, 6, 10) + n * 1.2, x, y, w, h;
      if (e === 0) { x = t * W; y = 0; w = sl * W; h = band; }
      else if (e === 1) { x = W - band; y = t * H; w = band; h = sl * H; }
      else if (e === 2) { x = W - (t + sl) * W; y = H - band; w = sl * W; h = band; }
      else { x = 0; y = H - (t + sl) * H; w = band; h = sl * H; }
      out += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" filter="url(#sp' + (e % 2 ? 'V' : 'H') +
        ')" mask="url(#m' + ['T', 'R', 'B', 'L'][e] + ')" opacity="' + f1(between(r, 0.75, 1)) + '"/>';
    }
    return out;
  }

  /* corner scuff: a rubbed patch on each dinged corner */
  function cornerScuff(c, amt) {
    var sz = 40 + amt * 50, x = c === 0 || c === 3 ? -sz / 2 : W - sz / 2, y = c < 2 ? -sz / 2 : H - sz / 2;
    return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(sz) + '" height="' + f1(sz) + '" filter="url(#scH)" mask="url(#mC)" opacity="' + f1(0.5 + 0.4 * Math.min(1, amt)) + '"/>';
  }

  /* ---------- surface: scratches, then raised creases ---------- */
  function scratches(count, key) {
    var r = rng(key + '|scratch'), out = '';
    var ang = between(r, 0, Math.PI);           // scratches on one copy run roughly the same way (it slid against something)
    for (var i = 0; i < count; i++) {
      var a = ang + between(r, -0.35, 0.35), len = between(r, 18, 70), x = between(r, 60, W - 60), y = between(r, 70, H - 70);
      var dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, bow = between(r, -6, 6);
      out += '<path d="M' + f1(x - dx) + ' ' + f1(y - dy) + ' Q' + f1(x + bow) + ' ' + f1(y - bow) + ' ' + f1(x + dx) + ' ' + f1(y + dy) +
        '" fill="none" stroke="#fff" stroke-width="' + f1(between(r, 0.5, 0.95)) + '" stroke-linecap="round" opacity="' + f1(between(r, 0.3, 0.6)) + '"/>';
    }
    return out;
  }
  function crease(r, len, depth, fromEdge) {
    var x1, y1;
    if (fromEdge) { var e = Math.floor(r() * 4), p = edgePt(e, between(r, 0.15, 0.85), 0); x1 = p[0]; y1 = p[1]; }
    else { x1 = between(r, 80, W - 80); y1 = between(r, 100, H - 100); }
    var a = fromEdge ? Math.atan2(H / 2 - y1, W / 2 - x1) + between(r, -0.6, 0.6) : between(r, 0, Math.PI * 2);
    var x2 = x1 + Math.cos(a) * len, y2 = y1 + Math.sin(a) * len, mx = (x1 + x2) / 2 + between(r, -10, 10) - Math.sin(a) * between(r, -0.12, 0.12) * len, my = (y1 + y2) / 2 + between(r, -10, 10) + Math.cos(a) * between(r, -0.12, 0.12) * len;
    var nx = -Math.sin(a), ny = Math.cos(a), d = 'M' + f1(x1) + ' ' + f1(y1) + ' Q' + f1(mx) + ' ' + f1(my) + ' ' + f1(x2) + ' ' + f1(y2);
    var off = function (k) { return ' transform="translate(' + f1(nx * k) + ' ' + f1(ny * k) + ')"'; };
    var shade = '<path d="' + d + '"' + off(2 + depth * 1.4) + ' fill="none" stroke="#000" stroke-width="' + f1(3.5 + depth * 3.5) + '" stroke-linecap="round" opacity="' + f1(0.5 + depth * 0.15) + '" filter="url(#soft)"/>' +
      '<path d="' + d + '"' + off(0.9) + ' fill="none" stroke="#000" stroke-width="1.6" opacity="' + f1(0.5 + depth * 0.2) + '" filter="url(#soft1)"/>';
    var light = '<path d="' + d + '"' + off(-(0.8 + depth * 0.5)) + ' fill="none" stroke="#fff" stroke-width="' + f1(1.1 + depth * 0.8) + '" stroke-linecap="round" opacity="' + f1(0.3 + depth * 0.1) + '" filter="url(#soft1)"/>';
    var crack = depth >= 1 ? '<path d="' + d + '" fill="none" stroke="#efe9dc" stroke-width="' + f1(0.9 + (depth - 1) * 0.6) + '" stroke-dasharray="3 4 1 6 5 3 1 8" opacity="' + f1(0.45 + (depth - 1) * 0.15) + '" filter="url(#crack)"/>' : '';
    return { shade: shade, light: light + crack };
  }
  function surface(n, key) {
    if (!n) return { dark: '', lit: '', scr: '', rub: '', spark: '', crease: '' };
    var r = rng(key + '|surface'), k = Math.round(n * 2);    // 1..18 half steps
    var wreck = Math.max(0, (n - 5.5) / 3.5);   // 0 at a 4.5, 1 at a 1
    var scr = scratches(Math.min(9, 1 + Math.ceil(k / 2)) + Math.round(wreck * 40), key), lit = '', dark = '', rub = '', spark = '', smudge = '';
    if (wreck) {
      var cx = between(r, 170, 330), cy = between(r, 260, 420), rw = 170 + wreck * 230, rh = 210 + wreck * 280;
      var mid = 'rm' + (++UID);
      rub = '<mask id="' + mid + '"><ellipse cx="' + f1(cx) + '" cy="' + f1(cy) + '" rx="' + f1(rw) + '" ry="' + f1(rh) + '" fill="url(#rubfall)"/></mask>' +
        '<g mask="url(#' + mid + ')" opacity="' + f1(0.4 + wreck * 0.38) + '"><rect width="' + W + '" height="' + H + '" filter="url(#rub)" transform="rotate(' + f1(between(r, -25, 25)) + ' 250 350)"/></g>';
      smudge = '<ellipse cx="' + f1(cx + between(r, -40, 40)) + '" cy="' + f1(cy + between(r, -30, 60)) + '" rx="' + f1(rw * 0.55) + '" ry="' + f1(rh * 0.4) + '" fill="#2a2a2e" opacity="' + f1(0.12 + wreck * 0.22) + '" filter="url(#soft)" transform="scale(1)"/>';
      for (var q = 0, nq = Math.round(20 + wreck * 70); q < nq; q++) {   // foil glints, only drawn on a holo (layer l-spark)
        var a2 = r() * 6.283, d2 = Math.sqrt(r()), sx = cx + Math.cos(a2) * rw * 0.8 * d2, sy = cy + Math.sin(a2) * rh * 0.8 * d2, sz = between(r, 1.5, 5.5);
        var hue = Math.floor(r() * 360);
        spark += '<path d="M' + f1(sx) + ' ' + f1(sy - sz * 2) + ' L' + f1(sx + sz * 0.4) + ' ' + f1(sy) + ' L' + f1(sx) + ' ' + f1(sy + sz * 2) + ' L' + f1(sx - sz * 0.4) + ' ' + f1(sy) + 'Z M' + f1(sx - sz * 2) + ' ' + f1(sy) + ' L' + f1(sx) + ' ' + f1(sy - sz * 0.4) + ' L' + f1(sx + sz * 2) + ' ' + f1(sy) + ' L' + f1(sx) + ' ' + f1(sy + sz * 0.4) + 'Z" fill="hsl(' + hue + ',90%,75%)" opacity="' + f1(between(r, 0.5, 1)) + '"/>';
      }
    }
    // creases: the live v3 engine (js/mosjes-creases.js, tuned 7 Dec), same seed as v3, so a copy keeps its creases.
    // They take the card's own colour on the lit side (colour-dodge), so they sit IN the paper. v4 only adds scratches first.
    var cr = '';
    if (n >= 1.5) cr = (global.MosjesCreasesV4 || global.MosjesCreases)(n, rng(key + '|surface'));
    return { dark: dark + smudge, lit: lit, scr: scr, rub: rub, spark: spark, crease: cr };
  }

  /* ---------- print (ink mode) ---------- */
  function ink(n, key) {
    if (!n) return { dark: '', lit: '', fade: '', tint: '', grime: '', dodge: '', ghost: 0 };
    var r = rng(key + '|ink'), dark = '', lit = '';
    // roller lines (v4.3, 19 Dec: "blend in more like the creases"): a soft colour-dodge band that lifts the art's own colour,
    // broken up along its length, blurred; nothing on the black frame
    var lines = Math.min(3, Math.ceil(n / 3)), vertical = r() < 0.7, dodge = '';
    for (var i = 0; i < lines; i++) {
      var p = vertical ? between(r, 60, W - 60) : between(r, 80, H - 80), w = between(r, 2, 3.5 + n * 0.3);
      var g = '#' + ['3a', '48', '56', '64'][Math.min(3, Math.floor(n / 2.5))].repeat(3);
      dodge += (vertical ? '<rect x="' + f1(p) + '" y="0" width="' + f1(w) + '" height="' + H + '"' : '<rect x="0" y="' + f1(p) + '" width="' + W + '" height="' + f1(w) + '"') +
        ' fill="' + g + '" mask="url(#rl' + (vertical ? 'V' : 'H') + ')" filter="url(#soft1)"/>';
    }
    var specks = Math.round(n * 5);
    for (var j = 0; j < specks; j++) {
      var cx = between(r, 30, W - 30), cy = between(r, 30, H - 30), rad = between(r, 0.6, 1.4 + n * 0.12);
      if (r() < 0.6) dark += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(rad) + '" fill="#000" opacity="' + f1(between(r, 0.4, 0.8)) + '"/>';
      else lit += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(rad * 0.8) + '" fill="#fff" opacity="' + f1(between(r, 0.35, 0.7)) + '"/>';
    }
    var fade = '';
    if (n >= 4) {   // washed-out patch: the ink is thin there, colour drains out (saturation blend, no white smoke)
      var fx = between(r, -60, 220), fy = between(r, -40, 360);
      fade = '<rect x="' + f1(fx) + '" y="' + f1(fy) + '" width="' + (240 + n * 22) + '" height="' + (280 + n * 24) + '" fill="#808080" filter="url(#fade)" opacity="' + f1(Math.min(1, 0.55 + (n - 4) * 0.1)) + '"/>';
    }
    var age = Math.max(0, (n - 5.5) / 3.5), tint = '', grime = '';
    if (age) {
      fade += '<rect x="22" y="22" width="456" height="656" fill="#808080" opacity="' + f1(age * 0.35) + '"/>';
      // no sepia (Gandalf, 19 Dec): colour washes out a little, never yellow or beige
      grime = '<rect width="' + W + '" height="' + H + '" filter="url(#grime)" opacity="' + f1(0.25 + age * 0.6) + '"/>';
    }
    return { dark: dark, lit: lit, fade: fade, tint: tint, grime: grime, dodge: dodge, ghost: n >= 7 ? f1(0.6 + (n - 7) * 0.5) : 0 };
  }

  /* ---------- put it together ---------- */
  function apply(articleHtml, card, sc, opts) {
    opts = opts || {};
    var mode = opts.printMode || 'ink';
    var key = [card.id, flaws(sc.centering), flaws(sc.corners), flaws(sc.surface), flaws(sc.print), opts.copy || 0].join('|');
    var host = document.createElement('div'); host.innerHTML = articleHtml;
    var art = host.firstElementChild, print = document.createElement('div');
    print.className = 'print';
    while (art.firstChild) print.appendChild(art.firstChild);
    art.appendChild(print);

    // centering (19 Dec: "truly random, like IRL"): any direction, not 4 fixed ones; how far still comes from the score
    var nc = Math.min(6, flaws(sc.centering)), ang = rng(key + '|centering')() * Math.PI * 2;
    var d = [Math.cos(ang), Math.sin(ang)];
    print.style.transform = 'translate(' + f1(d[0] * nc * 1.5) + '%,' + f1(d[1] * nc * 1.2) + '%)';

    var nCor = flaws(sc.corners), nSur = flaws(sc.surface), nPr = flaws(sc.print);
    var co = corners(nCor, key, opts.edgeStyle);
    var edgeN = mode === 'edges' ? nPr : Math.max(0, nCor - 1) * 0.6;
    edgeN = Math.max(edgeN, (Math.max(nCor, nSur, nPr) - 5.5) * 2.6);    // in ink mode a little edge wear comes with corner wear
    var su = surface(nSur, key), pr = mode === 'ink' ? ink(nPr, key) : { dark: '', lit: '', fade: '', tint: '', grime: '', dodge: '', ghost: 0 };

    var rad = function (i) { return 'calc(1.5em + ' + (co.radii[i] / W * 27.5).toFixed(3) + 'em)'; };
    art.style.borderRadius = [0, 1, 2, 3].map(rad).join(' ');
    if (pr.ghost) print.style.filter = 'drop-shadow(' + pr.ghost + 'px 0 0 rgba(0,220,255,.28)) drop-shadow(-' + pr.ghost + 'px 0 0 rgba(255,40,140,.22))';

    var box = function (cls, body) { return body ? '<div class="w4-layer ' + cls + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs>' + DEFS + '</defs>' + body + '</svg></div>' : ''; };
    var bc = bentCorner(co.bent, co.bentSize, key);
    var layers = box('l-fade', pr.fade) + box('l-tint', pr.tint) + box('l-rubsat', su.rub) + box('l-rubdodge', su.rub) + box('l-rub', su.rub) + box('l-grime', pr.grime) + box('l-dark', su.dark + pr.dark + bc.dark) + box('l-lit', su.lit + pr.lit + bc.lit) + box('l-dodge', pr.dodge) +
      box('l-scrdodge', su.scr) + box('l-scr', su.scr) + (/fin-(holo|confetti|wavey|dubbel)/.test(art.className) ? box('l-spark', su.spark) : '') + box('l-edge', edges(edgeN, key, opts.edgeStyle) + co.svg);
    if (su.crease) {
      var bg = function (body) { return "background-image:url('data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none">' + body + '</svg>') + "')"; };
      layers = layers.replace('<div class="w4-layer l-scr">', '<i class="w4-crease" style="' + bg(su.crease.crease + su.crease.ridge) + '"></i><i class="w4-rim" style="' + bg(su.crease.rim) + '"></i><div class="w4-layer l-scr">');
      if (layers.indexOf('w4-crease') < 0) layers += '<i class="w4-crease" style="' + bg(su.crease.crease + su.crease.ridge) + '"></i><i class="w4-rim" style="' + bg(su.crease.rim) + '"></i>';
    }
    var holder = document.createElement('div'); holder.innerHTML = layers;
    while (holder.firstChild) art.appendChild(holder.firstChild);
    var glint = document.createElement('i'); glint.className = 'w4-light'; art.appendChild(glint);
    art.classList.add('w4-card');
    return art.outerHTML;
  }

  global.MosjesWearV4 = { apply: apply, flaws: flaws };
})(window);
