/* League try-out: after the match. The result, your reward, the morning paper and the new table. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  const WORD = { hp: 'HP', dmg: 'damage' };
  const offer = (o, i) => o.kind === 'draw'
    ? `<button class="offer" data-do="take" data-i="${i}"><span class="fan" aria-hidden="true"><i></i><i></i><i></i></span><b>${o.n} extra card${o.n > 1 ? 's' : ''}</b><small>At the start of the next match</small></button>`
    : `<button class="offer" data-do="take" data-i="${i}">${U.art(o.id)}<b>+${o.n} ${WORD[o.kind]}</b><small>${U.esc(U.full(L.def(o.id)))}, until the season ends</small></button>`;

  /* V = { games: small results, lead, rest, gifts, before, away, mine: { winner, ko, hero, heroKo } } */
  U.morning = (S, V, season) => {
    const r = V.mine, won = r.winner === 0, head = r.winner === null ? 'A draw' : won ? 'You won' : 'You lost';
    const over = S.night >= L.NIGHTS, place = L.place(S, 0);   // the last evening: no small reward, but the season's cards
    const gift = over ? `<section class="panel finale ${place === 1 ? 'gold' : ''}"><h2>${place === 1 ? 'You are champion' : 'The season is over'}</h2><p>${place === 1 ? `The belt, your season card in the Elite foil and the <b>1337 ${U.prizeName(season)}</b> are yours.` : `You finish <b>${U.th(place)}</b>, and your season card is ready. ${U.esc(L.table(S)[0].name)} ${/ & |Jongens/.test(L.table(S)[0].name) ? 'win' : 'wins'} the 1337 ${U.prizeName(season)}.`}</p><button class="btn primary" data-do="finish">${place === 1 ? 'Open your cards' : 'Open your season card'}</button></section>`
      : `<section class="panel"><h2>${won ? 'Pick your reward' : 'Pick a small reward'}</h2><p class="muted">Only for the league. Normal battles stay as they are.</p><div class="offers">${V.gifts.map(offer).join('')}</div></section>`;
    return `<section class="result ${won ? 'won' : ''}">${U.art(r.hero)}<div><p>${V.away ? 'You weren’t there, but your deck was' : 'Evening ' + S.night + ' of ' + L.NIGHTS}</p>
      <h1>${head}</h1><p>Best Mosje: <b>${U.esc(U.full(L.def(r.hero)))}</b>${r.heroKo ? `, ${r.heroKo} Knock Out${r.heroKo > 1 ? 's' : ''}` : ''}</p></div></section>
    <div class="cols"><div class="main">
      ${gift}
      <section class="panel paper"><h2>The morning paper</h2><p class="lead">${U.esc(V.lead)}</p>${V.rest.map((t) => `<p>${U.esc(t)}</p>`).join('')}</section>
      <section class="panel"><h2>The other matches</h2><ul class="others">${V.games.map((g) => `<li><b class="${g.w === 0 ? 'win' : ''}">${U.esc(g.a)}</b><span>${g.ko[0]}-${g.ko[1]}</span><b class="${g.w === 1 ? 'win' : ''}">${U.esc(g.b)}</b></li>`).join('')}</ul></section>
    </div><aside>${U.table(S, V.before)}${U.scorers(S)}</aside></div>`;
  };
})(window);
