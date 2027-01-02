/* League try-out: after the last evening your new cards turn over one by one, big on the screen (Gandalf, 2 Jan 2027: "its the final
   night, i should get a big huuuge reward with thw new card right?"). First your season card, then, for the champion, the
   season's Mosje in the rainbow foil. U.intro: the same way, the prize is shown before a season starts. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  U.reveals = (c) => (c.place === 1 ? 2 : 1);
  /* The foil measures the card, so it starts when the card lies still: the code rain then fades in over the picture. */
  document.addEventListener('animationend', (ev) => {
    const c = ev.animationName === 'flip' && ev.target.querySelector('.fxw'); if (!c) return;
    const n = c.cloneNode(); n.className = 'fxc in'; c.replaceWith(n);
  });
  const wait = (html) => (matchMedia('(prefers-reduced-motion: reduce)').matches ? html : html.replace('class="fxc"', 'class="fxw"'));
  const flip = (html) => `<div class="flip"><div class="rear"><img src="img/card-back.svg" alt=""></div><div class="front detail-stage">${wait(html)}</div></div>`;
  U.flip = flip;
  U.intro = (season) => `<section class="reveal gold huge"><i class="rays" aria-hidden="true"></i>
      <div class="say"><p>Season ${season} · Monday to Sunday</p><h1>This season you play for ${U.prizeName(season)}</h1></div>${flip(U.prize(season))}
      <div class="say"><p>In the rainbow foil. Only the champion gets it.</p><button class="btn primary" data-do="begin">Start the season</button></div></section>`;
  U.reveal = (c, step) => {
    const prize = step === 1, last = step + 1 >= U.reveals(c), gold = c.place === 1;
    return `<section class="reveal ${gold ? 'gold' : ''} ${prize ? 'huge' : ''}"><i class="rays" aria-hidden="true"></i>
      <div class="say"><p>${prize ? 'And for the champion' : `Season ${c.season} · ${U.th(c.place)} place`}</p><h1>${prize ? `You win the rainbow ${U.prizeName(c.season)}` : gold ? 'You are champion' : 'Your season card'}</h1></div>
      ${flip(prize ? U.prize(c.season, 1) : U.card(c))}
      <div class="say"><p>${prize ? 'There is only one, and it is yours.' : `${U.esc(L.def(c.id).name)} was your best Mosje. Nobody else has this card.`}</p>
      <button class="btn primary" data-do="next">${last ? 'See the final table' : 'There is one more'}</button></div></section>`;
  };
})(window);
