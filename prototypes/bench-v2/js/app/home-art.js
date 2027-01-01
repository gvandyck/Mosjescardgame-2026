/* Bench v2: the Home banner's background takes turns (Gandalf, 31 Dec 2026: "let's alternate the BG with these teaser
   images"; picks "Now, 6, 7, 46, 51"). The first picture is the one Home always had; the others are close-ups of cards that
   are still to come, so none of them shows a card name. Looks: css/screens/home-art.css.
   MosjesHomeArt.html() → the <img> stack; .start(root) wires the turns after the page is drawn; .next(hero) shows the next. */
(function (global) {
  'use strict';
  /* pos = which part of the picture stays in view on a wide banner, phone = on the tall phone banner.
     zoom = how much bigger the picture is drawn on the phone (it grows from the phone spot), to push a card's name out of view there.
     tease = a card that is not in the game yet: "Coming soon..." stands above the deck name while it shows. */
  const PICTURES = [
    { src: 'img/lobby/lobby-hero-destroyer.jpg', pos: '78% 0', phone: '78% 0' },
    { src: 'img/lobby/teaser-west.jpg', tease: true, pos: '72% 50%', phone: '62% 100%', zoom: 2 },
    { src: 'img/lobby/teaser-coert.jpg', tease: true, pos: '72% 50%', phone: '60% 90%', zoom: 1.8 },
    { src: 'img/lobby/teaser-red-rebel.jpg', tease: true, pos: '60% 50%', phone: '52% 50%' },
    { src: 'img/lobby/teaser-1337.jpg', tease: true, pos: '70% 50%', phone: '30% 50%' }
  ];
  const HOLD_MS = 15000;   // Gandalf, 1 Jan 2027: "change each 15s, slooow... let it breathe"

  /* The first picture is in the page at once; the others get their file only after the page is drawn (start). */
  function html() {
    return '<div class="hm-arts" aria-hidden="true">' + PICTURES.map((p, i) =>
      '<img class="hm-art' + (i ? '' : ' on') + '" ' + (i ? 'data-src' : 'src') + '="' + p.src + '" alt=""' + (p.tease ? ' data-tease' : '') + ' style=""--pos:' + p.pos + ';--pos-phone:' + p.phone + (p.zoom ? ';--zoom-phone:' + p.zoom : '') + '">').join('') +
      '<i class="hm-gl hm-gl-r"></i><i class="hm-gl hm-gl-c"></i></div>';   // a red and a cyan ghost of the picture that comes in, only during the glitch
  }

  function next(hero) {
    const arts = hero ? [...hero.querySelectorAll('.hm-art')] : [];
    if (arts.length < 2) return;
    const to = arts[(arts.findIndex((a) => a.classList.contains('on')) + 1) % arts.length];
    if (!to.complete || !to.naturalWidth) return;          // not loaded yet: the picture in view stays one more turn
    const from = arts.find((a) => a.classList.contains('on')), box = to.parentNode;
    box.querySelectorAll('.hm-gl').forEach((g) => { g.style.cssText = to.style.cssText + ';background-image:url("' + to.getAttribute('src') + '")'; });
    arts.forEach((a) => { a.classList.toggle('on', a === to); a.classList.toggle('was', a === from); });
    /* Gandalf, 1 Jan 2027: "a glitch transition fx like the Obby House title". CSS does it all; this only restarts it. */
    hero.classList.toggle('hm-teasing', to.hasAttribute('data-tease'));
    box.classList.remove('glitch'); void box.offsetWidth; box.classList.add('glitch');
  }

  /* One timer per drawn Home. It stops by itself once that Home is gone, and waits while the tab is hidden. */
  function start(root) {
    const hero = root && root.querySelector('[data-home-hero]');
    if (!hero) return;
    hero.querySelectorAll('.hm-art[data-src]').forEach((a) => { a.src = a.dataset.src; a.removeAttribute('data-src'); });
    const timer = setInterval(() => {
      if (!hero.isConnected) return clearInterval(timer);
      if (!document.hidden) next(hero);
    }, global.__HOME_ART_HOLD || HOLD_MS);
  }

  global.MosjesHomeArt = { html, start, next, PICTURES };
})(window);
