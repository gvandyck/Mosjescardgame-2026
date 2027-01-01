/* League try-out: a page with only the prize cards, rainbow on the left and the three type colours on the right (Gandalf, 2 Jan 2027: "just make a canvas").
   node prototypes/league/tools/colours.cjs <built try-out folder> <out folder>, while the try-out is served on port 8123 */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), [IN, OUT] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:8123/');
  const rows = await p.evaluate(() => [1, 2, 6].map((s) => ['1', '2'].map((k) => League.ui.prize(s, '', k)).join('')));
  await b.close();
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>1337 foil: rainbow or type colours</title>
<meta name="claude:search" content="Two moving versions of the 1337 foil for the league champion's prize card, next to each other: rainbow and the three Mosje type colours.">
<link rel="stylesheet" href="style.css"><style>
body{min-height:100dvh}.two{display:grid;grid-template-columns:1fr 1fr;gap:28px clamp(12px,4vw,72px);width:min(1180px,calc(100vw - 24px));margin:auto;padding:28px 0 64px}
.two h1{margin:0;text-align:center;font:800 clamp(20px,2.6vw,36px)/1.1 Sora}.two .scard{width:min(100%,calc((100dvh - 130px)*5/7));margin:auto}
</style></head><body><div id="bg" aria-hidden="true"></div><main class="two detail-stage"><h1>Rainbow</h1><h1>Type colours</h1>${rows.join('')}</main>
<script>window.League={ui:{}}</script><script src="foil/foil-elite-name.js"></script><script src="foil/foil-elite.js"></script><script src="ui/card.js"></script></body></html>`;
  const put = (f) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(path.join(IN, f), path.join(OUT, f)); };
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'index.html'), html);
  const css = fs.readFileSync(path.join(IN, 'style.css'), 'utf8');
  ['style.css', 'foil/foil-elite-name.js', 'foil/foil-elite.js', 'ui/card.js', ...new Set([...(html + css).matchAll(/(?:cards|fonts|img)\/[\w.-]+\.(?:webp|woff2|svg|png|jpg)/g)].map((m) => m[0]))].filter((f) => fs.existsSync(path.join(IN, f))).forEach(put);
})();
