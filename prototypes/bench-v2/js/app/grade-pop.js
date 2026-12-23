/* Bench v2: send ONE copy to the grader without leaving the screen you are on (Gandalf, 15 Dec 2026: the free card of a booster
   box). The card, the price, the reasons why not and the sending itself are those of "Slab a card" (js/app/slabs.js:
   offer, sendButtons, send); this is only the pop-up around them. Always exactly the copy with this uid.
   MosjesGradePop.open(cardId, uid) → Promise<the card at the grader { id, slab, back, express, fee } | null>. null = not sent.
   Tap the card to look closer. While it is being sent the pop-up stays until there is an answer. Looks: css/grade-pop.css. */
(function (global, Shell, Save) {
  'use strict';
  const doc = global.document;
  let cur = null;   // { el, cardId, uid, done, key, busy }

  const at = (c) => global.MosjesCopies.list(Save.me(), c.cardId).findIndex((x) => x.uid === c.uid);

  function close(sent) {
    if (!cur) return;
    const c = cur; cur = null;
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    c.done(sent || null);
  }
  function draw(c, error) {
    const S = global.MosjesSlabs, i = at(c), d = global.MosjesEngine.def(c.cardId), copy = global.MosjesCopies.list(Save.me(), c.cardId)[i];
    const o = i < 0 ? null : S.offer(Save.me(), c.cardId, i), name = d.name + (d.epithet ? ' · ' + d.epithet : '');
    c.el.innerHTML = '<section class="glass"><h3>' + Shell.esc(name) + '</h3>' +
      (copy ? '<button type="button" class="gp-card" data-gp="look" aria-label="Look closer">' + global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: 'var(--gp-w)',
        finish: copy.finish, anim: copy.finish !== 'normal', condition: copy.scores, ability: true }) + '</button>' : '') +
      '<p class="gp-why" data-why role="status">' + Shell.esc(error || (o ? o.why : 'You have no loose copy of that card.')) + '</p>' +
      (o ? S.sendButtons(o, true) : '') + '<button type="button" class="btn big" data-gp="no">Cancel</button></section>';
  }
  async function send(c, speed) {
    if (c.busy) return;
    c.busy = true;
    c.el.querySelectorAll('.btn').forEach((b) => { b.disabled = true; });
    const i = at(c), r = i < 0 ? { error: 'You have no loose copy of that card.' } : await global.MosjesSlabs.send(c.cardId, i, { speed });
    c.busy = false;
    if (cur !== c) return;   // you left the screen
    if (r.error) { draw(c, r.error); c.el.querySelector('[data-gp=no]').focus({ preventScroll: true }); return; }
    close(r.sent);
  }
  function open(cardId, uid) {
    close();
    return new Promise((done) => {
      const el = doc.createElement('div'), c = { el, cardId, uid, done, busy: false };
      el.className = 'st-sure mk-confirm grade-pop';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Grade this card');
      c.key = (ev) => {
        if (ev.key !== 'Escape' || global.MosjesCondZoom.isOpen()) return;
        ev.preventDefault(); ev.stopPropagation();
        if (!c.busy) close();
      };
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const b = ev.target.closest('[data-do],[data-gp]');
        if (c.busy || (!b && ev.target !== el)) return;
        if (!b || b.dataset.gp === 'no') return close();
        if (b.dataset.gp === 'look') return global.MosjesCondZoom.open(cardId, at(c), null, { bare: true });
        send(c, global.MosjesSlabs.SPEED_OF_DO[b.dataset.do] || 'regular');
      });
      cur = c;
      draw(c);
      doc.body.appendChild(el);
      global.addEventListener('keydown', c.key, true);
      (el.querySelector('[data-do=seal]:not(:disabled)') || el.querySelector('[data-gp=no]')).focus({ preventScroll: true });
    });
  }

  global.addEventListener('hashchange', () => close());
  global.MosjesGradePop = { open, close, isOpen: () => !!cur };
})(window, window.Shell, window.MosjesSave);
