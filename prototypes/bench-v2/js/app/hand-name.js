/* Any player's name as a quick pen autograph, in the same hand as "Obby House". No font: every letter is a pen path.
   Units: baseline y=0, up is positive, small letters 10 high, capitals 22. Points are [x, y]; a point written twice makes
   a sharp turn. MosjesHand.name(text) → { d, box: { x, y, w, h } } (an SVG path and its viewBox), or null when no letter
   of the name can be drawn. */
(function (g) {
  'use strict';
  const P = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
  /* small letters: [advance, joined stroke, ...loose strokes] */
  const LOWER = {
    a: [10, '6.5,8 4.5,10 2,8 1,3.5 2.2,.2 4.5,1 6.2,4.5 7.4,10 7.4,10 6.4,4 6.6,.6 8,0 10,2.5'],
    b: [9.4, '.5,3 3,9 5.5,17 6,22 4.6,21 3.6,15 2.4,6 2,1 2,1 3,5 5.4,8.4 7,7 6.4,2 4,0 2.4,1.6 4,4 7,4 9.4,5'],
    c: [8.4, '6.8,8 6,10 3.8,9.6 2,6.4 1.4,2.6 2.6,.2 4.8,0 6.6,1.2 8.4,3'],
    d: [10.4, '6.5,8 4.5,10 2,8 1,3.5 2.2,.2 4.5,1 6.5,5 8.6,14 10,22 10,22 8,13 6.6,4 6.8,.6 8.2,0 10.4,2.5'],
    e: [7.8, '1,3.4 4,4.6 6.4,6.8 6.4,9.2 4.8,10 2.8,8.4 1.6,5 1.6,2 3,0 5.4,.4 7.8,2.8'],
    f: [7.4, '.5,3 3.5,9 6,16 7,21 5.8,22 4.6,19 3.8,10 3,0 2,-7 .8,-10 .4,-8 1.6,-3 3.2,1 4.8,3 7.4,4'],
    g: [10, '6.5,8 4.5,10 2,8 1,3.5 2.2,.2 4.5,1 6.2,4.5 7.4,10 7.4,10 6.2,3 5,-5 3,-9.6 1,-9 1.4,-6.5 4.5,-3 7.5,0 10,2.5'],
    h: [9.8, '.5,3 3.5,10 6,18 6,22 4.8,21 3.8,16 2.6,7 1.4,0 1.4,0 2.8,5 5,9.4 6.8,9 6.6,6 5.6,2 6.2,.2 7.6,0 9.8,2.5'],
    i: [6.2, '.5,3 2.4,7 3.8,10 3.8,10 2.8,6 2.2,2 2.8,.2 4.2,0 6.2,2.5', '4.8,13.6 5.2,14.4'],
    j: [6.2, '.5,3 2.4,7 3.8,10 3.8,10 3,4 2,-4 .6,-8.6 -1.2,-9.6 -1,-7 1.8,-3 4,0 6.2,2.5', '4.8,13.6 5.2,14.4'],
    k: [9.4, '.5,3 3.5,10 6,18 6,22 4.8,21 3.8,16 2.6,7 1.4,0 1.4,0 2.8,5 5,8.8 7,9 6.8,6.8 4.6,5.2 3.4,5 3.4,5 5.2,4 6,1.2 7.2,0 9.4,2.5'],
    l: [7.2, '.5,3 3.5,10 6,18 6,22 4.8,21.4 3.6,16 2.6,7 2.4,2 3.4,0 5,.4 7.2,3'],
    m: [12.6, '.5,5 2.2,9.6 3.2,9 2.8,6 1.8,0 1.8,0 3,5 5,9.4 6.2,9 6,6 5,0 5,0 6.2,5 8.2,9.4 9.4,9 9.2,6 8.4,2 9,0 10.4,0 12.6,2.5'],
    n: [9.6, '.5,5 2.2,9.6 3.2,9 2.8,6 1.8,0 1.8,0 3,5 5,9.4 6.4,9 6.2,6 5.4,2 6,0 7.4,0 9.6,2.5'],
    o: [9.2, '6,9.6 3.8,10 2,8 1.2,4 2,.8 3.8,0 5.8,1.4 6.8,4.6 6.6,8.4 5.4,10 4.4,8.6 5,6.4 7,5.8 9.2,6'],
    p: [9.6, '.5,3 2.6,8 4,11 4,11 2.8,4 1.4,-4 .4,-10 .4,-10 1.6,-3 3,5 4.4,8.8 6.4,9.8 7.6,8 7,4 5,1 3,1.2 5,0 7.2,.6 9.6,2.8'],
    q: [10.2, '6.5,8 4.5,10 2,8 1,3.5 2.2,.2 4.5,1 6.2,4.5 7.4,10 7.4,10 6,2 5,-5 4.8,-9 6,-10 7.2,-6 6.8,-2 8,0 10.2,2.5'],
    r: [9, '.5,3 2.6,8 3.6,10.8 3.6,10.8 4.4,9 6,9.2 7.4,9.4 6.6,6 5.8,2 6.4,.2 7.6,0 9,2'],
    s: [8.2, '.5,3 2.8,7 4.4,10.8 4.4,10.8 5.4,7 6,3.6 5,.8 3,0 1.6,1 3.4,1.4 5.8,1 8.2,3'],
    t: [7.2, '.5,3 2.6,8 4.6,15 5.4,19 5.4,19 4,12 2.6,5 2.4,1.4 3.4,0 5,.4 7.2,3', '1.8,12.6 7.8,14'],
    u: [9.6, '.5,3 2.4,8 3.2,10 3.2,10 2.2,5 1.8,1.4 3,0 4.8,1.4 6.4,5 7.8,10 7.8,10 6.8,5 6.4,1.4 7.4,0 9.6,2.5'],
    v: [9.8, '.5,5 2,9.6 3.2,9 2.8,5 2.4,1.4 3.4,0 5,1.6 6.6,6 7,10 7,10 7.2,7.4 8.4,6.4 9.8,7'],
    w: [13, '.5,3 2.4,8 3,10 3,10 2,5 1.6,1.4 2.8,0 4.6,2 6,7 6.4,9 6.4,9 5.6,4 5.8,1 7,0 8.8,2 10,6 10.4,10 10.4,10 10.6,7.4 11.8,6.4 13,7'],
    x: [8.8, '.5,5 2.4,9.6 3.8,8 4.6,5 5.4,2 6.6,0 8.8,2.5', '8,10 5.6,7 4,4 2,.6 .8,0'],
    y: [10, '.5,5 2,9.6 3.2,9 2.6,5 2.2,1.4 3.4,0 5.2,2 6.8,7 7.6,10 7.6,10 6.4,3 5,-5 3,-9.6 1,-9 1.4,-6.5 4.5,-3 7.5,0 10,2.5'],
    z: [8.4, '.5,6 2.4,9.8 4.4,9 6.4,9.8 6.4,9.8 4,5 1.6,0 1.6,0 3.6,1 5,0 5.4,-4 3.6,-9 1.4,-9 1.8,-6 5,-2 8.4,1.5'],
  };
  /* capitals: [advance, 1 when the last stroke runs on into the next small letter, ...strokes] */
  const UPPER = {
    A: [13, 1, '3.6,8 12,9.4', '0,1 3,6 8,17 11,22 11,22 10.4,14 10,6 10.4,1 11.6,0 13,2.5'],
    B: [11.4, 0, '4.6,20 3.8,12 2,0', '1,17 3,21 7,22 10,21 9.6,17 6.4,13 3.4,12 7,12.4 9.6,10 9,5 6,1.2 2.8,.2 1,1.6'],
    C: [12.4, 1, '11,18 10.4,21.4 7.6,22 4.4,18 2,11 2,4 4,.4 7,0 10,2 12.4,4.6'],
    D: [13.4, 0, '4.6,21 4,13 2.6,3 1,0 2,.8 5,.4 9,2 12,7 12.6,14 11,20 7,22 3,20.6 1.4,17.4 2.6,15.6'],
    E: [11.4, 1, '10,19 8.4,22 5.4,21 3.8,17 5,13.4 8,13 8,13 4.4,12 2,8 1.6,3 3.6,.2 7,0 9.4,1.8 11.4,4'],
    F: [11, 0, '3.6,11 9.6,11.8', '1.6,17 3,21 6,22 9,20.6 13,21.6', '8,20.6 7,13 5.4,4 3,.4 1,.6 1.4,3'],
    G: [13, 1, '10.6,19 9.6,22 6.6,21 3.8,16 2,9 2.4,3 4.6,.2 7.4,.8 9.6,5 10.8,10 10.8,10 9,2 7.4,-5 4.6,-9.4 2.4,-8 3.6,-5 8,-1 13,2.5'],
    H: [13.6, 1, '1,19 3,22 5,21 4.6,16 3,6 2,0', '3.4,10 7,12.4 11,11.8', '12.4,22 10.8,13 9.6,4 10,.6 11.4,0 13.6,2.5'],
    I: [9.6, 0, '4,19 6,21.6 9,22 11.4,21', '9,21 7,13 5,4 3,.4 1.2,.8 1.4,3.4 3,4'],
    J: [10.6, 1, '3,19 6,22 10,22 12,21', '9,21.4 8,13 6,3 3.6,-5 1.4,-9 -.4,-8 .2,-5 4,-1 10.6,3'],
    K: [12.8, 1, '1,19 3,22 5,21 4.6,16 3,6 2,0', '12,22 8,16 4,11 4,11 7,10 8.2,5 9.2,1 10.8,0 12.8,2.5'],
    L: [12.2, 1, '10,19 9,22 6.8,21 5.8,16 4.4,7 2.6,2 1,1 1.6,3 4,2.6 7,.4 9.6,.2 12.2,3'],
    M: [16.8, 1, '0,1 3,6 6,16 7.4,22 7.4,22 7.6,14 8.2,6 8.2,6 11,15 14,22 14,22 13.6,13 13,5 13.6,1 15,0 16.8,2.5'],
    N: [14, 0, '0,1 3,7 5.6,17 6.6,22 6.6,22 8,13 10,4 11,0 11,0 12.4,8 14,17 16,21'],
    O: [12.4, 0, '8,21.6 5,19 2.4,12 2,5 4,1 6.6,.6 9.4,4 11.4,11 11.4,18 9.4,22 7,21 6.4,17 8.6,14 12,14.6'],
    P: [10.6, 0, '4.8,20 4,12 2,0', '1,17 3.4,21.4 8,22 11,20 10.6,15.4 7.4,12 3.6,11.6'],
    Q: [13, 1, '8,21.6 5,19 2.4,12 2,5 4,1 6.6,.6 9.4,4 11.4,11 11.4,18 9.4,22 7,21 6,18', '6,5 8,2 10,-1 13,1'],
    R: [13, 1, '4.8,20 4,12 2,0', '1,17 3.4,21.4 8,22 10.6,20 10,16 7,13 4.4,12 4.4,12 6.6,10 8,4 9.4,.6 11,0 13,2.5'],
    S: [12, 1, '1,2 4,6 7,13 9.6,19 9.4,22 7.4,21.4 6.6,18 7.4,13 9,8 9,3 6.6,.4 3.4,0 1.4,2 2.4,4 5,2.6 9,2 12,4'],
    T: [10, 0, '1.4,17 3,21 6,22 9,20.6 13.4,21.6', '8.4,20.6 7,13 5,4 2.8,.4 1,.8 1.4,3'],
    U: [13.4, 1, '1,19 3,22 4.4,20 3.8,14 2.4,7 2.4,2 4,0 6.4,1 8.6,6 10.4,13 12,22 12,22 10.4,13 9.4,4 10,.6 11.4,0 13.4,2.5'],
    V: [11.6, 0, '1,19 3,22 4.4,20 4.2,13 4.4,5 5,0 5,0 8,6 11,14 12.4,22 14.6,21'],
    W: [16.4, 0, '1,19 3,22 4.4,20 4,13 3.6,5 4,0 4,0 6.4,6 9,13 9,13 8.8,6 9.4,0 9.4,0 12.4,7 15,15 16.2,22 18,21'],
    X: [12, 0, '2,20 4,22 5.6,19 6.4,12 7.6,4 9,0 11,1', '13,22 10,17 6.6,11 3.4,4 1,0'],
    Y: [12, 1, '1,19 3,22 4.4,20 3.6,14 3,10 4.4,8 7,10 9.4,15 11.6,22 11.6,22 9,11 7,0 5,-7 2.6,-9.6 1,-8 2.4,-5 7,-1 12,3'],
    Z: [12.2, 1, '2,18 4,22 7,21 10.6,22 10.6,22 6,12 2,1 2,1 5,2 7,.4 9.6,0 12.2,3'],
  };
  const OTHER = {
    0: [9.4, '6,16 3,13 1.6,7 2.4,1.4 4.4,0 7,3 8,9 7.4,15 6,16'], 1: [7, '2,12 5.6,16 5.6,16 3,0'], 2: [9.4, '2,13 4.4,16 7.4,14.6 6.6,10 1,0 1,0 5,1.6 8.6,0'],
    3: [9, '2,14 5,16 7,13.6 4,9 4,9 7,7 6.4,2 3,0 1,1.4'], 4: [9.6, '6,16 1.4,5 1.4,5 8.6,5.6', '7,11 5,0'], 5: [9, '8,16 3.6,15.4 2.6,9 2.6,9 5.6,10.4 7.4,7 6,2 3,0 1,1.4'],
    6: [9, '7.6,15.4 4,12 2,6 2.4,1 5,0 7,3 6,7 2.6,6'], 7: [9.4, '2,15 8.6,16 8.6,16 3,0'], 8: [9, '7,13 5,16 3,14 4,10 6.6,6 6,1 3,0 2,3 4,8 7,11 7,13'],
    9: [9, '7,13 4.6,16 2.4,12 3,9 6,9.6 7.4,14 6,6 4,0'], '-': [7, '1,7 6,7.8'], '.': [4, '1.4,0 1.8,.6'], '\'': [3.6, '3,19 1.8,15'], '_': [8, '0,-1 8,-1'], '&': [12, '10,0 3,13 4,18 7,17 5,11 1.6,5 2.4,1 5,0 8,3 10,8'],
  };
  /* only in a text you typed yourself (js/app/sign-layout.js), so the autographs from before 26 Dec keep their look */
  const TYPED = { '!': [6, '5.4,21 2.6,6', '1.2,0 1.6,.6'], '?': [10, '3,17 5,21 9,21 9.4,16 5.4,11 4,6', '2.6,0 3,.6'], ',': [4, '1.8,1 .4,-3.4'], '+': [10, '1,7 8,7.8', '5.2,11.6 3.6,3.4'] };
  /* marks above a letter, drawn at (cx, top) */
  const MARKS = { '́': ['-.6,2 1.4,4.6'], '̀': ['1,2 -1,4.6'], '̈': ['-1.8,3 -1.5,3.5', '1.2,3 1.5,3.5'], '̂': ['-2,2 0,4.4 0,4.4 2,2'], '̃': ['-2,2.4 -.6,3.8 .8,2.6 2.2,4'] };

  function strokes(text, typed) {
    const out = [];
    let x = 0, run = null;   // run = the open stroke the next small letter continues
    const close = () => { if (run) { out.push(run); run = null; } };
    const at = (pts) => pts.map(([px, py]) => [px + x, py]);
    for (const ch of String(text).normalize('NFD')) {
      if (MARKS[ch]) { const top = out.marks || [x - 4, 10]; MARKS[ch].forEach((m) => out.push(P(m).map(([px, py]) => [px + top[0], py + top[1]]))); continue; }
      if (ch === ' ') { close(); x += 7; continue; }
      if (LOWER[ch]) {
        const [w, join, ...loose] = LOWER[ch];
        if (ch === 'c' && run) { run.push([x + .6, 4]); close(); }   // joined, a c reads like an e
        run = (run || []).concat(at(P(join)));
        loose.forEach((s) => out.push(at(P(s))));
        out.marks = [x + w * .52, 10]; x += w; continue;
      }
      close();
      if (UPPER[ch]) {
        const [w, joins, ...list] = UPPER[ch];
        const placed = list.map((s) => at(P(s)));
        if (joins) run = placed.pop();
        placed.forEach((s) => out.push(s));
        out.marks = [x + w * .6, 22]; x += w; continue;
      }
      const more = OTHER[ch] || (typed && TYPED[ch]);
      if (more) { const [w, ...list] = more; list.forEach((s) => out.push(at(P(s)))); x += w; }
    }
    if (!out.length && !run) return null;
    /* the run-out and the dot, like "Obby House" */
    const tail = [[x + 5, 6], [x + 12, 11]];
    if (run) out.push(run.concat(tail)); else out.push([[x - 1, 2], ...tail]);
    out.push([[x + 15, 9], [x + 15.6, 9.2]]);
    return out;
  }

  const px = ([x, y]) => [x * 6 + y * 6 * .34, 200 - y * 6];
  function spline(p) {
    let d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || p[i + 1];
      d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
        (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }

  function name(text, typed) {
    const list = strokes(text, typed);
    if (!list) return null;
    const placed = list.map((s) => s.map(px)), all = [].concat(...placed);
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), pad = 14;
    const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    return { d: placed.map(spline).join(' '), points: all, box: { x: Math.round(x0), y: Math.round(y0), w: Math.round(Math.max(...xs) + pad - x0), h: Math.round(Math.max(...ys) + pad - y0) } };
  }

  /* Where the autograph lies on a slab `sw` wide. sign = { x: 0..1, y: 0..1, r: -1..1 } from the slab. All in px.
     Same pen, angle and middle as "Obby House"; it moves down when a tall letter would reach the label. */
  function place(text, sw, sign) {
    const n = name(text);
    if (!n) return null;
    const o = sign || {}, b = n.box;
    const s = Math.min(.84 / b.w, .0015);
    const r = -28 + (o.r || 0) * 3, a = r * Math.PI / 180;
    const cx = .495 + ((o.x == null ? .5 : o.x) - .5) * .024;
    let cy = .5 + ((o.y == null ? .5 : o.y) - .5) * .02;
    const top = Math.min(...n.points.map(([u, v]) => cy + (u - b.x - b.w / 2) * s * Math.sin(a) + (v - b.y - b.h / 2) * s * Math.cos(a)));
    if (top < .3) cy += .3 - top;
    const base = sw < 140 ? 8.5 : sw < 200 ? 6.6 : sw < 300 ? 5.8 : 5.2;
    return { d: n.d, box: b, left: (cx - b.w * s / 2) * sw, top: (cy - b.h * s / 2) * sw, width: b.w * s * sw, height: b.h * s * sw,
      rotate: r, stroke: base * (.84 / 740) / s };
  }

  const INK = { silver: ['#ffffff', '#c6d0e0', '#fdfeff', '#a3afc5', '#f1f4fc'], gold: ['#fff3c4', '#e6b24a', '#ffe9a0', '#c48d23', '#ffefb0'] };
  /* The whole autograph as an <svg> to lay on a slab (the slab must be position:relative). id must be unique on the page. */
  function svg(text, sw, sign, id, ink) {
    const p = place(text, sw, sign);
    if (!p) return '';
    const stops = INK[ink || 'silver'].map((c, i) => '<stop offset="' + i / 4 + '" stop-color="' + c + '"/>').join('');
    let nib = '';
    for (let i = -4; i <= 4; i++) nib += '<use href="#' + id + 'p" transform="translate(' + (i * .6).toFixed(2) + ' ' + (-i * .75).toFixed(2) + ')"/>';
    const b = p.box, label = String(text).replace(/[&<>"]/g, '');
    return '<svg class="mk" viewBox="' + [b.x, b.y, b.w, b.h].join(' ') + '" role="img" aria-label="Signed by ' + label + '" style="position:absolute;z-index:3;pointer-events:none;overflow:visible;left:' + p.left.toFixed(1) + 'px;top:' + p.top.toFixed(1) +
      'px;width:' + p.width.toFixed(1) + 'px;height:' + p.height.toFixed(1) + 'px;transform:rotate(' + p.rotate.toFixed(1) + 'deg);filter:drop-shadow(0 0 .8px rgba(0,0,0,.85)) drop-shadow(0 1px 2.5px rgba(0,0,0,.6))">' +
      '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + b.x + '" y1="' + b.y + '" x2="' + (b.x + b.w) + '" y2="' + (b.y + b.h) + '">' + stops + '</linearGradient><path id="' + id + 'p" d="' + p.d + '"/></defs>' +
      '<g fill="none" stroke="url(#' + id + ')" stroke-width="' + p.stroke.toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round">' + nib + '</g></svg>';
  }

  const api = { name, place, svg };
  if (typeof module !== 'undefined') module.exports = api; else g.MosjesHand = api;
})(typeof window !== 'undefined' ? window : globalThis);
