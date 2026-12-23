// Playmat pictures (Gandalf, 22 Dec 2026): cuts each mat from its source picture to assets/mat-art/<id>.webp
// (1400 x 408), plus <id>-2x.webp (2800 x 816) only when the crop is at least 2800 px wide. Never enlarged to make
// the 2x file. Then rewrites the MAT-ART-READY list in js/app/pics.js so matReady(id) is true only for files that exist.
//
// Sources:
//  - the 9 Place mats and the 4 shop mats (Arcade, Woonkamer, Het Podium, Bank Chilling): cut from assets/place-art/
//  - the 15 reward mats with no Gandalf picture: the FALLBACK table below (Place pictures, cycling through the 13 ready
//    sources, each with its own middle height). A picture at assets/mat-art/source/<id>.png always wins over the fallback,
//    so Gandalf can override any of them later by adding the file and running the tool again.
//    Other people's pictures (the canvas, other Midjourney users) are never used.
//
// Run (needs the Playwright Chromium that make-card-thumbs.cjs uses; it decodes and crops in the browser):
//   node prototypes/bench-v2/tools/make-mat-art.cjs              all mats whose source is there
//   node prototypes/bench-v2/tools/make-mat-art.cjs mat-daken    only these ids
//   node prototypes/bench-v2/tools/make-mat-art.cjs --ready      only rewrite the ready list (no browser)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const ART = path.join(ROOT, 'assets', 'mat-art');
const PICS = path.join(__dirname, '..', 'js', 'app', 'pics.js');
const W = 1400, H = 408, W2 = 2800, H2 = 816;
const BEGIN = '/* MAT-ART-READY:BEGIN */', END = '/* MAT-ART-READY:END */';

/* middle: where the strip's centre sits in the picture (0 = top, 1 = bottom). x0/x1: the part of the width that may be used. */
const PLACE = (id, file, middle, extra = {}) => ({ id, source: 'assets/place-art/' + file, middle, ...extra });
const MATS = [
  PLACE('mat-daken', 'De Daken.jpeg', 0.40),
  PLACE('mat-zandvoort', 'Circuit Zandvoort.jpeg', 0.60),
  PLACE('mat-punto-banco', 'Punto Banco.jpeg', 0.62),
  PLACE('mat-natuur', 'place-Zo is Natuur.jpeg', 0.66),
  PLACE('mat-keuken', 'Ronnies Kitchen.jpeg', 0.50),
  PLACE('mat-youri', 'Youris Woonkamer.jpeg', 0.43),
  PLACE('mat-gym', 'Place The Gym.jpeg', 0.36),
  PLACE('mat-cockpit', 'De Cockpit.jpeg', 0.42),
  PLACE('mat-silverstone', 'Silverstone arcade.jpeg', 0.56),
  PLACE('mat-arcade', 'Place-Arcade.jpeg', 0.74),
  PLACE('mat-woonkamer', 'place-Woonkamer.png', 0.33),
  PLACE('mat-podium', 'Het Podium.jpeg', 0.67),
  PLACE('mat-bank', 'place-bank.jpeg', 0.55, { x0: 0.135, x1: 0.86 }),
];
/* Fallback for the 15 reward mats with no Gandalf picture (Gandalf, 22 Dec: no Midjourney pictures for them).
   They use the Place pictures in this order, cycling through the 13 ready sources. The middle is different on the
   repeats (daken, zandvoort) so they look a bit different. A picture at assets/mat-art/source/<id>.png always wins. */
const FALLBACK = [
  { id: 'mat-roots', from: 'mat-daken', middle: 0.40 },
  { id: 'mat-glowing-sea', from: 'mat-zandvoort', middle: 0.60 },
  { id: 'mat-burning-sky', from: 'mat-punto-banco', middle: 0.62 },
  { id: 'mat-crystals', from: 'mat-natuur', middle: 0.66 },
  { id: 'mat-snow-valley', from: 'mat-keuken', middle: 0.50 },
  { id: 'mat-star-valley', from: 'mat-youri', middle: 0.43 },
  { id: 'mat-fire-swirl', from: 'mat-gym', middle: 0.36 },
  { id: 'mat-red-tree', from: 'mat-cockpit', middle: 0.42 },
  { id: 'mat-manta-sea', from: 'mat-silverstone', middle: 0.56 },
  { id: 'mat-lightning', from: 'mat-arcade', middle: 0.74 },
  { id: 'mat-red-skyline', from: 'mat-woonkamer', middle: 0.33 },
  { id: 'mat-night-wave', from: 'mat-podium', middle: 0.67 },
  { id: 'mat-dragon-waves', from: 'mat-bank', middle: 0.55 },
  { id: 'mat-leaf-dragon', from: 'mat-daken', middle: 0.22 },        // repeat of daken: higher up
  { id: 'mat-overgrown-city', from: 'mat-zandvoort', middle: 0.85 }, // repeat of zandvoort: lower down
];
for (const f of FALLBACK) {
  const base = MATS.find((m) => m.id === f.from);
  MATS.push({ id: f.id, own: 'assets/mat-art/source/' + f.id + '.png', source: base.source, middle: f.middle,
    x0: base.x0, x1: base.x1, fallbackFrom: f.from });
}
const MAT_IDS = MATS.map((m) => m.id);

/* Which picture a mat is cut from: its own Gandalf picture if that file exists, else its fallback source. */
function chooseSource(m, exists) {
  if (m.own && exists(m.own)) return { file: m.own, from: 'own picture' };
  return { file: m.source, from: m.fallbackFrom ? 'fallback from ' + m.fallbackFrom : 'Place picture' };
}

/* Where the strip sits in a w x h picture. Returns the source rectangle; big = a 2800 px version is allowed. */
function planCrop(w, h, { middle = 0.5, x0 = 0, x1 = 1 } = {}) {
  let sw = (x1 - x0) * w, sx = x0 * w;
  let sh = sw * H / W;
  if (sh > h) { sx += (sw - h * W / H) / 2; sw = h * W / H; sh = h; }
  const sy = Math.min(Math.max(middle * h - sh / 2, 0), h - sh);
  return { sx: Math.round(sx), sy: Math.round(sy), sw: Math.round(sw), sh: Math.round(sh), big: sw >= W2 };
}

/* The ids whose <id>.webp is in dir, in the MATS order. */
function readyIds(dir) {
  return MAT_IDS.filter((id) => fs.existsSync(path.join(dir, id + '.webp')));
}

/* Rewrites the generated list between the markers in js/app/pics.js. */
function writeReadyList(ids) {
  const src = fs.readFileSync(PICS, 'utf8');
  const a = src.indexOf(BEGIN), b = src.indexOf(END);
  if (a < 0 || b < a) throw new Error('No MAT-ART-READY markers in ' + PICS);
  const list = 'const MAT_READY = [' + ids.map((id) => "'" + id + "'").join(', ') + '];';
  fs.writeFileSync(PICS, src.slice(0, a + BEGIN.length) + '\n  ' + list + '\n  ' + src.slice(b));
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

/* Decodes and crops in Chromium (canvas), returns the webp bytes for each size asked. */
async function cutInBrowser(file, crop, outs) {
  const { chromium } = require('@playwright/test');
  const data = 'data:' + (MIME[path.extname(file).toLowerCase()] || 'image/png') + ';base64,' + fs.readFileSync(file).toString('base64');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><body></body></html>');
    return await page.evaluate(async ({ data, crop, outs }) => {
      const img = new Image();
      img.src = data;
      await img.decode();
      const res = {};
      for (const o of outs) {
        const c = document.createElement('canvas');
        c.width = o.w; c.height = o.h;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, o.w, o.h);
        res[o.name] = c.toDataURL('image/webp', 0.9).split(',')[1];
      }
      return res;
    }, { data, crop, outs });
  } finally {
    await browser.close();
  }
}

/* Cuts one mat. Returns a line for the report, or a 'waiting' / 'error' note. */
async function cutMat(m) {
  const pick = chooseSource(m, (p) => fs.existsSync(path.join(ROOT, p)));
  const file = path.join(ROOT, pick.file);
  if (!fs.existsSync(file)) return m.id + ': no source (' + pick.file + '), not ready';
  const dims = await dimsOf(file);
  const crop = planCrop(dims.w, dims.h, m);
  const outs = [{ name: 'one', w: W, h: H }];
  if (crop.big) outs.push({ name: 'two', w: W2, h: H2 });
  const made = await cutInBrowser(file, crop, outs);
  fs.writeFileSync(path.join(ART, m.id + '.webp'), Buffer.from(made.one, 'base64'));
  const twoFile = path.join(ART, m.id + '-2x.webp');
  if (crop.big) fs.writeFileSync(twoFile, Buffer.from(made.two, 'base64'));
  else if (fs.existsSync(twoFile)) fs.unlinkSync(twoFile);
  const note = crop.sw < W ? ' (small source: ' + crop.sw + ' px wide, enlarged to 1400)' : '';
  return m.id + ': ' + pick.from + ' ' + path.basename(pick.file) + ' (middle ' + m.middle + '), cut from ' + dims.w + 'x' + dims.h +
    ', crop ' + crop.sw + 'x' + crop.sh + note + (crop.big ? ', + 2x' : '');
}

/* Width and height of a picture, read in Chromium so every format the browser reads works. */
async function dimsOf(file) {
  const { chromium } = require('@playwright/test');
  const data = 'data:' + (MIME[path.extname(file).toLowerCase()] || 'image/png') + ';base64,' + fs.readFileSync(file).toString('base64');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    return await page.evaluate(async (d) => {
      const img = new Image();
      img.src = d;
      await img.decode();
      return { w: img.naturalWidth, h: img.naturalHeight };
    }, data);
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  fs.mkdirSync(ART, { recursive: true });
  if (!args.includes('--ready')) {
    const wanted = args.filter((a) => !a.startsWith('--'));
    for (const id of wanted) if (!MAT_IDS.includes(id)) throw new Error('Unknown mat id: ' + id);
    for (const m of MATS) {
      if (wanted.length && !wanted.includes(m.id)) continue;
      console.log(await cutMat(m));
    }
  }
  const ids = readyIds(ART);
  writeReadyList(ids);
  console.log('ready (' + ids.length + '): ' + ids.join(', '));
}

module.exports = { MATS, MAT_IDS, FALLBACK, planCrop, chooseSource, readyIds, writeReadyList, BEGIN, END };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
