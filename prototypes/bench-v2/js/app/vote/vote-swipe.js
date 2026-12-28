/* Bench v2 "Nice or Ice": the pile of cards you swipe (js/app/vote/vote-ui.js). Finger or mouse: pull the top card to the right
   (nice) or the left (ice); it tilts, its word and light come up, and past a third of its width or with a quick flick it flies off.
   The card itself is the zoom card (whole, with its ability text) with the moving light of js/holo.js. Looks: css/vote.css.
   MosjesVoteSwipe.mount(stage, { ids, vote(id, side) }) → { go(side), back(id, side), set(ids), top() }. */
(function (global) {
  'use strict';
  const doc = global.document;
  const still = () => !!(global.UI && global.UI.animMode && global.UI.animMode() === 'off');
  const EASE = 'cubic-bezier(.2,.8,.2,1)', DEEP = 3;   // cards in sight: the next pictures are loaded before you get there

  function face(id, width) {
    const c = global.MOSJES_DECK.cards.find((x) => x.id === id);
    return global.MosjesCards.renderCard(c, { art: global.UI.art(c), width, finish: 'normal', ability: true });
  }
  function make(id) {
    const el = doc.createElement('div');
    el.className = 'vote-card'; el.dataset.id = id;
    el.innerHTML = global.MosjesHolo.card(face(id, 'var(--vote-w)'), id) + '<i class="vote-light nice"></i><i class="vote-light ice"></i><b class="vote-word nice">Nice</b><b class="vote-word ice">Ice</b>';
    el.querySelectorAll('img').forEach((i) => { i.draggable = false; });
    return el;
  }

  function mount(stage, o) {
    let ids = o.ids.slice(), pull = null;
    const cards = () => [...stage.querySelectorAll('.vote-card:not(.gone)')];
    const top = () => cards().find((c) => c.dataset.id === ids[0]) || null;

    /* The first cards of the pile, the top one last in the page so it lies on top. */
    function fill() {
      const want = ids.slice(0, DEEP), have = cards();
      have.filter((c) => !want.includes(c.dataset.id)).forEach((c) => c.remove());
      want.forEach((id, i) => {
        const el = have.find((c) => c.dataset.id === id) || stage.insertBefore(make(id), stage.firstChild);
        el.style.setProperty('--deep', i); el.style.zIndex = DEEP - i;
        el.classList.toggle('is-top', i === 0);
        el.inert = i > 0;
      });
    }
    function lean(el, x, y) {
      const far = Math.max(-1, Math.min(1, x / (el.offsetWidth * .34)));
      el.style.transform = x || y ? 'translate(' + x + 'px,' + y + 'px) rotate(' + x / el.offsetWidth * 14 + 'deg)' : '';
      el.style.setProperty('--nice', Math.max(0, far).toFixed(3));
      el.style.setProperty('--ice', Math.max(0, -far).toFixed(3));
    }
    const away = (side) => 'translate(' + (side === 'nice' ? 1 : -1) * (global.innerWidth / 2 + stage.offsetWidth) + 'px, -40px) rotate(' + (side === 'nice' ? 24 : -24) + 'deg)';

    function go(side) {
      const el = top();
      if (!el) return;
      const id = ids.shift(), from = el.style.transform || 'none';
      pull = null;
      el.classList.add('gone'); el.classList.remove('is-top', 'held');
      el.inert = true; el.style.zIndex = DEEP + 1;
      el.style.setProperty('--' + side, 1); el.style.setProperty(side === 'nice' ? '--ice' : '--nice', 0);
      if (still()) el.remove();
      else {
        sparks(stage, side);
        el.animate([{ transform: from }, { transform: away(side) }], { duration: 460, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
      }
      fill();
      o.vote(id, side);
    }
    /* The last card comes back from the side it went to. */
    function back(id, side) {
      ids.unshift(id);
      stage.querySelectorAll('.gone').forEach((x) => { if (x.dataset.id === id) x.remove(); });
      fill();
      if (!still()) top().animate([{ transform: away(side) }, { transform: 'none' }], { duration: 380, easing: EASE });
    }
    function set(list) { ids = list.slice(); pull = null; fill(); }

    stage.addEventListener('dragstart', (ev) => ev.preventDefault());
    stage.addEventListener('pointerdown', (ev) => {
      const el = ev.target.closest('.vote-card.is-top');
      if (!el || pull || ev.button) return;
      pull = { el, id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, at: ev.timeStamp };
      el.classList.add('held');
      stage.setPointerCapture(ev.pointerId);
    });
    stage.addEventListener('pointermove', (ev) => {
      if (!pull || ev.pointerId !== pull.id) return;
      pull.dx = ev.clientX - pull.x;
      lean(pull.el, pull.dx, (ev.clientY - pull.y) * .35);
    });
    const drop = (ev) => {
      if (!pull || ev.pointerId !== pull.id) return;
      const { el, dx, at } = pull, speed = Math.abs(dx) / Math.max(1, ev.timeStamp - at);
      pull = null;
      el.classList.remove('held');
      if (ev.type === 'pointerup' && (Math.abs(dx) > el.offsetWidth * .3 || (Math.abs(dx) > 45 && speed > .5))) go(dx > 0 ? 'nice' : 'ice');
      else lean(el, 0, 0);
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);
    fill();
    return { go, back, set, top: () => ids[0] || null };
  }

  /* A few bits of gold or ice from the side the card leaves. */
  function sparks(stage, side) {
    const box = doc.createElement('div'), dir = side === 'nice' ? 1 : -1;
    box.className = 'vote-bits ' + side; box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 16; i++) {
      const bit = box.appendChild(doc.createElement('i')), up = Math.random() * 2 - 1, far = 60 + Math.random() * 190, size = 5 + Math.random() * 9;
      bit.style.cssText = 'top:' + (50 + up * 34) + '%;' + (dir > 0 ? 'right' : 'left') + ':4%;width:' + size + 'px;height:' + size + 'px';
      bit.animate([{ transform: 'scale(.2) rotate(45deg)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translate(' + dir * far + 'px,' + up * 120 + 'px) rotate(' + (45 + dir * 200) + 'deg) scale(1)', opacity: 0 }],
        { duration: 520 + Math.random() * 420, delay: 60 + Math.random() * 80, easing: EASE, fill: 'both' });
    }
    stage.appendChild(box);
    global.setTimeout(() => box.remove(), 1150);
  }

  global.MosjesVoteSwipe = { mount, face };
})(window);
