/* League try-out: the Swap cards window. First the card that goes out, then the one that comes in. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  const pic = (id) => `<img src="cards/${id}.webp" alt="" loading="lazy">`;
  const row = (id, act, n, good, on) => `<button class="card" data-do="${act}" data-id="${id}" aria-pressed="${!!on}">${pic(id)}<span><b>${U.esc(L.def(id).name)}${n > 1 ? ` × ${n}` : ''}</b><small>${U.esc(L.def(id).text || '')}</small>${good ? `<small class="good">${good}</small>` : ''}</span></button>`;
  /* out = the card that is picked to go, or ''. */
  U.swap = (id, swaps, style, out) => {
    const deck = L.tuned(id, swaps), name = L.STYLES[style].name, good = (c) => L.suits(style, c, deck.cards) && `Good for ${name}`;
    const full = swaps.length >= L.SWAPS, again = (c) => swaps.some((x) => x[1] === c);   // a card that came in can still be changed
    return `<div class="swap ${out ? 'picked' : ''}"><header><div><h2>Swap cards</h2><p>${U.esc(deck.name)}, ${swaps.length} of ${L.SWAPS} swapped. Your Mosjes and Basic Energy stay.</p></div><button class="btn primary" data-do="close">Done</button></header>
      ${swaps.length ? `<ul class="swaps">${swaps.map(([a, b], i) => `<li>${U.esc(L.def(a).name)} out, <b>${U.esc(L.def(b).name)}</b> in <button data-do="unswap" data-i="${i}">Undo</button></li>`).join('')}</ul>` : ''}
      <div class="lists"><section><h3>1. Goes out</h3>${L.outs(deck).filter((c) => !full || again(c)).map((c) => row(c, 'out', deck.cards[c], good(c), c === out)).join('')}</section>
      <section class="ins"><h3>2. Comes in</h3>${out ? `<button class="btn back" data-do="out" data-id="">Pick another card to go out</button>${L.ins(deck, style).filter((c) => c !== out).map((c) => row(c, 'in', 1, good(c))).join('')}` : `<p class="muted">${full ? 'You have swapped 4 cards. Undo one to pick another.' : 'First pick a card that goes out.'}</p>`}</section></div></div>`;
  };
})(window);
