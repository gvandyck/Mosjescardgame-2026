/* Mini games: the small building blocks every game uses: elements, the coin drawing, pictures, numbers, the reel strip. */
(function (G) {
  'use strict';
  const still = G.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => still.matches || G.MGHome.calm();                          // Animations Off in the game counts here too
  function el(cls, html, tag) {
    const e = document.createElement(tag || 'div');
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  /* The game's one coin (Bench v2, js/app/coin.js). */
  const coin = '<svg class="coin" viewBox="2 2 20 20" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#ffd36e"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0d0b14" stroke-width="1.6" opacity=".35"/></svg>';
  const num = (n) => Math.round(n).toLocaleString('en');
  const NAMES = {
    physical: 'Physical Energy', digital: 'Digital Energy', creative: 'Creative Energy', doner: 'Broodje Döner', redbull: 'Redbouleh', ming: 'Ming',
    kasteluck: 'Coert (KasteLuck)', gambler: 'Jeffrey (The Silent Gambler)', wild: 'Lucky Cóin', booster: 'Boosterpekkie', melk: 'Kannetje Melk',
    weed: 'Pot of Weed', cats: 'Bowie & Stormey', wizard: 'Gandoe (The Cloude Wizard)', binti: 'Binti', jeffrey: 'Jeffrey (The Strongman)', tuk: 'Tuk',
    youri: 'Youri', alyssa: 'Alyssa', cless: 'Cless', saiyan: 'Super Saiyan Mos', gandoe: 'Gandoe (The Destroyer)'
  };
  const pic = (id, cls) => { const e = el('pic ' + (cls || '')); e.style.backgroundImage = 'url(img/casino/' + id + '.webp)'; return e; };
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

  /* Spin one reel: rows cells end up as finals (top to bottom), after a run of random ones. Calls stopped() when it stands still. */
  function spinStrip(reel, finals, random, cell, ms, stopped) {
    const old = [...reel.querySelectorAll('.strip > *')].slice(0, finals.length);
    const run = Math.max(8, Math.round(ms / 55)), strip = el('strip');
    finals.forEach((f) => strip.append(cell(f)));
    for (let i = 0; i < run; i++) strip.append(cell(random()));
    old.forEach((c) => strip.append(c));
    reel.replaceChildren(strip);
    const step = 100 / strip.children.length;
    const a = strip.animate([{ transform: 'translateY(' + -(step * (strip.children.length - finals.length)) + '%)' }, { transform: 'translateY(0)' }],
      { duration: calm() ? 200 : ms, easing: 'cubic-bezier(.3,.35,.25,1.03)' });
    const done = () => { while (strip.children.length > finals.length) strip.lastChild.remove(); stopped(); };
    a.onfinish = done;
    return { hurry() { a.updatePlaybackRate(4); } };
  }
  function count(node, from, to, ms, fmt) {
    const t0 = performance.now(); fmt = fmt || num;
    const id = node._count = {};
    (function tick(t) {
      if (node._count !== id) return;
      const k = Math.min(1, Math.max(0, (t - t0) / (calm() ? 1 : ms)));
      node.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  G.MGKit = { el, coin, num, NAMES, pic, pickOne, spinStrip, count, get calm() { return calm(); } };
})(window);
