/* Surface damage: creases (Gandalf, 7 Dec 2026: "less heavy, use the size of the crease instead of the amount, match the
   card's colours"). Never more than three, and the same ones grow as the score drops:
   9.5-8.5 one small · 8 two small · 7-6 two medium · 5 two big · 4.5 down a pocket bend that grows across the
   card and gets heavier toward 1.
   Edge lit (7 Dec, the first soft ones were "VERY hard to see"): a dark edge on one side of the fold, a lit rim on the other.
   They take the card's own colour because the lit side is blended onto the face (css/condition.css: .rim).
   Where they sit differs per copy (Gandalf, 7 Dec: "not always at the right side"): any edge, its own spot, angle and a bit
   of length. rnd = MosjesWearRandom(key): the same key always draws the same marks, never Math.random.
   MosjesCreases(flaws, rnd) with flaws = 10 - surface score (0.5 .. 9) → { crease, rim, ridge }: SVG bodies on a 100 x 140 card. */
(function (global) {
  'use strict';
  /* Full length of the first and second crease, and the card's edges: where one starts and which way is inward. */
  var FIRST = 59, SECOND = 52;
  var EDGES = [   // right, left, top, bottom: [x at p, y at p, inward x, inward y, along x, along y, edge length]
    [100, 0, -1, 0, 0, 1, 140], [0, 0, 1, 0, 0, 1, 140], [0, 0, 0, 1, 1, 0, 100], [0, 140, 0, -1, 1, 0, 100]];

  /* A seeded 0..1 generator (FNV-1a into mulberry32): the same key gives the same row of numbers on every device. */
  function random(key) {
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    return function () {
      h = (h + 0x6D2B79F5) | 0;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* A crease from an edge inward: [x1, y1, x2, y2] at full size, tilted 15-40 degrees, ending inside the card. */
  function fromEdge(e, full, rnd) {
    var len = full * (0.88 + 0.24 * rnd()), tilt = (15 + 25 * rnd()) * Math.PI / 180;
    var p = e[6] * (0.18 + 0.64 * rnd()), way = rnd() < 0.5 ? -1 : 1, end = p + way * len * Math.sin(tilt);
    if (end < 4 || end > e[6] - 4) way = -way;
    var x = e[0] + e[4] * p, y = e[1] + e[5] * p, inw = len * Math.cos(tilt), side = way * len * Math.sin(tilt);
    return [x, y, x + e[2] * inw + e[4] * side, y + e[3] * inw + e[5] * side];
  }
  /* The pocket bend: from the left or right edge right across, at its own height, sloping up or down. */
  function bendLine(rnd) {
    var y = 40 + 60 * rnd(), slope = (8 + 16 * rnd()) * (rnd() < 0.5 ? -1 : 1), left = rnd() < 0.5;
    return [left ? 0 : 100, y, left ? 100 : 0, y + slope];
  }
  /* How far each one reaches, per half step of flaws (index = flaws x 2). */
  var FIRST_LEN = [0, .24, .32, .40, .40, .48, .56, .66, .76, .88, 1];
  var SECOND_LEN = [0, 0, 0, 0, .32, .39, .47, .56, .68, .84, 1];
  var BEND_LEN = [.45, .62, .80, 1];   // from 5.5 flaws (a 4.5)
  var at = function (table, k) { return table[Math.min(k, table.length - 1)]; };
  var n2 = function (n) { return Math.round(n * 100) / 100; };

  /* One crease: shade on one side of the fold, light on the other, a broken bright line on the ridge.
     reach 0..1 of the full line; w = half width; a = strength; through = it runs off the far edge too. */
  function one(line, reach, w, a, through) {
    var dx = line[2] - line[0], dy = line[3] - line[1], full = Math.hypot(dx, dy), len = full * reach;
    var ux = dx / full, uy = dy / full, steps = Math.max(8, Math.ceil(len / 2.5));
    var mid = [], low = [], high = [], lit = [], dark = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps, d = len * t;
      // the wobble follows the distance from the edge, so a growing crease keeps its shape
      var j = 0.45 * Math.sin(d * 0.31 + line[1]) + 0.22 * Math.sin(d * 0.97 + line[0]);
      var x = line[0] + ux * d - uy * j, y = line[1] + uy * d + ux * j;
      var side = w * (through ? 0.85 + 0.15 * Math.sin(d * 0.12) : Math.pow(1 - t * t, 0.8));
      mid.push(n2(x) + ',' + n2(y));
      low.push(n2(x + uy * side) + ',' + n2(y - ux * side));
      high.push(n2(x - uy * side) + ',' + n2(y + ux * side));
      var edge = (0.3 + 0.22 * w) * side / w;   // the crisp rim, right on the fold
      lit.push(n2(x - uy * edge) + ',' + n2(y + ux * edge));
      dark.push(n2(x + uy * edge * 1.3) + ',' + n2(y - ux * edge * 1.3));
    }
    var band = function (edge, colour, opacity) {
      return '<polygon points="' + mid.concat(edge.slice().reverse()).join(' ') + '" fill="' + colour + '" fill-opacity="' + n2(opacity * a) + '"/>';
    };
    var stroke = function (width, colour, opacity, dash) {
      return '<polyline points="' + mid.join(' ') + '" fill="none" stroke="' + colour + '" stroke-width="' + n2(width) + '" stroke-opacity="' + n2(opacity * a) +
        '" stroke-linecap="round" stroke-dasharray="' + dash + '"/>';
    };
    return {
      // plain layer: the shade and the dark edge (black needs no blending)
      crease: '<g filter="url(#s)">' + band(low, 'black', 0.5) + '</g>' + band(dark, 'black', 0.65),
      // dodged onto the face, so it brightens the card's own colour: greys, never white
      rim: '<g filter="url(#s)">' + band(high, '#6e6e6e', 0.6) + '</g>' + band(lit, '#a8a8a8', 1) +
        stroke(0.22 + w * 0.13, '#c4c4c4', 0.95, '7 .5 3 .8 11 .4'),
      ridge: stroke(0.12 + w * 0.07, 'white', 0.18, '4 1.1 1.5 .9 6 1.6')
    };
  }

  global.MosjesWearRandom = random;
  global.MosjesCreases = function (flaws, rnd) {
    rnd = rnd || random('');
    // the first on any edge, the second on one of the other three
    var a = Math.floor(rnd() * 4), b = (a + 1 + Math.floor(rnd() * 3)) % 4;
    var first = fromEdge(EDGES[a], FIRST, rnd), second = fromEdge(EDGES[b], SECOND, rnd), bend = bendLine(rnd);
    var k = Math.round(flaws * 2), list = [];
    var small = function (line, reach) { list.push(one(line, reach, 0.95 + 0.7 * reach, 0.85 + 0.15 * reach, false)); };
    small(first, at(FIRST_LEN, k));
    if (at(SECOND_LEN, k)) small(second, at(SECOND_LEN, k));
    if (k >= 11) {
      var reach = at(BEND_LEN, k - 11), heavy = 1 + Math.max(0, k - 14) * 0.28;   // k 14 (a 3) = right across
      list.push(one(bend, reach, 1.5 * heavy, Math.min(1, 0.7 + (k - 11) * 0.043), reach >= 1));
    }
    var soften = '<filter id="s" filterUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="160"><feGaussianBlur stdDeviation=".55"/></filter>';
    return {
      crease: soften + list.map(function (c) { return c.crease; }).join(''),
      ridge: list.map(function (c) { return c.ridge; }).join(''),
      rim: soften + list.map(function (c) { return c.rim; }).join('')
    };
  };
})(window);
