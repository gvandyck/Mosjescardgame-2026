/* Bench v2: what a slab's label says and which design it gets (Gandalf, 7 Dec 2026): every slab reads the same,
   from the top: the style (where MOSJES GRADING was until 13 Dec), the card name, the cert; every grade 10 has its own design in its finish's texture, every other grade
   is the same white label with the finish's pattern. The looks are in css/slab-labels.css, one class per design.
   MosjesSlabLook: kicker(finish) → the style line (COMMON, HOLO, ...), cls(finish, grade) → classes for the case, name(cardName) → html,
   mark() → the Obby mark at the left of every label (Gandalf, 13 Dec; it was only on the Wavey 10),
   caseCls(slab) → the classes of its Slab Studio case colour, '' for the plain case (css/slab-cases.css). */
(function (global) {
  'use strict';
  const STYLE = { normal: 'Common', holo: 'Holo', woozy: 'Trippy', grinna: 'Grinna', coderegen: 'Elite', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const fin = (finish) => (STYLE[finish] ? finish : 'normal');
  const ten = (grade) => grade != null && +grade === 10;   // a grade still rolling is not a 10 yet
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const cls = (finish, grade) => (ten(grade)
    ? 'lk lk-' + fin(finish) + '-10' + (finish === 'wavey' ? ' wv' : '')
    : 'lk lk-' + fin(finish));
  const kicker = (finish) => STYLE[fin(finish)].toUpperCase();   // the foil on top, then the name, then the cert (Gandalf, 13 Dec)
  /* Never cut a name (Gandalf, 13 Dec): a longer name gets a smaller size (css/slab-labels.css .cn.n2 / .n3 / .n4). */
  const size = (n) => (n > 21 ? ' n4' : n > 17 ? ' n3' : n > 13 ? ' n2' : '');
  const name = (cardName) => '<span class="cn' + size(String(cardName).length) + '">' + esc(cardName) + '</span>';
  const mark = () => '<img class="sl-mark" src="img/card/obby-mark.svg" alt="" aria-hidden="true">';

  /* The slab may come from the Market or a friend: MosjesSlabExtras.read only lets the known colours through. */
  const caseCls = (slab) => {
    const X = global.MosjesSlabExtras, c = X ? X.read(slab).case : 'clear';
    return c === 'clear' ? '' : ' cs cs-' + c;
  };

  global.MosjesSlabLook = { kicker, cls, name, mark, caseCls };
})(typeof window !== 'undefined' ? window : globalThis);
