/* Bench v2 (Phase 76, D-05..D-08): the grade reveal after the sealing moment (js/app/fx-seal.js), in the same
   MomentFx 'grade' run started by js/app/slabs.js startSeal. The grade is decided and saved by seal() before any of this
   runs; the moment only plays it back (no randomness here).
     bars   the four scores fill one at a time in a glass strip directly under the slab (D-16, Gandalf 5 Dec)
     roll   the grade number on the label's own .num spins like a slot reel, slows, overshoots and settles (a 9 passes 10: near-miss)
     land   hit-stop: the number lands, every bar whose score equals the grade lights up, the label text fades in
     slam   10: GEM MINT 10 slam, rainbow ring, white flash, big shake, long buzz; 9: smaller MINT 9 slam; 1-8: no slam (D-06)
            With the slam a 10 gets its own label design (js/app/slab-look.js; 7 Dec): during the roll it is still white.
   barsHtml(s, { final }) is also the static report on the result screen (bars full, the grade-setting bar(s) marked), so the
   screen does not jump when the moment ends. The look lives in css/fx-grade.css. */
(function (global) {
  'use strict';
  const PARTS = [['centering', 'Centering'], ['corners', 'Corners'], ['surface', 'Surface'], ['print', 'Print']];

  function barsHtml(s, opts) {
    const fin = !!(opts && opts.final);
    const sc = s.scores || {}, H = (x) => Math.round((+x || 0) * 2) / 2;   // part scores in steps of ½ (20 steps, 6 Dec)
    const low = Math.min.apply(null, PARTS.map(([k]) => H(sc[k])));
    return '<ul class="gbars glass' + (fin ? ' final' : '') + '" aria-label="Grade report">' + PARTS.map(([k, name]) => {
      const v = H(sc[k]);
      return '<li class="gbar' + (fin && v === low ? ' glow-low' : '') + '" data-part="' + k + '">' +
        '<span class="gname">' + name + '</span><span class="gtrack"><i class="gfill" style="--v:' + (v / 10) + '"></i></span>' +
        '<b class="gscore">' + v + '</b></li>';
    }).join('') + '</ul>';
  }

  /* The reel: three cycles of 1-10, then 1..grade, then the number after it (10 after a 9, 1 after a 10). */
  /* Half grades (2 Dec): the reel spins on the whole part (9 for a 9.5) and the landing shows the full grade. */
  function reelHtml(grade) {
    const g = Math.floor(grade), rows = [];
    for (let c = 0; c < 3; c++) for (let n = 1; n <= 10; n++) rows.push(n);
    for (let n = 1; n <= g; n++) rows.push(n);
    rows.push(g >= 10 ? 1 : g + 1);
    const end = 30 + g - 1, over = g === 9 ? 1 : 0.3;
    return '<span class="greel" style="--reel-end:-' + end + 'em;--reel-over:' + over + 'em">' +
      rows.map((n) => '<span>' + n + '</span>').join('') + '</span><span class="gplain">' + grade + '</span>';
  }

  function buzz(p) { if (global.UI && global.UI.buzz) global.UI.buzz(p); }

  function addTo(layer, cls, text) {
    const el = document.createElement('div');
    el.className = cls;
    if (text != null) el.innerHTML = text;
    layer.appendChild(el);
    return el;
  }

  /* The finished slab's label and design replace the rolling white one. */
  function dressTen(slab, html) {
    const t = document.createElement('template');
    t.innerHTML = html || '';
    const done = t.content.querySelector('.mslab'), fresh = done && done.querySelector('.mslab-label'), live = slab.querySelector('.mslab-label');
    if (!fresh || !live) return;
    const look = (c) => c === 'wv' || c === 'lk' || c.indexOf('lk-') === 0;
    Array.from(slab.classList).filter(look).forEach((c) => slab.classList.remove(c));
    slab.classList.add.apply(slab.classList, Array.from(done.classList).filter(look));
    fresh.classList.add('gswap');
    live.replaceWith(fresh);
    const mark = fresh.querySelector('img.sl-mark');
    if (mark) mark.classList.add('gstamp');
  }

  function steps(stageEl, s, hooks) {
    const M = global.MomentFx;
    hooks = hooks || {};
    const slab = stageEl && stageEl.querySelector('.mslab');
    if (!slab || !s) return [];
    const g = s.grade, sc = s.scores || {};
    const bars = Array.prototype.slice.call((hooks.bars || stageEl).querySelectorAll('.gbars .gbar'))   /* the strip stands beside the slab in the pop-up */;
    const num = () => slab.querySelector('.mslab-label .num');
    const out = [];

    bars.forEach((li, i) => out.push({ stage: 'bar-' + (i + 1), ms: M.ms('bars', 0.25), go() { li.classList.add('on'); } }));

    out.push({ stage: 'roll', ms: M.ms('roll'), go() {
      const n = num();
      if (!n) return;
      n.innerHTML = reelHtml(g);
      n.classList.add('groll');
    } });

    out.push({ stage: 'land', ms: M.ms('hitstop'), go() {
      const n = num();
      if (n) {
        n.textContent = String(g);
        n.classList.remove('groll');
      }
      slab.classList.remove('rolling');
      if (hooks.tier) slab.classList.add(hooks.tier);
      slab.classList.add('landed');
      bars.forEach((li) => { if ((sc[li.dataset.part] | 0) === Math.floor(g)) li.classList.add('glow-low'); });   // the lowest part sets the grade (also for a half grade)
      const small = slab.querySelector('.mslab-label .sl-grade small');
      if (small && hooks.label) { small.textContent = hooks.label; small.classList.add('gsmall'); }
    } });

    if (g === 10) {
      out.push({ stage: 'slam', ms: M.ms('slam'), go() {
        dressTen(slab, hooks.finalSlabHtml);
        const layer = M.layer();
        addTo(layer, 'mfx-flash');
        const ring = addTo(layer, 'mfx-ring rainbow');
        const r = slab.getBoundingClientRect();
        ring.style.left = (r.left + r.width / 2) + 'px';
        ring.style.top = (r.top + r.height / 2) + 'px';
        addTo(layer, 'mfx-slam gem', 'GEM MINT 10');
        stageEl.classList.add('mfx-shake-big');
        buzz([50, 30, 50, 30, 120]);
      } });
    } else if (g >= 9) {   // 9 and 9.5 (half grades, 2 Dec): the smaller MINT slam
      out.push({ stage: 'slam', ms: M.ms('slam', 0.6), go() {
        addTo(M.layer(), 'mfx-slam mint', 'MINT ' + g);
        stageEl.classList.add('mfx-shake');
        buzz([40]);
      } });
    }

    return out;
  }

  global.MosjesGradeFx = { barsHtml, steps };
})(window);
