// Bench v2: the small pictures of the display case looks, for Looks, the reward track and the level-up screen (26 Dec 2026).
// It opens the game's own case (js/app/case-styles.js) with nothing in it and takes its picture with a see-through background:
// img/case/<id>.webp (800 x 480) and <id>-s.webp (216 x 216). Run after changing a look:
//   node prototypes/bench-v2/tools/make-case-pictures.cjs [ids]      (CHROMIUM=<path> for another browser)
const fs = require('fs'), path = require('path'), http = require('http');
const BENCH = path.resolve(__dirname, '..'), OUT = path.join(BENCH, 'img/case');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.html': 'text/html' };
const page = (id, w, h, vf, holes) => '<!doctype html><link rel="stylesheet" href="css/screens/showcase.css"><link rel="stylesheet" href="css/screens/case-styles.css">' +
  '<style>html,body{margin:0;background:none!important}#b{width:' + w + 'px;height:' + h + 'px;display:grid;place-items:center;overflow:hidden}.vf-wrap{container-type:normal!important}#b .vf{--vf-w:' + vf + 'px!important;width:' + (w * .86) +
  'px;height:' + (h * .8) + 'px;box-sizing:border-box}#b .vf-mat{height:100%;box-sizing:border-box}#b .vf-hole{min-height:0!important;height:100%;visibility:' + (holes ? 'visible' : 'hidden') + '}</style><div id="b"></div>' +
  '<script src="js/app/fire.js"></script><script src="js/app/fire-run.js"></script><script src="js/app/case-styles.js"></script><script>const L=MosjesCaseStyles.dress(' + JSON.stringify(id) + ');document.getElementById("b").innerHTML=\'<div class="vf-wrap"><section class="vf\'+L.cls+\'">\'+L.bars+\'<div class="vf-mat\'+L.mat+\'" style="grid-template-columns:repeat(3,1fr);justify-items:center"><div class="vf-hole"></div><div class="vf-hole"></div><div class="vf-hole"></div></div></section></div>\';MosjesCaseStyles.paint(document).then(()=>{document.title="ok"})</script>';

(async () => {
  const { chromium } = require('@playwright/test');
  const pages = {}, server = http.createServer((q, a) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (pages[u]) { a.setHeader('content-type', 'text/html'); a.end(pages[u]); return; }
    const f = path.join(BENCH, u);
    if (!f.startsWith(BENCH) || !fs.existsSync(f)) { a.statusCode = 404; a.end(); return; }
    a.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); a.end(fs.readFileSync(f));
  }).listen(0);
  const src = fs.readFileSync(path.join(BENCH, 'js/app/case-styles.js'), 'utf8'), all = [...src.matchAll(/'(case-[a-z]+)': \[/g)].map((m) => m[1]);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  try {
    const tab = await browser.newPage({ deviceScaleFactor: 2 });
    for (const id of ids) for (const [end, w, h, vf, holes] of [['', 400, 240, 96, false], ['-s', 108, 108, 66, false]]) {
      pages['/' + id + end + '.html'] = page(id, w, h, vf, holes);
      await tab.setViewportSize({ width: w, height: h });
      await tab.goto('http://localhost:' + server.address().port + '/' + id + end + '.html');
      await tab.waitForFunction(() => document.title === 'ok', null, { timeout: 60000 });
      const png = (await tab.screenshot({ omitBackground: true })).toString('base64');
      const webp = await tab.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86).split(',')[1]; }, png);
      fs.writeFileSync(path.join(OUT, id + end + '.webp'), Buffer.from(webp, 'base64'));
    }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
