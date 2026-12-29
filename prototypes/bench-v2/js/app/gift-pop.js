/* Bench v2: a present from js/app/gifts.js as a pop-up (Gandalf, 26 Dec 2026: "show it in a present pop-up in the glossy mode.
   redesign the gifts like this"; picked "1. Glass present"). One sheet of glossy glass with a closed 3D box; Open = the lid flies
   off and what is in it comes out. Several presents come one after the other, the free signature last.
     MosjesGiftPop.show([{ coins | set | cardId + finish | spins | signs | duure, text, from }])
   The present is already in the save before this shows. Pictures: img/gift/ (made in Blender). Looks: css/gift-pop.css. */
(function (global) {
  'use strict';
  const doc = global.document;
  const Save = () => global.MosjesSave;
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const esc = (t) => global.Shell.esc(t);
  const still = () => !!(global.UI && global.UI.animMode && global.UI.animMode() === 'off');
  const img = (name, alt) => '<img src="img/gift/' + name + '.webp" alt="' + alt + '" draggable="false">';
  const now = () => (global.MarketService && global.MarketService.now ? global.MarketService.now() : Date.now());
  let queue = [], cur = null;

  /* One of your own slabs with your name on it; a slab from the shop window if you have none. */
  function signed(p) {
    const own = p.slabs.filter((s) => !s.listing), bare = own.filter((s) => !s.signedBy), pool = bare.length ? bare : own;
    const s = pool.find((x) => x.id === (p.slabVault || {}).featured) || pool.slice().sort((a, b) => b.grade - a.grade)[0] ||
      { id: 'gift', cardId: 'binti-sharp-tongue', grade: 10, finish: 'wavey', holo: true, at: 0, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } };
    const look = Object.assign(global.MosjesSignForm.fresh(p.name), { font: 'quill', y: .62 });
    return global.MosjesSlabs.slab(global.MosjesTrader.preview(s, 'silver', look), { width: 'var(--gift-w)' });
  }

  /* What is in it: { head, sub, art, wide, go }. go = the words of a button that takes you there. */
  function inside(g) {
    const p = Save().me();
    if (g.signs) {
      const open = global.MosjesRuil.hours(now()).open;
      return { head: g.signs === 1 ? '1 free signature' : g.signs + ' free signatures', art: signed(p),
        sub: 'Sign any slab at Daggoe Van Obby, in silver or gold. ' + (open ? 'He is in town until Sunday.' : 'He is in town every weekend.'),
        go: open && p.slabs.some(global.MosjesTrader.signable) ? 'Sign a slab' : '' };
    }
    if (g.duure) {
      const S = global.MosjesStore;
      return { head: g.duure === 1 ? '1 Duure pack' : g.duure + ' Duure packs', sub: 'They wait for you in the Shop.', art: '<div class="gift-pack">' + S.packFace(S.pack('duure')) + '</div>' };
    }
    if (g.spins) return { head: g.spins === 1 ? '1 extra spin' : g.spins + ' extra spins', sub: 'Use it after your Daily spin.', art: img('wheel', ''), wide: true };
    if (g.cardId) {
      const d = global.MosjesEngine.def(g.cardId);
      return { head: d.name, sub: global.MosjesCopies.NAMES[g.finish] + ' · 10/10. A loose card: slab it, or put it in your deck.',
        art: global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: 'var(--gift-w)', finish: g.finish, anim: !still() }) };
    }
    return { head: num(g.set !== undefined ? g.set : g.coins) + ' coins', art: img('coins', ''), wide: true,
      sub: g.set !== undefined ? 'That is what you have now.' : 'Already added to your coins.' };
  }

  const words = (head, sub) => '<div class="gift-words"><h2 id="gift-title">' + esc(head) + '</h2><p>' + esc(sub) + '</p></div>';
  const button = (go, text, cls) => '<button type="button" class="btn big' + (cls || '') + '" data-do="' + go + '">' + text + '</button>';
  const art = (x) => '<div class="gift-art' + (x.wide ? ' wide' : '') + '">' + x.art + '</div>';
  const side = (x) => words(x.head, x.sub) + '<div class="gift-btns">' + (x.go ? button('go', x.go, ' primary') + button('close', 'Later') : button('close', 'Thanks!', ' primary')) + '</div>';

  const play = (el, frames, ms, delay, easing) => el.animate(frames, { duration: ms, delay: delay || 0, easing: easing || 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
  const wait = (ms) => new Promise((r) => global.setTimeout(r, ms));

  function confetti(c, from) {
    const box = doc.createElement('div'), colours = ['--ui-coin', '--brand-red', '--lvl-ice', '--ui-text', '--ui-accent'], k = global.innerWidth < 900 ? .62 : 1;
    const r = from.getBoundingClientRect();
    box.className = 'gift-bits';
    box.setAttribute('aria-hidden', 'true');
    c.el.appendChild(box);
    for (let i = 0; i < 90; i++) {
      const bit = doc.createElement('i'), a = Math.random() * Math.PI * 2, far = (180 + Math.random() * 420) * k, turn = Math.random() * 1200 - 600;
      const x = Math.cos(a) * far, y = Math.sin(a) * far * .8 - 160 * k;
      bit.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height * .4) + 'px;background:var(' + colours[i % colours.length] + ')';
      box.appendChild(bit);
      bit.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 },
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + turn / 2 + 'deg)', opacity: 1, offset: .35, easing: 'cubic-bezier(.4,0,.9,.6)' },
        { transform: 'translate(' + x * 1.2 + 'px,' + (y + 620 * k) + 'px) rotate(' + turn + 'deg)', opacity: 0 }],
      { duration: 1900 + Math.random() * 900, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' });
    }
    global.setTimeout(() => box.remove(), 2900);
  }

  function fill(c) {
    const x = inside(c.gift), s = c.el.querySelector('.gift-side');
    s.innerHTML = side(x);
    s.querySelector('.btn').focus({ preventScroll: true });
    return x;
  }
  async function open(c) {
    if (c.open) return;
    c.open = true;
    const stage = c.el.querySelector('.gift-stage'), box = stage.querySelector('.gift-box'), [body, lid] = box.children;
    c.el.querySelectorAll('[data-do=open]').forEach((b) => { b.disabled = true; });
    if (still()) { stage.innerHTML = art(fill(c)); return; }
    box.classList.add('go');
    play(box, [{ transform: 'none' }, { transform: 'scale(1.06,.9)', offset: .45 }, { transform: 'rotate(-3deg) scale(.97,1.05)', offset: .65 }, { transform: 'rotate(3deg)', offset: .82 }, { transform: 'none' }], 520, 0, 'ease-in-out');
    await wait(470);
    if (cur !== c) return;
    confetti(c, box);
    play(lid, [{ transform: 'none', opacity: 1 }, { transform: 'translate(16%,-62%) rotate(24deg)', opacity: 1, offset: .55 }, { transform: 'translate(34%,-78%) rotate(46deg)', opacity: 0 }], 760);
    play(body, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(8%)', opacity: 1, offset: .35 }, { transform: 'translateY(46%) scale(.86)', opacity: 0 }], 820);
    const x = fill(c);
    stage.insertAdjacentHTML('beforeend', art(x));
    play(stage.lastChild, [{ transform: 'translateY(16%) scale(.12)', opacity: 0 }, { transform: 'translateY(-4%) scale(1.05)', opacity: 1, offset: .62 }, { transform: 'none', opacity: 1 }], 860, 60);
    const pen = c.gift.signs && stage.querySelector('.mk');
    if (pen) play(pen, [{ clipPath: 'inset(-20% 104% -20% -4%)' }, { clipPath: 'inset(-20% -4% -20% -4%)' }], 1100, 850, 'cubic-bezier(.45,.1,.4,1)');   // your name writes itself
    [...c.el.querySelector('.gift-side').children].forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 420, 80 + i * 90));
    await wait(900);
    box.remove();
  }

  function close(c, go) {
    if (cur !== c) return;
    cur = null;
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    if (go) global.MosjesTraderSign.open(); else next();
  }
  function next() {
    if (cur || !queue.length) return;
    const el = doc.createElement('div'), c = cur = { el, gift: queue.shift(), open: false };
    el.className = 'gift-pop';
    el.innerHTML = '<section class="gift-panel" role="dialog" aria-modal="true" aria-labelledby="gift-title" tabindex="-1"><div class="gift-stage">' +
      '<button type="button" class="gift-box" data-do="open" aria-label="Open your present">' + img('body', '') + img('lid', '') + '</button></div>' +
      '<div class="gift-side">' + words('A present for you', c.gift.from || 'From Gandalf') + '<div class="gift-btns">' + button('open', 'Open', ' primary') + '</div></div></section>';
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b || b.disabled) return;
      if (b.dataset.do === 'open') open(c); else close(c, b.dataset.do === 'go');
    });
    c.key = (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (c.open) close(c); else open(c); return; }   // never away before you saw what it is
      if (ev.key !== 'Tab') return;   // the keyboard stays in the pop-up
      const all = [...el.querySelectorAll('button:not(:disabled)')], i = all.indexOf(doc.activeElement);
      if (all.length && (i < 0 || (ev.shiftKey ? i === 0 : i === all.length - 1))) { ev.preventDefault(); all[ev.shiftKey ? all.length - 1 : 0].focus(); }
    };
    global.addEventListener('keydown', c.key, true);
    doc.body.appendChild(el);
    el.firstChild.focus({ preventScroll: true });
  }

  /* Once the first screen is there. */
  function show(gifts) {
    queue = queue.concat(gifts).sort((a, b) => (a.signs ? 1 : 0) - (b.signs ? 1 : 0));
    if (!queue.length) return;
    if (doc.body.dataset.route) { next(); return; }
    const seen = new MutationObserver(() => { if (doc.body.dataset.route) { seen.disconnect(); next(); } });
    seen.observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
  }

  global.MosjesGiftPop = { show };
})(window);
