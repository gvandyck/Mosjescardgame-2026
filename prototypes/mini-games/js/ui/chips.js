/* ObbyCasino: chips. stack(coins) = columns of chips seen from the side, one column per colour. */
(function (G) {
  'use strict';
  const K = G.MGKit, KINDS = [[5000, '#e0a92e', '#8a5f10'], [1000, '#8b2fc9', '#4b1373'], [500, '#2f66d8', '#17387f'], [100, '#c42a3d', '#6e1220'], [20, '#e4e0ef', '#8f8aa8']];
  const chip = (top, side) => '<svg viewBox="0 0 64 40"><path d="M2 17v8c0 8 13 14 30 14s30-6 30-14v-8z" fill="' + side + '"/><path d="M9 28.5v7l8 2.6v-7zM28 32v7h8v-7zM47 31v7l8-2.6v-7z" fill="#fff" opacity=".85"/>' +
    '<ellipse cx="32" cy="17" rx="30" ry="15" fill="' + top + '"/><path d="M32 2v5M32 27v5M2 17h9M53 17h9M10.5 6.5l6 4M47.5 23.5l6 4M53.5 6.5l-6 4M16.5 23.5l-6 4" stroke="#fff" stroke-width="5" opacity=".85"/>' +
    '<ellipse cx="32" cy="17" rx="19" ry="9.5" fill="' + top + '"/><ellipse cx="32" cy="17" rx="19" ry="9.5" fill="#000" opacity=".16"/><ellipse cx="24" cy="11" rx="16" ry="5" fill="#fff" opacity=".16"/></svg>';
  function stack(coins) {
    const box = K.el('chips'); let left = Math.max(20, Math.floor(coins));
    for (const [v, top, side] of KINDS) {
      const n = Math.min(9, Math.floor(left / v)); left -= n * v; if (!n) continue;
      const col = K.el('chipcol', chip(top, side).repeat(n)); [...col.children].forEach((s, i) => { s.style.bottom = i * 8 + 'px'; s.style.animationDelay = i * 35 + 'ms'; });
      col.style.height = 40 + n * 8 + 'px'; box.append(col);
    }
    return box;
  }
  /* Slide a stack away: to = 'you' or 'them'. */
  const slide = (e, to) => e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(' + (to === 'you' ? 26 : -34) + 'vh) scale(.8)', opacity: 0 }], { duration: K.calm ? 1 : 520, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' });
  G.MGChips = { stack, slide };
})(window);
