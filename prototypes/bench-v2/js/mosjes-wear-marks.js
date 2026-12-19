/* Card wear v4, the marks (Gandalf signed off 19 Dec 2026; spec: docs/proto-bench-v2/card-wear-v4/README.md).
   Every mark is an SVG body on a 500 x 700 box (the card's own 5:7). rng(part) = the copy's seeded random for that part
   (MosjesWearRandom(wearKey + '|' + part)), so a copy always draws the same marks. n = flaws = 10 - part score (half steps).
   The shared filters (DEFS) go into the page once (js/mosjes-wear-look.js); nothing here makes a per-card id.
   No sepia: no yellow, beige or brown anywhere. js/mosjes-wear-look.js puts the marks into blended layers. */
(function (global) {
  'use strict';
  var W = 500, H = 700, R = 27;   // card corner radius in box units (1.5em of 27.5em)
  function f1(n) { return Math.round(n * 10) / 10; }
  function between(r, a, b) { return a + r() * (b - a); }
  function edgePt(edge, t, d) {   // a point on the outline, t 0..1 along edge 0 top, 1 right, 2 bottom, 3 left; inset d
    if (edge === 0) return [t * W, d];
    if (edge === 1) return [W - d, t * H];
    if (edge === 2) return [W - t * W, H - d];
    return [d, H - t * H];
  }
  var edgeLen = function (edge) { return edge % 2 ? H : W; };

  var ROLL = ['V', 'H'].map(function (d) {   // roller-line breakup: patchy along the line
    return '<filter id="mw-rn' + d + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + (d === 'V' ? '.2 .008' : '.008 .2') + '" numOctaves="2" seed="' + (d === 'V' ? 51 : 52) + '"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 3.5 -1.2"/></filter>' +
      '<mask id="mw-rl' + d + '" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="700"><rect width="500" height="700" filter="url(#mw-rn' + d + ')"/></mask>';
  }).join('');
  var DEFS = ROLL +
    // rubbed-off ink: big soft blotches cut by a fine scuff grain (blended so it lifts the art's own colour)
    '<filter id="mw-rub" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .011" numOctaves="3" seed="21"/>' +
      '<feColorMatrix values="0 0 0 0 .74 0 0 0 0 .75 0 0 0 0 .78 0 0 0 5 -2.0" result="blob"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".015 .55" numOctaves="3" seed="22"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 2.2 -.45" result="g"/>' +
      '<feComposite in="blob" in2="g" operator="in"/></filter>' +
    '<filter id="mw-grime" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="4" seed="31"/>' +
      '<feColorMatrix values="0 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3 0 0 0 4 -2.3"/></filter>' +
    '<filter id="mw-chip" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="71"/>' +
      '<feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<filter id="mw-fray" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="t"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="t" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="11"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 6 -2.6" result="g"/>' +
      '<feComposite in="d" in2="g" operator="in" result="c"/><feGaussianBlur in="c" stdDeviation=".55"/></filter>' +
    '<filter id="mw-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>' +
    '<filter id="mw-soft1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".9"/></filter>' +
    '<filter id="mw-crack"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="5"/>' +
      '<feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<filter id="mw-fade"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="3" seed="8"/>' +
      '<feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 3 -1.3"/></filter>';

  /* Corners: each dinged corner rounds off with a thin dull fibre arc; past 4 flaws the first one gets a fold line. */
  function corners(n, rng, order) {
    var r = rng('corners'), whole = Math.floor(n), half = n - whole, radii = [0, 0, 0, 0], svg = '';
    order.forEach(function (c, i) {
      var amt = i < whole ? 1 : (i === whole && half ? 0.45 : 0);
      if (!amt) return;
      var heavy = (n > 4 + i ? 1.6 : 1) * (1 + Math.max(0, n - 6) * 0.45);   // a corner that has been hit again
      radii[c] = f1(Math.min(60, amt * heavy * between(r, 7, 11)));
      var rr = R + radii[c], cx = c === 0 || c === 3 ? rr : W - rr, cy = c < 2 ? rr : H - rr;
      var a0 = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI][c], sw = 1.3 + 1.5 * amt * Math.min(heavy, 1.6);
      var p = function (a) { return f1(cx + Math.cos(a) * (rr - 1)) + ' ' + f1(cy + Math.sin(a) * (rr - 1)); };
      svg += '<path d="M' + p(a0 - 0.25) + ' A' + f1(rr - 1) + ' ' + f1(rr - 1) + ' 0 0 1 ' + p(a0 + Math.PI / 2 + 0.25) +
        '" fill="none" stroke="#8a857c" stroke-width="' + f1(sw) + '" stroke-linecap="round" opacity="' + f1(0.35 + 0.25 * amt) + '" filter="url(#mw-fray)"/>';
    });
    return { radii: radii, svg: svg, bent: n > 4 ? order[0] : -1, bentSize: n > 4 ? n - 4 : 0 };
  }
  function bentCorner(c, size, rng) {
    if (c < 0) return { dark: '', lit: '' };
    var r = rng('bend'), L = 38 + size * 16, tilt = between(r, -0.18, 0.18);
    var x0 = c === 0 || c === 3 ? 0 : W, y0 = c < 2 ? 0 : H, sx = x0 ? -1 : 1, sy = y0 ? -1 : 1;
    var a = [x0 + sx * L * (1 + tilt), y0], b = [x0, y0 + sy * L * (1 - tilt)], nx = sx * 1.6, ny = sy * 1.6;
    var ln = function (dx, dy, st, w, o, f) { return '<line x1="' + f1(a[0] + dx) + '" y1="' + f1(a[1] + dy) + '" x2="' + f1(b[0] + dx) + '" y2="' + f1(b[1] + dy) + '" stroke="' + st + '" stroke-width="' + w + '" opacity="' + o + '" filter="url(#mw-' + f + ')"/>'; };
    return {
      dark: '<path d="M' + x0 + ' ' + y0 + ' L' + f1(a[0]) + ' ' + a[1] + ' L' + b[0] + ' ' + f1(b[1]) + 'Z" fill="#000" opacity=".22"/>' + ln(nx, ny, '#000', 5, '.45', 'soft1'),
      lit: ln(-nx, -ny, '#fff', 2.4, '.22', 'soft1') + ln(0, 0, '#8a857c', 1.4, '.45', 'crack')
    };
  }
  /* Edges (Chips, picked by Gandalf): small light nicks on the cut edge, bunched near the corners; from 3 flaws a faint
     broken line along stretches of the edge. Nothing smeared onto the black frame. */
  function chips(n, rng) {
    if (!n) return '';
    n = Math.min(n, 9);
    var r = rng('chips'), out = '', count = Math.round(n * 14);
    for (var i = 0; i < count; i++) {
      var e = Math.floor(r() * 4), u = r(), t = r() < 0.55 ? (u < 0.5 ? Math.pow(r(), 2.2) * 0.18 : 1 - Math.pow(r(), 2.2) * 0.18) : between(r, 0.03, 0.97);
      var pt = edgePt(e, t, Math.pow(r(), 2) * (2 + n * 0.5)), along = between(r, 0.8, 2.4 + n * 0.25), deep = between(r, 0.6, 1.6);
      out += '<ellipse cx="' + f1(pt[0]) + '" cy="' + f1(pt[1]) + '" rx="' + f1(e % 2 ? deep : along) + '" ry="' + f1(e % 2 ? along : deep) + '" fill="#cfc8bb" opacity="' + f1(between(r, 0.45, 0.9)) + '"/>';
    }
    for (var j = 0, m = n >= 3 ? Math.ceil(n / 2.5) : 0; j < m; j++) {
      var e2 = Math.floor(r() * 4), sl = between(r, 40, 90 + n * 15) / edgeLen(e2), t2 = between(r, 0, 1 - sl), a = edgePt(e2, t2, 0.6), b = edgePt(e2, t2 + sl, 0.6);
      out += '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke="#b9b2a5" stroke-width="' + f1(0.8 + n * 0.12) +
        '" stroke-dasharray="' + [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return f1(between(r, 1, 8)); }).join(' ') + '" opacity=".45"/>';
    }
    return '<g filter="url(#mw-chip)">' + out + '</g>';
  }

  global.MosjesWearMarks = { W: W, H: H, DEFS: DEFS, f1: f1, between: between, corners: corners, bentCorner: bentCorner, chips: chips };
})(window);
