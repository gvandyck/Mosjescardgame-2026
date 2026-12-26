/* Makes js/app/hand-fonts.js: three free handwriting fonts as SVG pen paths, for the autograph on a slab
   (js/app/autograph.js). Paths, not web fonts: the exact size of a name is known at once, and nothing loads late.
   The font packages are not in this repo. In an empty folder: npm i opentype.js wawoff2 @fontsource/mr-dafoe
   @fontsource/mrs-saint-delafield @fontsource/rock-salt
   Then: node prototypes/bench-v2/tools/make-hand-fonts.cjs <that folder>
   Units: capitals are 132 high, as in js/app/hand-name.js; y goes down and the baseline is 0. */
const fs = require('fs'), path = require('path');
const from = path.resolve(process.argv[2] || '.');
const need = (n) => require(require.resolve(n, { paths: [from] }));
const opentype = need('opentype.js'), wawoff2 = need('wawoff2');
const CAP = 132;
const FONTS = { brush: 'mr-dafoe', quill: 'mrs-saint-delafield', marker: 'rock-salt' };
const chars = [];
for (let c = 33; c < 127; c++) chars.push(c);
for (let c = 192; c < 256; c++) if (c !== 215 && c !== 247) chars.push(c);
chars.push(0x2019);

/* Every point relative to the one before, so a letter moves by its start alone. */
function relative(cmds, k) {
  let x = 0, y = 0, sx = 0, sy = 0, out = '', last = '';
  const r = (v) => Math.round(v * k);
  const pair = (px, py) => [r(px) - x, r(py) - y];
  const put = (c, nums) => { out += (c === last && c !== 'm' ? ' ' : c) + nums.join(' '); last = c; };
  for (const c of cmds) {
    if (c.type === 'Z') { out += 'z'; last = 'z'; x = sx; y = sy; continue; }
    const pts = [];
    if (c.type === 'C') pts.push(...pair(c.x1, c.y1), ...pair(c.x2, c.y2));
    if (c.type === 'Q') pts.push(...pair(c.x1, c.y1));
    pts.push(...pair(c.x, c.y));
    if (c.type === 'L' && !pts[0] && !pts[1]) continue;
    put(c.type.toLowerCase(), pts);
    x = r(c.x); y = r(c.y);
    if (c.type === 'M') { sx = x; sy = y; }
  }
  return out.replace(/ -/g, '-');
}

/* A rough marker letter has hundreds of tiny curves: draw it as short lines and drop every point nobody can see. */
function simpler(cmds, tol) {
  const out = []; let ring = [], x = 0, y = 0;
  const far = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy); return n ? Math.abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / n : Math.hypot(p[0] - a[0], p[1] - a[1]); };
  const thin = (l) => {
    if (l.length < 3) return l;
    let at = 0, most = 0;
    for (let i = 1; i < l.length - 1; i++) { const d = far(l[i], l[0], l[l.length - 1]); if (d > most) { most = d; at = i; } }
    return most <= tol ? [l[0], l[l.length - 1]] : thin(l.slice(0, at + 1)).slice(0, -1).concat(thin(l.slice(at)));
  };
  const end = () => { if (ring.length) { thin(ring).forEach((p, i) => out.push({ type: i ? 'L' : 'M', x: p[0], y: p[1] })); out.push({ type: 'Z' }); } ring = []; };
  for (const c of cmds) {
    if (c.type === 'M' || c.type === 'Z') end();   // some fonts leave the Z out
    if (c.type === 'Z') continue;
    const from = [x, y], n = c.type === 'C' || c.type === 'Q' ? 6 : 1;
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      ring.push(n === 1 ? [c.x, c.y] : c.type === 'Q' ? [u * u * from[0] + 2 * u * t * c.x1 + t * t * c.x, u * u * from[1] + 2 * u * t * c.y1 + t * t * c.y]
        : [u ** 3 * from[0] + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, u ** 3 * from[1] + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y]);
    }
    x = c.x; y = c.y;
  }
  end();
  return out;
}

(async () => {
  const all = {};
  for (const [id, name] of Object.entries(FONTS)) {
    const file = path.join(from, 'node_modules/@fontsource', name, 'files', name + '-latin-400-normal.woff2');
    const bytes = Buffer.from(await wawoff2.decompress(fs.readFileSync(file)));
    const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const box = font.charToGlyph('H').getBoundingBox(), k = CAP / (box.y2 - box.y1);
    const glyphs = {}, kern = {};
    for (const code of chars) {
      const ch = String.fromCharCode(code), g = font.charToGlyph(ch);
      if (!g || g.index === 0) continue;
      const p = g.getPath(0, 0, font.unitsPerEm), b = p.getBoundingBox();
      glyphs[ch] = [Math.round(g.advanceWidth * k), Math.floor(b.x1 * k), Math.floor(b.y1 * k), Math.ceil(b.x2 * k), Math.ceil(b.y2 * k), relative(id === 'marker' ? simpler(p.commands, .7 / k) : p.commands, k)];
    }
    const letters = Object.keys(glyphs).filter((c) => /[A-Za-z]/.test(c));
    for (const a of letters) for (const c of letters) {
      const v = Math.round(font.getKerningValue(font.charToGlyph(a), font.charToGlyph(c)) * k);
      if (Math.abs(v) > 1) kern[a + c] = v;
    }
    all[id] = { space: Math.round(font.charToGlyph(' ').advanceWidth * k), kern, glyphs };
    console.log(id, Object.keys(glyphs).length, 'letters', Object.keys(kern).length, 'pairs', JSON.stringify(all[id]).length, 'bytes');
  }
  fs.writeFileSync(path.join(__dirname, '../js/app/hand-fonts.js'),
    '/* Bench v2: three handwriting fonts as pen paths. GENERATED by tools/make-hand-fonts.cjs; do not edit.\n' +
    '   brush = Mr Dafoe, quill = Mrs Saint Delafield (both (c) Alejandro Paul, sudtipos.com, SIL Open Font License 1.1),\n' +
    '   marker = Rock Salt ((c) Font Diner, Apache License 2.0). Licence texts: assets/fonts/hand-fonts-licences.txt.\n' +
    '   MosjesHandFonts[id] = { space, kern { pair: x }, glyphs { letter: [advance, x0, y0, x1, y1, path] } } */\n' +
    '(function (g) { g.MosjesHandFonts = ' + JSON.stringify(all) + '; })(typeof window !== \'undefined\' ? window : globalThis);\n');
})();
