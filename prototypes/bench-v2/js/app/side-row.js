/* Bench v2: one row you scroll sideways (Gandalf, 7 Dec 2026: "make it a side carousel, no expand"). Swipe or trackpad /
   shift-wheel; with a mouse also an arrow at each side, gone at that end. No scrollbar. Looks: css/side-row.css.
   MosjesSideRow.html(items) → html around a list of <li>;  .wire(root, from, moved): put the row back at `from`, and
   moved(x) tells where it is now, so a redraw of the screen does not send it back to the start. */
(function (global) {
  'use strict';
  const calm = () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arrow = (dir, label, d) => '<button type="button" class="side-arrow" data-side="' + dir + '" aria-label="' + label + '">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg></button>';
  const html = (items) => '<div class="side-row"><ul>' + items + '</ul>' + arrow(-1, 'Scroll back', 'M15 5l-7 7 7 7') + arrow(1, 'Scroll on', 'M9 5l7 7-7 7') + '</div>';
  function wire(root, from, moved) {
    const box = root && root.querySelector('.side-row');
    if (!box) return;
    const list = box.querySelector('ul'), arrows = Array.from(box.querySelectorAll('.side-arrow'));
    const ends = () => {
      arrows[0].hidden = list.scrollLeft < 4;
      arrows[1].hidden = list.scrollLeft > list.scrollWidth - list.clientWidth - 4;
    };
    list.scrollLeft = from || 0;
    list.onscroll = () => { if (moved) moved(list.scrollLeft); ends(); };
    arrows.forEach((a) => { a.onclick = () => list.scrollBy({ left: +a.dataset.side * list.clientWidth * 0.85, behavior: calm() ? 'auto' : 'smooth' }); });
    if (global.ResizeObserver) new global.ResizeObserver(ends).observe(list);
    ends();
  }
  global.MosjesSideRow = { html, wire };
})(window);
