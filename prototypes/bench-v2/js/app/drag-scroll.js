/* Bench v2: a sideways row you can grab and drag with the mouse, with < > buttons and soft edges (Gandalf, 21 Dec 2026:
   "make it a nice horizontal scroller, also with drag on hand"). Touch keeps its own swipe; the mouse wheel's sideways
   tilt and Shift+wheel work as usual. A drag of more than a few pixels never counts as a tap on a tile.
   attach(row): row = the scrolling element; its parent gets the buttons and the edge fades (css/drag-scroll.css).
   Used by the Market's "From players" row (js/app/market.js). */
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

    let down = null, moved = false;
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || row.scrollWidth <= row.clientWidth) return;
      down = { x: e.clientX, left: row.scrollLeft, id: e.pointerId }; moved = false;
    });
    row.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!moved && Math.abs(dx) < MOVE) return;
      if (!moved) { moved = true; row.setPointerCapture(e.pointerId); row.classList.add('ds-drag'); }
      row.scrollLeft = down.left - dx;
    });
    const up = () => {
      if (!down) return;
      down = null;
      if (!moved) return;
      row.classList.remove('ds-drag');
      // let scroll-snap settle on the nearest tile, then swallow the click that ends the drag
      row.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
      setTimeout(() => { moved = false; }, 0);
    };
    row.addEventListener('pointerup', up);
    row.addEventListener('pointercancel', up);
    row.addEventListener('dragstart', (e) => e.preventDefault());   // pictures inside never start a browser drag
    row.addEventListener('scroll', () => edges(row, box), { passive: true });
    if (global.ResizeObserver) new ResizeObserver(() => edges(row, box)).observe(row);
    edges(row, box);
  }

  global.MosjesDragScroll = { attach };
})(window);
