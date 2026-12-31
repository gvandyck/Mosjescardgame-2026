/* Bench v2: "Look closer" — a big, full-screen view of one loose copy, so you can see how copies of one card differ
   (off-centre picture, soft corners, scratches, print specks). Opened by tapping the small card in the Condition block
   (Seal & grade, and Collection's card viewer). Copy buttons inside switch copies; ← → too; Esc, × or the backdrop close it.
   MosjesCondZoom.open(cardId, copy, onCopy, opts): onCopy(n) tells the screen behind which copy was last looked at.
   opts.bare (pack reveal, 9 Dec): only the big card with its own wear, that one copy: no guess, no meters, no copy buttons, no arrows;
   you judge a possible 10 by eye.
   opts.act (the admin's auto opener, 26 Dec) with bare: Grade and Sell for this copy beside the card (MosjesSlabs.mountSolo);
   act.sent() / act.sold(coins) run after it closed. */
(function (global, Shell, Save, R) {
  'use strict';
  const esc = Shell.esc;
  const Copies = global.MosjesCopies;
  const FIN_MARK = { holo: ' ✦', woozy: ' ✦✦', grinna: ' ✦✦', coderegen: ' ✦✦✦', confetti: ' ✦✦', wavey: ' ✦✦✦', dubbel: ' ✦✦✦✦' };
  let st = null;   // { el, cardId, copy, onCopy, back, bare, act }

  function markup(cardId, copy, bare, act) {
    const list = Copies.list(Save.me(), cardId), d = global.MosjesEngine.defs[cardId];
    const i = Math.min(copy | 0, list.length - 1), c = bare ? null : global.MosjesSlabs.condition(list[i].scores);
    const name = d.name + (d.epithet ? ' · ' + d.epithet : '');
    const tabs = !bare && list.length > 1 ? '<div class="cond-copies cz-copies" role="group" aria-label="Your copies">' + list.map((s, n) =>
      '<button class="chip' + (n === i ? ' on' : '') + '" data-zcopy="' + n + '" aria-pressed="' + (n === i) + '">Copy ' + (n + 1) + (FIN_MARK[s.finish] || '') + '</button>').join('') + '</div>' : '';
    const info = bare ? '' : '<div class="cz-info"><p class="cond-range">Copy ' + (i + 1) + ' looks like a <b>' + c.lo + '–' + c.hi + '</b></p>' +
      '<ul class="cond-parts">' + c.parts.map((x) => '<li><span class="cp-name">' + x.name + '</span><span class="meter b' + x.band + '" role="img" aria-label="' + x.name + ': roughly ' + x.fill + ' out of 100"><i style="width:' + x.fill + '%"></i></span></li>').join('') + '</ul>' +
      '</div>';
    return '<div class="cz-panel' + (bare ? ' cz-bare' : '') + (act ? ' cz-do' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc('Look closer: ' + name + (bare ? '' : ', copy ' + (i + 1))) + '">' +
      '<div class="cz-head"><div><p class="eyebrow">Look closer</p><h2>' + esc(name) + '</h2></div>' +
      '<button class="cz-close" data-zclose aria-label="Close">×</button></div>' + tabs +
      '<div class="cz-body"><div class="cz-card">' +
      R.renderCard(d, { art: global.UI.art(d), width: 'var(--cz-w)', finish: list[i].finish, condition: list[i].scores, ability: true }) + '</div>' +
      info + (act ? '<div class="cz-act"></div>' : '') + '</div></div>';
  }
  function draw(focusSel) {
    st.el.innerHTML = markup(st.cardId, st.copy, st.bare, st.act);
    if (st.act) {
      const mine = st, then = (what) => (coins) => { if (st === mine) close(); mine.act[what](coins); };   // closed while it was busy: still tell the screen
      global.MosjesSlabs.mountSolo(st.el.querySelector('.cz-act'), st.cardId, st.copy, { sent: then('sent'), sold: then('sold') });
    }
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
    if (!st || (global.MosjesConfirm && global.MosjesConfirm.isOpen())) return;   // "Sell this card?" is on top: its own Esc
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
    else if (!st.bare && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); pick(st.copy + (ev.key === 'ArrowRight' ? 1 : -1)); }
  }
  function open(cardId, copy, onCopy, opts) {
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
    st = { el, cardId, copy: copy | 0, onCopy, back: document.activeElement, bare: !!(opts && opts.bare), act: (opts && opts.act) || null };
    document.body.appendChild(el);
    global.addEventListener('keydown', onKey, true);
    draw();
  }

  global.addEventListener('hashchange', close);   // leaving the screen closes it
  global.MosjesCondZoom = { open, close, isOpen: () => !!st };
})(window, window.Shell, window.MosjesSave, window.MosjesCards);
