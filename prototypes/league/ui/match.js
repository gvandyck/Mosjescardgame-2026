/* League try-out: the match, shown from the frames of a real fight. U.match(el, night, done) plays it; done() at the end or on Skip. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui, STEP = 1500;
  const calm = () => G.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* gone = the Mosje that was just Knocked Out (nobody has taken the spot yet). */
  function fighter(m, p, hit, gone) {
    if (!m) return `<div class="fighter ${p ? 'them' : 'you'} gone">${gone ? U.art(gone.id) + `<div><b>${U.esc(U.full(L.def(gone.id)))}</b><span>Knocked Out</span></div>` : ''}</div>`;
    const r = m.hp / m.max;
    return `<div class="fighter ${p ? 'them' : 'you'} ${hit ? 'hit' : ''}">${U.art(m.id)}${hit ? `<strong class="dmg">${hit}</strong>` : ''}
      <div><b>${U.esc(U.full(L.def(m.id)))}</b><span class="hp"><i class="${r < .34 ? 'low' : r < .99 ? 'mid' : ''}" style="width:${Math.max(0, r * 100)}%"></i></span><span>${m.hp} of ${m.max} HP</span></div></div>`;
  }
  const bench = (s, p) => `<ul class="bench ${p ? 'them' : 'you'}">${s.bench.map((m) => `<li>${U.art(m.id)}<small>${m.hp}</small></li>`).join('')}</ul>`;
  const pips = (n, p) => `<span class="pips ${p ? 'them' : 'you'}" role="img" aria-label="${n} Knock Outs">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  /* Damage on the screen: how much HP the same Mosje lost since the last frame. */
  const lost = (now, old) => (now && old && now.uid === old.uid && now.hp < old.hp ? old.hp - now.hp : 0);

  U.match = function (el, night, done) {
    const g = night.games[0], fr = g.f.frames, names = [L.CLUBS[g.a].name, L.CLUBS[g.b].name];
    let n = 0, timer = 0;
    el.innerHTML = `<section class="match"><header>${['', ''].map((x, p) => `<div class="${p ? 'them' : 'you'}"><b>${U.esc(names[p])}</b><span data-pips="${p}"></span></div>`).join('')}</header>
      <div class="ring" data-ring></div><div class="say" data-say aria-live="polite"></div><div class="bar"><i data-bar></i></div><button class="btn" data-do="skip">Skip to the result</button></section>`;
    const $ = (k) => el.querySelector(`[data-${k}]`);
    function show() {
      const f = fr[n], old = n ? fr[n - 1].sides : f.sides;
      [0, 1].forEach((p) => { el.querySelector(`[data-pips="${p}"]`).innerHTML = pips(f.sides[p].ko, p); });
      $('ring').innerHTML = [0, 1].map((p) => `<div>${fighter(f.sides[p].active, p, lost(f.sides[p].active, old[p].active), old[p].active)}${bench(f.sides[p], p)}</div>`).join('');
      $('say').innerHTML = f.lines.slice(-3).map((l) => `<p class="${l.p ? 'them' : 'you'}${/Knocked Out/.test(l.text) ? ' ko' : ''}">${U.esc(l.text)}</p>`).join('');
      $('bar').style.width = ((n + 1) / fr.length) * 100 + '%';
      n += 1;
      timer = setTimeout(n < fr.length ? show : done, n < fr.length ? (calm() ? STEP * 1.4 : STEP + 450 * (f.lines.length - 1)) : 2200);
    }
    show();
    return () => clearTimeout(timer);
  };
})(window);
