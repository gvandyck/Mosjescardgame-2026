/* Bench v2: opening a booster box (15 Dec 2026). Everything is already saved (js/app/box.js); this only shows it, on MomentFx:
   'shut' the box stands there with the free card, face down, in front of it → 'open' the lid swings back and the packs come
   up → 'flip' meanwhile the card turns over where it stands (its own glow only now: no spoiler) → the end: its name and the
   buttons. A tap skips to the end; Animations Off / reduced motion start there. Looks: css/fx-box.css.
   "Grade" in the button row sends exactly this copy to the grader (js/app/grade-pop.js) and comes back here; it is there for
   every free card, so it says nothing about the hidden grade (Gandalf, 15 Dec).
   Several boxes at once (Gandalf, 26 Dec 2026): one box opens for all of them, the best free card stands in front. At the end
   all free cards lie in a row; tap one and it comes in front, and Grade is about that one.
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

  const face = (c, anim) => {
    const card = Store.card(c.id);
    return global.MosjesCards.renderCard(card, { art: Store.art(card.art), finish: c.finish, anim, condition: c.scores });
  };
  const nameOf = (c) => global.MosjesCopies.NAMES[c.finish] + ' ' + Shell.esc(Store.card(c.id).name);
  /* The best first: the version, then the condition. */
  const best = (cards) => {
    const C = global.MosjesCopies;
    return cards.slice().sort((a, b) => C.FINISH_RANK[b.finish] - C.FINISH_RANK[a.finish] || C.gradeOf(b.scores) - C.gradeOf(a.scores));
  };
  const picks = (cards) => (cards.length < 2 ? '' : '<div class="boxm-picks">' + cards.map((c, i) =>
    '<button type="button" class="boxm-pick" data-pick="' + i + '" aria-pressed="' + !i + '" aria-label="' + nameOf(c) + '">' + face(c, false) + '</button>').join('') + '</div>');

  function markup(pk, cards) {
    return '<div class="boxm-col"><div class="boxm-stage">' + global.MosjesBoxArt.html(pk, { packs: true }) +
      '<div class="boxm-card"><div class="pull-aura pull-confetti" aria-hidden="true"><div class="pull-swirl"><i></i></div><div class="pull-halo"></div></div>' +
        '<div class="boxm-flip"><span class="boxm-face">' +
        face(cards[0], true) + '</span><span class="boxm-face boxm-backside"><img src="' + global.MosjesHolo.BACK_SRC + '" alt="" draggable="false"></span></div></div></div>' +
      '<div class="boxm-foot"><p class="boxm-say" role="status" aria-live="polite"></p>' + picks(cards) +
      '<div class="boxm-act"><button type="button" class="btn big" data-box="done">Later</button>' +
      '<button type="button" class="btn primary big" data-box="open">Open packs</button>' +
      '<button type="button" class="btn big boxm-grade" data-box="grade">Grade</button></div></div></div>';
  }

  function open(r) {
    close('done');
    return new Promise((done) => {
      const cards = best(r.cards), sentAt = {};   // sentAt: per copy, when it is back from the grader
      let on = cards[0];                          // the free card in front
      const pk = Store.pack(r.packId), M = global.MomentFx, el = doc.createElement('div');
      el.className = 'boxm' + (cards.length > 1 ? ' many' : '');
      el.style.setProperty('--n', cards.length);
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', pk.name.replace('Booster', 'Booster Box'));
      el.innerHTML = markup(pk, cards);
      const act = el.querySelector('.boxm-act');
      const gradeBtn = act.querySelector('.boxm-grade');
      act.inert = true;
      const playing = () => M.kind === 'box';
      const key = (ev) => {
        if (global.MosjesGradePop.isOpen()) return;   // its own keys
        if (ev.key !== 'Escape' && !(playing() && (ev.key === 'Enter' || ev.key === ' '))) return;
        ev.preventDefault(); ev.stopPropagation();
        if (playing()) M.skip(); else close('done');
      };
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-box], [data-pick]');
        if (!b || el.dataset.stage !== 'end') return;
        if (b.dataset.pick) { show(cards[+b.dataset.pick]); return; }
        if (b.dataset.box === 'grade') grade(); else close(b.dataset.box);
      });
      const paintGrade = () => {
        const back = sentAt[on.uid];
        gradeBtn.disabled = !!back;
        gradeBtn.innerHTML = back ? 'At the grader<small>Back in ' + Shell.esc(global.MosjesSlabs.leftText(back - Date.now())) + '</small>' : 'Grade';
      };
      const say = () => { el.querySelector('.boxm-say').innerHTML = '<b>' + nameOf(on) + '</b><span>+ ' + r.count + ' packs</span>'; };
      const show = (c) => {
        if (c === on) return;
        on = c;
        el.querySelector('.boxm-face:not(.boxm-backside)').innerHTML = face(c, true);
        el.querySelectorAll('.boxm-pick').forEach((b, i) => b.setAttribute('aria-pressed', String(cards[i] === c)));
        light(); say(); paintGrade();
      };
      /* Back here after sending or cancelling; a card that went shows so, and can't go twice. */
      const grade = async () => {
        if (gradeBtn.disabled || global.MosjesGradePop.isOpen()) return;
        const wait = global.MosjesGradePop.open(on.id, on.uid);
        el.inert = true;
        const sent = await wait;
        if (!cur || cur.el !== el) return;
        el.inert = false;
        if (sent) { sentAt[on.uid] = global.MosjesSlabs.backAt(sent); paintGrade(); }
        (sent ? act.querySelector('[data-box=open]') : gradeBtn).focus({ preventScroll: true });
      };
      cur = { el, done, key };
      doc.documentElement.classList.add('boxm-open');
      doc.body.appendChild(el);
      global.addEventListener('keydown', key, true);
      /* Until the card turns the glow is the rainbow one, whatever it is. */
      const light = () => { el.querySelector('.pull-aura').className = 'pull-aura pull-' + on.finish; };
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
        say();
        act.inert = false;
        act.querySelector('[data-box=open]').focus({ preventScroll: true });
      };
      M.run('box', [at('shut', 0.28), at('open', 0.24, 'whoosh', 30), at('flip', 0.48, 'flute', [40, 50, 40, 50, 140])], end);
    });
  }

  global.addEventListener('hashchange', () => close('done'));
  global.MosjesBoxMoment = { open, close, isOpen: () => !!cur };
})(window, window.Shell, window.MosjesStore);
