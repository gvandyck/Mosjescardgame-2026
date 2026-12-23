/* Bench v2: the speed picker of the Auto pack opener (23 Dec 2026). Next to the Auto button on #packs there is one small button
   that shows the speed now ("Now", "2x"…). Tap it: a panel with all eight speeds opens. Unlocked ones are tappable, the locked
   ones are greyed with the level they come with ("Level 40"). The picked one is highlighted. Pick = saved on this device
   (js/app/auto-speed.js), and the Auto opener reads it on every step. Built once per visit by pack-auto.js (mount). */
(function (G, Save) {
  'use strict';
  let root = null, panel = null, trigger = null, open = false, wired = false;
  const S = () => G.MosjesAutoSpeed;

  function build() {
    panel.innerHTML = S().LIST.map((s) => '<button type="button" class="chip auto-speed-chip" data-speed="' + s.id + '" role="radio" aria-checked="false">' +
      '<b>' + s.label + '</b><small></small></button>').join('');
  }
  /* Locks, the picked one, and the trigger's text. Cheap: safe to call on every change. */
  function paint() {
    if (!panel) return;
    const p = Save.me(), cur = S().current(p), un = S().unlocked(p), name = S().find(cur).label;
    panel.querySelectorAll('[data-speed]').forEach((b) => {
      const id = b.getAttribute('data-speed'), locked = un.indexOf(id) < 0, picked = id === cur;
      b.disabled = locked;
      b.classList.toggle('on', picked);
      b.setAttribute('aria-checked', String(picked));
      b.querySelector('small').textContent = locked ? 'Level ' + S().levelOf(id) : '';
      b.setAttribute('aria-label', 'Auto speed ' + S().find(id).label + (locked ? ', unlocks at level ' + S().levelOf(id) : ''));
    });
    trigger.textContent = name;
    trigger.setAttribute('aria-label', 'Auto speed ' + name + '. Change the speed');
  }
  function setOpen(yes) {
    open = !!yes;
    panel.classList.toggle('on', open);
    trigger.setAttribute('aria-expanded', String(open));
  }

  /* One document listener for all visits: a tap outside the picker closes it. */
  function wire() {
    if (wired) return;
    wired = true;
    G.document.addEventListener('pointerdown', (ev) => { if (open && root && !root.contains(ev.target)) setOpen(false); });
  }

  G.MosjesAutoSpeedUI = {
    mount(el) {
      trigger = el.querySelector('[data-speed-toggle]');
      panel = el.querySelector('.auto-speed');
      if (!trigger || !panel || !S()) { root = null; return; }
      root = panel.parentNode;   // the bar with the trigger and the panel: a tap anywhere else (the booster too) closes the picker
      build();
      setOpen(false);
      paint();
      trigger.onclick = () => { setOpen(!open); paint(); };
      panel.onclick = (ev) => {
        const b = ev.target.closest ? ev.target.closest('[data-speed]') : null;
        if (!b || b.disabled) return;
        S().setChosen(b.getAttribute('data-speed'));
        setOpen(false);
        paint();
      };
      wire();
    },
    paint,
    close() { if (open) setOpen(false); }
  };
})(window, window.MosjesSave);
