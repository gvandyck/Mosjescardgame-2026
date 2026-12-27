/* Makes img/booster.webp: the game's own Eclipse pack, whole, on flat gold, so it reads at any size.
   Run from the repo root with Playwright at hand: node prototypes/bench-v2/tools/casino/make-booster.cjs (CHROME = path of a browser, if it finds none) */
const fs = require('fs'), { chromium } = require('playwright');
const src = (f) => 'data:image/svg+xml;base64,' + fs.readFileSync('prototypes/bench-v2/img/' + f).toString('base64');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), p = await b.newPage({ viewport: { width: 400, height: 600 } });
  await p.setContent('<style>body{margin:0;background:#ffd36e}img{position:absolute;left:50%;top:263px;height:396px;translate:-50% -50%}</style><img style="filter:brightness(1.25) contrast(1.1)" src="' + src('eclipse-art.svg') + '"><img src="' + src('eclipse-top.svg') + '">');
  await p.waitForTimeout(400);
  const png = (await p.screenshot()).toString('base64');
  const webp = await p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 400; c.height = 600; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.88).split(',')[1]; }, png);
  fs.writeFileSync('prototypes/bench-v2/img/casino/booster.webp', Buffer.from(webp, 'base64')); await b.close();
})();
