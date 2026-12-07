// Regenerates css/finish.css from the signed-off docs/design/card-face-final/card-face.css (FINISHES + MOTION).
// Run after the design file changes: node prototypes/bench-v2/tools/make-finish-css.cjs
// Changes made for the game (nothing else is restyled):
//  - the Confetti tile path points at img/card/;
//  - "animate on its own" (.mc.anim) also applies while the pointer is over a card ([data-holo]:hover);
//  - js/holo.js drives the light: it sets the same variables as reference.html on .holo-3d and adds .live.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, '../../docs/design/card-face-final/card-face.css'), 'utf8');
const a = src.indexOf('/* ============ FINISHES ============');
if (a < 0) throw new Error('FINISHES section not found');
const ANIM = ':is(.mc.anim, [data-holo]:hover .mc)';
let css = src.slice(a)
  .replace(/url\("assets\/vissa\.svg"\)/g, 'url("../img/card/vissa.svg")')
  .replace(/url\("assets\/obby-confetti\.svg"\)/g, 'url("../img/card/obby-confetti.svg")')
  .replace(/\.mc\.anim\.(fin-confetti|fin-vissa)/g, ANIM + '.$1')
  .replace(/\.mc\.anim /g, ANIM + ' ');
// The pointer-driven light, for cards in a holo host (same variables as the reference's .tilt.live).
const live = src.slice(src.indexOf('.tilt.live .mc .art .pat-lit, .tilt.live .mc .art .pat-glow {'), src.indexOf('.tilt .glare'))
  .replace(/\.tilt\.live/g, '.holo-3d.live');
css = '/* Card finishes: Normal, Holo, Confetti (signed off 30 Nov 2026), Vissa (7 Dec 2026).\n   GENERATED from docs/design/card-face-final/card-face.css by tools/make-finish-css.cjs: edit that file, then run the tool. */\n' +
  css.trimEnd() + '\n\n/* In the game: js/holo.js sets --lx --ly --lx2 --ly2 --hx --hy on .holo-3d and adds .live while the pointer is over the card. */\n' + live.trimEnd() + '\n';
fs.writeFileSync(path.join(root, 'css/finish.css'), css);
console.log('css/finish.css written');
