/* Bench v2: the booster box (15 Dec 2026), a real display box in CSS 3D: same art and colours as its pack (js/eclipse/face.js).
   Everything is in em of the box (1em = 1% of its width), so --bw sizes the whole thing. Looks: css/box.css.
   MosjesBoxArt.html(pk, o): o.topper = the face-down card standing on the lid (Shop); o.packs = draw the packs inside (opening). */
(function (global) {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ROWS = 5;

  function packs(pk) {
    let out = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < 2; c++) {
      out += '<span class="bx-pack" style="--c:' + c + ';--r:' + r + '">' + global.MosjesEclipse.face(pk) + '</span>';
    }
    return out;
  }

  function html(pk, o) {
    o = o || {};
    const name = esc(pk.face);
    return '<span class="bbox bx-' + esc(pk.look) + (o.topper ? ' topped' : '') + '" aria-hidden="true"><span class="bx-shadow"></span>' +
      (o.topper ? '<i class="bx-glow"></i>' : '') + '<span class="bx-3d">' +
      '<span class="bx-f bx-back"></span><span class="bx-f bx-floor"></span>' +
      (o.packs ? packs(pk) : '') +
      '<span class="bx-f bx-left"><b>' + name + '</b></span><span class="bx-f bx-right"><b>' + name + '</b></span>' +
      '<span class="bx-f bx-front"><b>' + name + '</b><i>BOOSTER BOX</i><em>' + pk.box.count + ' PACKS</em></span>' +
      '<span class="bx-lid"><span class="bx-f bx-top"></span><span class="bx-f bx-in"></span>' +
        '<span class="bx-f bx-lip"></span><span class="bx-f bx-lip-l"></span><span class="bx-f bx-lip-r"></span></span>' +
      (o.topper ? '<span class="bx-card"><img src="' + global.MosjesHolo.BACK_SRC + '" alt="" draggable="false"></span>' : '') +
      '</span></span>';
  }

  global.MosjesBoxArt = { html };
})(window);
