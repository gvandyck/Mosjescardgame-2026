/* Bench v2 (Phase 76, D-09 / D-10): the sealing moment after "Seal & grade" (js/app/slabs.js startSeal).
   The grade is already decided and saved by seal() before any of this plays; the moment only plays it back.
   Four stages on the MomentFx runner (js/app/moments.js), timed as fractions of --dur-seal:
     slide  the card drops from above the open case into the well and settles with a small bounce
     snap   the lid lands on the case, the case pops (scale 1 → 1.045 → 1), a short buzz
     label  the white label drops into its slot with a wobble (still showing "?")
     shine  one diagonal shine crosses the plastic once
   Only classes and two small elements are added to the slab already on screen (never a re-render).
   .holo-3d (js/holo.js) wraps the whole .mslab and carries the tilt transform, so .mslab, .mslab-well and
   .mslab-label are free to animate. The look lives in css/fx-seal.css. */
(function (global) {
  'use strict';

  function steps(stageEl) {
    const M = global.MomentFx;
    const slab = stageEl && stageEl.querySelector('.mslab');
    if (!slab) return [];
    if (!slab.querySelector('.sfx-lid')) {
      const lid = document.createElement('i');
      lid.className = 'sfx-lid';
      lid.setAttribute('aria-hidden', 'true');
      const clip = document.createElement('span');
      clip.className = 'sfx-shine-clip';
      clip.setAttribute('aria-hidden', 'true');
      clip.innerHTML = '<i class="sfx-shine"></i>';
      slab.appendChild(lid);
      slab.appendChild(clip);
    }
    const add = (c) => () => slab.classList.add(c);
    return [
      { stage: 'slide', ms: M.ms('seal', 0.45), go: add('sfx-slide') },
      { stage: 'snap', ms: M.ms('seal', 0.15), go() { slab.classList.add('sfx-snap'); if (global.UI && global.UI.buzz) global.UI.buzz([20]); } },
      { stage: 'label', ms: M.ms('seal', 0.2), go: add('sfx-label') },
      { stage: 'shine', ms: M.ms('seal', 0.2), go: add('sfx-shine') }
    ];
  }

  global.MosjesSealFx = { steps };
})(window);
