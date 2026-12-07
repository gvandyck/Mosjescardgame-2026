/* Bench v2: "Look closer" — a big, full-screen view of one loose copy, so you can see how copies of one card differ
   (off-centre picture, soft corners, scratches, print specks). Opened by tapping the small card in the Condition block
   (Seal & grade, and Collection's card viewer). Copy buttons inside switch copies; ← → too; Esc, × or the backdrop close it.
   MosjesCondZoom.open(cardId, copy, onCopy): onCopy(n) tells the screen behind which copy was last looked at. */
(function (global, Shell, Save, R) {
  'use strict';
  const esc = Shell.esc;
  const Copies = global.MosjesCopies;
  const FIN_MARK = { holo: ' ✦', confetti: ' ✦✦', vissa: ' ✦✦✦' };
  let st = null;   // { el, cardId, copy, onCopy, back }

  function markup(cardId, copy) {
    const list = Copies.list(Save.me(), cardId), d = global.MosjesEngine.defs[cardId];
    const i = Math.min(copy | 0, list.length - 1), c = global.MosjesSlabs.condition(list[i].scores);
    const name = d.name + (d.epithet ? ' · ' + d.epithet : '');
    const tabs = list.length > 1 ? '<div class="cond-copies cz-copies" role="group" aria-label="Your copies">' + list.map((s, n) =>
      '<button class="chip' + (n === i ? ' on' : '') + '" data-zcopy="' + n + '" aria-pressed="' + (n === i) + '">Copy ' + (n + 1) + (FIN_MARK[s.finish] || '') + '</button>').join('') + '</div>' : '';
    return '<div class="cz-panel" role="dialog" aria-modal="true" aria-label="' + esc('Look closer: ' + name + ', copy ' + (i + 1)) + '">' +
      '<div class="cz-head"><div><p class="eyebrow">Look closer</p><h2>' + esc(name) + '</h2></div>' +
      '<button class="cz-close" data-zclose aria-label="Close">×</button></div>' + tabs +
      '<div class="cz-body"><div class="cz-card">' +
      R.renderCard(d, { art: global.UI.art(d), width: 'var(--cz-w)', finish: list[i].finish, condition: list[i].scores }) + '</div>' +
      '<div class="cz-info"><p class="cond-range">Copy ' + (i + 1) + ' looks like a <b>' + c.lo + '–' + c.hi + '</b></p>' +
      '<ul class="cond-parts">' + c.parts.map((x) => '<li><span class="cp-name">' + x.name + '</span><span class="meter b' + x.band + '" role="img" aria-label="' + x.name + ': roughly ' + x.fill + ' out of 100"><i style="width:' + x.fill + '%"></i></span></li>').join('') + '</ul>' +
      '<p class="cond-note">A perfect card is a 10. Every flaw takes 1 point off its part: the picture a bit off-centre, a dinged corner, a crease, a paint scrape; a small one (a scuff, a faint crease) ½ point. The worst part sets the grade. Count them.' +
      (list.length > 1 ? ' Switch copies to compare.' : '') + '</p></div></div></div>';
  }
  function draw(focusSel) {
    st.el.innerHTML = markup(st.cardId, st.copy);
    const f = st.el.querySelector(focusSel || '[data-zclose]');
    if (f) f.focus({ preventScroll: true });
  }
  function pick(n) {
    const len = Copies.list(Save.me(), st.cardId).length;
    st.copy = ((n % len) + len) % len;
    draw('[data-zcopy="' + st.copy + '"]');
    if (st.onCopy) st.onCopy(st.copy);
  }
  function close() {
    if (!st) return;
    global.removeEventListener('keydown', onKey, true);
    st.el.remove();
    const back = st.back;
    st = null;
    if (back && back.isConnected) back.focus({ preventScroll: true });
  }
  function onKey(ev) {
    if (!st) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); pick(st.copy + (ev.key === 'ArrowRight' ? 1 : -1)); }
  }
  function open(cardId, copy, onCopy) {
    close();
    if (!Copies.list(Save.me(), cardId).length) return;
    const el = document.createElement('div');
    el.className = 'cond-zoom';
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest('[data-zcopy],[data-zclose]');
      if (b && b.dataset.zcopy != null) return pick(+b.dataset.zcopy);
      if (b || ev.target === el) close();
    });
    st = { el, cardId, copy: copy | 0, onCopy, back: document.activeElement };
    document.body.appendChild(el);
    global.addEventListener('keydown', onKey, true);
    draw();
  }

  global.addEventListener('hashchange', close);   // leaving the screen closes it
  global.MosjesCondZoom = { open, close, isOpen: () => !!st };
})(window, window.Shell, window.MosjesSave, window.MosjesCards);
