/* League try-out: put the page, the game's engine, bot, cards and pictures in one folder.
   node prototypes/league/tools/build.cjs <out folder> (pictures: tools/pictures.py) */
const fs = require('fs'), path = require('path'), P = path.resolve(__dirname, '..'), B = path.resolve(P, '../bench-v2'), OUT = path.resolve(process.argv[2]);
const put = (from, to) => { const t = path.join(OUT, to); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(from, t); };
const js = [...fs.readFileSync(path.join(B, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:deck|bot[^"\/]*|engine\/[^"]+|app\/bot-decks)\.js)"/g)].map((m) => m[1]);
js.forEach((f) => put(path.join(B, f), 'game/' + f.slice(3)));
['rules', 'ui'].forEach((d) => fs.readdirSync(path.join(P, d)).forEach((f) => put(path.join(P, d, f), d + '/' + f)));
['style.css', 'match.css'].forEach((f) => put(path.join(P, f), f));
['Sora', 'DMSans'].forEach((f) => put(path.resolve(P, '../../assets/fonts', f + '-Variable.woff2'), 'fonts/' + f + '-Variable.woff2'));
const tags = js.map((f) => `<script src="game/${f.slice(3)}"></script>`).join('\n') + '\n<script>MosjesEngine.setDeck(MOSJES_DECK)</script>';
fs.writeFileSync(path.join(OUT, 'index.html'), fs.readFileSync(path.join(P, 'index.html'), 'utf8').replace('<!-- ENGINE -->', tags));
