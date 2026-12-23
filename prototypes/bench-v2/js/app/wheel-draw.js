/* Bench v2 Daily spin: the drawing, as SVG (Gandalf picked "Sci-fi Home" on 23 Dec 2026; the prototype is the claude.ai artifact
   "Daily spin double wheel", tab Sci-fi Home). Only this style. Slices: rounded graphite with a gap and a soft tint; blue = coins,
   pink = packs, gold/bronze = Duure, violet = Confetti and Wavey, red = Fuzzy; BONUS, 100k and both POTs are filled.
   The look and the labels; the rules are in wheel-rules.js. window.MosjesWheelDraw: outer(labels, left), inner(left), shutter(),
   light(seg, r). Coordinates: a 1000-unit square centred on 0,0; the top of the wheel is at -y (0 degrees). */
(function (global) {
  'use strict';
  const RAD = Math.PI / 180;
  const R = () => global.MosjesWheelRules;
  /* Ring radii and the gap between slices (units). */
  const OUTER = { r0: 296, r1: 484, mid: 386, gap: 20 }, INNER = { r0: 66, r1: 246, gap: 16 };
  /* Slice colours (the prototype's, hex: mosjes-ui.css has no graphite or violet token). Full = a solid slice. */
  const FILL = { c150: '#8f8aa8', c250: '#62a0ff', c500: '#9cc4ff', pack3: '#ff5fc4', pack5: '#ff8fd6', duure2: '#ffd36e', confetti: '#c58bff',
    bonus: '#f6f4fb', pot: '#ffd36e', k50: '#62a0ff', k100: '#f6f4fb', duure100: '#ffd36e', duure50: '#e29a5c', fuzzy10: '#ff5a6e', wavey10: '#c58bff' };
  const FULL = ['bonus', 'pot', 'k100'];
  const INK = { bonus: '#0d0b14', k100: '#0d0b14', pot: '#0d0b14', duure2: '#ffe6a8', duure50: '#ffd9b8', duure100: '#ffe6a8' };
  const RAIN = '<linearGradient id="wGRain" gradientUnits="userSpaceOnUse" x1="-240" y1="-240" x2="240" y2="240"><stop stop-color="#ff5fc4"/><stop offset=".25" stop-color="#ffd36e"/><stop offset=".5" stop-color="#6dffc9"/><stop offset=".75" stop-color="#62a0ff"/><stop offset="1" stop-color="#c58bff"/></linearGradient>' +
    '<pattern id="wScales" width="44" height="22" patternUnits="userSpaceOnUse">' + [[0, 0], [44, 0], [22, 11], [0, 22], [44, 22], [22, 33]].map(([x, y]) => [21, 14, 7].map((r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#000" stroke="#fff" stroke-width="2.2"/>').join('')).join('') + '</pattern>' +
    '<mask id="wMScales"><rect x="-250" y="-250" width="500" height="500" fill="url(#wScales)"/></mask>';
  const xy = (r, d) => [(r * Math.sin(d * RAD)).toFixed(2), (-r * Math.cos(d * RAD)).toFixed(2)].join(' ');
  /* A ring piece from r0 to r1; gap = the same open space (units) on both sides, at every radius. */
  function piece(from, to, r0, r1, gap) {
    const a = from * 3.6, b = to * 3.6, g1 = gap / r1 / RAD / 2, g0 = r0 ? gap / r0 / RAD / 2 : 0, big = b - a > 180 ? 1 : 0;
    return 'M' + xy(r1, a + g1) + 'A' + r1 + ' ' + r1 + ' 0 ' + big + ' 1 ' + xy(r1, b - g1) + 'L' + xy(r0, b - g0) + (r0 ? 'A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + xy(r0, a + g0) : '') + 'Z';
  }
  /* The word on a slice, upright. left (the pointer on the left, desktop): every word turns the same way, starting at the rim. */
  function word(seg, p, r, len, max, ink, left) {
    const arc = seg.size * 3.6 * RAD * r * .84, lines = !left && p.two ? p.two : [p.l];
    const w = (t) => t.length * .64, wide = Math.max(...lines.map(w));
    let size = Math.min(max, arc / wide, len / lines.length / 1.05), turn = 0, rows = lines;
    if (left || size < max * .5) { rows = [p.l]; size = Math.min(max, len / w(p.l), arc * .92); turn = left ? 90 : -90; }
    const t = (dx, col) => rows.map((s, i) => '<text x="' + dx + '" y="' + ((i - (rows.length - 1) / 2) * size * 1.02).toFixed(1) + '" font-size="' + size.toFixed(1) + '" fill="' + col + '" dy=".36em">' + s + '</text>').join('');
    return '<g transform="rotate(' + ((seg.from + seg.to) / 2 * 3.6) + ') translate(0 ' + -r + ') rotate(' + turn + ')" font-family="Sora,sans-serif" font-weight="800" text-anchor="middle">' + t(0, ink) + '</g>';
  }
  /* The slices of one wheel. labels: draw the words (not for the 1% POT, which is the gold slice alone). */
  function disc(inner, left, labels) {
    const L = inner ? INNER : OUTER, segs = R().segments(inner ? 'inner' : 'outer'), prizes = inner ? R().INNER_PRIZES : R().PRIZES;
    let out = '';
    for (const s of segs) {
      const f = FILL[s.id], full = FULL.indexOf(s.id) >= 0;
      const d = piece(s.from, s.to, L.r0 + 5, L.r1 - 5, s.size < 2 ? 15 : L.gap - (inner ? 4 : 0));
      const round = ' stroke-width="10" stroke-linejoin="round"';
      out += '<path d="' + d + '" fill="' + (full ? f : '#2d2a37') + '" stroke="' + (full ? f : '#2d2a37') + '"' + round + '/>';
      if (!full) out += '<path d="' + d + '" fill="' + f + '" stroke="' + f + '"' + round + ' opacity=".3"/>';
      if (s.id === 'wavey10') out += '<path d="' + d + '" fill="url(#wGRain)" mask="url(#wMScales)" opacity=".6"/>';
    }
    if (labels) {
      for (const s of segs) {
        if (s.size < 2) continue;
        const p = prizes.find((x) => x.id === s.id);
        const txt = p.label === 'BONUS' ? { l: 'BONUS' } : { l: p.label, two: twoLines(p.label) };
        out += inner ? word(s, txt, left ? 158 : 178, left ? 150 : 96, 46, INK[s.id] || '#fff', left)
          : word(s, txt, OUTER.mid + (left ? 0 : 6), 146, 66, INK[s.id] || '#fff', left);
      }
    }
    return out;
  }
  /* "3 Packs" → ['3', 'Packs']; "50 Duure" → ['50', 'Duure']; a single word stays one line. */
  const twoLines = (label) => (/^\d+ \S+$/.test(label) ? label.split(' ') : [label]);
  const svg = (body, cls) => '<svg viewBox="-500 -500 1000 1000"' + (cls ? ' class="' + cls + '"' : '') + ' focusable="false">' + body + '</svg>';

  /* The outer wheel (its own svg). labels: the words; left: the pointer is on the left (desktop). */
  const outer = (labels, left) => svg('<defs>' + RAIN + '</defs>' + disc(false, left, labels));
  /* The inner wheel: only made at BONUS (it is a surprise before that: no text in the page). */
  const inner = (left) => svg('<defs>' + RAIN + '</defs>' + disc(true, left, true));
  /* The shutter: eight dark blades over the middle, and the word BONUS on the lock. */
  const shutter = () => {
    let g = '';
    ['#34202e', '#2e2131', '#262338', '#212640', '#212640', '#262338', '#2e2131', '#34202e'].forEach((c, i) => {
      g += '<g transform="rotate(' + i * 45 + ')"><path class="blade" d="M0 0L-112 -270L112 -270Z" fill="' + c + '"/></g>';
    });
    return svg('<defs><clipPath id="wIris"><circle r="256"/></clipPath></defs><g clip-path="url(#wIris)">' + g + '</g><g class="lock"><circle r="118" fill="#1c1a24"/>' +
      '<text y="18" text-anchor="middle" font-family="Sora,sans-serif" font-weight="800" font-size="50" fill="#f6f4fb">BONUS</text></g>', 'wshutter');
  };
  /* Lights the winning slice: everything else goes dark (the same look as the prototype's light()). */
  const light = (seg, r) => '<path d="' + piece(seg.to, seg.from + 100, 0, r, 0) + '" fill="rgba(8,6,14,.68)"/>';

  global.MosjesWheelDraw = { outer, inner, shutter, light, piece, FILL, INK };
})(window);
