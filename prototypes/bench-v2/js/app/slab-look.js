/* Bench v2: what a slab's label says and which design it gets (Gandalf, 7 Dec 2026): every slab reads the same,
   MOSJES GRADING and "card name - style"; every grade 10 has its own design in its finish's texture, every other grade
   is the same white label with the finish's pattern. The looks are in css/slab-labels.css, one class per design.
   MosjesSlabLook: KICKER, cls(finish, grade) → classes for the case, name(cardName, finish) → html,
   mark(finish, grade) → the Obby mark (only the Wavey 10 and the Fuzzy 10 have one),
   caseCls(slab) → the classes of its Slab Studio case colour, '' for the plain case (css/slab-cases.css). */
(function (global) {
  'use strict';
  const KICKER = 'MOSJES GRADING';
  const STYLE = { normal: 'Common', holo: 'Holo', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const fin = (finish) => (STYLE[finish] ? finish : 'normal');
  const ten = (grade) => grade != null && +grade === 10;   // a grade still rolling is not a 10 yet
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const cls = (finish, grade) => (ten(grade)
    ? 'lk lk-' + fin(finish) + '-10' + (finish === 'wavey' ? ' wv' : '')
    : 'lk lk-' + fin(finish));
  const name = (cardName, finish) => '<span class="cn">' + esc(cardName) + '</span><span class="st"> - ' + STYLE[fin(finish)] + '</span>';
  const mark = (finish, grade) => (ten(grade) && (finish === 'wavey' || finish === 'dubbel') ? '<img class="sl-mark" src="img/card/obby-mark.svg" alt="" aria-hidden="true">' : '');

  /* The slab may come from the Market or a friend: MosjesSlabExtras.read only lets the known colours through. */
  const caseCls = (slab) => {
    const X = global.MosjesSlabExtras, c = X ? X.read(slab).case : 'clear';
    return c === 'clear' ? '' : ' cs cs-' + c;
  };

  global.MosjesSlabLook = { KICKER, cls, name, mark, caseCls };
})(typeof window !== 'undefined' ? window : globalThis);
