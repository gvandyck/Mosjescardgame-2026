// PROPOSAL pictures, not part of the game: renders the two Vissa slab examples with real cards, headless.
// 1) serve the repo:  npx http-server . -p 5642 -c-1 -s
// 2) node docs/proto-bench-v2/vissa-slab/shoot.cjs C:/tmp/vissa-slab http://localhost:5642
const fs = require('fs'), path = require('path');
const { chromium } = require('@playwright/test');
const out = process.argv[2] || '.', base = process.argv[3] || 'http://localhost:5642';
const css = fs.readFileSync(path.join(__dirname, 'examples.css'), 'utf8');
const TITLE = { a: ['A', 'Black glass · silver-blue foil label'], b: ['B', 'Matte black · gold foil label'] };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 920 }, deviceScaleFactor: 2 });
  await page.goto(base + '/prototypes/bench-v2/index.html?local');
  await page.addStyleTag({ content: css });
  for (const k of ['a', 'b']) {
    await page.evaluate(({ k, title }) => {
      const slab = (cardId, grade, cert, width) => {
        const box = document.createElement('div');
        box.innerHTML = window.MosjesSlabs.slab({ cardId, grade, finish: 'vissa', cert }, { width, cls: 'v' + k });
        const el = box.firstElementChild, label = el.querySelector('.mslab-label');
        const name = el.querySelector('.sl-name');
        name.textContent = name.textContent.replace(' · ✦ Vissa', '');
        if (k === 'a') {
          label.querySelector('b').textContent = 'MOSJES · ✦ VISSA';
          label.insertAdjacentHTML('afterbegin', '<img class="sl-mark" src="img/card/obby-mark.svg" alt="">');
        } else {
          label.querySelector('b').textContent = 'VISSA';
          el.insertAdjacentHTML('beforeend', '<div class="sl-plate"><span>MOSJES</span><img src="img/card/obby-mark.svg" alt=""><span>GRADING</span></div>');
        }
        return el.outerHTML;
      };
      let wrap = document.getElementById('vshow');
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'vshow'; document.body.appendChild(wrap); }
      wrap.style.cssText = 'position:fixed;inset:0;z-index:999;background:var(--ui-bg-base);display:flex;flex-direction:column;align-items:center;gap:34px;padding:30px;box-sizing:border-box';
      wrap.innerHTML = '<h1 style="margin:0;font:800 30px/1 var(--font-head);color:var(--ui-text)">' + title[0] +
        ' <span style="font-weight:700;font-size:20px;color:var(--ui-muted)">' + title[1] + '</span></h1>' +
        '<div style="display:flex;align-items:center;gap:80px">' + slab('michelle-iron-tuk', 10, 42, '420px') +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:22px">' + slab('jeffrey-strongman', 9.5, 17, '190px') +
        '<span style="font:700 13px/1 var(--font-body);color:var(--ui-muted)">size in the vault (9.5)</span></div></div>';
    }, { k, title: TITLE[k] });
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.querySelectorAll('#vshow img')].map((i) => i.decode().catch(() => {}))]));
    await page.waitForTimeout(900);
    const file = path.join(out, 'vissa-slab-' + k.toUpperCase() + '.png');
    await page.screenshot({ path: file });
    console.log(file);
  }
  await browser.close();
})();
