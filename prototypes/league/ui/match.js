/* League try-out: tonight's matches, live on the game's own battle board (board/board.html in a frame). All four start at 20:00: yours
   plays first, and the tabs switch to another one, at the moment it is at now. U.match(el, games, done): games = night.games, yours first.
   done() after the last match you watch, or on Skip. Gives back a stop function. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui, short = (i) => U.esc(L.CLUBS[i].name);
  U.match = function (el, games, done) {
    const t0 = Date.now(), frames = [], over = [];
    let now = 0;
    el.innerHTML = '<section class="match"><p class="wait">The players come in…</p><button class="btn" data-do="skip">Skip to the result</button></section>';
    const box = document.createElement('div');
    box.className = 'liveview';
    box.innerHTML = `<nav aria-label="Tonight’s matches">${games.map((g, i) => `<button data-i="${i}">${short(g.a)} <small></small> ${short(g.b)}</button>`).join('')}</nav>`;
    const tabs = [...box.querySelectorAll('button')];
    function show(i) {
      now = i;
      if (!frames[i]) {
        const f = frames[i] = document.createElement('iframe');
        f.title = `Live: ${games[i].live.names.join(' against ')}`;
        f.src = 'board.html#' + encodeURIComponent(JSON.stringify(Object.assign({ mine: !i, late: i ? Math.round((Date.now() - t0) / 1000) : 0 }, games[i].live)));
        box.append(f);
      }
      frames.forEach((f, k) => f.classList.toggle('on', k === i));
      paint();
    }
    /* The score stands on a tab only once that match is over, so nothing is given away. */
    const paint = () => tabs.forEach((b, i) => {
      b.setAttribute('aria-pressed', i === now); b.querySelector('small').textContent = over[i] ? games[i].f.ko.join('-') : 'v';
      if (i === now) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    const hear = (ev) => {
      const i = frames.findIndex((f) => f && f.contentWindow === ev.source), what = i >= 0 && ev.data && ev.data.league;
      if (what === 'ready') box.classList.add('on');
      if (what === 'skip') done();
      if (what !== 'done') return;
      over[i] = true; paint();
      if (i === now) { if (over[0]) done(); else show(0); }   // back to your own match, or on to the morning
    };
    box.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && !over[+b.dataset.i]) show(+b.dataset.i); });
    G.addEventListener('message', hear);
    document.body.append(box);
    show(0);
    return () => { G.removeEventListener('message', hear); box.remove(); };
  };
})(window);
