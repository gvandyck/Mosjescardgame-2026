/* League try-out: the season card, drawn like a card of the game: the picture, the name on top, his season where the attacks are. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  const look = (c) => (c.place === 1 ? 'champion' : '');
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  /* The prizes have the game's own Elite foil, the code rain (Gandalf, 2 Jan 2027: no gold border, "we made a foil right? coded"). kind: rainbow
     = only 1337 in the code, for the week's champion; gold = the card 1337 with the champion words, for the final of the month.
     foil/foil-elite.js finds the canvas by itself. mc, holo-3d, names, n1, body and the two fades are the names it looks for on a card. */
  const foil = (id, artPos, kind) => (G.MosjesFoilElite ? G.MosjesFoilElite.layer({ id: 'elites', artPos }, `cards/${id}.webp`).replace(' data-codename', ` data-codename="${kind}"`) + '<i class="fade-top"></i><i class="fade-bottom"></i>' : '');
  U.card = (c) => {
    const d = L.def(c.id), bonus = U.bonus({ hp: { [c.id]: c.hp }, dmg: { [c.id]: c.plus } }, c.id);
    return `<div class="scard mc holo-3d t-${d.type} ${look(c)}" data-tilt><div class="face2"><img src="cards/${c.id}.webp" alt="" style="object-position:${U.esc(d.artPos || '50% 20%')}">
      <header><span class="names"><b class="n1">${U.esc(d.name)}</b><small>${U.esc(d.epithet || '')}</small></span><span class="no"><small>Season</small><b>${c.season}</b></span></header>
      <div class="story body">${c.big && c.big.ko ? `<p>Best evening: ${many(c.big.ko, 'Knock Out')} against ${U.esc(L.CLUBS[c.big.vs].name)}</p>` : ''}
        <dl><div><dt>Knock Outs</dt><dd>${c.ko}</dd></div><div><dt>Damage</dt><dd>${c.dmg}</dd></div><div><dt>Matches</dt><dd>${c.m}</dd></div></dl>
        <footer><span>${c.place === 1 ? (c.over ? 'Champion' : 'In the lead') : U.th(c.place) + (c.over ? ' place' : ' now')}${bonus ? ` · ${bonus}` : ''}</span><span>1 of 1</span></footer></div></div></div>`;
  };
  const open = (c, i) => `<button class="cardbtn" data-do="card" data-i="${i}" aria-label="Season ${c.season}: ${U.esc(U.full(L.def(c.id)))}">${U.card(c)}</button>`;
  /* On the day screen: the card so far. */
  U.sofar = (c) => (c ? `<section class="panel sofar">${open(c, -1)}<div><h2>Your season card so far</h2><p class="muted">Your best Mosje goes on it, and every match fills it. After the last evening it is yours, and nobody else has it.</p></div></section>` : '');
  /* The champion's prize: this season's Mosje (rules/prize.js) in the rainbow foil, the version where all the code is 1337. Until now only
     the card 1337 had it; the foil script knows that version by the id elites. */
  U.prize = (season, won) => { const d = L.def(L.prize(season));
    return `<div class="scard mc holo-3d t-${d.type} prize" data-tilt><div class="face2"><img src="cards/${d.id}.webp" alt="" style="object-position:${U.esc(d.artPos || '50% 20%')}">${foil(d.id, d.artPos, 'rainbow')}
      <header><span class="names"><b class="n1">${U.esc(d.name)}</b><small>${U.esc(d.epithet || '')}</small></span><span class="no"><small>Season</small><b>${season}</b></span></header>
      <div class="story body"><p class="l33t"><b>Rainbow</b> foil</p><footer><span>${won ? 'Champion' : 'For the champion'}</span><span>1 of 1</span></footer></div></div></div>`; };
  U.prizeName = (season) => U.esc(L.def(L.prize(season)).name);
  const openPrize = (season, won) => `<button class="cardbtn" data-do="prize" data-s="${season}" data-won="${won ? 1 : ''}" aria-label="The prize of season ${season}: ${U.prizeName(season)} in the rainbow foil">${U.prize(season, won)}</button>`;
  /* On the day screen, all season long. */
  /* The prize of the final: the card 1337 with the champion words, one for each month. */
  U.cup = (n, won) => `<div class="scard mc holo-3d prize cupcard" data-tilt><div class="face2"><img src="cards/1337.webp" alt="" style="object-position:50% 0%">${foil('1337', '50% 0%', 'gold').replace(' data-codename', ` data-words="${['KAMPIOEN', 'WINNER', 'CHAMPION'].map((w) => `${w} ${L.month(n).toUpperCase()}`).join('|')}" data-codename`)}
      <header><span class="names"><b class="n1">1337</b></span><span class="no"><small>${L.month(n).split(' ')[1]}</small><b class="mon">${L.month(n).split(' ')[0]}</b></span></header>
      <div class="story body"><p class="l33t"><b>${won ? 'Kampioen' : 'For the winner'}</b></p><footer><span>${won ? 'Winner of the final' : 'Of the final'}</span><span>1 of 1</span></footer></div></div></div>`;
  U.playfor = (season) => `<section class="panel sofar">${openPrize(season)}<div><h2>You play for ${U.prizeName(season)}</h2><p class="muted">In the rainbow foil, only for the champion. Nobody can pull it from a pack.</p></div></section>`;
  U.cards = (list, cups) => (list.length || cups.length ? `<section class="panel"><h2>Your season cards</h2><div class="row">${cups.map((n) => `<button class="cardbtn" data-do="cup" data-n="${n}" data-won="1" aria-label="Your 1337 card of ${L.month(n)}">${U.cup(n, 1)}</button>`).join('')}${list.map((c, i) => open(c, i) + (c.place === 1 ? openPrize(c.season, 1) : '')).join('')}</div></section>` : '');
  /* The card leans to the mouse, and its foil moves with it. */
  document.addEventListener('pointermove', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-tilt]');
    document.querySelectorAll('[data-tilt].tilt').forEach((x) => { if (x !== el) { x.classList.remove('tilt', 'live'); x.style.cssText = ''; } });
    if (!el) return;
    const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    el.classList.add('tilt', 'live'); el.style.cssText = `--x:${x.toFixed(3)};--y:${y.toFixed(3)};--dzx:${(x * 2 - 1).toFixed(3)};--dzy:${(y * 2 - 1).toFixed(3)}`;
  });
})(window);
