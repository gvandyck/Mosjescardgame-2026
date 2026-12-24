/* Bench v2: a sideways row you can grab and drag with the mouse, with < > buttons and soft edges (Gandalf, 21 Dec 2026:
   "make it a nice horizontal scroller, also with drag on hand"). Touch keeps its own swipe; the mouse wheel's sideways
   tilt and Shift+wheel work as usual. A drag of more than a few pixels never counts as a tap on a tile.
   attach(row): row = the scrolling element; its parent gets the buttons and the edge fades (css/drag-scroll.css).
   Used by the Market's "From players" row (js/app/market.js).
   attachDown(el): the same grab, up and down: the battle's card lists (js/ui/card-grid.js). */
(function (global) {
  'use strict';
  const MOVE = 6;   // px before a press becomes a drag

  function edges(row, box) {
    const max = row.scrollWidth - row.clientWidth;
    box.classList.toggle('ds-more-l', row.scrollLeft > 2);
    box.classList.toggle('ds-more-r', row.scrollLeft < max - 2);
  }
  function step(row, dir) {
    const tile = row.firstElementChild, gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const w = tile ? tile.getBoundingClientRect().width + gap : row.clientWidth * 0.8;
    const n = Math.max(1, Math.floor((row.clientWidth - 40) / w));
    row.scrollBy({ left: dir * n * w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* Hold the mouse and pull: the content follows the hand. axis 'x' = a row, 'y' = a list or pop-up. */
  function grab(el, axis) {
    const y = axis === 'y', at = (e) => (y ? e.clientY : e.clientX), pos = y ? 'scrollTop' : 'scrollLeft';
    let down = null, moved = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (y ? el.scrollHeight <= el.clientHeight : el.scrollWidth <= el.clientWidth) return;
      const r = el.getBoundingClientRect();
      if (e.clientX - r.left > el.clientLeft + el.clientWidth || e.clientY - r.top > el.clientTop + el.clientHeight) return;   // the scroll bar itself
      down = { at: at(e), from: el[pos], id: e.pointerId }; moved = false;
    });
    el.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const d = at(e) - down.at;
      if (!moved && Math.abs(d) < MOVE) return;
      if (!moved) { moved = true; el.setPointerCapture(e.pointerId); el.classList.add('ds-drag'); }
      el[pos] = down.from - d;
    });
    const up = () => {
      if (!down) return;
      down = null;
      if (!moved) return;
      moved = false;
      el.classList.remove('ds-drag');
      // let scroll-snap settle on the nearest tile, then swallow the click that ends the drag (only that one)
      const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      el.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => el.removeEventListener('click', eat, { capture: true }), 0);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('dragstart', (e) => e.preventDefault());   // pictures inside never start a browser drag
  }
  /* A list or pop-up you pull up and down (Gandalf, 24 Dec 2026). No buttons, no fades. */
  function attachDown(el) {
    if (!el || el.dataset.dsy) return;
    el.dataset.dsy = '1';
    grab(el, 'y');
  }

  function attach(row) {
    if (!row || row.dataset.ds) return;
    row.dataset.ds = '1';
    const box = row.parentElement;
    box.classList.add('ds-box');
    box.insertAdjacentHTML('beforeend',
      '<button type="button" class="ds-btn ds-l" aria-label="Scroll left" tabindex="-1">‹</button>' +
      '<button type="button" class="ds-btn ds-r" aria-label="Scroll right" tabindex="-1">›</button>');
    box.querySelector('.ds-l').onclick = () => step(row, -1);
    box.querySelector('.ds-r').onclick = () => step(row, 1);

    grab(row, 'x');
    row.addEventListener('scroll', () => edges(row, box), { passive: true });
    if (global.ResizeObserver) new ResizeObserver(() => edges(row, box)).observe(row);
    edges(row, box);
  }

  global.MosjesDragScroll = { attach, attachDown };
})(window);
