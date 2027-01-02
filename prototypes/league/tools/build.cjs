/* League try-out: put the page, the game's engine, bot, cards and pictures in one folder.
   node prototypes/league/tools/build.cjs <out folder> (pictures: tools/pictures.py) */
const fs = require('fs'), path = require('path'), P = path.resolve(__dirname, '..'), B = path.resolve(P, '../bench-v2'), OUT = path.resolve(process.argv[2]);
const put = (from, to) => { const t = path.join(OUT, to); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(from, t); };
const js = [...fs.readFileSync(path.join(B, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:deck|bot[^"\/]*|engine\/[^"]+|app\/bot-decks)\.js)"/g)].map((m) => m[1]);
js.forEach((f) => put(path.join(B, f), 'game/' + f.slice(3)));
['rules', 'ui', 'board'].forEach((d) => fs.readdirSync(path.join(P, d)).forEach((f) => put(path.join(P, d, f), d + '/' + f)));
/* The Elite foil is not in the live game yet: it comes from the branch it was made on. */
fs.mkdirSync(path.join(OUT, 'foil'), { recursive: true });
const WORDS = ['KAMPIOEN', 'WINNER', 'TOURNAMENT OWNER', 'PWNED', 'SKILLED', 'SKILLER', 'PRO'];   // Gandalf, 2 Jan 2027: only these in the league's code rain, "to make it special" (at most 16 signs; the first one is on every card)
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('foil-elite.js changed: ' + a); return s.split(a).join(b); };
['foil-elite.js', 'foil-elite-name.js'].forEach((f) => {
  let s = require('child_process').execFileSync('git', ['show', 'origin/claude/project-thread-l92x2y:prototypes/bench-v2/js/' + f], { cwd: P, encoding: 'utf8' });
  if (f === 'foil-elite.js') {
    s = swap(s, s.match(/const WORDS = \[[^\n]*\];/)[0], 'const WORDS = ' + JSON.stringify(WORDS) + ';');
    /* on a big 1337 card the words also light up by themselves, one after the other, so a phone without a mouse shows them too */
    s = swap(s, 'on = w[2] >= 0 && o.h > .4 && d < (b[i] > .02 ? .2 : .15);', 'on = w[2] >= 0 && (o.h > .4 && d < (b[i] > .02 ? .2 : .15) || o.big && Math.floor(o.clk / 3) % 6 === i * 2);');
    /* the prize's code is a slow rainbow, one round in 20 seconds (Gandalf, 2 Jan 2027). Its bands bend like the Wavey foil, and waves of light
       (wv) roll up over the card with bright spots drifting through them: "like wavey, across the screen or have it change opacity on spots
       etc so also the bottom lights up sometimes" */
    const i = s.indexOf('coderegen: `') + 12, j = s.indexOf('`', i), main = 'void main(){vec2 u=v;bool own=uX>.5;';
    const body = swap(s.slice(i, j).replace(/\buC\b/g, 'kC'), main, main + `kC=uC;float wv=0.;if(own){
      float bend=.11*sin(u.x*5.5+uT*.55)+.07*sin(u.x*11.-uT*.8+u.y*4.),w=uT/20.+u.x*.25+u.y*.8+bend;
      vec3 h=.5+.5*cos(6.2832*(w-vec3(0.,.333,.667)));kC=min(vec3(1.),h/max(h.r,max(h.g,h.b))*.9+.1);
      float roll=.5+.5*sin(6.2832*(u.y*.95+bend*1.5+uT/9.)),spot=smoothstep(.4,.68,ns(u*vec2(2.6,3.2)+vec2(uT*.11,-uT*.07)));
      wv=clamp(roll*roll*roll*(.45+.55*spot)+.5*spot*smoothstep(.3,.9,sin(uT*.5+u.x*3.)*.5+.5),0.,1.);}`);
    /* lit signs keep their colour instead of turning white, and the rain is a little stronger, or you would not see the colours change */
    const vivid = [['base*=1.-.42*away;', 'base*=1.-.42*away;m=max(m,mix(kC,vec3(1.),.12)*gl*wv*.85);base=mix(base,base*.8+kC*.1,wv*.55);'], ['max(hot,near*.85)*smooth', 'max(max(hot,wv*.8),near*.85)*smooth'], ['mix(kC,vec3(1.),.62)*gl*hot', 'mix(kC,vec3(1.),.14)*gl*hot'], ['mix(kC,vec3(1.),.3)', 'mix(kC,vec3(1.),.1)'], ['(own?.48:.58)', '(own?.72:.58)']].reduce((b, [x, y]) => swap(b, x, y), body);
    s = s.slice(0, i) + 'vec3 kC;' + vivid + s.slice(j);
  } else {
    /* the code in the name fills every letter, all the time (Gandalf, 2 Jan 2027, pictures of names with code in only some letters): it has the
       rainbow's own colour at that spot of the card, and gets stronger when the same wave of light passes */
    s = swap(s, "const size = fs * .145,", `const W = mc.clientWidth || 1, H = mc.clientHeight || 1, X0 = .07, Y0 = .07;   // the name starts at about 7% of the card
    const spot = (px, py) => { const ux = X0 + px / W, uy = Y0 + py / H, bend = .11 * Math.sin(ux * 5.5 + t * .55) + .07 * Math.sin(ux * 11 - t * .8 + uy * 4);
      const roll = .5 + .5 * Math.sin(6.2832 * (uy * .95 + bend * 1.5 + t / 9)); return [((t / 20 + ux * .25 + uy * .8 + bend) % 1 + 1) % 1 * 360, roll * roll]; };
    const size = fs * .145,`);
    s = swap(s, "g.globalAlpha = lit ? 1 - d * .09 : .1; g.fillStyle = lit && d < 1 ? '#7a3d00' : '#d98200';",
      "const [hue, glow] = spot(x * size, i * step); g.globalAlpha = Math.min(1, .5 + .3 * glow + (lit ? .4 * (1 - d / 9) : 0)); g.fillStyle = 'hsl(' + hue.toFixed(0) + ' 95% ' + (hue > 40 && hue < 200 ? 36 : 50) + '%)';");
  }
  fs.writeFileSync(path.join(OUT, 'foil', f), s);
});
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
