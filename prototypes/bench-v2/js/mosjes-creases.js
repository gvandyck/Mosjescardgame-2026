/* Surface damage: creases (Gandalf, 7 Dec 2026: "less heavy, use the size of the crease instead of the amount, match the
   card's colours"). Never more than three, and the same ones grow as the score drops:
   9.5-8.5 one small · 8 two small · 7-6 two medium · 5 two big · 4.5 down a pocket bend that grows across the
   card and gets heavier toward 1.
   Edge lit (7 Dec, the first soft ones were "VERY hard to see"): a dark edge on one side of the fold, a lit rim on the other.
   They take the card's own colour because the lit side is blended onto the face (css/condition.css: .rim).
   Every crease is random per copy (Gandalf, 7 Dec: "very fun to spot bad marks"): from any side or loose in the middle,
   its own height, angle, length, width and bow. rnd = MosjesWearRandom(key): the same key always draws the same marks, never Math.random.
   v4 (19 Dec): each crease has a character (long+thin, short+thick or in between) and the pocket bend its own width.
   MosjesCreases(flaws, rnd) with flaws = 10 - surface score (0.5 .. 9) → { crease, rim, ridge }: SVG bodies on a 100 x 140 card. */
(function (global) {
  'use strict';
  /* Usual full length of the first and second crease, and the card's edges: where one starts and which way is inward. */
  var FIRST = 59, SECOND = 52, SHORTEST = 14;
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
  var inside = function (x, y) { return x > 4 && x < 96 && y > 4 && y < 136; };
  /* From a side inward: [x1, y1, x2, y2], up to 55 degrees off straight in (steeper would hide it in the frame). */
  function fromSide(len, rnd) {
    var e = EDGES[Math.floor(rnd() * 4)], p = e[6] * (0.08 + 0.84 * rnd()), tilt = (rnd() * 110 - 55) * Math.PI / 180;
    var x = e[0] + e[4] * p, y = e[1] + e[5] * p, inw = len * Math.cos(tilt), along = len * Math.sin(tilt);
    return [x, y, x + e[2] * inw + e[4] * along, y + e[3] * inw + e[5] * along];
  }
  /* Loose on the face: any spot, any direction. */
  function inMiddle(len, rnd) {
    var x = 16 + 68 * rnd(), y = 18 + 104 * rnd(), turn = rnd() * Math.PI * 2, dx = Math.cos(turn) * len / 2, dy = Math.sin(turn) * len / 2;
    return [x - dx, y - dy, x + dx, y + dy];
  }
  /* One small crease of this copy; `other` = the one it should not sit on top of. */
  function pick(usual, rnd, other) {
    // v4 (Gandalf, 19 Dec: "small, big, thick, thin but long etc"): each crease gets a character
    var kind = rnd(), lenM, wide;
    if (kind < 0.3) { lenM = 1.25 + 0.5 * rnd(); wide = 0.4 + 0.4 * rnd(); }          // long and thin: a sharp fold line
    else if (kind < 0.6) { lenM = 0.5 + 0.35 * rnd(); wide = 1.35 + 0.75 * rnd(); }   // short and thick: a dent or pinch
    else { lenM = 0.8 + 0.45 * rnd(); wide = 0.7 + 0.65 * rnd(); }                   // in between
    var len = usual * lenM, loose, line;
    for (var tries = 0; tries < 60; tries++) {
      loose = rnd() < 0.3;
      line = loose ? inMiddle(len, rnd) : fromSide(len, rnd);
      if (!inside(line[2], line[3]) || (loose && !inside(line[0], line[1]))) continue;
      if (other && Math.hypot((line[0] + line[2] - other.line[0] - other.line[2]) / 2, (line[1] + line[3] - other.line[1] - other.line[3]) / 2) < 30) continue;
      break;
    }
    return { line: line, loose: loose, len: len, wide: wide, bow: (rnd() * 7 - 3.5) * (wide < 0.8 ? 0.5 : 1), phase: rnd() * 6.28 };
  }
  /* The pocket bend: right across, from any of the four sides, at its own height and slant. */
  function pickBend(rnd) {
    var upright = rnd() < 0.3, back = rnd() < 0.5, slant = (4 + 22 * rnd()) * (rnd() < 0.5 ? -1 : 1);
    var at0 = upright ? 28 + 44 * rnd() : 32 + 76 * rnd(), line = upright ? [at0, 0, at0 + slant, 140] : [0, at0, 100, at0 + slant];
    if (back) line = [line[2], line[3], line[0], line[1]];
    return { line: line, loose: false, wide: 0.55 + 1.0 * rnd(), bow: rnd() * 5 - 2.5, phase: rnd() * 6.28 };
  }
  /* How far each one reaches, per half step of flaws (index = flaws x 2). */
  var FIRST_LEN = [0, .24, .32, .40, .40, .48, .56, .66, .76, .88, 1];
  var SECOND_LEN = [0, 0, 0, 0, .32, .39, .47, .56, .68, .84, 1];
  var BEND_LEN = [.45, .62, .80, 1];   // from 5.5 flaws (a 4.5)
  var at = function (table, k) { return table[Math.min(k, table.length - 1)]; };
  var n2 = function (n) { return Math.round(n * 100) / 100; };

  /* One crease: shade on one side of the fold, light on the other, a broken bright line on the ridge.
     c = a pick above; reach 0..1 of its full line; w = half width; a = strength; through = it runs off the far edge too. */
  function one(c, reach, w, a, through) {
    var line = c.line, dx = line[2] - line[0], dy = line[3] - line[1], full = Math.hypot(dx, dy);
    var len = through ? full * reach : Math.min(full, Math.max(SHORTEST, full * reach));
    var ux = dx / full, uy = dy / full, steps = Math.max(8, Math.ceil(len / 2.5));
    var mid = [], low = [], high = [], lit = [], dark = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps, d = len * t;
      // the wobble follows the distance from the start, the bow bends the whole crease (none on a short one)
      var j = 0.4 * Math.sin(d * 0.31 + c.phase) + 0.2 * Math.sin(d * 0.97 + c.phase * 3) + c.bow * Math.min(1, len / 45) * Math.sin(Math.PI * t);
      var x = line[0] + ux * d - uy * j, y = line[1] + uy * d + ux * j;
      var taper = through ? 0.85 + 0.15 * Math.sin(d * 0.12) : c.loose ? Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.6) : Math.pow(1 - t * t, 0.8);
      var side = w * taper;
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
    var first = pick(FIRST, rnd), second = pick(SECOND, rnd, first), bend = pickBend(rnd);
    var k = Math.round(flaws * 2), list = [];
    var small = function (c, reach) { list.push(one(c, reach, (0.95 + 0.7 * reach) * c.wide, 0.85 + 0.15 * reach, false)); };
    small(first, at(FIRST_LEN, k));
    if (at(SECOND_LEN, k)) small(second, at(SECOND_LEN, k));
    if (k >= 11) {
      var reach = at(BEND_LEN, k - 11), heavy = 1 + Math.max(0, k - 14) * 0.28;   // k 14 (a 3) = right across
      list.push(one(bend, reach, 1.5 * heavy * bend.wide, Math.min(1, 0.7 + (k - 11) * 0.043), reach >= 1));
    }
    var soften = '<filter id="s" filterUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="160"><feGaussianBlur stdDeviation=".55"/></filter>';
    return {
      crease: soften + list.map(function (c) { return c.crease; }).join(''),
      ridge: list.map(function (c) { return c.ridge; }).join(''),
      rim: soften + list.map(function (c) { return c.rim; }).join('')
    };
  };
  global.MosjesCreases.pick = pick;           // for tests: one crease's character
  global.MosjesCreases.pickBend = pickBend;
})(window);
