// Draws the sheet for designs.css: node docs/proto-bench-v2/slab-designs/shoot.cjs <out.png> <folder with Dubbel zien C PNGs> [all|dubbel]
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = process.argv[2], DZ = process.argv[3], VIEW = process.argv[4] || 'all';
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(file, (err, data) => {
    res.writeHead(err ? 404 : 200, { 'content-type': TYPE[path.extname(file)] || 'application/octet-stream' });
    res.end(err ? '' : data);
  });
});

server.listen(0, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  await page.goto('http://localhost:' + server.address().port + '/prototypes/bench-v2/index.html?local');
  await page.waitForFunction(() => window.MosjesSlabs && window.MosjesSlabs.slab, null, { timeout: 20000 });
  await page.addStyleTag({ content: fs.readFileSync(path.join(__dirname, 'designs.css'), 'utf8') });
  const dz = ['9.5'].map((g) => 'data:image/png;base64,' + fs.readFileSync(path.join(DZ, 'dubbel-slab-C-grade-' + g + '.png')).toString('base64'));
  await page.evaluate(([dz, view]) => {
    const W = view === 'dubbel' ? 400 : 254, k = W / 440, H = Math.round(716 * k);
    const FINISH = [['Common', 'normal'], ['Holo', 'holo'], ['Confetti', 'confetti'], ['Wavey', 'wavey'], ['Dubbel zien', 'dubbel']];
    const STYLE = Object.fromEntries(FINISH.map(([label, fin]) => [fin, label]));
    const slabOf = (fin, grade, no, variant) => {
      const dubbel = fin === 'dubbel';
      const s = { id: 'x' + no, cardId: 'pot-of-weed', grade, finish: dubbel ? 'normal' : fin, cert: 131, scores: window.MosjesCopies.scoresFor(grade, () => 0.5) };
      if (grade === 10 && (fin === 'confetti' || fin === 'wavey' || dubbel)) s.topper = { no: 1 };
      const box = document.createElement('div');
      box.innerHTML = window.MosjesSlabs.slab(s, { width: W + 'px' });
      const el = box.firstElementChild;
      const kicker = el.querySelector('.sl-text b'), name = el.querySelector('.sl-name'), num = el.querySelector('.num');
      el.classList.remove('cf10');
      if (!(grade === 10 && fin === 'wavey')) {   // the Wavey 10 keeps the game's own look
        el.classList.remove('wv');
        el.querySelectorAll('.sl-mark').forEach((m) => m.remove());
        if (dubbel && grade === 10) el.classList.add('d10' + variant);
        else if (grade === 10 || fin !== 'normal') el.classList.add((grade === 10 ? 't-' : 'w-') + fin);
      }
      num.classList.remove('slab-rainbow');   // every 10 has its own label, none needs the rainbow number
      kicker.textContent = 'MOSJES GRADING';
      name.innerHTML = '<span class="cn">Pot of Weed</span><span class="st"> - ' + STYLE[fin] + '</span>';
      if (variant === 'c') { kicker.dataset.t = kicker.textContent; num.dataset.t = num.textContent; }
      if (fin === 'holo') {
        el.querySelector('.mslab-label').insertAdjacentHTML('beforeend', grade === 10
          ? '<i class="sl-glint" style="left:42%;top:-.5em"></i><i class="sl-glint" style="left:6%;bottom:-.9em"></i><i class="sl-glint" style="right:17%;bottom:-.4em"></i>'
          : '<i class="sl-glint" style="left:52%;top:-.7em"></i>');
      }
      if (dubbel) {   // the doubled card of the Dubbel zien finish, cut from its demo picture (not on this branch)
        const foil = el.querySelector('.sfoil'), cw = W - 2 * W * .04, f = cw / 404;
        foil.innerHTML = '<div style="width:' + cw + 'px;height:' + (566 * f) + 'px;border-radius:5.45% / 3.9%;background:url(' + dz[0] + ') ' + (-118 * f) + 'px ' + (-202 * f) + 'px / ' + (640 * f) + 'px ' + (860 * f) + 'px"></div>';
      }
      return el;
    };
    const cell = (fin, grade, no, note, variant) => {
      const c = document.createElement('div');
      c.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:14px';
      const holder = document.createElement('div');
      holder.style.cssText = 'height:' + H + 'px;width:' + W + 'px';
      holder.appendChild(slabOf(fin, grade, no, variant));
      c.appendChild(holder);
      c.insertAdjacentHTML('beforeend', '<div style="position:relative;z-index:2;padding:3px 18px;border-radius:99px;background:#fff;color:#10101c;font:800 19px var(--font-head)">' + no + ' · ' + note + '</div>');
      return c;
    };
    const row = (title, cells) => {
      const r = document.createElement('section');
      r.innerHTML = '<h2 style="margin:0 0 12px;font:800 30px var(--font-head);text-align:center">' + title + '</h2><div style="display:flex;justify-content:space-evenly"></div>';
      cells.forEach((c) => r.lastElementChild.appendChild(c));
      return r;
    };
    const sheet = document.createElement('div');
    sheet.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--ui-bg-base);color:var(--ui-text);display:flex;flex-direction:column;justify-content:space-evenly';
    if (view === 'dubbel') {
      sheet.appendChild(row('Dubbel zien: the 9.5 and the 10', [cell('dubbel', 9.5, '13', 'the 9.5'), cell('dubbel', 10, '14', 'Night, now distorted', 'a')]));
      if (0) sheet.appendChild(row('', [cell('dubbel', 9.5, '13', 'the 9.5'), cell('dubbel', 10, '14A', 'Night', 'a'),
        cell('dubbel', 10, '14B', 'Cyan', 'b'), cell('dubbel', 10, '14C', 'Torn', 'c')]));
    } else {
      sheet.appendChild(row('Perfect 10: each its own design', FINISH.map(([label, fin], i) => cell(fin, 10, ['4', '7', '10', '12', '14A'][i], label, 'a'))));
      sheet.appendChild(row('Every other grade: the same white label + pattern', FINISH.map(([label, fin], i) => cell(fin, fin === 'wavey' || fin === 'dubbel' ? 9.5 : 9, ['3', '6', '9', '11', '13'][i], label))));
    }
    document.body.appendChild(sheet);
  }, [dz, VIEW]);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: OUT, animations: 'disabled' });
  await browser.close();
  server.close();
});
