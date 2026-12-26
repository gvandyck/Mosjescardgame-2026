// The playmats as profile pictures (Gandalf, 24 Dec 2026): cuts a square from each playmat in assets/mat-art/ to
// img/pics/<id>.webp (320 x 320). Each square is picked by eye, so the subject still reads at 40 px.
// A new playmat, or a new picture for one: set its square here and run
//   node prototypes/bench-v2/tools/make-mat-icons.cjs              all of them
//   node prototypes/bench-v2/tools/make-mat-icons.cjs mat-daken    only these ids
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const SIZE = 320;
/* [left, top, side] in pixels of the 2800 x 816 picture. */
const SQUARES = {
  'mat-arcade': [1155, 70, 700],
  'mat-bank': [122, 140, 676],
  'mat-burning-sky': [1540, 0, 816],
  'mat-cockpit': [998, 0, 816],
  'mat-crystals': [228, 0, 816],
  'mat-daken': [1032, 70, 746],
  'mat-dragon-waves': [2012, 0, 560],
  'mat-fire-swirl': [1505, 0, 816],
  'mat-glowing-sea': [1984, 0, 816],
  'mat-gym': [1400, 0, 700],
  'mat-keuken': [2048, 280, 536],
  'mat-leaf-dragon': [175, 35, 752],
  'mat-lightning': [140, 0, 816],
  'mat-manta-sea': [1120, 35, 780],
  'mat-natuur': [1610, 88, 472],
  'mat-night-wave': [298, 0, 816],
  'mat-overgrown-city': [595, 70, 700],
  'mat-podium': [1558, 0, 630],
  'mat-punto-banco': [1155, 256, 560],
  'mat-red-skyline': [578, 0, 816],
  'mat-red-tree': [1050, 0, 816],
  'mat-roots': [420, 0, 816],
  'mat-silverstone': [350, 105, 595],
  'mat-snow-valley': [805, 0, 816],
  'mat-star-valley': [1085, 0, 816],
  'mat-woonkamer': [1172, 0, 816],
  'mat-youri': [1435, 168, 438],
  'mat-zandvoort': [1750, 0, 816],
  'mat-nebula': [500, 0, 816],
  'mat-milky-way': [560, 116, 700],
  'mat-galaxy': [1490, 0, 760],
  'mat-water': [860, 60, 700],
  'mat-fire': [1000, 116, 700]
};

async function main() {
  const wanted = process.argv.slice(2);
  for (const id of wanted) if (!SQUARES[id]) throw new Error('No square for: ' + id);
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  try {
    const page = await browser.newPage();
    for (const id of wanted.length ? wanted : Object.keys(SQUARES)) {
      const src = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'assets/mat-art', id + '.webp')).toString('base64');
      const out = await page.evaluate(async ({ src, square: [x, y, side], size }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const k = img.naturalWidth / 2800, c = document.createElement('canvas');
        c.width = c.height = size;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, x * k, y * k, side * k, side * k, 0, 0, size, size);
        return c.toDataURL('image/webp', 0.85).split(',')[1];
      }, { src, square: SQUARES[id], size: SIZE });
      fs.writeFileSync(path.join(__dirname, '../img/pics', id + '.webp'), Buffer.from(out, 'base64'));
    }
  } finally { await browser.close(); }
}

module.exports = { SQUARES };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
