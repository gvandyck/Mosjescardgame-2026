/* League try-out: a page with only the prize cards, rainbow on the left and the three type colours on the right (Gandalf, 2 Jan 2027: "just make a canvas").
   In front of them the real card 1337 from the big update (Gandalf, 2 Jan, 01:19: "show me the 1337 elite foil card, any mosje foil elite with
   the season win next to eachother"): that branch's own card face and foil, unchanged, in a frame (real.html) so its styles stay apart.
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
body{min-height:100dvh}.two{display:grid;grid-template-columns:repeat(3,1fr);gap:28px clamp(12px,2.4vw,44px);width:min(1560px,calc(100vw - 48px));margin:auto;padding:28px 0 64px}
.two h1{margin:0;text-align:center;font:800 clamp(20px,2.6vw,36px)/1.1 Sora}.two .scard{width:min(100%,calc((100dvh - 130px)*5/7));margin:auto}
.two h1 small{display:block;margin:6px 0 0;font:500 16px/1.3 'DM Sans';opacity:.75}
.real{grid-column:1;grid-row:2/span 3;position:sticky;top:28px;align-self:start;display:grid}.real iframe{border:0;width:min(106%,calc((100dvh - 130px)*.757));aspect-ratio:5/7;justify-self:center;margin:-3% 0;color-scheme:normal}
.two>.scard:nth-of-type(2n+1){grid-column:auto}
@media(max-width:760px){.two{grid-template-columns:1fr 1fr;gap:16px 12px;width:calc(100vw - 24px)}.first,.real{grid-column:1/-1;position:static}.first{order:-3}.real{order:-2;grid-row:auto}.two h1:not(.first){order:-1}.real iframe{width:min(100%,330px)}}
</style></head><body><div id="bg" aria-hidden="true"></div><main class="two detail-stage"><h1 class="first">The 1337 card<small>Only from packs</small></h1><h1>Season win<small>Rainbow</small></h1><h1>Season win<small>Type colours</small></h1><div class="real"><iframe src="real.html" title="The card 1337 in the Elite foil"></iframe></div>${rows.join('')}</main>
<script>window.League={ui:{}}</script><script src="foil/foil-elite-name.js"></script><script src="foil/foil-elite.js"></script><script src="ui/card.js"></script></body></html>`;
  const put = (f) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(path.join(IN, f), path.join(OUT, f)); };
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'index.html'), html);
  const css = fs.readFileSync(path.join(IN, 'style.css'), 'utf8');
  ['style.css', 'foil/foil-elite-name.js', 'foil/foil-elite.js', 'ui/card.js', ...new Set([...(html + css).matchAll(/(?:cards|fonts|img)\/[\w.-]+\.(?:webp|woff2|svg|png|jpg)/g)].map((m) => m[0]))].filter((f) => fs.existsSync(path.join(IN, f))).forEach(put);
  /* the real card 1337 */
  const B = 'origin/claude/project-thread-l92x2y:', git = (f) => require('child_process').execFileSync('git', ['show', B + f], { cwd: __dirname, maxBuffer: 1e8 }), V = 'prototypes/bench-v2/';
  const save = (f, d) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), d); };
  save('real/card.css', ['mosjes-ui', 'finish', 'holo', 'borderless', 'finish-woozy', 'finish-elite'].map((f) => git(V + 'css/' + f + '.css')).join('\n').replace(/\.\.\/\.\.\/\.\.\/assets\/fonts/g, '../fonts'));
  const J = ['deck', 'foil-elite-name', 'foil-elite', 'mosjes-cards', 'holo']; J.forEach((f) => save('real/' + f + '.js', git(V + 'js/' + f + '.js')));
  save('cards/the-1337.webp', git('assets/energy-art/1337.webp'));
  save('real.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>1337</title><link rel="stylesheet" href="real/card.css"><style>html,body{margin:0;height:100%;background:none!important;overflow:hidden}#c{width:100vw;aspect-ratio:5/7;container-type:inline-size;padding:3vw;box-sizing:border-box}#c .holo-host,#c .holo-3d{width:100%}</style></head><body><div id="c" class="detail-stage"></div>
${J.map((f) => `<script src="real/${f}.js"></script>`).join('')}<script>const d=MOSJES_DECK.cards.find((c)=>c.id==='elites');document.getElementById('c').innerHTML=MosjesHolo.card(MosjesCards.renderCard(d,{art:'cards/the-1337.webp',width:'100cqw',finish:'coderegen'}),d.id);document.querySelector('.mc').classList.add('anim')</script></body></html>`);
})();
