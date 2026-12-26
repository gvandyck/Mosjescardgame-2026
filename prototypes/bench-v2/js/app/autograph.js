/* Bench v2: an autograph drawn on a slab (design-signature.md and design-autograph.md, 8 Dec). It lies over the case and is
   measured in slab widths, so it fits a slab of any size; the pen gets thicker on a small one (css/autograph.css).
   "Obby House" is one drawn path (below, from obbyhouse.svg); a player's own name is written by js/app/hand-name.js.
   MosjesAutograph.html(slab) → '' (not signed) or the autograph · who(slab) → 'Obby House' | the signed name | ''. */
(function (global) {
  'use strict';
  const OBBY = 'M162.3 28.5 C154.2 31.2 130.6 33.6 113.5 44.9 C96.5 56.2 73.7 78.4 60.0 96.4 C46.3 114.3 35.8 135.8 31.3 152.5 C26.8 169.3 27.5 188.4 33.0 197.0 C38.5 205.6 51.6 207.1 64.2 204.0 C76.9 200.9 94.2 191.1 109.0 178.3 C123.8 165.4 141.3 144.3 152.9 126.8 C164.5 109.2 174.4 88.2 178.4 73.0 C182.4 57.8 180.9 43.3 176.7 35.5 C172.6 27.7 163.0 24.2 153.5 26.2 C144.0 28.1 128.2 38.3 119.9 47.2 C111.7 56.2 104.7 71.0 104.0 80.0 C103.4 89.0 109.0 97.1 116.0 101.0 C123.1 104.9 137.9 103.2 146.5 103.4 C155.0 103.5 162.1 102.6 167.3 102.0 C172.6 101.4 172.1 104.7 178.0 100.0 C183.9 95.3 195.7 81.3 202.8 74.0 C210.0 66.7 219.2 59.3 221.0 56.0 C222.8 52.7 218.2 49.3 213.6 54.0 C209.1 58.7 205.5 61.3 193.4 84.0 C181.4 106.7 148.4 171.3 141.4 190.0 C134.4 208.7 146.3 198.0 151.4 196.0 C156.4 194.0 169.9 181.7 171.5 178.0 C173.1 174.3 159.6 173.7 160.8 174.0 C162.1 174.3 169.1 187.0 178.8 180.0 C188.5 173.0 206.4 149.7 219.1 132.0 C231.8 114.3 248.5 85.7 254.8 74.0 C261.1 62.3 259.3 61.0 256.9 62.0 C254.6 63.0 252.6 59.0 240.8 80.0 C229.0 101.0 193.5 169.0 186.1 188.0 C178.6 207.0 191.0 196.0 196.0 194.0 C201.1 192.0 214.2 179.7 216.2 176.0 C218.1 172.3 206.0 171.7 207.5 172.0 C209.1 172.3 219.8 179.0 225.5 178.0 C231.2 177.0 240.7 163.7 241.6 166.0 C242.4 168.3 229.0 189.3 230.7 192.0 C232.5 194.7 245.4 187.0 252.1 182.0 C258.8 177.0 272.7 156.7 270.9 162.0 C269.1 167.3 253.0 197.0 241.2 214.0 C229.5 231.0 210.9 254.3 200.2 264.0 C189.6 273.7 178.2 275.0 177.5 272.0 C176.9 269.0 184.1 255.7 196.4 246.0 C208.6 236.3 234.6 224.0 251.2 214.0 C267.9 204.0 288.7 190.7 296.2 186.0 M392.3 52.0 C385.1 63.3 364.6 94.7 349.2 120.0 C333.8 145.3 308.0 190.0 299.8 204.0 M307.2 150.0 C312.9 146.7 326.3 135.3 341.8 130.0 C357.3 124.7 384.6 122.7 399.9 118.0 C415.1 113.3 423.4 110.7 433.3 102.0 C443.3 93.3 453.3 75.7 459.6 66.0 C465.8 56.3 471.2 46.3 471.0 44.0 C470.8 41.7 465.5 42.7 458.3 52.0 C451.1 61.3 440.4 79.3 428.0 100.0 C415.6 120.7 393.6 159.0 384.2 176.0 C374.7 193.0 370.2 199.3 371.3 202.0 C372.4 204.7 383.2 197.3 390.7 192.0 C398.2 186.7 414.3 172.7 416.2 170.0 C418.1 167.3 406.0 172.7 402.2 176.0 C398.4 179.3 393.6 186.5 393.4 190.0 C393.2 193.5 397.1 197.7 401.0 197.0 C404.9 196.3 413.3 190.2 416.8 186.0 C420.2 181.8 421.9 174.8 421.5 172.0 C421.1 169.2 413.5 168.0 414.5 169.0 C415.5 170.0 422.9 177.8 427.5 178.0 C432.1 178.2 441.1 168.3 442.2 170.0 C443.3 171.7 433.5 184.7 434.1 188.0 C434.6 191.3 439.7 193.0 445.4 190.0 C451.1 187.0 465.8 170.3 468.2 170.0 C470.6 169.7 459.4 185.0 460.1 188.0 C460.7 191.0 466.2 190.7 472.1 188.0 C478.0 185.3 491.4 173.3 495.5 172.0 C499.6 170.7 498.9 176.7 496.8 180.0 C494.7 183.3 481.8 190.7 482.7 192.0 C483.6 193.3 494.8 190.7 502.1 188.0 C509.3 185.3 522.0 179.3 526.2 176.0 C530.3 172.7 528.9 168.0 526.9 168.0 C524.9 168.0 515.7 172.3 514.2 176.0 C512.6 179.7 511.6 189.3 517.4 190.0 C523.2 190.7 532.4 185.0 548.8 180.0 C565.2 175.0 588.4 166.3 615.6 160.0 C642.8 153.7 695.7 145.0 711.7 142.0 M733.1 138.0 C733.9 137.7 737.0 136.3 737.8 136.0';
  const OBBY_BOX = { x: 10, y: -6, w: 740, h: 296 };
  const INK = { silver: ['#ffffff', '#c6d0e0', '#fdfeff', '#a3afc5', '#f1f4fc'], gold: ['#fff3c4', '#e6b24a', '#ffe9a0', '#c48d23', '#ffefb0'] };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const read = (s) => global.MosjesSlabExtras.read(s);
  const f = (n) => n.toFixed(2);
  let uses = 0;

  /* In slab widths (100 = the whole width). k scales the pen to this drawing's units. */
  function obby(sign) {
    const w = 84, h = w * OBBY_BOX.h / OBBY_BOX.w;
    return { d: OBBY, box: OBBY_BOX, width: w, height: h, left: 49.5 + (sign.x - .5) * 2.4 - w / 2, top: 48 + (sign.y - .5) * 2 - h / 2,
      rotate: -28 + sign.r * 3, k: 1 };
  }
  function own(sign) {
    const p = global.MosjesHand.place(sign.name, 100, sign);
    return p && Object.assign(p, { k: p.stroke / 8.5 });   // place() gave the pen for a slab 100px wide (8.5)
  }

  /* Written and placed by its owner (js/app/sign-layout.js): a font is a filled shape, the pen is a line. */
  const layout = (x) => (x.signedBy === 'obby' ? obby(x.sign) : x.sign.font ? global.MosjesSignLayout.place(x.sign) : own(x.sign));

  const who = (s) => { const x = read(s); return x.signedBy === 'obby' ? 'Obby House' : x.signedBy ? x.sign.name : ''; };

  function html(s) {
    const x = read(s);
    if (!x.signedBy) return '';
    const p = layout(x);
    if (!p) return '';
    const id = 'mk' + (++uses), b = p.box;
    const stops = INK[x.sign.ink === 'gold' ? 'gold' : 'silver'].map((c, i) => '<stop offset="' + i / 4 + '" stop-color="' + c + '"/>').join('');
    let nib = p.thin ? '<use href="#' + id + 'p"/>' : '';
    for (let i = -4; !p.thin && i <= 4; i++) nib += '<use href="#' + id + 'p" transform="translate(' + f(i * .6) + ' ' + f(-i * .75) + ')"/>';
    return '<span class="mk-box"><svg class="mk" viewBox="' + [b.x, b.y, b.w, b.h].join(' ') + '" role="img" aria-label="Signed by ' + esc(who(s)) +
      '" style="left:' + f(p.left) + 'cqw;top:' + f(p.top) + 'cqw;width:' + f(p.width) + 'cqw;height:' + f(p.height) + 'cqw;transform:rotate(' + f(p.rotate) + 'deg);--k:' + p.k.toFixed(4) + (p.thin ? ';--thin:' + p.thin : '') + '">' +
      '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + b.x + '" y1="' + b.y + '" x2="' + (b.x + b.w) + '" y2="' + (b.y + b.h) + '">' + stops +
      '</linearGradient><path id="' + id + 'p" d="' + p.d + '"/></defs><g fill="' + (p.thin ? 'url(#' + id + ')' : 'none') + '" stroke="url(#' + id + ')" stroke-linecap="round" stroke-linejoin="round">' + nib + '</g></svg></span>';
  }

  global.MosjesAutograph = { html, who };
})(window);
