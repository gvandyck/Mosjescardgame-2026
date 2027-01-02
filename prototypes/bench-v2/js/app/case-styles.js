/* Bench v2: the looks of the display case on a Profile (Gandalf, 26 Dec 2026): oak with felt, gold with velvet, water, fire, space...
   They come with your level (js/app/level-track-config.js), you put one on in Looks (p.stats.case), friends see it (benchFlex case).
   A look = a frame and an inside. Six are pictures (css/screens/case-styles.css, img/case/). Six are drawn by the graphics card at the
   exact size of the screen, once, with a little quiet life on top: js/app/case/ (loaded only when such a case is on the page).
   dress(id) → classes for the case; paint(root) → draws the live one in root, if there is one. */
(function (g) {
  'use strict';
  const doc = g.document;
  /* id: [frame, inside]; live = drawn. */
  const LOOKS = {
    'case-table': ['oak', 'felt green'], 'case-club': ['walnut', 'leather cognac'], 'case-jeweller': ['silver', 'felt blue'],
    'case-champion': ['gold', 'velvet'], 'case-museum': ['marble', 'linen'], 'case-carbon': ['carbon', 'leather dark'],
    'case-grass': ['vine', 'grass', 1], 'case-land': ['moss', 'land', 1], 'case-air': ['cloud', 'air', 1],
    'case-water': ['water', 'water', 1], 'case-fire': ['lava', 'coal', 1], 'case-space': ['ring', 'galaxy', 1]
  };
  const BARS = ['t', 'r', 'b', 'l'].map((s) => '<i class="cs-bar cs-' + s + '" aria-hidden="true"></i>').join('');
  const STAMP = (((doc.currentScript || {}).src || '').match(/\?v=\w+$/) || [''])[0];   // the build's stamp (tools/hosting/stamp-version.cjs)
  const FILES = ['cosmos', 'live', 'motion'].map((f) => 'js/app/case/' + f + '.js' + STAMP);
  const OVER = .42;      // how far a drawn frame may stick out, in slab widths
  const KEEP = 8;        // drawings kept, so going back to a Profile doesn't draw it again
  const kept = new Map();
  let loading = null, eye = null, later = 0;

  /* Outside data (a friend's look): only a known id. */
  const known = (id) => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(LOOKS, id) ? id : '');

  function dress(id) {
    const x = LOOKS[known(id)];
    if (!x) return { cls: '', mat: '', bars: '' };
    return { cls: ' cs cs-' + x[0] + (x[2] ? ' cs-live" data-case="' + id : ''), mat: x[2] ? '' : ' ' + x[1].split(' ').map((c) => 'csi-' + c).join(' '), bars: x[2] ? '' : BARS };
  }

  const script = (src) => new Promise((ok, no) => {
    const s = doc.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error(src));
    doc.head.appendChild(s);
  });
  function load() {
    loading = loading || FILES.reduce((p, f) => p.then(() => script(f)), Promise.resolve()).catch((e) => { loading = null; throw e; });
    return loading;
  }

  /* One drawing, or the same one from before. */
  function drawing(look, w, h, unit, more, note) {
    const key = [look, w, h, unit, note].join('|');
    let c = kept.get(key);
    if (!c) {
      c = doc.createElement('canvas');
      g.MosjesCaseLive.paint(c, look, w, h, unit, more);
      if (kept.size >= KEEP) kept.delete(kept.keys().next().value);
    }
    kept.delete(key); kept.set(key, c);   // the last one used goes last
    return c;
  }

  const still = () => !g.UI || !g.UI.animMode || g.UI.animMode() === 'off';

  /* The Fire case (Gandalf, 30 Dec 2026): dark red charcoal whose deep cracks breathe, embers behind and in front of the slabs, sparks off
     the edge, and a glow that creeps along the cracks of the edge. The moving parts are js/app/fire-run.js. */
  function burn(vf, put, o) {
    const mat = vf.querySelector('.vf-mat'), fire = (kind, cls, box, first) => {
      const c = put(doc.createElement('canvas'), cls + ' fire', box, first);
      if (g.MosjesEmbers) g.MosjesEmbers.lay(c, kind, { unit: o.unit, out: o.m, w: o.W, h: o.H, cracks: kind === 'case-glow' && drawing('f-lava', o.w, o.h, o.u, { box: o.box, glow: 2 }, 'cracks') });
      return c;
    };
    const hot = put(drawing('coal', o.back.width, o.back.height, o.u, { glow: 1 }, 'hot'), 'cs-in cs-breath', mat, o.back);
    fire('behind', 'cs-in', mat, hot);
    fire('case-glow', 'cs-heat', vf);
    fire('edge', '', vf);
    fire('front', 'cs-in', vf);
  }

  function draw(vf) {
    const [frame, inside] = LOOKS[vf.dataset.case], mat = vf.querySelector('.vf-mat'), hole = vf.querySelector('.vf-hole');
    const r = Math.min(2, g.devicePixelRatio || 1), W = vf.offsetWidth, H = vf.offsetHeight, unit = hole.offsetWidth / 1.07;
    const size = W + 'x' + H + (still() ? 'still' : '');
    if (!W || vf.dataset.drawn === size) return;
    vf.dataset.drawn = size;
    g.MosjesCaseMotion.stop();
    vf.querySelectorAll('canvas.cs-c').forEach((c) => c.remove());
    const put = (c, cls, box, first) => { c.className = 'cs-c ' + cls; if (first) first.after(c); else if (box === mat) mat.prepend(c); else box.append(c); return c; };
    const u = unit * r, back = put(drawing(inside, Math.round(mat.clientWidth * r), Math.round(mat.clientHeight * r), u, {}, ''), 'cs-in', mat);
    const m = Math.round(unit * OVER), w = Math.round((W + 2 * m) * r), h = Math.round((H + 2 * m) * r), box = [W / 2 / unit - .11, H / 2 / unit - .11];
    vf.style.setProperty('--m', m + 'px');
    const more = { box, back: frame === 'water' ? back : null, mat: [mat.clientWidth / 2 / unit, mat.clientHeight / 2 / unit] };
    /* The space cloud lies under the slabs, the others are a real edge. */
    const edge = put(drawing('f-' + frame, w, h, u, more, ''), 'cs-edge', frame === 'ring' ? mat : vf, frame === 'ring' ? back : null);
    if (frame === 'lava') { burn(vf, put, { back, edge, unit, u, w, h, m, W, H, box }); return; }
    const q = Math.min(1.5, r) / r, a = hole.getBoundingClientRect(), b = vf.getBoundingClientRect();   // the moving layer needs fewer pixels
    g.MosjesCaseMotion.run(put(doc.createElement('canvas'), 'cs-life', vf), frame, { w: Math.round(w * q), h: Math.round(h * q), u: u * q, m: m * r * q, frame: edge,
      room: [(a.left - b.left) / unit, (a.top - b.top) / unit] }, still());
  }

  /* Draws the live case in root. Until it is there (and without WebGL) the case has a plain colour. */
  function paint(root) {
    const vf = root && root.querySelector('.vf.cs-live');
    if (eye) { eye.disconnect(); eye = null; }
    if (!vf) return Promise.resolve();
    return load().then(() => {
      if (!vf.isConnected) return;
      const go = () => { if (vf.isConnected) try { draw(vf); } catch (e) { console.warn('[case] not drawn', e); } };
      go();
      eye = new g.ResizeObserver(() => { g.clearTimeout(later); later = g.setTimeout(go, 200); });
      eye.observe(vf);
    }).catch((e) => console.warn('[case] not loaded', e));
  }

  g.MosjesCaseStyles = { LOOKS, known, dress, paint };
})(window);
