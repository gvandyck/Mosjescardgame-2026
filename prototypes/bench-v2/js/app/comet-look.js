/* Bench v2: the Comets boost on a slab's card (Gandalf, 22 Dec 2026, the approved "Two comets, opposite" draft). Two comets that travel round the card frame, always opposite each other, on top of the card's own foil.
   Looks: css/comets.css. Only markup here; nothing is animated by JavaScript.
   Three builds, so a list of slabs stays cheap (most of all on a phone):
     full   the big views (a slab drawn with its tilt: slab page, zoom, Studio, Look closer, showcase): each comet is a row
            of 36 short strokes that follow the rounded line.
     lite   the same on a phone or a touch screen: 18 strokes a comet, twice as far apart, and no glow on the tail.
     still  every list (vault grid, Collection, Market, Swap, pickers): nothing moves. The two tails are one gradient cut
            to the line, plus two heads: 4 elements a card.
   MosjesCometLook.on(cardHtml, slab, big) → the card's html with the comets, or unchanged for a slab without the boost. */
(function (global) {
  'use strict';
  const TAIL = 36;   // css/comets.css counts a stroke's place in the tail (--j) on this scale
  const lite = () => !!(global.matchMedia && global.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const has = (slab) => !!(global.MosjesSlabExtras && global.MosjesSlabExtras.read(slab).comets);

  /* One comet, tail first and its head (j 0) last. step 2 = every other stroke. */
  function comet(side, step) {
    let h = '';
    for (let j = TAIL - step; j >= 0; j -= step) h += '<s class="' + side + (j ? '' : ' h') + (step === 1 && j < 12 ? ' g' : '') + '" style="--j:' + j + '"></s>';
    return h;
  }
  const moving = (step) => '<i class="cmt-run' + (step > 1 ? ' lite' : '') + '" aria-hidden="true">' + comet('a', step) + comet('b', step) + '</i>';
  const still = () => '<i class="cmt-tails" aria-hidden="true"></i><i class="cmt-run still" aria-hidden="true"><s class="a h" style="--j:0"></s><s class="b h" style="--j:0"></s></i>';
  const layer = (big) => (big ? moving(lite() ? 2 : 1) : still());   // no resting line (Gandalf, 22 Dec): only the comets

  function on(cardHtml, slab, big) {
    if (!has(slab)) return cardHtml;
    /* Just before the edge words, in the same layer as they are (a slabbed card's print is its own layer): the words'
       black box lies above the line, so a comet slides in behind the text and comes out the other side. */
    const html = cardHtml.replace('<article class="mc ', '<article class="mc cmt '), words = '<div class="elab l">';
    return html.indexOf(words) >= 0 ? html.replace(words, layer(big) + words) : html.replace(/<\/article>\s*$/, layer(big) + '</article>');
  }

  global.MosjesCometLook = { on, has, layer };
})(typeof window !== 'undefined' ? window : globalThis);
