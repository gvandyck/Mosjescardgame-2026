/* League try-out: the final of the month. F = { n: which month, four, semis: [{a, b, won, ko}], last: {a, b, won, ko} }: first the two
   semi-finals, then the final, then who won. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui, name = (i) => U.esc(L.CLUBS[i].name), lead = (i, pick) => L.mosjes(i ? L.CLUBS[i].decks[0] : pick)[0].id;
  const many = (i) => / & |Jongens/.test(L.CLUBS[i].name);
  const how = (c) => (c.place === 1 ? `Champion of week ${c.week}` : `Number ${c.place} of week ${c.week}`);
  const clubs = (F) => F.semis || [[F.four[0].i, F.four[3].i], [F.four[1].i, F.four[2].i]].map(([a, b]) => ({ a, b }));
  const side = (g, i, F, pick) => `<div class="fin ${i === 0 ? 'me' : ''} ${g.won === undefined ? '' : g.won === i ? 'through' : 'out'}">${U.art(lead(i, pick))}<span><b>${name(i)}</b><small>${how(F.four.find((c) => c.i === i))}</small></span>${g.ko ? `<strong>${g.ko[i === g.a ? 0 : 1]}</strong>` : ''}</div>`;
  const game = (title, g, F, pick) => `<section class="panel tie"><h2>${title}</h2>${side(g, g.a, F, pick)}${side(g, g.b, F, pick)}</section>`;

  const deck = (pick, their) => `<div class="decks">${L.YOURS.map((d) => { const m = L.matchUp(d, their), r = m.hit / m.all;
    return `<div class="deck ${d === pick ? 'on' : ''}"><button class="choose" data-do="pick" data-id="${d}" aria-pressed="${d === pick}"><b>${U.esc(L.deck(d).name)}</b><span class="like ${r > .6 ? 'good' : r > 0 ? 'ok' : 'bad'}">${r > .6 ? 'Strong against them' : r > 0 ? 'Some hits on their weakness' : 'No hits on their weakness'}</span></button></div>`; }).join('')}</div>`;

  U.final = (F, pick, style, swaps) => {
    const semis = clubs(F), next = F.semis ? [F.last || { a: F.semis[0].won, b: F.semis[1].won }] : semis, mine = !F.last && next.find((g) => g.a === 0 || g.b === 0);
    const them = mine && (mine.a || mine.b), w = F.last && F.last.won, m = L.month(F.n), word = m.split(' ')[0];
    const title = !F.semis ? `The final of ${word}` : !F.last ? (mine ? 'You are in the final' : `${name(next[0].a)} against ${name(next[0].b)}`) : w ? `${name(w)} ${many(w) ? 'win' : 'wins'} the final` : 'You win the final';
    const text = !F.semis ? 'The four best of the month play for the 1337 card. There is only one.' : !F.last ? 'The winner gets the 1337 card of this month.'
      : w ? (L.CLUBS[w].bot ? `${name(w)} ${many(w) ? 'are' : 'is'} a bot club, so nobody gets the 1337 card of ${word}.` : `The 1337 card of ${word} goes to ${name(w)}.`) : `The 1337 card of ${word} is yours.`;
    return `<section class="finals"><div class="cup"><div class="detail-stage">${U.cup(F.n, F.last && !w)}</div><div><p>Last Sunday of ${m} · ${F.semis ? '21:15' : '21:00'}</p><h1>${title}</h1><p>${text}</p>
      ${F.last ? '<button class="btn primary" data-do="new">Start a new season</button>' : `<button class="btn primary" data-do="knock">${mine ? 'Play' : 'Watch'} the ${F.semis ? 'final' : 'semi-final' + (mine ? '' : 's')}</button>`}</div></div>
      <div class="ties">${game('Semi-final', semis[0], F, pick)}${game('Semi-final', semis[1], F, pick)}${F.semis ? game('Final', next[0], F, pick) : ''}</div>
      ${mine ? `<section class="panel"><h2>Which deck plays against ${name(them)}?</h2>${deck(pick, L.CLUBS[them].decks[0])}<h2>How does it play?</h2>${U.styles(pick, style, swaps)}</section>` : ''}</section>`;
  };
  U.cupWon = (n) => `<section class="reveal gold huge"><i class="rays" aria-hidden="true"></i><div class="say"><p>Winner of the final</p><h1>You win the 1337 card</h1></div>${U.flip(U.cup(n, 1))}
    <div class="say"><p>The only one of ${L.month(n)}.</p><button class="btn primary" data-do="cupdone">Continue</button></div></section>`;
  /* All month long, next to the week's prize: what the final is for, and who is in it. */
  U.road = (weeks, n) => `<section class="panel sofar"><button class="cardbtn" data-do="cup" data-n="${n}" data-won="" aria-label="The 1337 card of ${L.month(n)}">${U.cup(n)}</button><div><h2>The final of ${L.month(n).split(' ')[0]}</h2>
    <p class="muted">Win a week and you are in it. The winner gets the 1337 card.</p><ol class="road">${[0, 1, 2, 3].map((k) => `<li>${weeks[k] ? `<b>${name(weeks[k][0].i)}</b>` : k === weeks.length ? 'This week' : 'Open'}</li>`).join('')}</ol></div></section>`;
})(window);
