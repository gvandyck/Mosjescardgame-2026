// The playmats as profile pictures (Gandalf, 24 Dec 2026): cuts a square from each playmat in assets/mat-art/ to
// img/pics/<id>.webp (320 x 320). Each square is picked by eye, so the subject still reads at 40 px.
// A new playmat, or a new picture for one: set its square here and run
//   node prototypes/bench-v2/tools/make-mat-icons.cjs              all of them
//   node prototypes/bench-v2/tools/make-mat-icons.cjs mat-daken    only these ids
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const SIZE = 320;
/* [left, top, side] in pixels of the 2800 x 816 picture. With a file name: in pixels of that picture in assets/place-art/.
   A playmat is a thin strip of its Place picture, too thin for a square that shows what the place is (Gandalf, 26 Dec 2026:
   "these images cuts dont make sense"), so those squares come from the whole picture. */
const SQUARES = {
  'mat-arcade': [240, 80, 272, 'Place-Arcade.jpeg'],
  'mat-bank': [68, 240, 376, 'place-bank.jpeg'],
  'mat-burning-sky': [1540, 0, 816],
  'mat-cockpit': [100, 240, 725, 'De Cockpit.jpeg'],
  'mat-crystals': [228, 0, 816],
  'mat-daken': [250, 0, 560, 'De Daken.jpeg'],
  'mat-dragon-waves': [2012, 0, 560],
  'mat-fire-swirl': [1505, 0, 816],
  'mat-glowing-sea': [1984, 0, 816],
  'mat-gym': [10, 395, 360, 'Place The Gym.jpeg'],
  'mat-keuken': [0, 600, 1070, 'Ronnies Kitchen.jpeg'],
  'mat-leaf-dragon': [175, 35, 752],
  'mat-lightning': [140, 0, 816],
  'mat-manta-sea': [1120, 35, 780],
  'mat-natuur': [1610, 88, 472],
  'mat-night-wave': [298, 0, 816],
  'mat-overgrown-city': [2050, 90, 726],
  'mat-punto-banco': [330, 580, 500, 'Punto Banco.jpeg'],
  'mat-red-skyline': [578, 0, 816],
  'mat-red-tree': [1050, 0, 816],
  'mat-roots': [420, 0, 816],
  'mat-silverstone': [0, 440, 640, 'Silverstone arcade.jpeg'],
  'mat-snow-valley': [805, 0, 816],
  'mat-star-valley': [1085, 0, 816],
  'mat-woonkamer': [180, 125, 216, 'place-Woonkamer.png'],
  'mat-youri': [200, 330, 620, 'Youris Woonkamer.jpeg'],
  'mat-zandvoort': [125, 330, 800, 'Circuit Zandvoort.jpeg'],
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
      const [x, y, side, place] = SQUARES[id];
      const file = place ? path.join(ROOT, 'assets/place-art', place) : path.join(ROOT, 'assets/mat-art', id + '.webp');
      const src = 'data:image/' + path.extname(file).slice(1) + ';base64,' + fs.readFileSync(file).toString('base64');
      const out = await page.evaluate(async ({ src, square: [x, y, side], width, size }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const k = width ? img.naturalWidth / width : 1, c = document.createElement('canvas');
        c.width = c.height = size;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, x * k, y * k, side * k, side * k, 0, 0, size, size);
        return c.toDataURL('image/webp', 0.85).split(',')[1];
      }, { src, square: [x, y, side], width: place ? 0 : 2800, size: SIZE });
      fs.writeFileSync(path.join(__dirname, '../img/pics', id + '.webp'), Buffer.from(out, 'base64'));
    }
  } finally { await browser.close(); }
}

module.exports = { SQUARES };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
