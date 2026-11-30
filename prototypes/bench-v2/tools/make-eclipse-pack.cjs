/* Bench v2: writes the three static image layers of the Eclipse booster pack (Gandalf's brief, 29 Nov 2026).
   Run from prototypes/bench-v2: node tools/make-eclipse-pack.cjs
   img/eclipse-art.svg      base foil + the card back's art (two XXL Obby marks, mirrored star pairs, corona + black disc, pinline)
   img/eclipse-crinkle.svg  crinkle: fractalNoise → diffuse lighting (the page blends it soft-light ~35%)
   img/eclipse-top.svg      pillow shading, pinch bands, creases, crimps
   The text, the pill (from data/packs.json) and the sheen are HTML on top (js/eclipse/face.js), so they stay config-driven.
   Static images are drawn once and cached by the browser: the rip only re-clips them, it never repaints a filter. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const W = 300, H = 520, CRIMP = H * 0.082;
const INDIGO = '#6B74FF';

// The Obby mark, taken from our card back (img/card-back.svg, path #mk901, centred at 338,486.5).
const back = fs.readFileSync(path.join(ROOT, 'img/card-back.svg'), 'utf8');
const mark = back.match(/<path id="mk901" fill-rule="evenodd" d="([^"]+)"/)[1];

// Seeded random, so the stars and creases are the same every build.
let seed = 20261129;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const f = (n) => Math.round(n * 100) / 100;

function art() {
  const markAt = (x, y, rot) => '<use href="#mk" transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(0.3) translate(-338 -486.5)" fill="' + INDIGO + '" fill-opacity=".16"/>';
  let stars = '';
  for (let i = 0; i < 34; i++) {   // mirrored pairs: every star has a twin through the pack's centre
    const x = 10 + rnd() * (W - 20), y = CRIMP + 8 + rnd() * (H - 2 * CRIMP - 16), r = 0.45 + rnd() * 0.75, o = 0.25 + rnd() * 0.5;
    stars += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="#fff" opacity="' + f(o) + '"/>' +
      '<circle cx="' + f(W - x) + '" cy="' + f(H - y) + '" r="' + f(r) + '" fill="#fff" opacity="' + f(o) + '"/>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
    '<defs><path id="mk" fill-rule="evenodd" d="' + mark + '"/>' +
    '<linearGradient id="base" gradientTransform="rotate(80 .5 .5)"><stop offset="0" stop-color="#11111d"/><stop offset=".45" stop-color="#060609"/><stop offset="1" stop-color="#0c0c16"/></linearGradient>' +
    '<radialGradient id="cor" cx="150" cy="200" r="118" gradientUnits="userSpaceOnUse"><stop offset=".58" stop-color="#c9ccff" stop-opacity="0"/>' +
      '<stop offset=".63" stop-color="#e4e6ff" stop-opacity=".75"/><stop offset=".7" stop-color="#c9ccff" stop-opacity=".35"/>' +
      '<stop offset=".84" stop-color="' + INDIGO + '" stop-opacity=".12"/><stop offset="1" stop-color="' + INDIGO + '" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#base)"/>' +
    markAt(98, 182, 0) + markAt(202, 338, 180) + stars +
    '<circle cx="150" cy="200" r="118" fill="url(#cor)"/><circle cx="150" cy="200" r="73" fill="#030305"/>' +
    '<circle cx="150" cy="200" r="73" fill="none" stroke="#e4e6ff" stroke-opacity=".5" stroke-width=".6"/>' +
    '<rect x="9.5" y="' + f(CRIMP + 7) + '" width="281" height="' + f(H - 2 * CRIMP - 14) + '" rx="7" fill="none" stroke="' + INDIGO + '" stroke-opacity=".7" stroke-width=".7"/>' +
    '</svg>\n';
}

function crinkle() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
    '<filter id="cr" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.014 0.022" numOctaves="4" seed="7" result="n"/>' +
    '<feDiffuseLighting in="n" surfaceScale="4" diffuseConstant="1.1" lighting-color="#fff"><feDistantLight azimuth="235" elevation="38"/></feDiffuseLighting></filter>' +
    '<rect width="' + W + '" height="' + H + '" filter="url(#cr)"/></svg>\n';
}

function top() {
  // Pillow: the long edges ~55% black, fading by 22% in; a faint light band down the middle.
  let s = '<defs><linearGradient id="pil"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".22" stop-color="#000" stop-opacity="0"/>' +
    '<stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>' +
    '<linearGradient id="band"><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="pinchT" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="pinchB" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>' +
    '<linearGradient id="gun"><stop offset="0" stop-color="#2a2b3d"/><stop offset=".5" stop-color="#5a5e86"/><stop offset="1" stop-color="#2a2b3d"/></linearGradient>';
  // Crimp ridges: stripes 1–3px wide, light and dark in turn.
  let ridges = '', x = 0, light = true;
  while (x < W) { const w = 1 + Math.floor(rnd() * 3); ridges += '<rect x="' + x + '" width="' + w + '" height="' + f(CRIMP) + '" fill="' + (light ? '#fff' : '#000') + '" fill-opacity="' + (light ? '.13' : '.28') + '"/>'; x += w; light = !light; }
  s += '<g id="crimp"><rect width="' + W + '" height="' + f(CRIMP) + '" fill="url(#gun)"/>' + ridges;
  for (let i = 1; i <= 4; i++) s += '<rect y="' + f(CRIMP * i / 5) + '" width="' + W + '" height=".5" fill="#fff" fill-opacity=".07"/>';   // press lines
  s += '<rect y="' + f(CRIMP - 2) + '" width="' + W + '" height="2" fill="#07070c" fill-opacity=".85"/></g></defs>';   // the 2px seal line on the inner edge
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#pil)"/><rect width="' + W + '" height="' + H + '" fill="url(#band)"/>';
  s += '<rect y="' + f(CRIMP) + '" width="' + W + '" height="16" fill="url(#pinchT)"/><rect y="' + f(H - CRIMP - 16) + '" width="' + W + '" height="16" fill="url(#pinchB)"/>';
  // Creases: ~15 short thin lines fanning out of each crimp (black 35% + a white 22% copy 1px lower).
  let dark = '', lite = '';
  [[CRIMP, 1], [H - CRIMP, -1]].forEach(([y0, dir]) => {
    for (let i = 0; i < 15; i++) {
      const x0 = 8 + (W - 16) * (i + rnd() * 0.8) / 15, len = 8 + rnd() * 20, ang = (x0 - W / 2) / (W / 2) * 0.5 + (rnd() - 0.5) * 0.5;
      const x1 = x0 + Math.sin(ang) * len, y1 = y0 + dir * Math.cos(ang) * len;
      const d = 'M' + f(x0) + ' ' + f(y0) + 'L' + f(x1) + ' ' + f(y1);
      dark += d; lite += 'M' + f(x0) + ' ' + f(y0 + 1) + 'L' + f(x1) + ' ' + f(y1 + 1);
    }
  });
  s += '<path d="' + lite + '" stroke="#fff" stroke-opacity=".22" stroke-width=".6" stroke-linecap="round" fill="none"/>' +
    '<path d="' + dark + '" stroke="#000" stroke-opacity=".35" stroke-width=".6" stroke-linecap="round" fill="none"/>';
  s += '<use href="#crimp"/><use href="#crimp" transform="translate(0 ' + H + ') scale(1 -1)"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + s + '</svg>\n';
}

const out = { 'eclipse-art.svg': art(), 'eclipse-crinkle.svg': crinkle(), 'eclipse-top.svg': top() };
Object.keys(out).forEach((k) => { fs.writeFileSync(path.join(ROOT, 'img', k), out[k]); console.log('wrote img/' + k + ' (' + out[k].length + ' bytes)'); });
