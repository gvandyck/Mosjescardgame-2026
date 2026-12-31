/* Bench v2: the copies in the Collection's card viewer (Gandalf, 20 Dec, mock-up B: "remove all the numbers").
   "Which foil": one button per finish you own, with how many (deck copies counted in). Under it one sideways strip with
   that foil's copies: a small picture of each, the "looks like 8–10" guess, the loose ones best looking first, the deck
   copies at the end ("In deck"). The picked copy is the one Grade, Express and Sell use; the big card shows it.
   MosjesCopyList.markup(list, i, inDeck, look, thumb) → html (look(s) = { lo, hi }, thumb(s) = a small card); data-copy is the copy's own index,
   data-foil a finish. bestIndex(list, fin, inDeck, look) = the copy a foil button picks. mount(strip, left) drags + scroll. */
(function (global) {
  'use strict';
  const ORDER = ['dubbel', 'wavey', 'confetti', 'coderegen', 'grinna', 'woozy', 'holo', 'normal'];
  const NAME = { dubbel: 'Fuzzy', wavey: 'Wavey', confetti: 'Confetti', coderegen: 'Elite', grinna: 'Grinna', woozy: 'Trippy', holo: 'Holo', normal: 'Plain' };
  const fin = (s) => (NAME[s.finish] ? s.finish : 'normal');

  /* One foil's copies in strip order: loose ones best looking first, then the deck ones (also best first). */
  function ordered(list, f, inDeck, look) {
    const all = list.map((s, n) => ({ s, n })).filter((x) => fin(x.s) === f).map((x) => Object.assign(x, { deck: !!inDeck(x.s), g: look(x.s) }));
    const best = (a, b) => (b.g.lo * 10 + b.g.hi) - (a.g.lo * 10 + a.g.hi) || a.n - b.n;
    return all.filter((x) => !x.deck).sort(best).concat(all.filter((x) => x.deck).sort(best));
  }
  const bestIndex = (list, f, inDeck, look) => (ordered(list, f, inDeck, look)[0] || { n: 0 }).n;

  function markup(list, i, inDeck, look, thumb) {
    if (list.length < 2) return '';
    const cur = fin(list[i]), counts = {};
    list.forEach((s) => { counts[fin(s)] = (counts[fin(s)] || 0) + 1; });
    const kinds = ORDER.filter((f) => counts[f]);
    const foils = kinds.length < 2 ? '' : '<p class="cc-h">Which foil</p><div class="cc-foils" role="group" aria-label="Which foil">' +
      kinds.map((f) => '<button class="chip' + (f === cur ? ' on' : '') + '" data-foil="' + f + '" aria-pressed="' + (f === cur) + '">' +
        NAME[f] + ' <span>' + counts[f] + '</span></button>').join('') + '</div>';
    const tiles = ordered(list, cur, inDeck, look).map((x) => {
      const on = x.n === i, range = x.g.lo + '–' + x.g.hi;
      return '<button class="cc-tile' + (on ? ' on' : '') + (x.deck ? ' in-deck' : '') + '" data-copy="' + x.n + '" aria-pressed="' + on + '" aria-label="' +
        NAME[cur] + ' copy, looks like ' + range + (x.deck ? ', in your deck' : '') + '"><span class="cc-thumb" aria-hidden="true">' + thumb(x.s) + '</span>' +
        '<b>' + range + '</b>' + (x.deck ? '<small>In deck</small>' : '') + '</button>';
    }).join('');
    return '<div class="cond-copies cc-pick">' + foils + '<p class="cc-h">Which copy <span>best looking first</span></p>' +
      '<div class="cc-strip" data-fin="' + cur + '" role="group" aria-label="Your ' + NAME[cur] + ' copies">' + tiles + '</div></div>';
  }

  /* The strip: back where it was after a redraw (same foil), else the picked copy in view. A mouse drag scrolls it
     sideways and picks nothing; fingers scroll it natively. */
  function mount(strip, left) {
    if (!strip) return;
    if (left != null) strip.scrollLeft = left;
    else {
      const on = strip.querySelector('.on');
      if (on && on.offsetLeft + on.offsetWidth > strip.clientWidth) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2;
    }
    let d = null, dragged = false;
    strip.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) { d = { x: e.clientX, left: strip.scrollLeft, id: e.pointerId, moved: false }; dragged = false; } });
    strip.addEventListener('pointermove', (e) => {
      if (!d) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 6) { d.moved = true; try { strip.setPointerCapture(d.id); } catch (err) { /* gone */ } strip.classList.add('dragging'); }
      if (d.moved) strip.scrollLeft = d.left - dx;
    });
    const end = () => { if (!d) return; dragged = d.moved; d = null; strip.classList.remove('dragging'); };
    strip.addEventListener('pointerup', end);
    strip.addEventListener('pointercancel', end);
    strip.addEventListener('click', (e) => { if (dragged) { dragged = false; e.stopPropagation(); e.preventDefault(); } }, true);
    strip.addEventListener('dragstart', (e) => e.preventDefault());
  }
  global.MosjesCopyList = { markup, bestIndex, mount };
})(window);
