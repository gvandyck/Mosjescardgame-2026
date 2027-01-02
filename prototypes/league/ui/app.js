/* League try-out: which screen is on, and what the buttons do. Kept in this browser only. */
{
  const L = window.League, U = L.ui, KEY = 'mosjes.league.tryout.1', app = document.getElementById('app'), zoom = document.getElementById('zoom');
  const fresh = (seed, played) => ({ S: L.start(seed, played), screen: 'day', pick: L.YOURS[0], style: {}, V: null });
  let X = null, stop = null, night = null;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(X)); } catch (e) { /* no storage: the season lasts as long as the page */ } };
  const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); if (!x || !x.S) return null;
    /* saved when a season was four weeks: keep the cards and your choices, start a new week */
    return x.S.v === 2 ? x : Object.assign(fresh('first', 2), { pick: x.pick, style: x.style, swaps: x.swaps, cards: x.cards, season: x.cards && x.cards.length ? Math.max(...x.cards.map((c) => c.season)) + 1 : 1 }); } catch (e) { return null; } };

  const style = () => (X.style || (X.style = {}))[X.pick] || L.PLAYS[X.pick];   // kept per deck

  const swaps = () => (X.swaps || (X.swaps = {}))[X.pick] || [];                // also per deck
  let out = '';
  function swapWindow() { const old = zoom.querySelector('.lists'), y = [...(old ? old.children : [])].map((x) => x.scrollTop); zoom.innerHTML = U.swap(X.pick, swaps(), style(), out); [...zoom.querySelector('.lists').children].forEach((x, i) => { x.scrollTop = i && !out ? 0 : y[i] || 0; }); }
  function change(list) { X.swaps[X.pick] = list; out = ''; keep(); swapWindow(); }

  /* A season that is over leaves one card behind. */
  const season = () => X.season || (X.season = 1);
  function cards() {
    const all = X.cards || (X.cards = []);
    if ((X.screen === 'end' || X.screen === 'reveal') && !all.some((c) => c.season === season())) { all.push(L.card(X.S, season())); keep(); }
    return all;
  }

  function draw() {
    if (stop) { stop(); stop = null; }
    app.dataset.screen = X.screen;
    app.innerHTML = X.screen === 'intro' ? U.intro(season()) : X.screen === 'morning' ? U.morning(X.S, X.V, season()) : X.screen === 'end' ? U.end(X.S, cards()) : X.screen === 'reveal' ? U.reveal(cards()[cards().length - 1], X.step || 0) : U.day(X.S, X.pick, style(), swaps(), season(), cards());
    window.scrollTo(0, 0);
  }
  /* The evening is played at once and kept, so closing the page during the match never changes the result. */
  function evening(away) {
    night = L.playNight(X.S, X.pick, style(), swaps());
    const g = night.games[0], n = L.news(X.S, night), h = L.hero(g.f, 0);
    X.V = { away, before: night.before, gifts: night.gifts, lead: n.lead, rest: n.rest, mine: { winner: g.f.winner, hero: h, heroKo: g.f.stats[0][h].ko },
      games: night.games.slice(1).map((x) => ({ a: L.CLUBS[x.a].name, b: L.CLUBS[x.b].name, ko: x.f.ko, w: x.f.winner })) };
    X.screen = 'morning'; keep();
    if (away) return draw();
    app.dataset.screen = 'match'; window.scrollTo(0, 0);
    stop = U.match(app, night.games, draw);
  }
  const DO = {
    pick: (b) => { const y = window.scrollY; X.pick = b.dataset.id; keep(); draw(); window.scrollTo(0, y); app.querySelector('.deck.on .choose').focus({ preventScroll: true }); },
    style: (b) => { const y = window.scrollY; X.style[X.pick] = b.dataset.k; keep(); draw(); window.scrollTo(0, y); app.querySelector('.style[aria-pressed=true]').focus({ preventScroll: true }); },
    play: () => evening(false), away: () => evening(true), skip: draw,
    take: (b) => { L.take(X.S, 0, X.V.gifts[+b.dataset.i]); X.screen = 'day'; keep(); draw(); },
    finish: () => { L.crown(X.S); X.screen = 'reveal'; X.step = 0; keep(); draw(); },
    next: () => { X.step += 1; if (X.step >= U.reveals(cards()[cards().length - 1])) X.screen = 'end'; keep(); draw(); },
    new: () => { const b = L.belt(X.S); { const st = X.style, sw = X.swaps, cs = cards(), no = season() + 1; X = fresh('s' + Date.now(), 0); X.style = st; X.swaps = sw; X.cards = cs; X.season = no; X.screen = 'intro'; } X.S.belt = { i: b.i, rubies: b.rubies }; keep(); draw(); },
    begin: () => { X.screen = 'day'; keep(); draw(); },
    zoom: (b) => { zoom.innerHTML = U.zoom(X.S, b.dataset.id, +b.dataset.club); zoom.showModal(); },
    card: (b) => { const c = +b.dataset.i < 0 ? L.card(X.S, season()) : X.cards[+b.dataset.i]; zoom.innerHTML = `<div class="bigcard detail-stage">${U.card(c)}<button class="btn" data-do="close">Close</button></div>`; zoom.showModal(); },
    prize: (b) => { zoom.innerHTML = `<div class="bigcard detail-stage">${U.prize(+b.dataset.s, b.dataset.won)}<button class="btn" data-do="close">Close</button></div>`; zoom.showModal(); },
    /* Only for trying out: play everything up to the last evening with this deck, and take the first reward each time. */
    jump: () => { while (X.S.night < L.NIGHTS - 1) L.take(X.S, 0, L.playNight(X.S, X.pick, style(), swaps()).gifts[0]); keep(); draw(); },
    /* Only for trying out (Gandalf, 2 Jan 2027: "make me a champ final night pls"): the last evening, with you so far ahead that nobody can catch you, and a deck that wins tonight. */
    champ: () => {
      if (X.S.night >= L.NIGHTS) DO.new();
      while (X.S.night < L.NIGHTS - 1) L.take(X.S, 0, L.playNight(X.S, X.pick, style(), swaps()).gifts[0]);
      const me = X.S.clubs[0], lead = () => { const t = L.table(X.S); return t[0].you ? t[0].pts - t[1].pts : -1; };
      while (lead() < 4 && me.w < L.NIGHTS - 1) { me[me.l ? 'l' : 'd'] -= 1; me.w += 1; const i = me.form.findIndex((f) => f !== 'w'); if (i >= 0) me.form[i] = 'w'; }
      const wins = (d, k) => L.playNight(JSON.parse(JSON.stringify(X.S)), d, k, (X.swaps || {})[d] || []).games[0].f.winner === 0;
      const ways = L.YOURS.flatMap((d) => Object.keys(L.STYLES).map((k) => [d, k])), way = ways.find(([d, k]) => wins(d, k));
      if (way) { X.pick = way[0]; X.style[way[0]] = way[1]; }
      X.screen = 'day'; keep(); draw();
    },
    swaps: () => { out = ''; swapWindow(); zoom.showModal(); },
    out: (b) => { out = b.dataset.id === out ? '' : b.dataset.id; swapWindow(); }, in: (b) => change(L.swap(swaps(), out, b.dataset.id)), unswap: (b) => change(swaps().filter((x, i) => i !== +b.dataset.i)),
    close: () => zoom.close()
  };
  document.addEventListener('click', (ev) => {
    if (ev.target === zoom) return zoom.close();
    const b = ev.target.closest('[data-do]'); if (b) DO[b.dataset.do](b);
  });
  zoom.addEventListener('close', () => { if (zoom.querySelector('.swap')) { const y = window.scrollY; draw(); window.scrollTo(0, y); } });
  X = load() || fresh('first', 2);
  draw();
}
