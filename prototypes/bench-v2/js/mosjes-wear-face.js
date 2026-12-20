/* Card wear v4, marks on the face: surface (scratches, creases, the rub at 4 and lower) and print (ink flaws).
   Same box, seed and rules as js/mosjes-wear-marks.js. Creases are js/mosjes-creases.js (tuned 7 Dec, v4 crease characters). */
(function (global) {
  'use strict';
  var M = global.MosjesWearMarks, W = M.W, H = M.H, f1 = M.f1, between = M.between;

  /* Short hairlines that run roughly one way per copy (it slid against something). */
  function scratches(count, rng) {
    var r = rng('scratch'), out = '', ang = between(r, 0, Math.PI);
    for (var i = 0; i < count; i++) {
      var a = ang + between(r, -0.35, 0.35), len = between(r, 18, 70), x = between(r, 60, W - 60), y = between(r, 70, H - 70);
      var dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, bow = between(r, -6, 6);
      out += '<path d="M' + f1(x - dx) + ' ' + f1(y - dy) + ' Q' + f1(x + bow) + ' ' + f1(y - bow) + ' ' + f1(x + dx) + ' ' + f1(y + dy) +
        '" fill="none" stroke="#fff" stroke-width="' + f1(between(r, 0.5, 0.95)) + '" stroke-linecap="round" opacity="' + f1(between(r, 0.3, 0.6)) + '"/>';
    }
    return out;
  }
  /* rub: { body, mask } where mask is a CSS radial fade (no SVG id per card); spark = foil glints through the rub. */
  function surface(n, rng) {
    var out = { dark: '', scr: '', rub: null, spark: '', crease: null };
    if (!n) return out;
    var r = rng('surface'), k = Math.round(n * 2), wreck = Math.max(0, (n - 5.5) / 3.5);   // 0 at a 4.5, 1 at a 1
    out.scr = scratches(Math.min(9, 1 + Math.ceil(k / 2)) + Math.round(wreck * 40), rng);
    if (wreck) {
      var cx = between(r, 170, 330), cy = between(r, 260, 420), rw = 170 + wreck * 230, rh = 210 + wreck * 280;
      out.rub = { opacity: f1(0.4 + wreck * 0.38), mask: 'radial-gradient(' + f1(rw / W * 100) + '% ' + f1(rh / H * 100) + '% at ' + f1(cx / W * 100) + '% ' + f1(cy / H * 100) + '%,#000 35%,transparent)',
        body: '<rect width="' + W + '" height="' + H + '" filter="url(#mw-rub)" transform="rotate(' + f1(between(r, -25, 25)) + ' 250 350)"/>' };
      out.dark = '<ellipse cx="' + f1(cx + between(r, -40, 40)) + '" cy="' + f1(cy + between(r, -30, 60)) + '" rx="' + f1(rw * 0.55) + '" ry="' + f1(rh * 0.4) + '" fill="#2a2a2e" opacity="' + f1(0.12 + wreck * 0.22) + '" filter="url(#mw-soft)"/>';
      for (var q = 0, nq = Math.round(20 + wreck * 70); q < nq; q++) {
        var a2 = r() * 6.283, d2 = Math.sqrt(r()), sx = cx + Math.cos(a2) * rw * 0.8 * d2, sy = cy + Math.sin(a2) * rh * 0.8 * d2, sz = between(r, 1.5, 5.5), hue = Math.floor(r() * 360);
        var p = function (x, y) { return f1(sx + x * sz) + ' ' + f1(sy + y * sz); };
        out.spark += '<path d="M' + p(0, -2) + ' L' + p(0.4, 0) + ' L' + p(0, 2) + ' L' + p(-0.4, 0) + 'Z M' + p(-2, 0) + ' L' + p(0, -0.4) + ' L' + p(2, 0) + ' L' + p(0, 0.4) + 'Z" fill="hsl(' + hue + ',90%,75%)" opacity="' + f1(between(r, 0.5, 1)) + '"/>';
      }
    }
    if (n >= 1.5) out.crease = global.MosjesCreases(n, rng('surface'));   // 8.5 and lower: our creases, same seed as v3
    return out;
  }
  /* Print = ink flaws: roller lines (colour-dodge, patchy, never on the black frame), specks, a washed-out patch from 6,
     a colour ghost from 3; at 4 and lower the colour washes out a little plus neutral grey grime. */
  function ink(n, rng) {
    var out = { dark: '', lit: '', fade: '', grime: '', dodge: '', ghost: 0 };
    if (!n) return out;
    var r = rng('ink'), lines = Math.min(3, Math.ceil(n / 3)), vertical = r() < 0.7;
    for (var i = 0; i < lines; i++) {
      var p = vertical ? between(r, 60, W - 60) : between(r, 80, H - 80), w = between(r, 2, 3.5 + n * 0.3);
      var g = '#' + ['3a', '48', '56', '64'][Math.min(3, Math.floor(n / 2.5))].repeat(3);
      out.dodge += (vertical ? '<rect x="' + f1(p) + '" y="0" width="' + f1(w) + '" height="' + H + '"' : '<rect x="0" y="' + f1(p) + '" width="' + W + '" height="' + f1(w) + '"') +
        ' fill="' + g + '" mask="url(#mw-rl' + (vertical ? 'V' : 'H') + ')" filter="url(#mw-soft1)"/>';
    }
    for (var j = 0, specks = Math.round(n * 5); j < specks; j++) {
      var cx = between(r, 30, W - 30), cy = between(r, 30, H - 30), rad = between(r, 0.6, 1.4 + n * 0.12);
      if (r() < 0.6) out.dark += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(rad) + '" fill="#000" opacity="' + f1(between(r, 0.4, 0.8)) + '"/>';
      else out.lit += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + f1(rad * 0.8) + '" fill="#fff" opacity="' + f1(between(r, 0.35, 0.7)) + '"/>';
    }
    if (n >= 4) out.fade = '<rect x="' + f1(between(r, -60, 220)) + '" y="' + f1(between(r, -40, 360)) + '" width="' + (240 + n * 22) + '" height="' + (280 + n * 24) + '" fill="#808080" filter="url(#mw-fade)" opacity="' + f1(Math.min(1, 0.55 + (n - 4) * 0.1)) + '"/>';
    var age = Math.max(0, (n - 5.5) / 3.5);
    if (age) {
      out.fade += '<rect x="22" y="22" width="456" height="656" fill="#808080" opacity="' + f1(age * 0.35) + '"/>';
      out.grime = '<rect width="' + W + '" height="' + H + '" filter="url(#mw-grime)" opacity="' + f1(0.25 + age * 0.6) + '"/>';
    }
    out.ghost = n >= 7 ? f1(0.6 + (n - 7) * 0.5) : 0;
    return out;
  }

  M.surface = surface;
  M.ink = ink;
})(window);
