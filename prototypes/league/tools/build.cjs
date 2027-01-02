/* League try-out: put the page, the game's engine, bot, cards and pictures in one folder.
   node prototypes/league/tools/build.cjs <out folder> (pictures: tools/pictures.py) */
const fs = require('fs'), path = require('path'), P = path.resolve(__dirname, '..'), B = path.resolve(P, '../bench-v2'), OUT = path.resolve(process.argv[2]);
const put = (from, to) => { const t = path.join(OUT, to); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(from, t); };
const js = [...fs.readFileSync(path.join(B, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:deck|bot[^"\/]*|engine\/[^"]+|app\/bot-decks)\.js)"/g)].map((m) => m[1]);
js.forEach((f) => put(path.join(B, f), 'game/' + f.slice(3)));
['rules', 'ui', 'board'].forEach((d) => fs.readdirSync(path.join(P, d)).forEach((f) => put(path.join(P, d, f), d + '/' + f)));
/* The Elite foil is not in the live game yet: it comes from the branch it was made on. */
fs.mkdirSync(path.join(OUT, 'foil'), { recursive: true });
/* The words of the final's 1337 card (Gandalf, 2 Jan 2027: "it should cycle only through the month, and year, plus winner kampioen/champion. not ALL words"): ui/card.js says which. */
const WORDS = ['KAMPIOEN', 'WINNER', 'CHAMPION', 'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER', ...[...Array(10)].map((x, n) => String(2027 + n))];
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('foil-elite.js changed: ' + a); return s.split(a).join(b); };
['foil-elite.js', 'foil-elite-name.js'].forEach((f) => {
  let s = require('child_process').execFileSync('git', ['show', 'origin/claude/project-thread-l92x2y:prototypes/bench-v2/js/' + f], { cwd: P, encoding: 'utf8' });
  if (f === 'foil-elite.js') {
    s = swap(s, s.match(/const WORDS = \[[^\n]*\];/)[0], 'const WORDS = ' + JSON.stringify(WORDS) + ';');
    /* data-words="A B C|D E F": sets of three words that take turns, 10 seconds each. They light up by themselves one after the other, and all
       are dark when the next set comes */
    s = swap(s, 'on = w[2] >= 0 && o.h > .4 && d < (b[i] > .02 ? .2 : .15);', 'at = o.clk % 10, on = w[2] >= 0 && (o.sets ? at < 8.8 && (at > .3 + i * 1.8 && (o.big || o.h > .4) || o.h > .4 && d < .15) : o.h > .4 && d < (b[i] > .02 ? .2 : .15));');
    s = swap(s, 'const b = o.wb, al = o.al && o.al[0] > 1 ? o.al : [36, 0], N = al[0];', 'const b = o.wb, al = o.al && o.al[0] > 1 ? o.al : [36, 0], N = al[0];\n    if (o.sets && Math.max(...b) < .02) o.wp = o.sets[Math.floor(o.clk / 10) % o.sets.length];');
    s = swap(s, 'o.wp = pick(o.q).sort(', 'const spots = (list) => list.sort(');
    s = swap(s, 'return at ? [at[0], at[1], i, g ? n : -n] : [0, 0, -1, 0]; });\n  }', `return at ? [at[0], at[1], i, g ? n : -n] : [0, 0, -1, 0]; });
    const sets = o.c.dataset.words, base = boxes.length;
    o.sets = sets ? sets.split('|').map((x) => { boxes.length = base; const l = x.split(' ').map((w) => WORDS.indexOf(w)), got = spots(l.slice()); return l.map((k) => got.find((g) => g[2] === k) || [0, 0, -1, 0]); }) : null;
    o.wp = o.sets ? o.sets[0] : spots(pick(o.q));
  }`);
    /* the prize's code slowly changes colour (Gandalf, 2 Jan 2027): a calm rainbow, one round in 24 seconds, and the colour runs on over the
       card. Rolling waves of light and the three type colours were tried and dropped ("this is too much haha", "keep the rain we had") */
    const i = s.indexOf('coderegen: `') + 12, j = s.indexOf('`', i), main = 'void main(){vec2 u=v;bool own=uX>.5;';
    const body = swap(s.slice(i, j).replace(/\buC\b/g, 'kC'), main, main + 'kC=uC;if(uX>.8){float w=uT/24.+u.x*.3+u.y*.8;vec3 h=.5+.5*cos(6.2832*(w-vec3(0.,.333,.667)));kC=min(vec3(1.),h/max(h.r,max(h.g,h.b))*.9+.1);}');
    /* lit signs keep their colour instead of turning white, and the rain is a little stronger, or you would not see the colours change */
    /* it runs on behind the name: the pack foil leaves a gap there (Gandalf, 2 Jan 2027: "the coded rain is completely gone behind, weird") */
    const vivid = [['float gl=(1.-inNm)*', 'float gl=(own?1.:1.-inNm)*'], ['mix(kC,vec3(1.),.62)*gl*hot', 'mix(kC,vec3(1.),.14)*gl*hot'], ['mix(kC,vec3(1.),.3)', 'mix(kC,vec3(1.),.1)'], ['(own?.48:.58)', '(own?.72:.58)']].reduce((b, [x, y]) => swap(b, x, y), body);
    /* data-codename="gold" keeps the card's own colour and has the champion words; "rainbow" has only 1337 in the code */
    s = swap(s, 'gl.uniform1f(u.uX, o.own ? 1 : 0)', "gl.uniform1f(u.uX, o.own ? (o.c.dataset.codename === 'rainbow' ? 1 : .6) : 0)");
    s = swap(s, '(o.wp || [[', "((o.c.dataset.codename !== 'rainbow' && o.wp) || [[");
    s = s.slice(0, i) + 'vec3 kC;' + vivid + s.slice(j);
  } else s = swap(s, "lit && d < 1 ? '#7a3d00' : '#d98200'", "mc.querySelector('[data-codename]').dataset.codename === 'gold' ? (lit && d < 1 ? '#7a3d00' : '#d98200') : " + "'hsl(' + (((t / 24 + x * size / 400) % 1) * 360).toFixed(0) + ' 95% ' + (lit && d < 1 ? 30 : 45) + '%)'");
  fs.writeFileSync(path.join(OUT, 'foil', f), s);
});
/* The prizes are drawn with the game's own card face (Gandalf, 2 Jan 2027: "keep desc text normal, i wanna be able to use the card too"). It
   comes from the same branch as the foil. Its styles only count inside .gamecard, so they never touch this page. */
{
  const git = (f) => require('child_process').execFileSync('git', ['show', 'origin/claude/project-thread-l92x2y:prototypes/bench-v2/' + f], { cwd: P, encoding: 'utf8', maxBuffer: 1e8 });
  const face = ['mosjes-ui', 'finish', 'borderless', 'finish-woozy', 'finish-elite'].map((f) => git('css/' + f + '.css')).join('\n').replace(/@import[^;]+;/g, '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/:root/g, ':scope').replace('.mc:has(.fxc[data-codename]) .names .n1', '.mc:has(.fxc[data-codename="gold"], .fxw[data-codename="gold"]) .names .n1').replace('.mc:has(.fxc[data-codename]) .names {', '.mc .names {');
  fs.writeFileSync(path.join(OUT, 'foil/card.css'), '@scope (.gamecard) {\n' + face + '\n}\n');
  const c = require('vm').createContext({}); require('vm').runInContext(git('js/deck.js'), c);
  fs.writeFileSync(path.join(OUT, 'foil/game-card.js'), git('js/mosjes-cards.js') + '\n;League.CUP = ' + JSON.stringify(c.MOSJES_DECK.cards.find((x) => x.id === 'elites')) + ';\n');
}
['style.css', 'match.css'].forEach((f) => put(path.join(P, f), f));
['Sora', 'DMSans'].forEach((f) => put(path.resolve(P, '../../assets/fonts', f + '-Variable.woff2'), 'fonts/' + f + '-Variable.woff2'));
const tags = js.map((f) => `<script src="game/${f.slice(3)}"></script>`).join('\n') + '\n<script>MosjesEngine.setDeck(MOSJES_DECK)</script>';
fs.writeFileSync(path.join(OUT, 'index.html'), fs.readFileSync(path.join(P, 'index.html'), 'utf8').replace('<!-- ENGINE -->', tags));

/* The live match: the game's own battle board, its scripts and its styles in one file each. */
const page = fs.readFileSync(path.join(B, 'index.html'), 'utf8'), read = (f) => fs.readFileSync(path.join(B, f), 'utf8');
const all = [...page.matchAll(/<script src="(js\/[^"]+\.js)"/g)].map((m) => m[1]);
const board = all.slice(all.indexOf('js/deck.js'), all.indexOf('js/ui/app.js') + 1).concat('js/app/bot-decks.js', 'js/app/autobattle-rules.js');
fs.writeFileSync(path.join(OUT, 'game/board.js'), board.map((f) => read(f).replace(/ · Auto battle/g, ' · League')).join('\n;\n'));
const css = [...page.matchAll(/href="(css\/[^"]+\.css)"/g)].map((m) => m[1]).filter((f) => !/theme-light/.test(f));
fs.mkdirSync(path.join(OUT, 'css'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'css/board.css'), css.map(read).join('\n').replace(/\.\.\/\.\.\/\.\.\/assets\/fonts/g, '../fonts').replace(/\.\.\/\.\.\/img\//g, '../img/'));
['img/card-back.svg', ...['img/card', 'img/dice'].flatMap((d) => fs.readdirSync(path.join(B, d)).map((f) => d + '/' + f))].forEach((f) => put(path.join(B, f), f));
fs.renameSync(path.join(OUT, 'board/board.html'), path.join(OUT, 'board.html'));
