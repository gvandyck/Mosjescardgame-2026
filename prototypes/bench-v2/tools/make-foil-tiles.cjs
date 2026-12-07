// Confetti and Wavey pattern tiles as ready-made pictures (7 Dec 2026: on a phone the card went blank under a finger,
// because the vector tile was redrawn, and the glow layer blurred live, in every frame of the moving light).
// Draws img/card/{obby-confetti,wavey}.svg to:
//   <name>.png      the sharp tile (the .pat-base patches)
//   <name>-lit.png  what the light shows: the glow (opacity .9, blur(.12em) brightness(1.6)) with the sharp tile
//                   (opacity .85) screened on top, in one picture, so one layer does the work of two.
// The blur wraps around the edges, so the tile still repeats seamlessly. Run after changing an .svg:
//   wavey-label.png  the Wavey slab label's wave scales (css/slab-labels.css): dark lines on nothing, laid over the silver.
//   confetti-label.png        the Confetti slab label below a 10: the Obby heads as ink on nothing, for the white label.
//   confetti-label-night.png  the Confetti 10's label: the heads bright on nothing, for the night colour.
//                             (css/slab-labels.css; both tiles 6em square.)
//   node tools/make-foil-tiles.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const dir = path.join(__dirname, '..', 'img/card');
// em: the tile's CSS size in card-face.css (background-size); px: pixels per em in the picture.
const TILES = [
  { name: 'obby-confetti', em: [15, 15], px: 48 },
  { name: 'wavey', em: [18, 6], px: 48 }
];
const BLUR_EM = 0.12, BRIGHT = 1.6;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const t of TILES) {
    const svg = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(dir, t.name + '.svg')).toString('base64');
    const out = await page.evaluate(async ({ svg, w, h, blur, bright }) => {
      const img = new Image(); img.src = svg; await img.decode();
      const canvas = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const sharp = canvas(); sharp.getContext('2d').drawImage(img, 0, 0, w, h);
      const around = document.createElement('canvas'); around.width = w * 3; around.height = h * 3;
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) around.getContext('2d').drawImage(sharp, x * w, y * h);
      const glow = canvas(), g = glow.getContext('2d');
      g.filter = 'blur(' + blur + 'px) brightness(' + bright + ')';
      g.drawImage(around, -w, -h);
      const lit = canvas(), l = lit.getContext('2d');
      l.globalAlpha = 0.9; l.drawImage(glow, 0, 0);
      l.globalCompositeOperation = 'screen';
      l.globalAlpha = 0.85; l.drawImage(sharp, 0, 0);
      return [sharp.toDataURL('image/png'), lit.toDataURL('image/png')];
    }, { svg, w: t.em[0] * t.px, h: t.em[1] * t.px, blur: BLUR_EM * t.px, bright: BRIGHT });
    [t.name + '.png', t.name + '-lit.png'].forEach((file, i) => {
      fs.writeFileSync(path.join(dir, file), Buffer.from(out[i].split(',')[1], 'base64'));
      console.log('img/card/' + file + ' written (' + fs.statSync(path.join(dir, file)).size + ' bytes)');
    });
  }
  // The slab label: the same scales as dark ink, as strong as the line is white in the .svg (at most 24%).
  const vsvg = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(dir, 'wavey.svg')).toString('base64');
  const label = await page.evaluate(async (svg) => {
    const img = new Image(); img.src = svg; await img.decode();
    const c = document.createElement('canvas'); c.width = 540; c.height = 180;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { p[i + 3] = Math.round(p[i] * 0.24); p[i] = p[i + 1] = p[i + 2] = 0; }
    x.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
  }, vsvg);
  fs.writeFileSync(path.join(dir, 'wavey-label.png'), Buffer.from(label.split(',')[1], 'base64'));
  console.log('img/card/wavey-label.png written (' + fs.statSync(path.join(dir, 'wavey-label.png')).size + ' bytes)');
  // The Confetti slab labels. The tile's heads are light on dark; filter them as the design does, then turn what was
  // blended into see-through: on white "multiply" becomes white-to-nothing, on the night colour "screen" black-to-nothing.
  const csvg = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(dir, 'obby-confetti.svg')).toString('base64');
  const heads = await page.evaluate(async (svg) => {
    const img = new Image(); img.src = svg; await img.decode();
    const make = (filter, onWhite) => {
      const flat = document.createElement('canvas'); flat.width = flat.height = 288;
      const f = flat.getContext('2d'); f.fillStyle = '#000'; f.fillRect(0, 0, 288, 288); f.drawImage(img, 0, 0, 288, 288);
      const c = document.createElement('canvas'); c.width = c.height = 288;
      const x = c.getContext('2d'); x.filter = filter; x.drawImage(flat, 0, 0);
      const d = x.getImageData(0, 0, 288, 288), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const v = [p[i], p[i + 1], p[i + 2]];
        const a = onWhite ? 255 - Math.min.apply(null, v) : Math.max.apply(null, v);
        for (let k = 0; k < 3; k++) p[i + k] = !a ? 0 : Math.round(onWhite ? 255 - (255 - v[k]) * 255 / a : v[k] * 255 / a);
        p[i + 3] = a;
      }
      x.filter = 'none'; x.putImageData(d, 0, 0);
      return c.toDataURL('image/png');
    };
    return [make('invert(1) hue-rotate(180deg) saturate(2.2)', true), make('brightness(1.35) saturate(2)', false)];
  }, csvg);
  ['confetti-label.png', 'confetti-label-night.png'].forEach((file, i) => {
    fs.writeFileSync(path.join(dir, file), Buffer.from(heads[i].split(',')[1], 'base64'));
    console.log('img/card/' + file + ' written (' + fs.statSync(path.join(dir, file)).size + ' bytes)');
  });
  await browser.close();
})();
