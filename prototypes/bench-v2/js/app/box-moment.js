/* Bench v2: opening a booster box (15 Dec 2026). Everything is already saved (js/app/box.js); this only shows it, on MomentFx:
   'shut' the box stands there with the face-down card on it → 'lift' the card floats up → 'open' the lid swings back and the
   packs come up → 'flip' the free card turns over (its own glow only now: no spoiler) → the end: its name and the buttons. A tap skips to the end;
   Animations Off / reduced motion start there. Looks: css/fx-box.css.
   MosjesBoxMoment.open(result of MosjesBox.buy) → Promise<'open' | 'done'>. */
(function (global, Shell, Store) {
  'use strict';
  const doc = global.document;
  let cur = null;

  function close(what) {
    if (!cur) return;
    const c = cur; cur = null;
    if (global.MomentFx.kind === 'box') global.MomentFx.cancel();
    global.removeEventListener('keydown', c.key, true);
    doc.documentElement.classList.remove('boxm-open');
    c.el.remove();
    c.done(what);
  }

  function markup(pk, r) {
    const card = Store.card(r.card.id);
    return '<div class="boxm-col"><div class="boxm-stage">' + global.MosjesBoxArt.html(pk, { packs: true }) +
      '<div class="boxm-card"><div class="pull-aura pull-confetti" aria-hidden="true"><div class="pull-swirl"><i></i></div><div class="pull-halo"></div></div>' +
        '<div class="boxm-flip"><span class="boxm-face">' +
        global.MosjesCards.renderCard(card, { art: Store.art(card.art), finish: r.card.finish, anim: true, condition: r.card.scores }) +
        '</span><span class="boxm-face boxm-backside"><img src="' + global.MosjesHolo.BACK_SRC + '" alt="" draggable="false"></span></div></div></div>' +
      '<div class="boxm-foot"><p class="boxm-say" role="status" aria-live="polite"></p>' +
      '<div class="boxm-act"><button type="button" class="btn big" data-box="done">Later</button>' +
      '<button type="button" class="btn primary big" data-box="open">Open packs</button></div></div></div>';
  }

  function open(r) {
    close('done');
    return new Promise((done) => {
      const pk = Store.pack(r.packId), M = global.MomentFx, el = doc.createElement('div');
      el.className = 'boxm';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', pk.name.replace('Booster', 'Booster Box'));
      el.innerHTML = markup(pk, r);
      const act = el.querySelector('.boxm-act');
      act.inert = true;
      const playing = () => M.kind === 'box';
      const key = (ev) => {
        if (ev.key !== 'Escape' && !(playing() && (ev.key === 'Enter' || ev.key === ' '))) return;
        ev.preventDefault(); ev.stopPropagation();
        if (playing()) M.skip(); else close('done');
      };
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-box]');
        if (b && el.dataset.stage === 'end') close(b.dataset.box);
      });
      cur = { el, done, key };
      doc.documentElement.classList.add('boxm-open');
      doc.body.appendChild(el);
      global.addEventListener('keydown', key, true);
      /* Until the card turns the glow is the rainbow one, whatever it is. */
      const light = () => { el.querySelector('.pull-aura').className = 'pull-aura pull-' + r.card.finish; };
      const at = (stage, part, sound, buzz) => ({ stage, ms: M.ms('box', part), go() {
        el.dataset.stage = stage;
        if (stage === 'flip') light();
        if (sound && global.MosjesSfx) global.MosjesSfx[sound]();
        if (buzz && global.UI) global.UI.buzz(buzz);
      } });
      const end = () => {
        if (!cur || cur.el !== el) return;
        el.dataset.stage = 'end';
        light();
        el.querySelector('.boxm-say').innerHTML = '<b>' + global.MosjesCopies.NAMES[r.card.finish] + ' ' + Shell.esc(Store.card(r.card.id).name) + '</b><span>+ ' + r.count + ' packs</span>';
        act.inert = false;
        act.querySelector('[data-box=open]').focus({ preventScroll: true });
      };
      M.run('box', [at('shut', 0.22), at('lift', 0.16), at('open', 0.34, 'whoosh', 30), at('flip', 0.28, 'flute', [40, 50, 40, 50, 140])], end);
    });
  }

  global.addEventListener('hashchange', () => close('done'));
  global.MosjesBoxMoment = { open, close, isOpen: () => !!cur };
})(window, window.Shell, window.MosjesStore);
