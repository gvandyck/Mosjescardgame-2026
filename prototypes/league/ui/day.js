/* League try-out: the day. Tonight's opponent, which of your three decks plays, and the table. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  const LIKE = (m) => { const r = m.hit / m.all; return r > .6 ? ['good', 'Strong against them'] : r > 0 ? ['ok', 'Some hits on their weakness'] : ['bad', 'No hits on their weakness']; };

  const squad = (id, i, S) => L.mosjes(id).map((m) => { const b = U.bonus(S.clubs[i].boost, m.id);
    return `<li>${U.face(m.id, i)}<b>${U.esc(m.def.name)}</b>${b ? `<small class="plus">${b}</small>` : ''}</li>`; }).join('');

  /* The four ways to play, with how well this deck fits each of them. */
  const styles = (pick, style, swaps) => `<div class="styles" role="group" aria-label="Playstyle">${Object.entries(L.STYLES).map(([k, x]) => { const n = L.fit(k, L.tuned(pick, swaps).cards), what = k === 'chain' ? 'combo' : 'card';
    return `<button class="style" data-do="style" data-k="${k}" aria-pressed="${k === style}"><b>${x.name}</b><span>${x.text}</span><small class="${n > 3 || (k === 'chain' && n > 2) ? 'good' : ''}">${n || 'No'} ${what}${n === 1 ? '' : 's'} for it in this deck</small></button>`; }).join('')}</div>`;

  U.styles = styles;
  U.day = (S, pick, style, swaps, season, cards, weeks) => {
    const o = L.pair(S), club = L.CLUBS[o], their = club.decks[0], t = L.mosjes(their)[0], m = L.mosjes(pick)[0], place = L.place(S, 0);
    const weak = L.matchUp(pick, their).weak, extra = S.clubs[0].boost.draw;
    return `<header class="top"><p>${L.DAYS[S.night]} · evening ${S.night + 1} of ${L.NIGHTS}</p><button class="goal" data-do="prize" data-s="${season}" data-won="">You play for <b>${U.prizeName(season)}</b> in the rainbow foil</button><p>${S.night ? `You are <b>${U.th(place)}</b>. ` : ''}Your goal: top ${L.GOAL}.</p></header>
    <section class="tonight"><div class="half you">${U.art(m.id)}<div><b>You</b><span>${U.esc(L.deck(pick).name)}</span></div></div>
      <div class="vs"><small>Tonight</small><strong>20:00</strong></div>
      <div class="half them">${U.art(t.id)}<div><b>${U.esc(club.name)}</b><span>${S.night ? U.th(L.place(S, o)) + ' in the table' : ''}</span></div></div></section>
    <div class="cols"><div class="main">
      <section class="panel scout"><div><h2>${U.esc(club.name)}</h2><p>Most of their Mosjes are weak to <b>${weak}</b>. They play <b>${L.STYLES[L.PLAYS[their]].name}</b>.</p>${U.form(S.clubs[o])}</div><ul class="squad">${squad(their, o, S)}</ul></section>
      <section class="panel"><h2>Which deck plays tonight?</h2><div class="decks">${L.YOURS.map((d) => { const k = LIKE(L.matchUp(d, their));
        return `<div class="deck ${d === pick ? 'on' : ''}"><button class="choose" data-do="pick" data-id="${d}" aria-pressed="${d === pick}"><b>${U.esc(L.deck(d).name)}</b><span class="like ${k[0]}">${k[1]}</span></button><ul class="squad">${squad(d, 0, S)}</ul></div>`; }).join('')}</div>
      <h2>How does it play?</h2>${styles(pick, style, swaps)}
      <p class="swapbar"><button class="btn" data-do="swaps">Swap cards</button><span>${swaps.length ? swaps.map(([a, b]) => `${U.esc(L.def(a).name)} out, <b>${U.esc(L.def(b).name)}</b> in`).join('<br>') : 'Fit the deck to your style: up to 4 cards.'}</span></p>
      ${extra ? `<p class="plus">You start tonight with ${extra} extra card${extra > 1 ? 's' : ''}.</p>` : ''}
      <div class="go"><button class="btn primary" data-do="play">Go to 20:00</button><button class="btn" data-do="away">I’m not there tonight</button></div></section>
    </div><aside>${U.playfor(season)}${U.road(weeks, weeks.n)}${U.holder(S)}${U.sofar(L.card(S, season))}${U.table(S)}${U.scorers(S)}${U.cards(cards, weeks.cups)}</aside></div><p class="note">A try-out. The game’s bot plays every match with decks from Auto battle, not with your or your friends’ own decks.</p><p class="note"><button class="btn" data-do="jump">Skip to the last evening</button> <button class="btn" data-do="champ">Be champion on the last evening</button> <button class="btn" data-do="tofinal">Go to a final</button> <button class="btn" data-do="tofinal" data-sure="1">Win a final</button></p>`;
  };
})(window);
