// Small pictures for the Card index (Gandalf, 15 Dec 2026: the full art is 69 MB for the whole list).
// Reads the art of every card in data/deck.json, writes img/card-thumbs/<art path>.webp (216 px wide: 72 px on a 3x phone,
// the whole picture) and sources.json (the art each one was made from). Only new or changed art is redone; a small
// picture whose art is gone is deleted. The art files themselves are never touched.
// Run after adding or changing art:  node prototypes/bench-v2/tools/make-card-thumbs.cjs
// Forgotten? The Card index then shows the full art for that card, and tests/proto-bench-v2/card-index.spec.js fails.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('@playwright/test');
const ROOT = path.resolve(__dirname, '../../..'), DIR = path.join(__dirname, '..', 'img/card-thumbs'), LIST = path.join(DIR, 'sources.json');
const WIDTH = 216, QUALITY = 0.82;
const MIME = { '.png': 'image/png', '.webp': 'image/webp' };

/* The same name as thumbUrl() in js/app/card-index.js. */
const thumbName = (art) => art.replace(/^assets\//, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.webp';

(async () => {
  const cards = require('./with-alts.cjs')(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/deck.json'), 'utf8'))).cards;
  const arts = [...new Set(cards.map((c) => c.art).filter(Boolean))].sort();
  const before = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {}, now = {};
  fs.mkdirSync(DIR, { recursive: true });
  const browser = await chromium.launch(), page = await browser.newPage();
  let made = 0;
  for (const art of arts) {
    const name = thumbName(art), file = path.join(DIR, name), data = fs.readFileSync(path.join(ROOT, art));
    const sha = crypto.createHash('sha1').update(data).digest('hex');
    if (now[name]) throw new Error('Two pictures get the name ' + name + ': ' + now[name].art + ' and ' + art);
    now[name] = { art, sha };
    if (fs.existsSync(file) && before[name] && before[name].sha === sha) continue;
    const src = 'data:' + (MIME[path.extname(art).toLowerCase()] || 'image/jpeg') + ';base64,' + data.toString('base64');
    const out = await page.evaluate(async ({ src, w, q }) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * img.naturalHeight / img.naturalWidth);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', q);
    }, { src, w: WIDTH, q: QUALITY });
    fs.writeFileSync(file, Buffer.from(out.split(',')[1], 'base64'));
    made++;
  }
  await browser.close();
  const gone = fs.readdirSync(DIR).filter((f) => f.endsWith('.webp') && !now[f]);
  gone.forEach((f) => fs.unlinkSync(path.join(DIR, f)));
  fs.writeFileSync(LIST, JSON.stringify(now, null, 1) + '\n');
  const kb = Object.keys(now).reduce((n, f) => n + fs.statSync(path.join(DIR, f)).size, 0) / 1024;
  console.log('img/card-thumbs: ' + arts.length + ' pictures, ' + made + ' made, ' + gone.length + ' deleted, ' + Math.round(kb) + ' KB in all');
})();
