// The app icon "Foil Head" (Gandalf picked design A, 7 Dec 2026): the Obby mark (img/card/obby-mark.svg) in black on
// holo foil. Writes img/icon/:
//   favicon.svg, favicon-32.png   browser tab (rounded corners, see-through outside them)
//   apple-touch-icon.png (180)    iPhone home screen: full square, no see-through; iOS rounds it itself
//   icon-192.png, icon-512.png    manifest.webmanifest
//   icon-maskable-512.png         Android may cut this to a circle, so the head and sparkles are drawn smaller
// Run after changing the design:  node prototypes/bench-v2/tools/make-app-icon.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const img = path.join(__dirname, '..', 'img'), out = path.join(img, 'icon');
const MARK = fs.readFileSync(path.join(img, 'card/obby-mark.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
const FOIL = ['#ff5fc4', '#ffd36e', '#6dffc9', '#62a0ff', '#c58bff'];   // --foil-rainbow in css/mosjes-ui.css
const SHINE = [[0.26, 0], [0.33, 0.5], [0.4, 0], [0.66, 0], [0.7, 0.35], [0.76, 0]];
const SPARKLES = [[818, 220, 112], [190, 800, 82], [880, 760, 48], [180, 190, 42]];

/* The mark (871x1272) centred on (cx, cy), 780 high. */
const mark = (cx, cy, attrs) => {
  const s = 780 / 1272;
  return `<path transform="translate(${cx - 871 * s / 2} ${cy - 390}) scale(${s})" fill-rule="evenodd" d="${MARK}" ${attrs}/>`;
};
const sparkle = ([x, y, r]) => {
  const k = r * 0.16;
  return `<path fill="#fff" d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z"/>`;
};

/* round: corner radius on a 1024 canvas. scale: the size of the head and sparkles on the foil. */
function icon({ round = 0, scale = 1 } = {}) {
  const stops = FOIL.map((c, i) => `<stop offset="${i / (FOIL.length - 1)}" stop-color="${c}"/>`).join('');
  const shine = SHINE.map(([at, o]) => `<stop offset="${at}" stop-color="#fff" stop-opacity="${o}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient><linearGradient id="s" x1="0" y1="0" x2="1" y2="0.6">${shine}</linearGradient><clipPath id="c"><rect width="1024" height="1024" rx="${round}"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="1024" height="1024" fill="url(#f)"/><rect width="1024" height="1024" fill="url(#s)"/>
<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
${mark(540, 538, 'fill="#050505" opacity="0.32"')}
${mark(512, 506, 'fill="#050505" stroke="#fff" stroke-width="52" stroke-linejoin="round" paint-order="stroke"')}
${SPARKLES.map(sparkle).join('')}
</g></g></svg>
`;
}

const PNGS = [
  { name: 'favicon-32.png', size: 32, round: 225 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'icon-maskable-512.png', size: 512, scale: 0.82 }
];

(async () => {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'favicon.svg'), icon({ round: 225 }));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const p of PNGS) {
    await page.setViewportSize({ width: p.size, height: p.size });
    await page.setContent('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + icon(p));
    await page.screenshot({ path: path.join(out, p.name), omitBackground: !!p.round });
  }
  await browser.close();
  console.log('App icons → ' + path.relative(process.cwd(), out));
})();
