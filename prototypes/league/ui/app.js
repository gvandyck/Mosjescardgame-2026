/* League try-out: which screen is on, and what the buttons do. Kept in this browser only. */
{
  const L = window.League, U = L.ui, KEY = 'mosjes.league.tryout.1', app = document.getElementById('app'), zoom = document.getElementById('zoom');
  const fresh = (seed, played) => ({ S: L.start(seed, played), screen: 'day', pick: L.YOURS[0], style: {}, V: null });
  let X = null, stop = null, night = null;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(X)); } catch (e) { /* no storage: the season lasts as long as the page */ } };
  const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x && x.S && x.S.v === 1 ? x : null; } catch (e) { return null; } };

  const style = () => (X.style || (X.style = {}))[X.pick] || L.PLAYS[X.pick];   // kept per deck

  const swaps = () => (X.swaps || (X.swaps = {}))[X.pick] || [];                // also per deck
  let out = '';
  function swapWindow() { const old = zoom.querySelector('.lists'), y = [...(old ? old.children : [])].map((x) => x.scrollTop); zoom.innerHTML = U.swap(X.pick, swaps(), style(), out); [...zoom.querySelector('.lists').children].forEach((x, i) => { x.scrollTop = i && !out ? 0 : y[i] || 0; }); }
  function change(list) { X.swaps[X.pick] = list; out = ''; keep(); swapWindow(); }

  function draw() {
    if (stop) { stop(); stop = null; }
    app.dataset.screen = X.screen;
    app.innerHTML = X.screen === 'morning' ? U.morning(X.S, X.V) : X.screen === 'end' ? U.end(X.S) : U.day(X.S, X.pick, style(), swaps());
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
    take: (b) => { L.take(X.S, 0, X.V.gifts[+b.dataset.i]); X.screen = X.S.night >= L.NIGHTS ? 'end' : 'day'; if (X.screen === 'end') L.crown(X.S); keep(); draw(); },
    new: () => { const b = L.belt(X.S); { const st = X.style, sw = X.swaps; X = fresh('s' + Date.now(), 0); X.style = st; X.swaps = sw; } X.S.belt = { i: b.i, rubies: b.rubies }; keep(); draw(); },
    zoom: (b) => { zoom.innerHTML = U.zoom(X.S, b.dataset.id, +b.dataset.club); zoom.showModal(); },
    swaps: () => { out = ''; swapWindow(); zoom.showModal(); },
    out: (b) => { out = b.dataset.id === out ? '' : b.dataset.id; swapWindow(); }, in: (b) => change(L.swap(swaps(), out, b.dataset.id)), unswap: (b) => change(swaps().filter((x, i) => i !== +b.dataset.i)),
    close: () => zoom.close()
  };
  document.addEventListener('click', (ev) => {
    if (ev.target === zoom) return zoom.close();
    const b = ev.target.closest('[data-do]'); if (b) DO[b.dataset.do](b);
  });
  zoom.addEventListener('close', () => { if (zoom.querySelector('.swap')) { const y = window.scrollY; draw(); window.scrollTo(0, y); } });
  X = load() || fresh('first', 5);
  draw();
}
